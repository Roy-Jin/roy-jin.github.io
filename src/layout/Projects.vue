<template>
    <div class="projects">
        <Repo v-if="filteredRepos[0]" :repo="filteredRepos[0]" />
        <button ref="showMoreRef" type="button" class="show-more-btn cursor-target" @click="repoAllRef?.showPopup">
            <FolderGit2 :size="18" />
            <span data-qg-glyph>{{ t('projects.showMore') }}</span>
        </button>
    </div>
    <RepoAll ref="repoAllRef" :repos="filteredRepos" />
</template>

<script setup lang='ts'>
import { computed, ref } from 'vue';
import { useGlobal } from '@/stores/global';
import { useEnv } from '@/stores/env';
import { filterRepos } from '@/utils';
import { Repo, RepoAll } from '@/components/Projects';
import { useI18n } from 'vue-i18n';
import { FolderGit2 } from '@lucide/vue';
import { useGlassButton } from '@/composables/useGlass';
import { GLASS_BUTTON } from '@/lib/glass/presets';

const { t } = useI18n();
const global = useGlobal();
const env = useEnv();

const repoAllRef = ref<typeof RepoAll | null>(null);
const showMoreRef = ref<HTMLButtonElement | null>(null);

useGlassButton(showMoreRef, GLASS_BUTTON);

const filteredRepos = computed(() => {
    return filterRepos(global.gh_repos, env.gh_repos.excludePatterns);
});
</script>

<style scoped>
.projects {
    gap: .5rem;
    width: 100%;
    display: flex;
    flex-direction: column;
    align-items: center;
}

.show-more-btn {
    width: 100%;
    padding: 0.8rem 1rem;
    margin-top: 0.5rem;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    border: none;
    border-radius: var(--glass-radius-lg, 2rem);
    background: transparent;
    color: var(--text-color);
    font: inherit;
    font-weight: 600;
    -webkit-tap-highlight-color: transparent;
    touch-action: manipulation;

    &>svg {
        color: var(--theme-color);
        flex-shrink: 0;
    }
}
</style>
