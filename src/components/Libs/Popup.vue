<template>
    <Teleport to="body">
        <Transition name="popup">
            <div v-if="show" class="popup-root">
                <div class="popup-overlay" @click="onOverlayClick" />
                <div ref="panelRef" class="popup-panel" :data-position="resolvedPosition" :style="panelStyle"
                    role="dialog" aria-modal="true" :aria-label="ariaLabel || undefined" tabindex="-1"
                    @click.stop>
                    <div v-if="resolvedPosition === 'bottom'" class="popup-handle" aria-hidden="true"
                        @pointerdown="onHandlePointerDown" @pointermove="onHandlePointerMove"
                        @pointerup="onHandlePointerUp" @pointercancel="onHandlePointerUp">
                        <span class="popup-handle-bar"></span>
                    </div>
                    <GlassIconButton v-if="closeable" class="popup-close" :label="t('tips.close')"
                        :title="t('tips.close')" size="sm" @click="close">
                        <XIcon :size="18" />
                    </GlassIconButton>
                    <div class="popup-slot">
                        <slot />
                    </div>
                </div>
            </div>
        </Transition>
    </Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { XIcon } from '@lucide/vue';
import { GlassIconButton } from '@/components/Libs';
import { useGlassSurface } from '@/composables/useGlass';
import { useModalBehavior } from '@/composables/useModal';
import { GLASS_CRYSTAL_PANEL } from '@/lib/glass/presets';

const { t } = useI18n();

const props = withDefaults(defineProps<{
    show?: boolean;
    position?: 'bottom' | 'top' | 'center' | 'auto';
    round?: boolean;
    closeable?: boolean;
    lockScroll?: boolean;
    closeOnClickOverlay?: boolean;
    ariaLabel?: string;
}>(), {
    show: false,
    position: 'auto',
    round: true,
    closeable: false,
    lockScroll: true,
    closeOnClickOverlay: true,
    ariaLabel: '',
});

const emit = defineEmits<{
    'update:show': [value: boolean];
    'close': [];
}>();

const panelRef = ref<HTMLDivElement | null>(null);
const mobileQuery = window.matchMedia('(max-width: 768px)');
const isMobile = ref(mobileQuery.matches);

const resolvedPosition = computed(() => {
    if (props.position === 'auto') return isMobile.value ? 'bottom' : 'center';
    return props.position;
});

const onMediaChange = () => {
    isMobile.value = mobileQuery.matches;
};

const panelGlass = useGlassSurface(panelRef, GLASS_CRYSTAL_PANEL);

const close = () => {
    emit('update:show', false);
    emit('close');
};

const onOverlayClick = () => {
    if (props.closeOnClickOverlay) close();
};

useModalBehavior(() => props.show, panelRef, close, {
    lockScroll: props.lockScroll,
    initialFocus: (root) => root.querySelector<HTMLElement>('.popup-close') ?? root,
});

// 移动端底部抽屉下滑关闭
const dragY = ref(0);
const dragging = ref(false);
let dragPointerId = -1;
let dragStartY = 0;
let dragLastY = 0;
let dragLastTime = 0;
let dragVelocity = 0;
let dragMoved = false;
let refreshFrame = 0;

const panelStyle = computed<Record<string, string> | undefined>(() => {
    if (dragY.value <= 0) return undefined;
    return {
        transform: `translateY(${dragY.value}px)`,
        ...(dragging.value ? { transition: 'none' } : {}),
    };
});

const refreshPanel = () => {
    if (refreshFrame) return;
    refreshFrame = requestAnimationFrame(() => {
        refreshFrame = 0;
        panelGlass.handle?.refresh();
    });
};

const onHandlePointerDown = (e: PointerEvent) => {
    if (resolvedPosition.value !== 'bottom' || e.button !== 0) return;
    dragging.value = true;
    dragPointerId = e.pointerId;
    dragStartY = e.clientY;
    dragLastY = e.clientY;
    dragLastTime = performance.now();
    dragVelocity = 0;
    dragMoved = false;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
};

const onHandlePointerMove = (e: PointerEvent) => {
    if (!dragging.value || e.pointerId !== dragPointerId) return;
    const now = performance.now();
    dragVelocity = (e.clientY - dragLastY) / Math.max(1, now - dragLastTime);
    dragLastY = e.clientY;
    dragLastTime = now;
    const delta = e.clientY - dragStartY;
    if (delta > 4) dragMoved = true;
    dragY.value = Math.max(0, delta);
    refreshPanel();
};

const onHandlePointerUp = (e: PointerEvent) => {
    if (!dragging.value || e.pointerId !== dragPointerId) return;
    dragging.value = false;
    dragPointerId = -1;
    const handle = e.currentTarget as HTMLElement | null;
    if (handle?.hasPointerCapture(e.pointerId)) handle.releasePointerCapture(e.pointerId);
    const shouldClose = e.type !== 'pointercancel' && dragMoved && (dragY.value > 120 || dragVelocity > 0.6);
    dragY.value = 0;
    if (shouldClose) close();
    else refreshPanel();
};

onMounted(() => {
    mobileQuery.addEventListener('change', onMediaChange);
});

onBeforeUnmount(() => {
    mobileQuery.removeEventListener('change', onMediaChange);
    if (refreshFrame) cancelAnimationFrame(refreshFrame);
});
</script>

<style scoped>
.popup-root {
    position: fixed;
    inset: 0;
    z-index: var(--z-popup, 2000);
    display: flex;
    align-items: center;
    justify-content: center;
}

.popup-overlay {
    position: absolute;
    inset: 0;
    background: rgb(10 12 18 / 38%);
}

.popup-panel {
    position: relative;
    z-index: 1;
    width: min(72rem, calc(100vw - 4rem));
    height: min(86dvh, 900px);
    display: flex;
    flex-direction: column;
    border-radius: 28px;
    overflow: hidden;
    color: var(--text-color);
    outline: none;
    transition: transform 0.35s var(--glass-ease-glass), opacity 0.3s ease;
    will-change: transform, opacity;
    /* 运行库挂载前的回退外观 */
    background: color-mix(in srgb, var(--main-bg) 76%, transparent);
    backdrop-filter: var(--filter-blur);
}

.popup-panel.qg-host {
    background: transparent;
    backdrop-filter: none;
}

.popup-panel:focus {
    outline: none;
}

.popup-panel[data-position="bottom"] {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    width: 100%;
    max-width: none;
    height: 92dvh;
    border-radius: 28px 28px 0 0;
    padding-bottom: env(safe-area-inset-bottom, 0px);
}

.popup-panel[data-position="top"] {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    width: 100%;
    max-width: none;
    height: min(86dvh, 900px);
    border-radius: 0 0 28px 28px;
}

.popup-handle {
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

.popup-handle-bar {
    width: 42px;
    height: 5px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--text-color) 28%, transparent);
    box-shadow: inset 0 1px 1px rgb(255 255 255 / 40%);
    transition: transform 0.2s ease, background-color 0.2s ease;
    will-change: transform;
}

.popup-handle:active .popup-handle-bar {
    transform: scaleX(1.28);
    background: color-mix(in srgb, var(--text-color) 40%, transparent);
}

.popup-close {
    position: absolute;
    top: 10px;
    right: 10px;
    z-index: 3;
}

.popup-slot {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
}

.popup-enter-active,
.popup-leave-active {
    transition: opacity 0.28s ease;
}

.popup-leave-active {
    pointer-events: none;
}

.popup-enter-from,
.popup-leave-to {
    opacity: 0;
}

.popup-enter-from .popup-panel[data-position="center"],
.popup-leave-to .popup-panel[data-position="center"] {
    transform: scale(0.94) translateY(12px);
    opacity: 0;
}

.popup-enter-from .popup-panel[data-position="bottom"],
.popup-leave-to .popup-panel[data-position="bottom"] {
    transform: translateY(100%);
}

.popup-enter-from .popup-panel[data-position="top"],
.popup-leave-to .popup-panel[data-position="top"] {
    transform: translateY(-100%);
}

@media (prefers-reduced-motion: reduce) {

    .popup-root,
    .popup-panel {
        transition: none;
    }
}
</style>
