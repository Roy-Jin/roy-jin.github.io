<template>
    <button ref="btnRef" type="button" class="glass-action-button" :data-variant="variant"
        :style="color ? { color } : undefined" @click="emit('click', $event)">
        <span data-qg-glyph><slot /></span>
    </button>
</template>

<script setup lang='ts'>
import { ref } from 'vue';
import { useGlassButton } from '@/composables/useGlass';
import { GLASS_BUTTON } from '@/lib/glass/presets';

withDefaults(defineProps<{
    variant?: 'confirm' | 'cancel';
    color?: string;
}>(), {
    variant: 'confirm',
});

const emit = defineEmits<{
    (e: 'click', event: MouseEvent): void;
}>();

const btnRef = ref<HTMLButtonElement | null>(null);

useGlassButton(btnRef, GLASS_BUTTON);
</script>

<style scoped>
.glass-action-button {
    --qg-accent: var(--theme-color);
    min-width: 6.5rem;
    padding: 0.65rem 1.25rem;
    border: 0;
    border-radius: 999px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    color: var(--text-color);
    font: inherit;
    font-size: 0.95rem;
    font-weight: 600;
    -webkit-tap-highlight-color: transparent;
    touch-action: manipulation;

    & [data-qg-glyph] {
        display: inline-block;
    }
}

.glass-action-button[data-variant="confirm"] {
    color: var(--theme-color);
}
</style>
