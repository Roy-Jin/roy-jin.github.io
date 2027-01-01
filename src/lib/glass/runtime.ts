import { glass } from '@/lib/qyin-glass'
import type { GlassBackdrop, GlassTheme } from '@/lib/qyin-glass/types'
import { GLASS_CONTROL_COMPONENTS } from './presets'

/**
 * 项目级运行库默认值：主题由 Pinia 管理。
 * 画质锁定 standard：保留完整 WebGL 玻璃与折射效果，同时降低内部采样密度
 * （磨砂玻璃经过强模糊，视觉几乎无差别），并避免自动降档到 light。
 */
export function applyGlassDefaults(theme: GlassTheme): void {
  glass.configure({
    theme,
    quality: 'standard',
    components: { ...GLASS_CONTROL_COMPONENTS },
  })
}

export function applyGlassTheme(theme: GlassTheme): void {
  glass.configure({ theme })
}

export function applyGlassBackdrop(backdrop: GlassBackdrop | null): void {
  glass.configure({ backdrop })
}

export function refreshGlass(): void {
  glass.refresh()
}
