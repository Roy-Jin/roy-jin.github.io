<template>
    <div class="switcher">
        <div class="switcher-head">
            <span v-if="icon" class="head-icon">
                <component :is="icon" :size="18" />
            </span>
            <span class="label">{{ label }}</span>
        </div>
        <div ref="tabsRef" class="glass-tabs" role="tablist" :aria-label="label">
            <button v-for="opt in options" :key="opt.value" type="button" role="tab" data-qg-tab class="glass-tab"
                :aria-selected="opt.value === modelValue ? 'true' : 'false'"
                :tabindex="opt.value === modelValue ? 0 : -1">
                <component v-if="opt.icon" :is="opt.icon" :size="16" class="tab-icon" data-qg-icon
                    aria-hidden="true" />
                <span class="tab-text" data-qg-text>{{ opt.label }}</span>
            </button>
        </div>
    </div>
</template>

<script setup lang='ts'>
import { computed, ref, type FunctionalComponent } from 'vue';
import { useGlassTabs } from '@/composables/useGlass';
import { GLASS_TABS } from '@/lib/glass/presets';
import type { GlassOptions } from '@/lib/qyin-glass/types';
import type { SwitcherOption } from './types';

const props = defineProps<{
    icon?: FunctionalComponent;
    label: string;
    modelValue: string;
    options: SwitcherOption[];
}>();

const emit = defineEmits<{
    (e: 'select', value: string): void;
}>();

const tabsRef = ref<HTMLDivElement | null>(null);

const selectedIndex = () => {
    const index = props.options.findIndex((opt) => opt.value === props.modelValue);
    return Math.max(0, index);
};

const tabOptions = computed<GlassOptions>(() => ({
    ...GLASS_TABS,
    accent: 'var(--theme-color)',
    getSelected: selectedIndex,
    onSelect: (index) => {
        const opt = props.options[index];
        if (!opt || opt.value === props.modelValue) return;
        emit('select', opt.value);
    },
}));

useGlassTabs(tabsRef, tabOptions);
</script>

<style scoped>
.switcher {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
}

.switcher-head {
    display: flex;
    align-items: center;
    gap: 0.55rem;
    padding-left: 0.25rem;
}

.head-icon {
    width: 2rem;
    height: 2rem;
    border-radius: 50%;
    display: grid;
    place-items: center;
    color: var(--theme-color);
    background: color-mix(in srgb, var(--theme-color) 16%, transparent);
    box-shadow: inset 0 1px 1px rgb(255 255 255 / 45%);
    flex-shrink: 0;
}

.label {
    font-size: 0.9rem;
    opacity: 0.72;
    font-family: "Playball", "仓耳逍遥行书";
    letter-spacing: 0.02em;
}

.glass-tabs {
    --qg-accent: var(--theme-color);
    position: relative;
    width: 100%;
    height: 56px;
    padding: 6px;
    box-sizing: border-box;
    display: flex;
    align-items: stretch;
    border-radius: 999px;
}

.glass-tab {
    flex: 1;
    min-width: 0;
    height: 100%;
    padding: 0 0.75rem;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--text-color);
    font: inherit;
    font-size: 0.92rem;
    font-weight: 600;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    white-space: nowrap;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
    touch-action: pan-y pinch-zoom;
}

.tab-icon {
    flex-shrink: 0;
    color: var(--theme-color);
}

.tab-text {
    overflow: hidden;
    text-overflow: ellipsis;
}

@media screen and (max-width: 768px) {
    .glass-tabs {
        height: 56px;
    }

    .glass-tab {
        font-size: 0.86rem;
        gap: 0.3rem;
        padding: 0 0.5rem;
    }

    .head-icon {
        width: 1.75rem;
        height: 1.75rem;
    }
}
</style>
