<template>
    <button ref="btnRef" type="button" class="link cursor-target" :style="{ '--link-color': color }"
        :aria-label="name" :target-title="name" @click="emit('select', href)">
        <Icon :icon="icon" :fill="color" width="24px" height="24px" />
    </button>
</template>

<script setup lang='ts'>
import { ref } from 'vue';
import { Icon } from '@/components/Libs';
import { useGlassButton } from '@/composables/useGlass';
import { GLASS_BUTTON } from '@/lib/glass/presets';

const props = defineProps<{
    name: string;
    href: string;
    color: string;
    icon: string;
}>();

const emit = defineEmits<{
    (e: 'select', href: string): void;
}>();

const btnRef = ref<HTMLButtonElement | null>(null);

useGlassButton(btnRef, GLASS_BUTTON);
</script>

<style scoped>
.link {
    height: 52px;
    width: 52px;
    padding: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 0;
    border-radius: 14px;
    background: transparent;
    color: var(--theme-color);
    -webkit-tap-highlight-color: transparent;
    touch-action: manipulation;

    &>svg {
        display: block;
        width: 24px;
        height: 24px;
        flex-shrink: 0;
    }
}

@media (hover: hover) and (pointer: fine) {
    .link:hover {
        color: color-mix(in srgb, var(--link-color) 70%, var(--theme-color));
    }
}
</style>
