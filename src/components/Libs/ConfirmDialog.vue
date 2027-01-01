<template>
    <Teleport to="body">
        <Transition name="dialog">
            <div v-if="show" class="dialog-overlay" @click.self="onOverlayClick">
                <div ref="panelRef" class="dialog-panel" role="alertdialog" aria-modal="true"
                    :aria-label="title || undefined" tabindex="-1" @click.stop>
                    <div v-if="title || $slots.title" class="dialog__title">
                        <slot name="title">{{ title }}</slot>
                    </div>
                    <div class="dialog__message">
                        <slot>{{ message }}</slot>
                    </div>
                    <div v-if="$slots.actions" class="dialog__footer">
                        <slot name="actions"></slot>
                    </div>
                    <div v-else class="dialog__footer">
                        <GlassActionButton v-if="showCancelButton" variant="cancel"
                            :color="cancelButtonColor" @click="onCancel">
                            {{ cancelButtonText || t('tips.cancel') }}
                        </GlassActionButton>
                        <GlassActionButton variant="confirm" :color="confirmButtonColor" @click="onConfirm">
                            {{ confirmButtonText || t('tips.confirm') }}
                        </GlassActionButton>
                    </div>
                </div>
            </div>
        </Transition>
    </Teleport>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { GlassActionButton } from '@/components/Libs';
import { useGlassSurface } from '@/composables/useGlass';
import { useModalBehavior } from '@/composables/useModal';
import { GLASS_CRYSTAL_PANEL } from '@/lib/glass/presets';

const { t } = useI18n();

const props = withDefaults(defineProps<{
    show?: boolean;
    title?: string;
    message?: string;
    confirmButtonText?: string;
    cancelButtonText?: string;
    confirmButtonColor?: string;
    cancelButtonColor?: string;
    closeOnClickOverlay?: boolean;
    showCancelButton?: boolean;
}>(), {
    show: false,
    title: '',
    message: '',
    confirmButtonText: '',
    cancelButtonText: '',
    confirmButtonColor: 'var(--theme-color)',
    cancelButtonColor: '',
    closeOnClickOverlay: false,
    showCancelButton: true,
});

const emit = defineEmits<{
    'update:show': [value: boolean];
    'confirm': [];
    'cancel': [];
}>();

const panelRef = ref<HTMLDivElement | null>(null);
let closing = false;

useGlassSurface(panelRef, GLASS_CRYSTAL_PANEL);

watch(() => props.show, () => {
    closing = false;
});

const showDialog = () => {
    closing = false;
    emit('update:show', true);
};

const hideDialog = () => {
    emit('update:show', false);
};

const onConfirm = () => {
    if (closing) return;
    closing = true;
    emit('confirm');
    hideDialog();
};

const onCancel = () => {
    if (closing) return;
    closing = true;
    emit('cancel');
    hideDialog();
};

const onOverlayClick = () => {
    if (closing) return;
    if (props.closeOnClickOverlay) onCancel();
};

useModalBehavior(() => props.show, panelRef, onCancel, {
    closeOnEsc: true,
    lockScroll: true,
});

defineExpose({
    showDialog,
    hideDialog,
});
</script>

<style scoped>
.dialog-overlay {
    position: fixed;
    inset: 0;
    z-index: var(--z-dialog, 3000);
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgb(10 12 18 / 38%);
}

.dialog-panel {
    width: min(22rem, calc(100vw - 2rem));
    max-height: 85dvh;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    border-radius: 24px;
    color: var(--text-color);
    outline: none;
    transition: transform 0.28s var(--glass-ease-glass), opacity 0.22s ease;
    will-change: transform, opacity;
    /* 运行库挂载前的回退外观 */
    background: color-mix(in srgb, var(--main-bg) 76%, transparent);
    backdrop-filter: var(--filter-blur);
}

.dialog-panel.qg-host {
    background: transparent;
    backdrop-filter: none;
}

.dialog-panel:focus {
    outline: none;
}

.dialog__title {
    padding: 24px 20px 8px;
    font-size: 1.1rem;
    font-weight: 600;
    text-align: center;
    color: var(--text-color);
}

.dialog__message {
    padding: 8px 20px 20px;
    font-size: 0.9rem;
    text-align: center;
    color: var(--text-color);
    white-space: pre-wrap;
    word-break: break-all;
    line-height: 1.5;
}

.dialog__footer {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 0.65rem;
    padding: 0 1.25rem 1.25rem;
}

.dialog-enter-active,
.dialog-leave-active {
    transition: opacity 0.25s ease;
}

.dialog-leave-active {
    pointer-events: none;
}

.dialog-enter-from,
.dialog-leave-to {
    opacity: 0;
}

.dialog-enter-from .dialog-panel,
.dialog-leave-to .dialog-panel {
    transform: scale(0.94) translateY(10px);
    opacity: 0;
}

@media screen and (max-width: 768px) {
    .dialog-overlay {
        align-items: flex-end;
    }

    .dialog-panel {
        width: 100%;
        max-width: none;
        border-radius: 24px 24px 0 0;
        padding-bottom: env(safe-area-inset-bottom, 0px);
    }

    .dialog-enter-from .dialog-panel,
    .dialog-leave-to .dialog-panel {
        transform: translateY(100%);
    }
}

@media (prefers-reduced-motion: reduce) {

    .dialog-overlay,
    .dialog-panel {
        transition: none;
    }
}
</style>
