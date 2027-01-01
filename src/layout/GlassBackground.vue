<template>
    <div class="glass-background" aria-hidden="true">
        <canvas ref="canvasRef"></canvas>
    </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useGlobal } from '@/stores/global'
import { getCSSColor } from '@/utils'
import { glass } from '@/lib/qyin-glass'
import { applyGlassBackdrop } from '@/lib/glass/runtime'
import { modalOpenCount } from '@/composables/useModal'

type RGB = [number, number, number]

interface BlobSpec {
    color: RGB
    alpha: number
    radius: number
    x: number
    y: number
    driftX: number
    driftY: number
    speedX: number
    speedY: number
    phase: number
    energy: number
}

interface Palette {
    baseTop: RGB
    baseBottom: RGB
    blobs: BlobSpec[]
    streak: RGB
    streakAlpha: number
    vignette: RGB
    vignetteAlpha: number
    bars: RGB
    barText: RGB
}

interface CachedAudioState {
    audioCtx: AudioContext
    source: MediaElementAudioSourceNode
    analyser: AnalyserNode
}

type AudioElementWithAnalyser = HTMLAudioElement & { __avState?: CachedAudioState }

const MAX_BAR_COUNT = 128
const MIN_BAR_WIDTH = 2.5
const MIN_BAR_SPACING = 1
const MIN_BAR_PITCH = 12
const SMOOTHING = 0.95

/** 环境层重绘间隔（约 10fps）；环境光斑变化缓慢，无需高频重算渐变 */
const AMBIENT_FRAME_INTERVAL = 100
/** 静止时主画布重绘间隔（约 10fps） */
const IDLE_DRAW_INTERVAL = 100
/** 播放时主画布重绘间隔（约 60fps，音频柱波动更顺滑；镜片刷新仍独立降频） */
const PLAYING_DRAW_INTERVAL = 16
/** 静止时通知玻璃镜片重新取样的间隔（约 4fps）：环境漂移极慢，肉眼看不出差别 */
const IDLE_REFRESH_INTERVAL = 250
/** 播放时通知玻璃镜片的间隔（约 10fps）：音频律动只影响底部光柱，低一些也自然 */
const PLAYING_REFRESH_INTERVAL = 100
/** 弹窗打开时降频运行（背景仍在缓慢更新，不冻结）：主画布约 5fps */
const MODAL_DRAW_INTERVAL = 200
/** 弹窗打开时玻璃镜片取样约 2fps */
const MODAL_REFRESH_INTERVAL = 500
const MAX_DPR = 1.25

const FALLBACK_BRAND: RGB = [69, 150, 156]
const LIGHT_TEXT: RGB = [68, 68, 68]
const DARK_TEXT: RGB = [226, 226, 226]

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value))

function parseColor(value: string): RGB | null {
    const input = value.trim()
    if (!input) return null

    if (input.startsWith('#')) {
        const hex = input.slice(1)
        if (hex.length === 3 || hex.length === 4) {
            const r = Number.parseInt(hex.charAt(0).repeat(2), 16)
            const g = Number.parseInt(hex.charAt(1).repeat(2), 16)
            const b = Number.parseInt(hex.charAt(2).repeat(2), 16)
            if ([r, g, b].some(Number.isNaN)) return null
            return [r, g, b]
        }
        if (hex.length === 6 || hex.length === 8) {
            const r = Number.parseInt(hex.slice(0, 2), 16)
            const g = Number.parseInt(hex.slice(2, 4), 16)
            const b = Number.parseInt(hex.slice(4, 6), 16)
            if ([r, g, b].some(Number.isNaN)) return null
            return [r, g, b]
        }
        return null
    }

    const match = input.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i)
    if (match) {
        const r = Number.parseFloat(match[1] ?? '')
        const g = Number.parseFloat(match[2] ?? '')
        const b = Number.parseFloat(match[3] ?? '')
        if ([r, g, b].some(Number.isNaN)) return null
        return [clamp(r, 0, 255), clamp(g, 0, 255), clamp(b, 0, 255)]
    }

    return null
}

function mix(a: RGB, b: RGB, amount: number): RGB {
    const t = clamp(amount)
    return [
        Math.round(a[0] + (b[0] - a[0]) * t),
        Math.round(a[1] + (b[1] - a[1]) * t),
        Math.round(a[2] + (b[2] - a[2]) * t),
    ]
}

function rgba(color: RGB, alpha: number): string {
    return `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${clamp(alpha).toFixed(4)})`
}

function buildLightPalette(brand: RGB, album: RGB | null, text: RGB): Palette {
    const accent = album ? mix(brand, album, 0.65) : brand
    const aqua = mix(accent, [146, 220, 231], 0.45)
    const warm = mix([255, 214, 176], album ?? [255, 214, 176], 0.25)
    const violet = mix([176, 170, 236], album ?? [176, 170, 236], 0.2)

    return {
        baseTop: [249, 252, 252],
        baseBottom: [228, 240, 241],
        blobs: [
            { color: accent, alpha: 0.48, radius: 0.62, x: 0.22, y: 0.26, driftX: 0.1, driftY: 0.08, speedX: 0.043, speedY: 0.057, phase: 0, energy: 0.12 },
            { color: aqua, alpha: 0.38, radius: 0.56, x: 0.82, y: 0.2, driftX: 0.09, driftY: 0.09, speedX: 0.052, speedY: 0.044, phase: 1.7, energy: 0.1 },
            { color: warm, alpha: 0.5, radius: 0.58, x: 0.72, y: 0.84, driftX: 0.1, driftY: 0.07, speedX: 0.038, speedY: 0.049, phase: 3.1, energy: 0.09 },
            { color: violet, alpha: 0.3, radius: 0.52, x: 0.14, y: 0.86, driftX: 0.08, driftY: 0.08, speedX: 0.055, speedY: 0.04, phase: 4.4, energy: 0.1 },
            { color: [255, 255, 255], alpha: 0.55, radius: 0.46, x: 0.5, y: 0.5, driftX: 0.16, driftY: 0.12, speedX: 0.032, speedY: 0.036, phase: 2.2, energy: 0.06 },
        ],
        streak: [255, 255, 255],
        streakAlpha: 0.6,
        vignette: [206, 228, 232],
        vignetteAlpha: 0.32,
        bars: album ?? brand,
        barText: text,
    }
}

function buildDarkPalette(brand: RGB, album: RGB | null, text: RGB): Palette {
    const accent = album ? mix(brand, album, 0.6) : brand
    const aqua = mix(accent, [80, 190, 200], 0.5)
    const violet = mix([124, 102, 200], album ?? [124, 102, 200], 0.25)
    const warm = mix([240, 150, 110], album ?? [240, 150, 110], 0.2)

    return {
        baseTop: [43, 40, 54],
        baseBottom: [20, 19, 27],
        blobs: [
            { color: accent, alpha: 0.5, radius: 0.64, x: 0.2, y: 0.24, driftX: 0.1, driftY: 0.08, speedX: 0.043, speedY: 0.057, phase: 0, energy: 0.14 },
            { color: aqua, alpha: 0.32, radius: 0.56, x: 0.84, y: 0.22, driftX: 0.09, driftY: 0.09, speedX: 0.052, speedY: 0.044, phase: 1.7, energy: 0.12 },
            { color: violet, alpha: 0.36, radius: 0.6, x: 0.68, y: 0.84, driftX: 0.1, driftY: 0.07, speedX: 0.038, speedY: 0.049, phase: 3.1, energy: 0.1 },
            { color: warm, alpha: 0.16, radius: 0.5, x: 0.12, y: 0.78, driftX: 0.08, driftY: 0.08, speedX: 0.055, speedY: 0.04, phase: 4.4, energy: 0.08 },
            { color: [190, 235, 242], alpha: 0.14, radius: 0.46, x: 0.52, y: 0.5, driftX: 0.16, driftY: 0.12, speedX: 0.032, speedY: 0.036, phase: 2.2, energy: 0.06 },
        ],
        streak: [200, 240, 248],
        streakAlpha: 0.16,
        vignette: [10, 9, 16],
        vignetteAlpha: 0.5,
        bars: album ?? brand,
        barText: text,
    }
}

const global = useGlobal()
const canvasRef = ref<HTMLCanvasElement | null>(null)

const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')

let palette: Palette = buildLightPalette(FALLBACK_BRAND, null, LIGHT_TEXT)
let reduced = motionQuery.matches
let dpr = 1
let width = 1
let height = 1

let audioCtx: AudioContext | null = null
let analyser: AnalyserNode | null = null
let audioData: Uint8Array<ArrayBuffer> | null = null

let rafId = 0
let running = false
let lastDrawTime = 0
let lastPublishTime = -Infinity
let lastAmbientTime = -Infinity
let elapsed = 0
let barsAlpha = 0
let ambientDirty = true
let drawErrorLogged = false
let resizeObserver: ResizeObserver | null = null
let ambientCanvas: HTMLCanvasElement | null = null
let ambientCtx: CanvasRenderingContext2D | null = null

function rebuildPalette(): void {
    const brand = parseColor(getCSSColor('--theme-color')) ?? FALLBACK_BRAND
    const dark = global.theme === 'dark'
    const text = parseColor(getCSSColor('--text-color')) ?? (dark ? DARK_TEXT : LIGHT_TEXT)
    const album = parseColor(global.music.themeColor)
    palette = dark ? buildDarkPalette(brand, album, text) : buildLightPalette(brand, album, text)
    ambientDirty = true
}

function ensureAnalyser(): void {
    const audio = global.music.audio as AudioElementWithAnalyser | null
    if (!audio) return
    if (analyser) {
        if (audioCtx?.state === 'suspended') {
            void audioCtx.resume().catch(() => undefined)
        }
        return
    }

    try {
        const existing = audio.__avState
        if (existing) {
            audioCtx = existing.audioCtx
            analyser = existing.analyser
        } else {
            audioCtx = new AudioContext()
            analyser = audioCtx.createAnalyser()
            analyser.fftSize = 256
            analyser.smoothingTimeConstant = SMOOTHING

            const source = audioCtx.createMediaElementSource(audio)
            source.connect(analyser)
            analyser.connect(audioCtx.destination)

            audio.__avState = { audioCtx, source, analyser }
        }

        audioData = new Uint8Array(analyser.frequencyBinCount)
        if (audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => undefined)
        }
    } catch (error) {
        console.error('[GlassBackground]', error)
    }
}

function resize(): void {
    const canvas = canvasRef.value
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    width = Math.max(1, rect.width)
    height = Math.max(1, rect.height)
    dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)

    const bufferWidth = Math.round(width * dpr)
    const bufferHeight = Math.round(height * dpr)
    if (canvas.width !== bufferWidth || canvas.height !== bufferHeight) {
        canvas.width = bufferWidth
        canvas.height = bufferHeight
    }

    if (!ambientCanvas) {
        ambientCanvas = document.createElement('canvas')
        ambientCtx = ambientCanvas.getContext('2d')
    }
    if (ambientCanvas.width !== bufferWidth || ambientCanvas.height !== bufferHeight) {
        ambientCanvas.width = bufferWidth
        ambientCanvas.height = bufferHeight
    }
    ambientDirty = true
}

function drawAmbient(time: number, energy: number): void {
    const ctx = ambientCtx
    if (!ctx) return

    const w = width
    const h = height
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.globalCompositeOperation = 'source-over'
    ctx.clearRect(0, 0, w, h)

    const baseGradient = ctx.createLinearGradient(0, 0, w, h)
    baseGradient.addColorStop(0, rgba(palette.baseTop, 1))
    baseGradient.addColorStop(1, rgba(palette.baseBottom, 1))
    ctx.fillStyle = baseGradient
    ctx.fillRect(0, 0, w, h)

    const reach = Math.max(w, h)
    for (const blob of palette.blobs) {
        const dx = Math.sin(time * blob.speedX + blob.phase) * blob.driftX
        const dy = Math.cos(time * blob.speedY + blob.phase * 1.3) * blob.driftY
        const cx = (blob.x + dx) * w + Math.sin(time * blob.speedY * 0.6 + blob.phase) * w * 0.015
        const cy = (blob.y + dy) * h
        const radius = blob.radius * reach * (1 + energy * blob.energy)
        const blobAlpha = blob.alpha * (0.9 + energy * 0.25)

        const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius)
        gradient.addColorStop(0, rgba(blob.color, blobAlpha))
        gradient.addColorStop(0.46, rgba(blob.color, blobAlpha * 0.52))
        gradient.addColorStop(1, rgba(blob.color, 0))
        ctx.fillStyle = gradient
        ctx.beginPath()
        ctx.arc(cx, cy, radius, 0, Math.PI * 2)
        ctx.fill()
    }

    // 柔和斜向高光带，给玻璃边缘提供可折射的明暗变化
    ctx.save()
    ctx.translate(w * 0.5, h * 0.5)
    ctx.rotate(-0.48 + Math.sin(time * 0.03) * 0.03)
    const sweep = Math.sin(time * 0.05) * w * 0.12
    const streakGradient = ctx.createLinearGradient(-w * 0.8 + sweep, 0, w * 0.8 + sweep, 0)
    streakGradient.addColorStop(0, rgba(palette.streak, 0))
    streakGradient.addColorStop(0.42, rgba(palette.streak, 0.06 * palette.streakAlpha))
    streakGradient.addColorStop(0.5, rgba(palette.streak, palette.streakAlpha))
    streakGradient.addColorStop(0.58, rgba(palette.streak, 0.06 * palette.streakAlpha))
    streakGradient.addColorStop(1, rgba(palette.streak, 0))
    ctx.fillStyle = streakGradient
    ctx.fillRect(-w * 1.2, -h * 0.8, w * 2.4, h * 1.6)
    ctx.restore()

    const vignette = ctx.createRadialGradient(
        w * 0.5, h * 0.5, Math.min(w, h) * 0.34,
        w * 0.5, h * 0.5, Math.max(w, h) * 0.78,
    )
    vignette.addColorStop(0, rgba(palette.vignette, 0))
    vignette.addColorStop(1, rgba(palette.vignette, palette.vignetteAlpha))
    ctx.fillStyle = vignette
    ctx.fillRect(0, 0, w, h)

    ambientDirty = false
    lastAmbientTime = time
}

function drawBars(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    data: Uint8Array<ArrayBuffer>,
    alpha: number,
): void {
    const bufferLength = data.length
    const maxBarsThatFit = Math.floor((w + MIN_BAR_SPACING) / (MIN_BAR_WIDTH + MIN_BAR_SPACING))
    const maxBarsByDensity = Math.max(32, Math.floor(w / MIN_BAR_PITCH))
    const effectiveBarCount = Math.min(MAX_BAR_COUNT, maxBarsThatFit, maxBarsByDensity)
    if (effectiveBarCount <= 0) return

    const barWidth = (w - MIN_BAR_SPACING * (effectiveBarCount - 1)) / effectiveBarCount
    if (barWidth <= 0) return

    const glyphWidth = barWidth + MIN_BAR_SPACING
    const halfCount = Math.floor(effectiveBarCount / 2)
    const step = bufferLength / effectiveBarCount
    const base = mix(palette.bars, palette.barText, 0.45)
    const radius = Math.max(barWidth / 2, 1)

    // 整帧共用一条自下而上的渐隐渐变（代替每根柱单独建渐变），
    // 既保留柱体底部明亮、顶部渐隐的发光感，又避免每帧上百个渐变对象的开销
    const fade = ctx.createLinearGradient(0, h, 0, h * 0.12)
    fade.addColorStop(0, rgba(base, 1))
    fade.addColorStop(0.55, rgba(base, 0.58))
    fade.addColorStop(1, rgba(base, 0.12))
    ctx.fillStyle = fade

    for (let side = 0; side <= 1; side++) {
        for (let i = 0; i < halfCount; i++) {
            const dataIndex = Math.min(Math.floor(i * step), bufferLength - 1)
            const value = data[dataIndex] ?? 0
            // 轻度压缩动态范围，让中高频的小振幅也能被看见，波形更饱满
            const level = Math.pow(value / 255, 0.85)
            const barHeight = level * h * 0.85
            if (barHeight < 1) continue

            const x = side === 0
                ? w / 2 - MIN_BAR_SPACING / 2 - barWidth - (halfCount - 1 - i) * glyphWidth
                : w / 2 + MIN_BAR_SPACING / 2 + (halfCount - 1 - i) * glyphWidth
            const y = h - barHeight
            const normPos = i / Math.max(1, halfCount)
            ctx.globalAlpha = alpha * Math.max(0.06, 0.38 - normPos * 0.28)

            ctx.beginPath()
            if (typeof ctx.roundRect === 'function') {
                ctx.roundRect(x, y, barWidth, barHeight, [radius, radius, 0, 0])
            } else {
                ctx.rect(x, y, barWidth, barHeight)
            }
            ctx.fill()
        }
    }
    ctx.globalAlpha = 1
}

function renderFrame(time: number, energy: number, data: Uint8Array<ArrayBuffer> | null, forceAmbient = false): void {
    const canvas = canvasRef.value
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const w = width
    const h = height
    if (w <= 0 || h <= 0) return
    if (!ambientCanvas) {
        resize()
        if (!ambientCanvas) return
    }

    if (forceAmbient || ambientDirty || time - lastAmbientTime >= AMBIENT_FRAME_INTERVAL / 1000) {
        drawAmbient(time, energy)
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.globalCompositeOperation = 'source-over'
    ctx.drawImage(ambientCanvas, 0, 0, w, h)

    if (data && barsAlpha > 0.01) {
        drawBars(ctx, w, h, data, barsAlpha)
    }
}

function renderStatic(): void {
    barsAlpha = 0
    ambientDirty = true
    renderFrame(0, 0, null, true)
}

function tick(now: number): void {
    rafId = 0
    if (!running) return
    rafId = requestAnimationFrame(tick)

    const playing = global.music.isPlaying
    const active = playing || barsAlpha > 0.002
    const modalOpen = modalOpenCount.value > 0
    const minInterval = modalOpen ? MODAL_DRAW_INTERVAL : active ? PLAYING_DRAW_INTERVAL : IDLE_DRAW_INTERVAL
    if (now - lastDrawTime < minInterval) return

    const dt = lastDrawTime > 0 ? Math.min(0.1, Math.max(0, (now - lastDrawTime) / 1000)) : 0.016
    lastDrawTime = now
    elapsed += dt

    let data: Uint8Array<ArrayBuffer> | null = null
    let energy = 0
    if (analyser && audioData && active) {
        // 部分浏览器在切后台或节能策略下会挂起 AudioContext，播放时确保恢复
        if (playing && audioCtx?.state === 'suspended') {
            void audioCtx.resume().catch(() => undefined)
        }
        analyser.getByteFrequencyData(audioData)
        data = audioData
        if (playing) {
            let sum = 0
            const bins = Math.min(16, audioData.length)
            for (let i = 0; i < bins; i++) sum += audioData[i] ?? 0
            energy = sum / Math.max(1, bins * 255)
        }
    }

    const target = playing && data ? 1 : 0
    barsAlpha += (target - barsAlpha) * Math.min(1, dt * 4)
    if (barsAlpha < 0.002 && target === 0) barsAlpha = 0

    try {
        renderFrame(elapsed, energy, data)
    } catch (error) {
        if (!drawErrorLogged) {
            drawErrorLogged = true
            console.error('[GlassBackground]', error)
        }
    }

    // 画布是唯一背景生产者，直接作为 backdrop 并定期 refresh 唤醒镜片：
    // 不经过 liveBackdrop 的新鲜度窗口，帧抖动时镜片只是保持上一帧，不会退回无折射外观。
    // 每帧重采样全部 WebGL 镜片开销很大，这里按背景实际变化速度降低取样频率：
    // 静止约 4fps、播放约 10fps、弹窗打开约 2fps；背景画布始终在更新，不会冻结。
    const refreshInterval = modalOpen ? MODAL_REFRESH_INTERVAL : active ? PLAYING_REFRESH_INTERVAL : IDLE_REFRESH_INTERVAL
    if (now - lastPublishTime >= refreshInterval) {
        lastPublishTime = now
        glass.refresh()
    }
}

function startLoop(): void {
    if (running || reduced) return
    running = true
    lastDrawTime = 0
    lastPublishTime = -Infinity
    rafId = requestAnimationFrame(tick)
}

function stopLoop(): void {
    running = false
    if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
    }
}

function syncBackdropMode(): void {
    const canvas = canvasRef.value
    if (!canvas) return

    // 直接以背景画布作为折射来源；持续运动由 tick 中的 glass.refresh() 驱动
    applyGlassBackdrop(canvas)

    if (reduced) {
        stopLoop()
        resize()
        renderStatic()
    } else {
        startLoop()
    }
}

function onResize(): void {
    resize()
    if (reduced) {
        renderStatic()
    } else {
        if (!running) startLoop()
        ambientDirty = true
    }
}

function onMotionChange(event: MediaQueryListEvent): void {
    reduced = event.matches
    syncBackdropMode()
}

watch(
    () => [global.theme, global.music.themeColor] as const,
    () => {
        rebuildPalette()
        if (reduced) renderStatic()
    },
)

watch(
    () => global.music.audio,
    () => {
        if (global.music.isPlaying) ensureAnalyser()
    },
)

watch(
    () => global.music.isPlaying,
    (playing) => {
        if (playing) {
            ensureAnalyser()
            if (!reduced) startLoop()
        }
    },
)

onMounted(() => {
    reduced = motionQuery.matches
    rebuildPalette()
    resize()

    motionQuery.addEventListener('change', onMotionChange)
    window.addEventListener('resize', onResize)

    if (canvasRef.value) {
        resizeObserver = new ResizeObserver(onResize)
        resizeObserver.observe(canvasRef.value)
    }

    if (global.music.audio && global.music.isPlaying) {
        ensureAnalyser()
    }

    syncBackdropMode()
})

onBeforeUnmount(() => {
    stopLoop()
    resizeObserver?.disconnect()
    resizeObserver = null
    window.removeEventListener('resize', onResize)
    motionQuery.removeEventListener('change', onMotionChange)
    ambientCanvas = null
    ambientCtx = null
    applyGlassBackdrop(null)
})
</script>

<style scoped>
.glass-background {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: var(--z-backdrop, 0);
    pointer-events: none;
    overflow: hidden;
    background-color: var(--main-bg);
}

canvas {
    display: block;
    width: 100%;
    height: 100%;
}
</style>
