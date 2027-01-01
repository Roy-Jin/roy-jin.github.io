<template>
    <div ref="cardRef" v-bind="$attrs" @click="handleClick" class="project cursor-target" role="button" tabindex="0"
        :data-active="isAnimating ? 'true' : 'false'" :aria-label="repo.name"
        :style="{ '--repo-color': repo.color ?? 'var(--theme-color)' }" @keydown.enter.prevent="activate"
        @keydown.space.prevent="activate">
        <div class="project-content">
            <div class="project-header">
                <span class="project-name" :style="{ display: 'flex', alignItems: 'center', gap: '0.5rem' }">
                    <BookMarked :style="{ color: 'var(--theme-color)' }" />
                    {{ repo.name }}
                </span>
            </div>
            <div v-if="displayDescription" class="project-description">
                <TextEllipsis expand-active> {{ displayDescription }}</TextEllipsis>
            </div>
            <div v-if="repo.homepage" class="project-homepage">
                <LinkIcon :size="14" />
                <span class="homepage-link cursor-target" role="link" tabindex="0" :target-title="repo.homepage"
                    @click.stop="handleHomepageClick" @keydown.enter.prevent.stop="handleHomepageClick"
                    @keydown.space.prevent.stop="handleHomepageClick">
                    <TextEllipsis :maxLines="1" :text="repo.homepage" />
                </span>
            </div>
            <div class="project-footer">
                <div class="project-stats">
                    <span v-if="repo.language" class="stat-item">
                        <Code :size="14" />
                        {{ repo.language }}
                    </span>
                    <span v-if="repo.stargazers_count !== undefined" class="stat-item">
                        <Star :size="14" />
                        {{ repo.stargazers_count }}
                    </span>
                    <span v-if="repo.forks_count !== undefined" class="stat-item">
                        <GitFork :size="14" />
                        {{ repo.forks_count }}
                    </span>
                    <span v-if="repo.watchers_count !== undefined" class="stat-item">
                        <Eye :size="14" />
                        {{ repo.watchers_count }}
                    </span>
                </div>
                <div v-if="repo.pushed_at" class="project-updated">
                    <Clock :size="14" />
                    <span>{{ formatDate(repo.pushed_at, t) }}</span>
                </div>
            </div>
        </div>
    </div>
    <ConfirmDialog v-model:show="dialogShow" @confirm="onDialogConfirm" close-on-click-overlay
        @update:show="isQrShow = false">
        <template #title>{{ dialogTitle }}</template>
        {{ t('tips.openLink.message') }}
        <div v-if="isQrShow">
            <QR :value="pendingUrl" @dblclick="isQrShow = false" :target-title="t('tips.qr.dbcHide')" />
            <div class="w-full h-8 flex items-center justify-center">
                <button type="button" class="icon-action-btn cursor-target" :aria-label="t('tips.qr.hide')"
                    :target-title="t('tips.qr.hide')" @click="isQrShow = false">
                    <XIcon :size="18" stroke-width="3" />
                </button>
            </div>
        </div>
        <div v-else class="flex items-center justify-center gap-2 mt-5">
            <TextEllipsis :max-lines="1" :text="pendingUrl" />
            <button type="button" class="icon-action-btn cursor-target" :aria-label="t('tips.qr.show')"
                :target-title="t('tips.qr.show')" @click="isQrShow = true">
                <QrCodeIcon :size="18" />
            </button>
        </div>
    </ConfirmDialog>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Star, Code, GitFork, Eye, Clock, BookMarked, LinkIcon } from '@lucide/vue';
import { TextEllipsis, ConfirmDialog, QR } from '@/components/Libs';
import type { RepoProps } from '@/components/Projects';
import { formatDate } from '@/utils';
import { QrCodeIcon, XIcon } from '@lucide/vue';
import { useGlassSurface } from '@/composables/useGlass';
import { GLASS_FROST } from '@/lib/glass/presets';

const { t, locale } = useI18n();
const isQrShow = ref(false);

const props = defineProps<{
    repo: RepoProps;
    /** 列表项使用最低一档玻璃（分层光影，不启用 WebGL 折射），降低多卡片场景开销 */
    lowQuality?: boolean;
}>();

const cardRef = ref<HTMLDivElement | null>(null);

useGlassSurface(
    cardRef,
    {
        ...GLASS_FROST,
        interactive: true,
        ...(props.lowQuality ? { quality: 'light' as const } : {}),
    },
    { lazy: true, rootMargin: '200px 0px' },
);

const displayDescription = computed(() => {
    if (locale.value === 'zh' && props.repo.description_zh) {
        return props.repo.description_zh;
    }
    return props.repo.description;
});

const isAnimating = ref(false);
const dialogShow = ref(false);
const dialogTitle = ref('');
const pendingUrl = ref('');

const openDialog = (url: string) => {
    pendingUrl.value = url;
    dialogTitle.value = t('tips.openLink.title');
    dialogShow.value = true;
};

const onDialogConfirm = () => {
    window.open(pendingUrl.value, '_blank');
};

const handleClick = () => {
    isAnimating.value = true;
    setTimeout(() => {
        isAnimating.value = false;
    }, 400);
    if (props.repo.html_url) {
        openDialog(props.repo.html_url);
    }
};

const activate = (event: KeyboardEvent) => {
    if (event.target !== event.currentTarget) return;
    (event.currentTarget as HTMLElement).click();
};

const handleHomepageClick = () => {
    if (props.repo.homepage) {
        openDialog(props.repo.homepage);
    }
};
</script>

<style scoped>
.project {
    width: 100%;
    height: 100%;
    padding: 1.1rem 1.25rem;
    display: flex;
    border-radius: var(--glass-radius-md, 16px);
    text-decoration: none;
    color: var(--text-color);
    font-family: "Electrolize", sans-serif;
    border-left: 4px solid var(--repo-color, var(--theme-color));
    position: relative;
    overflow: hidden;
    will-change: transform;
    outline: none;
}

/* 懒加载玻璃尚未创建的瞬间，用轻量半透明底兜底，避免卡片闪空 */
.project:not(.qg-host) {
    background: color-mix(in srgb, var(--main-bg) 62%, transparent);
}

.project.qg-host {
    background: transparent;
}

.project:focus-visible {
    outline: 2px solid var(--theme-color);
    outline-offset: 4px;
}

.project-content {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    justify-content: space-between;
    position: relative;
    z-index: 1;
}

.project-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.project-name {
    font-size: 1.5rem;
    font-weight: 600;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    transition: transform 0.3s ease;
    will-change: transform;
}

@media (hover: hover) and (pointer: fine) {
    .project:hover .project-name {
        transform: translateX(4px);
    }
}

.project-description {
    font-size: 0.9rem;
}

.project-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
    flex-wrap: wrap;
}

.project-stats {
    display: flex;
    gap: 1rem;
    align-items: center;
    font-size: 0.85rem;
    opacity: 0.75;
}

.stat-item {
    display: flex;
    align-items: center;
    gap: 0.35rem;
}

@media (max-width: 480px) {

    .stat-item:nth-child(3),
    .stat-item:nth-child(4) {
        display: none;
    }
}

.project-updated {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    font-size: 0.8rem;
    opacity: 0.65;
}

.project-homepage {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    color: var(--theme-color);
}

.homepage-link {
    min-width: 0;
    display: inline-flex;
    align-items: center;
    cursor: pointer;
    border-radius: 4px;

    &:hover {
        text-decoration: underline;
    }

    &:focus-visible {
        outline: 2px solid var(--theme-color);
        outline-offset: 2px;
    }
}

.project[data-active="true"] .project-content {
    animation: pulse 0.4s ease;
}

@keyframes pulse {

    0%,
    100% {
        transform: scale(1) translateZ(0);
    }

    50% {
        transform: scale(1.02) translateZ(0);
    }
}
</style>
