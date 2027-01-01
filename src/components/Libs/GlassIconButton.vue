<template>
    <button ref="btnRef" type="button" class="glass-icon-button" :data-size="size"
        :data-active="active ? 'true' : 'false'" :aria-label="label" :target-title="title ?? label"
        @click="emit('click', $event)">
        <slot />
    </button>
</template>

<script setup lang='ts'>
import { ref } from 'vue';
import { useGlassButton } from '@/composables/useGlass';
import { GLASS_BUTTON } from '@/lib/glass/presets';

withDefaults(defineProps<{
    label: string;
    title?: string;
    size?: 'sm' | 'md' | 'lg';
    active?: boolean;
}>(), {
    size: 'md',
    active: false,
});

const emit = defineEmits<{
    (e: 'click', event: MouseEvent): void;
}>();

const btnRef = ref<HTMLButtonElement | null>(null);

useGlassButton(btnRef, GLASS_BUTTON);
</script>

<style scoped>
.glass-icon-button {
    width: 42px;
    height: 42px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    display: grid;
    place-items: center;
    flex-shrink: 0;
    background: transparent;
    color: var(--text-color);
    font: inherit;
    -webkit-tap-highlight-color: transparent;
    touch-action: manipulation;

    &>svg {
        display: block;
        flex-shrink: 0;
    }
}

.glass-icon-button[data-size="sm"] {
    width: 32px;
    height: 32px;
}

.glass-icon-button[data-size="lg"] {
    width: 56px;
    height: 56px;
}
</style>
