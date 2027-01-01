<template>
    <Transition name="menu-fade">
        <div v-if="isOpen" class="menu-overlay" @click.self="closeMenu"></div>
    </Transition>
    <div ref="sheetRef" class="menu" :class="{ 'open': isOpen, 'sheet': isMobile }" :style="sheetStyle" role="dialog"
        aria-modal="true" :aria-label="t('menu.title')" :inert="!isOpen">
        <div v-if="isMobile" class="sheet-handle" aria-hidden="true" @pointerdown="onHandlePointerDown"
            @pointermove="onHandlePointerMove" @pointerup="onHandlePointerUp" @pointercancel="onHandlePointerUp">
            <span class="sheet-handle-bar"></span>
        </div>
        <Scrollable class="content-wrapper">
            <div class="content">
                <div class="title">
                    <span>{{ t('menu.title') }}</span>
                </div>
                <MusicPlayer />
                <hr>
                <div class="switcher-container">
                    <Switcher :icon="themeIcon" :label="t('theme.name')" :model-value="global.theme"
                        :options="themeOptions" @select="onThemeSelect" />
                    <Switcher :icon="Languages" :label="t('lang.name')" :model-value="global.lang"
                        :options="langOptions" @select="onLangSelect" />
                </div>
                <hr>
                <div class="footer">{{ env.copyright }}</div>
            </div>
        </Scrollable>
    </div>
</template>

<script setup lang='ts'>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useEnv } from '@/stores/env';
import { useGlobal } from '@/stores/global';
import { useI18n } from 'vue-i18n';
import { Sun, Moon, Languages } from '@lucide/vue';
import { Scrollable } from '@/components/Libs';
import { Switcher, MusicPlayer } from '@/components/Menu';
import type { SwitcherOption } from '@/components/Menu/types';
import { pushEscHandler, popEscHandler } from '@/utils';
import { useGlassSurface } from '@/composables/useGlass';
import { GLASS_CRYSTAL } from '@/lib/glass/presets';

const props = defineProps<{
    top: number
}>();

const env = useEnv();
const global = useGlobal();
const { t } = useI18n();

const sheetRef = ref<HTMLDivElement | null>(null);
const mobileQuery = window.matchMedia('(max-width: 768px)');
const isOpen = ref(false);
const isMobile = ref(mobileQuery.matches);
const dragging = ref(false);
const offset = ref(0);
const viewportHeight = ref(window.innerHeight);

const surface = useGlassSurface(sheetRef, { ...GLASS_CRYSTAL });

// 与仓库列表弹窗一致的移动端底部抽屉：高度 92dvh，打开即完整弹出
const sheetHeight = computed(() => Math.round(viewportHeight.value * 0.92));
const closedOffset = computed(() => sheetHeight.value + 24);
const offsetFor = (open: boolean): number => (open ? 0 : closedOffset.value);

if (isMobile.value) {
    offset.value = offsetFor(false);
}

const sheetStyle = computed<Record<string, string>>(() => {
    const style: Record<string, string> = { '--menu-top': `${props.top}px` };
    if (!isMobile.value) return style;
    style.height = `${sheetHeight.value}px`;
    style.transform = `translateY(${offset.value}px)`;
    if (dragging.value) style.transition = 'none';
    return style;
});

const themeIcon = computed(() => {
    return global.theme === 'light' ? Sun : Moon;
});

const themeOptions = computed<SwitcherOption[]>(() => [
    { value: 'light', label: t('theme.light'), icon: Sun },
    { value: 'dark', label: t('theme.dark'), icon: Moon },
]);

const langOptions = computed<SwitcherOption[]>(() => [
    { value: 'zh', label: t('lang.zh') },
    { value: 'en', label: t('lang.en') },
]);

const onThemeSelect = (value: string) => {
    if (value === global.theme) return;
    global.toggleTheme();
};

const onLangSelect = (value: string) => {
    if (value === global.lang) return;
    global.toggleLang(value);
};

// 抽屉 / 底部抽屉移动时持续刷新玻璃背景取样，保证折射跟随。
// 约 30fps 更新即可（不必每帧重建镜片），减轻运行库质量保护的压力。
let glassPump = 0;
let glassPumpEnd = 0;
let glassPumpSkip = false;
const pumpGlass = () => {
    glassPump = 0;
    if (glassPumpSkip) {
        glassPumpSkip = false;
    } else {
        glassPumpSkip = true;
        surface.handle?.refresh();
    }
    if (performance.now() < glassPumpEnd) {
        glassPump = requestAnimationFrame(pumpGlass);
    }
};
const wakeGlassFor = (duration = 480) => {
    glassPumpEnd = Math.max(glassPumpEnd, performance.now() + duration);
    if (!glassPump) glassPump = requestAnimationFrame(pumpGlass);
};
const stopGlassPump = () => {
    if (glassPump) {
        cancelAnimationFrame(glassPump);
        glassPump = 0;
    }
    glassPumpSkip = false;
};

const animateTo = (open: boolean, duration = 520) => {
    offset.value = offsetFor(open);
    wakeGlassFor(duration);
};

const openMenu = () => {
    if (isOpen.value) return;
    isOpen.value = true;
    if (isMobile.value) animateTo(true);
    else wakeGlassFor(500);
};

const closeMenu = () => {
    if (!isOpen.value) return;
    isOpen.value = false;
    if (isMobile.value) animateTo(false);
    else wakeGlassFor(500);
};

const toggleMenu = () => {
    if (isOpen.value) closeMenu();
    else openMenu();
};

// 底部抽屉拖拽：下滑关闭，未达阈值回弹到完整展开
let dragPointerId = -1;
let dragStartY = 0;
let dragStartOffset = 0;
let dragLastY = 0;
let dragLastTime = 0;
let dragVelocity = 0;
let dragMoved = false;

const onHandlePointerDown = (e: PointerEvent) => {
    if (!isMobile.value || !isOpen.value || e.button !== 0) return;
    dragging.value = true;
    dragPointerId = e.pointerId;
    dragStartY = e.clientY;
    dragStartOffset = offset.value;
    dragLastY = e.clientY;
    dragLastTime = performance.now();
    dragVelocity = 0;
    dragMoved = false;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
};

const onHandlePointerMove = (e: PointerEvent) => {
    if (!dragging.value || e.pointerId !== dragPointerId) return;
    const now = performance.now();
    const dt = Math.max(1, now - dragLastTime);
    dragVelocity = (e.clientY - dragLastY) / dt;
    dragLastY = e.clientY;
    dragLastTime = now;
    const delta = e.clientY - dragStartY;
    if (Math.abs(delta) > 4) dragMoved = true;
    offset.value = Math.min(closedOffset.value, Math.max(0, dragStartOffset + delta));
    wakeGlassFor(120);
};

const onHandlePointerUp = (e: PointerEvent) => {
    if (!dragging.value || e.pointerId !== dragPointerId) return;
    dragging.value = false;
    dragPointerId = -1;
    const handle = e.currentTarget as HTMLElement | null;
    if (handle?.hasPointerCapture(e.pointerId)) handle.releasePointerCapture(e.pointerId);

    if (e.type === 'pointercancel' || !dragMoved) {
        animateTo(true, 360);
        return;
    }
    if (offset.value > 120 || dragVelocity > 0.6) {
        closeMenu();
    } else {
        animateTo(true, 400);
    }
};

const onMediaChange = () => {
    const next = mobileQuery.matches;
    isMobile.value = next;
    if (next) {
        offset.value = offsetFor(isOpen.value);
    } else {
        dragging.value = false;
        offset.value = 0;
    }
    wakeGlassFor(420);
};

const onWindowResize = () => {
    viewportHeight.value = window.innerHeight;
    if (!isMobile.value || dragging.value) return;
    offset.value = offsetFor(isOpen.value);
    wakeGlassFor(200);
};

let escPushed = false;
watch(isOpen, (open) => {
    if (open) {
        pushEscHandler(closeMenu);
        escPushed = true;
    } else if (escPushed) {
        popEscHandler();
        escPushed = false;
    }
});

onMounted(() => {
    isMobile.value = mobileQuery.matches;
    viewportHeight.value = window.innerHeight;
    if (isMobile.value) {
        offset.value = offsetFor(isOpen.value);
    }
    mobileQuery.addEventListener('change', onMediaChange);
    window.addEventListener('resize', onWindowResize);
});

onBeforeUnmount(() => {
    mobileQuery.removeEventListener('change', onMediaChange);
    window.removeEventListener('resize', onWindowResize);
    stopGlassPump();
    if (escPushed) {
        popEscHandler();
        escPushed = false;
    }
});

defineExpose({
    toggle: toggleMenu,
    isOpen,
});
</script>

<style scoped>
.menu-overlay {
    position: fixed;
    inset: 0;
    z-index: var(--z-menu-overlay, 76);
    background: rgb(10 12 18 / 28%);
}

.menu-fade-enter-active,
.menu-fade-leave-active {
    transition: opacity 0.28s ease;
}

.menu-fade-enter-from,
.menu-fade-leave-to {
    opacity: 0;
}

.menu {
    position: fixed;
    top: calc(var(--menu-top, 0px) + 8px);
    right: 12px;
    bottom: 12px;
    width: min(560px, calc(100vw - 24px));
    overflow: hidden;
    z-index: var(--z-menu, 77);
    display: flex;
    flex-direction: column;
    border-radius: 28px;
    transform: translateX(calc(100% + 24px));
    opacity: 0;
    pointer-events: none;
    transition: transform 0.42s var(--glass-ease-glass), opacity 0.3s ease;
    will-change: transform, opacity;
    isolation: isolate;
    /* 运行库挂载前的回退外观；挂载后由玻璃镜片接管 */
    background: color-mix(in srgb, var(--main-bg) 72%, transparent);
    backdrop-filter: var(--filter-blur);
}

.menu.qg-host {
    background: transparent;
    backdrop-filter: none;
}

.menu.open {
    pointer-events: auto;
    transform: translateX(0);
    opacity: 1;
}

.menu > .content-wrapper {
    width: 100%;
    height: 100%;
    flex: none;
    min-height: 0;
}

.content {
    gap: 1.5rem;
    width: 100%;
    display: flex;
    align-items: center;
    flex-direction: column;
    padding: 1rem;
    box-sizing: border-box;

    .title {
        font-family: "仓耳逍遥行书";
        margin: 1.75rem 0 1.25rem 0;
        font-weight: 900;
        font-size: 2.5rem;
        text-shadow: 0 0 10px var(--main-bg);
        opacity: 0.86;
        animation: fadeInUp 0.5s ease;

        * {
            margin: 0 .5rem;
        }
    }

    hr {
        width: 90%;
        height: 2px;
        border: none;
        background: linear-gradient(to right, transparent, var(--theme-color), transparent);
    }

    .switcher-container {
        width: 100%;
        max-width: 440px;
        display: flex;
        flex-direction: column;
        gap: 1.25rem;
    }

    .footer {
        font-size: small;
        margin: 1.5rem 0 1rem 0;
        color: var(--text-color);
        opacity: 0.7;
    }
}

.sheet-handle {
    flex-shrink: 0;
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    touch-action: none;
    cursor: grab;
    -webkit-tap-highlight-color: transparent;

    &:active {
        cursor: grabbing;
    }
}

.sheet-handle-bar {
    width: 42px;
    height: 5px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--text-color) 28%, transparent);
    box-shadow: inset 0 1px 1px rgb(255 255 255 / 40%);
    transition: transform 0.2s ease, background-color 0.2s ease;
    will-change: transform;
}

.sheet-handle:active .sheet-handle-bar {
    transform: scaleX(1.28);
    background: color-mix(in srgb, var(--text-color) 40%, transparent);
}

@keyframes fadeInUp {
    from {
        opacity: 0;
        transform: translateY(20px) translateZ(0);
    }

    to {
        opacity: 0.86;
        transform: translateY(0) translateZ(0);
    }
}

@media screen and (max-width: 768px) {
    .menu.sheet {
        top: auto;
        left: 0;
        right: 0;
        bottom: 0;
        width: 100%;
        border-radius: 28px 28px 0 0;
        transform: none;
        opacity: 1;
        transition: transform 0.45s var(--glass-ease-glass);
        padding-bottom: env(safe-area-inset-bottom, 0px);
    }

    .menu.sheet > .content-wrapper {
        height: calc(100% - 28px);
    }

    .content {
        padding: 0.75rem;
        gap: 1.25rem;

        .title {
            font-size: 2rem;
            margin: 0.25rem 0 1rem 0;
        }
    }
}

@media (prefers-reduced-motion: reduce) {

    .menu,
    .menu.sheet {
        transition: none;
    }

    .menu-fade-enter-active,
    .menu-fade-leave-active {
        transition: none;
    }

    .content .title {
        animation: none;
    }
}
</style>
