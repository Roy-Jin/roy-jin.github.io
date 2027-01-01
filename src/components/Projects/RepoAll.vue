<template>
    <Popup v-model:show="show" round closeable :aria-label="t('projects.title')">
        <div class="popup-content">
            <h2 class="popup-title">{{ t('projects.title') }}</h2>
            <label ref="searchRef" class="search-wrapper cursor-target">
                <Search class="search-icon" :size="20" aria-hidden="true" />
                <input v-model="searchQuery" type="text" :placeholder="t('projects.searchPlaceholder')"
                    :aria-label="t('projects.searchPlaceholder')" class="search-input" />
                <button v-if="searchQuery" type="button" class="clear-btn" :aria-label="t('projects.clearSearch')"
                    @click.prevent="clearSearch">
                    <X class="clear-icon" :size="18" aria-hidden="true" />
                </button>
            </label>
            <Scrollable :options="{ scrollbar: true }">
                <div class="repos-grid">
                    <AnimatePresence mode="popLayout">
                        <Motion v-for="repo in filteredRepos" :key="repo.html_url"
                            :initial="{ opacity: 0, scale: 0.8, y: '100%' }"
                            :animate="{ opacity: 1, scale: 1, y: '0%' }" :exit="{ opacity: 0, scale: 0, y: '100%' }"
                            :transition="{ type: 'spring', visualDuration: 0.3, bounce: 0.2 }" layout>
                            <Repo :repo="repo" class="repo-item" low-quality />
                        </Motion>
                    </AnimatePresence>
                    <div v-if="filteredRepos.length === 0" class="no-results">
                        {{ t('projects.noResults') }}
                    </div>
                </div>
            </Scrollable>
        </div>
    </Popup>
</template>

<script setup lang='ts'>
import { ref, watch, computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { Popup, Scrollable } from '@/components/Libs';
import { Search, X } from '@lucide/vue';
import { Motion, AnimatePresence } from 'motion-v';
import { Repo, type RepoProps } from '@/components/Projects';
import { useDebouncedRef } from '@/utils';
import { useGlassSurface } from '@/composables/useGlass';
import { GLASS_FROST } from '@/lib/glass/presets';

const props = defineProps<{
    repos: RepoProps[];
}>();

const { t } = useI18n();
const show = ref(false);
const searchQuery = ref('');
const searchRef = ref<HTMLLabelElement | null>(null);

useGlassSurface(searchRef, { ...GLASS_FROST, material: 0.5 });

const { debounced: debouncedQuery, cancel: cancelDebounce } = useDebouncedRef(searchQuery, 300);

const filteredRepos = computed(() => {
    if (!debouncedQuery.value.trim()) {
        return props.repos;
    }
    const query = debouncedQuery.value.toLowerCase().trim();
    return props.repos.filter(repo =>
        repo.name.toLowerCase().includes(query) ||
        (repo.description && repo.description.toLowerCase().includes(query)) ||
        (repo.description_zh && repo.description_zh.toLowerCase().includes(query)) ||
        (repo.language && repo.language.toLowerCase().includes(query))
    );
});

const clearSearch = () => {
    cancelDebounce();
    searchQuery.value = '';
};

watch(() => show.value, (newVal) => {
    if (newVal) clearSearch();
});

const showPopup = () => {
    show.value = true;
};

const hidePopup = () => {
    show.value = false;
};

defineExpose({
    showPopup,
    hidePopup,
});
</script>

<style scoped>
.popup-content {
    padding: 1rem;
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: 1rem;
    width: 100%;
    max-width: 68rem;
    margin: 0 auto;
}

.popup-title {
    font-size: 1.75rem;
    font-weight: 700;
    text-align: center;
    color: var(--text-color);
}

.search-wrapper {
    --qg-accent: var(--theme-color);
    position: relative;
    width: 100%;
    padding: .5rem .85rem;
    font-size: large;
    border-radius: var(--border-radius);
    color: var(--text-color);
    display: flex;
    align-items: center;
    gap: 0.75rem;
}

.search-input {
    flex: 1;
    min-width: 0;
    border: none;
    outline: none;
    background: transparent;
    color: var(--text-color);
    font: inherit;

    &::placeholder {
        color: color-mix(in srgb, var(--text-color) 60%, transparent);
        opacity: 1;
    }
}

.search-icon {
    flex-shrink: 0;
    width: 20px;
    height: 20px;
    color: var(--theme-color);
}

.clear-btn {
    flex-shrink: 0;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: transparent;
    color: var(--text-color);
    opacity: 0.72;
    transition: background-color 0.2s ease, opacity 0.2s ease;

    &:hover {
        background: color-mix(in srgb, var(--text-color) 12%, transparent);
        opacity: 1;
    }

    &:focus-visible {
        outline: 2px solid var(--theme-color);
        outline-offset: 2px;
    }
}

.clear-icon {
    flex-shrink: 0;
    width: 18px;
    height: 18px;
}

.repos-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem;
}

.repos-grid>* {
    flex: 1 1 100%;
    min-width: 0;
}

.repo-item {
    height: 100%;
    will-change: transform, opacity;
}

.no-results {
    text-align: center;
    padding: 3rem 1rem;
}

@media (min-width: 640px) {
    .popup-content {
        padding: 1.5rem;
    }

    .repos-grid {
        gap: 1.25rem;
    }

    .repos-grid>* {
        flex: 1 1 calc(50% - 1.25rem);
    }
}
</style>
