<template>
    <header class="header" ref="headerRef" v-if="isShow">
        <div class="header-bar" ref="barRef">
            <div class="left">
                <img :src="envInfo.logo" alt="logo">
                <h2>{{ envInfo.title[0] }}<span class="subtitle">{{ envInfo.title[1] }}</span></h2>
            </div>
            <div class="right">
                <AnimatePresence>
                    <motion.div :initial="{ x: '50%', scale: 0 }" :animate="{ x: '0%', scale: 1 }"
                        :transition="{ type: 'spring', duration: 0.3, bounce: 0.2 }" :exit="{ x: '50%', scale: 0 }"
                        class="musicInfo" v-if="global.music.isPlaying && !menuRef?.isOpen">
                        <div :style="{ color: playColor }">
                            {{ global.music.name }}
                        </div>
                        <div>{{ global.music.curLrc }}</div>
                    </motion.div>
                </AnimatePresence>
                <div class="menu-btn">
                    <button v-if="global.music.audio" ref="playBtnRef" type="button"
                        class="glass-icon-btn cursor-target play-btn"
                        :data-playing="global.music.isPlaying ? 'true' : 'false'"
                        :style="{ color: playColor }"
                        :aria-label="global.music.isPlaying ? t('music.pause') : t('music.play')"
                        :target-title="t('music.title') + ': ' + global.music.name" @click="tooglePlayPause">
                        <Disc3Icon :size="22" stroke-width="2.2" />
                    </button>
                    <button ref="menuBtnRef" type="button" class="glass-icon-btn cursor-target menu-toggle"
                        :aria-label="menuRef?.isOpen ? t('tips.close') : t('menu.title')"
                        :aria-expanded="menuRef?.isOpen ? 'true' : 'false'" :target-title="t('menu.title')"
                        @click="toggleMenu">
                        <component :is="menuRef?.isOpen ? XIcon : MenuIcon" stroke-width="2.5" :size="24"
                            color="var(--theme-color)" />
                    </button>
                </div>
            </div>
        </div>
    </header>
    <Menu ref="menuRef" :top="height" />
</template>

<script setup lang='ts'>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue';
import { useEnv } from '@/stores/env';
import { useGlobal } from '@/stores/global';
import { MenuIcon, XIcon, Disc3Icon } from '@lucide/vue';
import { useI18n } from 'vue-i18n';
import Menu from '@/layout/Menu.vue';
import { motion, AnimatePresence } from 'motion-v';
import { useGlassSurface, useGlassButton } from '@/composables/useGlass';
import { GLASS_CRYSTAL, GLASS_BUTTON } from '@/lib/glass/presets';

const env = useEnv();
const global = useGlobal();
const headerRef = ref<HTMLDivElement | null>(null);
const barRef = ref<HTMLDivElement | null>(null);
const playBtnRef = ref<HTMLButtonElement | null>(null);
const menuBtnRef = ref<HTMLButtonElement | null>(null);
const menuRef = ref<any | null>(null);
const height = ref(0);
const isShow = ref(true);
let resizeObserver: ResizeObserver | null = null;
const { t } = useI18n();

useGlassSurface(barRef, GLASS_CRYSTAL);
useGlassButton(playBtnRef, GLASS_BUTTON);
useGlassButton(menuBtnRef, GLASS_BUTTON);

const playColor = computed(() => {
    return global.music.themeColor
        ? `color-mix(in srgb, ${global.music.themeColor}, var(--text-color) 60%)`
        : 'var(--text-color)';
});

const toggleMenu = () => {
    menuRef.value?.toggle()
}
const tooglePlayPause = () => {
    if (global.music.audio) {
        if (!global.music.isPlaying) {
            void global.music.audio.play().catch(() => undefined);
        } else {
            global.music.audio.pause();
        }
    }
}

const updateHeight = () => {
    if (headerRef.value) {
        height.value = headerRef.value.offsetHeight
    }
}

const envInfo = computed(() => {
    const title = env.title;
    return {
        logo: env.avatar[1],
        title: [title[0] + '|', title[1]]
    };
})

onUnmounted(() => {
    resizeObserver?.disconnect()
})

onMounted(async () => {
    await nextTick()
    updateHeight()

    if (headerRef.value) {
        resizeObserver = new ResizeObserver(() => {
            updateHeight()
        })
        resizeObserver.observe(headerRef.value)
    }
    global.music.isPlaying = false;
})

defineExpose({
    height,
    show: () => {
        isShow.value = true;
    },
    hide: () => {
        isShow.value = false;
    }
})
</script>

<style scoped>
.header {
    width: 100%;
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    display: flex;
    padding: 0.75rem 4%;
    align-items: center;
    justify-content: space-between;
    z-index: var(--z-header, 88);
    pointer-events: none;
}

.header-bar {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.45rem 1.25rem;
    border-radius: var(--glass-radius-lg, 2rem);
    position: relative;
    pointer-events: auto;
    /* 运行库挂载前的回退外观；挂载后由玻璃镜片接管 */
    background: var(--theme-color-light);
    backdrop-filter: var(--filter-blur);
    isolation: isolate;
}

.header-bar.qg-host {
    background: transparent;
    backdrop-filter: none;
}

.left {
    min-width: 0;
    display: flex;
    align-items: end;
    font-size: x-large;
    flex-direction: row;
    white-space: nowrap;
    font-family: "Playball";
}

.left>img {
    width: 3.25rem;
    height: 3.25rem;
    margin-right: 0.5rem;
    flex-shrink: 0;
}

.subtitle {
    font-size: 60%;
    opacity: 0.6;
}

.right {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: flex-end;
}

.musicInfo {
    max-width: 10rem;
    overflow: hidden;
    margin-right: 0.5rem;
    font-size: small;
    will-change: transform, opacity;

    &>div {
        font-weight: bolder;
        text-align: end;
        text-overflow: ellipsis;
        white-space: nowrap;
        overflow: hidden;
    }

    &>div:last-child {
        font-weight: 100;
        font-size: .5rem;
        opacity: .6;
    }

}

.menu-btn {
    gap: 0.5rem;
    display: flex;
    flex-direction: row;
    justify-content: center;
    align-items: center;
}

.glass-icon-btn {
    width: 2.75rem;
    height: 2.75rem;
    padding: 0;
    border: 0;
    border-radius: 999px;
    display: grid;
    place-items: center;
    flex-shrink: 0;
    color: var(--theme-color);
    background: transparent;
    font: inherit;
    -webkit-tap-highlight-color: transparent;
    touch-action: manipulation;

    &>svg {
        display: block;
    }
}

.play-btn {
    &>svg {
        transition: opacity 0.3s ease, filter 0.3s ease;
    }

    &[data-playing="true"]>svg {
        filter: brightness(1.2) saturate(180%);
        animation: spin 3s linear infinite;
        will-change: transform;
    }
}

@media (hover: hover) and (pointer: fine) {
    .glass-icon-btn:hover>svg {
        opacity: 0.86;
    }
}

.menu-toggle>svg {
    color: var(--theme-color);
}

@media screen and (max-width: 768px) {
    .header {
        padding: 0.5rem 0.75rem;
    }

    .header-bar {
        padding: 0.4rem 0.9rem;
    }

    .left {
        font-size: unset;

        img {
            width: 2rem;
            height: 2rem;
            margin-right: 0.5rem;
        }
    }

    .menu-btn {
        gap: 0.25rem;
    }

    .glass-icon-btn {
        width: 2.75rem;
        height: 2.75rem;
    }
}

@media screen and (max-width: 480px) {
    .musicInfo {
        display: none;
    }
}

@keyframes spin {
    from {
        transform: rotate(0deg);
    }

    to {
        transform: rotate(360deg);
    }
}

@media (prefers-reduced-motion: reduce) {
    .play-btn[data-playing="true"]>svg {
        animation: none;
    }
}
</style>
