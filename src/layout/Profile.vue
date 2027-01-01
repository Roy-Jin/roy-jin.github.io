<template>
    <div class="profile-section">
        <div class="base" ref="baseRef">
            <Avatar />
            <h4 class="name">{{ env.name }}</h4>
            <div class="subtitle">{{ t('subtitle') }}</div>
        </div>
        <Quote :quote="t('quote')" />
        <SocialLinks />
    </div>
</template>

<script setup lang='ts'>
import { ref } from 'vue';
import { Avatar, Quote, SocialLinks } from '@/components/Profile';
import { useEnv } from '@/stores/env';
import { useI18n } from 'vue-i18n';
import { useGlassSurface } from '@/composables/useGlass';
import { GLASS_FROST } from '@/lib/glass/presets';

const env = useEnv();
const { t } = useI18n();
const baseRef = ref<HTMLDivElement | null>(null);

useGlassSurface(baseRef, GLASS_FROST);
</script>

<style scoped>
.profile-section {
    gap: 1rem;
    display: flex;
    align-items: center;
    flex-direction: column;
}

.base {
    z-index: 2;
    padding: 1.25rem 1.5rem;
    display: flex;
    align-items: center;
    flex-direction: column;
    border-radius: var(--glass-radius-lg, 2rem);
    position: relative;
    color: var(--text-color);
}

.name {
    margin-top: 0.35rem;
    font-size: 2rem;
    text-align: center;
    font-weight: normal;
    font-family: "Playball";
}

.subtitle {
    font-family: "Playball", "仓耳逍遥行书";
}
</style>
