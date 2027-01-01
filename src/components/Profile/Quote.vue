<template>
    <div class="quote" ref="quoteRef">
        <Icon icon="quoteLeft" fill="var(--theme-color)" width="1.5rem" height="1.5rem" />
        <p class="quote-text">{{ quote }}</p>
    </div>
</template>

<script setup lang='ts'>
import { ref } from 'vue';
import { Icon } from '@/components/Libs';
import { useGlassSurface } from '@/composables/useGlass';
import { GLASS_FROST } from '@/lib/glass/presets';

const props = defineProps<{
    quote: string;
}>();

const quoteRef = ref<HTMLDivElement | null>(null);

useGlassSurface(quoteRef, GLASS_FROST);
</script>

<style scoped>
.quote {
    width: 95%;
    padding: 0.6rem 0.75rem;
    display: flex;
    align-items: center;
    gap: 0.35rem;
    max-width: 500px;
    border-radius: var(--glass-radius-sm, 10px);
    flex-direction: row;
    font-family: "仓耳逍遥行书", "Playball";
    position: relative;
    color: var(--text-color);
}

.quote-text {
    flex: 1;
    text-align: center;
    font-size: 1.2rem;
    font-weight: bold;
}
</style>
