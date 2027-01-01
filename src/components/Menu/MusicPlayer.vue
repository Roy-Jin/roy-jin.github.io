<template>
    <div ref="playerRef" class="player" :style="{ '--theme': global.music.themeColor }">
        <div class="top">
            <button type="button" class="cover-container cursor-target" :aria-label="t('music.toggleCover')"
                :target-title="t('music.toggleCover')" @click.stop="toggleCoverMode">
                <div class="vinyl-disc"
                    :class="{ 'rotating': global.music.isPlaying && !isStaticMode, 'hidden': isStaticMode }"></div>
                <img ref="coverImg" crossorigin="anonymous" :src="global.music.pic" :alt="global.music.name"
                    :class="{ 'rotating': global.music.isPlaying && !isStaticMode, 'static-mode': isStaticMode }">
                <div class="cover-center" :class="{ 'hidden': isStaticMode }"></div>
                <div class="cover-shadow"></div>
            </button>
            <div class="info-container">
                <div class="name-artist">
                    <div class="name">{{ global.music.name }}</div>
                    <div class="artist">{{ global.music.artist }}</div>
                </div>
                <div class="cur-lyric">{{ global.music.curLrc }}</div>
                <div class="progress-container">
                    <div class="cur-time">{{ formatTime(displayTime) }}</div>
                    <input ref="seekRef" type="range" class="seek-slider" min="0" :max="duration || 0" step="0.1"
                        :value="currentTime" :disabled="!duration || duration <= 0" :aria-label="t('music.progress')"
                        @input="onSeekInput" />
                    <div class="total-time">{{ formatTime(duration) }}</div>
                </div>
            </div>
        </div>
        <div class="bottom">
            <div class="controls">
                <GlassIconButton :label="orderTitle" :title="orderTitle" size="md" :active="global.music.order !== 'loop'"
                    @click="toggleOrder">
                    <component :is="orderIcon" :size="20" color="var(--text-color)" />
                </GlassIconButton>
                <GlassIconButton :label="t('music.prev')" :title="t('music.prev')" size="md" @click="previousSong">
                    <SkipBack :size="20" color="var(--text-color)" />
                </GlassIconButton>
                <GlassIconButton class="play-control" :label="playTitle" :title="playTitle" size="lg"
                    :active="global.music.isPlaying" @click="togglePlay">
                    <Play v-if="!global.music.isPlaying" class="icon" :size="26" color="var(--play-color)"
                        :fill="'var(--play-color)'" />
                    <Pause v-else class="icon" :size="26" color="var(--play-color)" :fill="'var(--play-color)'" />
                </GlassIconButton>
                <GlassIconButton :label="t('music.next')" :title="t('music.next')" size="md" @click="nextSong">
                    <SkipForward :size="20" color="var(--text-color)" />
                </GlassIconButton>
                <div class="volume-control">
                    <component :is="volumeIcon" :size="18" color="var(--text-color)" aria-hidden="true" />
                    <input ref="volumeRef" type="range" class="volume-slider" min="0" max="1" step="0.05"
                        :value="currentVolume" :aria-label="`${t('music.volume')}: ${volumeTitle}`"
                        @input="onVolumeInput" />
                </div>
            </div>
        </div>
        <audio ref="audioRef" :src="global.music.url" @loadedmetadata="onLoadedMetadata" @timeupdate="updateProgress"
            @pause="upPause" @play="upPlay" @ended="nextSong" crossorigin="anonymous">
        </audio>
    </div>
</template>

<script setup lang='ts'>
import { Lrc } from 'lrc-kit';
import { useEnv } from "@/stores/env";
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { useGlobal } from '@/stores/global';
import { useI18n } from 'vue-i18n';
import { formatTime, getThemeColorFromImage, stripPhpDiagnostics } from "@/utils";
import {
    Repeat,
    Repeat1,
    Play,
    Pause,
    SkipForward,
    SkipBack,
    Volume1,
    Volume2,
    Shuffle,
    Volume
} from '@lucide/vue';
import { GlassIconButton } from '@/components/Libs';
import { useGlassSurface, useGlassSlider } from '@/composables/useGlass';
import { GLASS_CRYSTAL_PANEL } from '@/lib/glass/presets';

const env = useEnv();
const global = useGlobal();
const coverImg = ref<HTMLImageElement>();
const playerRef = ref<HTMLDivElement | null>(null);
const seekRef = ref<HTMLInputElement | null>(null);
const volumeRef = ref<HTMLInputElement | null>(null);
const audioRef = ref<HTMLAudioElement | null>(null);
const { t } = useI18n();

const currentTime = ref(0);
const duration = ref(0);
const lyrics = ref<{ content: string; timestamp: number }[]>([]);
const currentVolume = ref(0.6);
const previewTime = ref<number | null>(null);
const isStaticMode = ref(true);
const playTitle = computed(() => global.music.isPlaying ? t('music.pause') : t('music.play'));
const orderTitle = computed(() => {
    switch (global.music.order) {
        case 'random': return t('music.random');
        case 'single': return t('music.single');
        default: return t('music.loop');
    }
});
const volumeTitle = computed(() => `${Math.round(currentVolume.value * 100)}%`);
const displayTime = computed(() => previewTime.value ?? currentTime.value);

useGlassSurface(playerRef, { ...GLASS_CRYSTAL_PANEL });

const seekSlider = useGlassSlider(seekRef, {
    ...GLASS_CRYSTAL_PANEL,
    defer: true,
    thumbWidth: 28,
    thumbHeight: 20,
    onPreview: (value: number) => {
        previewTime.value = value;
    },
    onCancel: () => {
        previewTime.value = null;
    },
});
const volumeSlider = useGlassSlider(volumeRef, {
    ...GLASS_CRYSTAL_PANEL,
    thumbWidth: 18,
    thumbHeight: 18,
});

const emit = defineEmits(["play", "pause"]);

const orderIcon = computed(() => {
    switch (global.music.order) {
        case 'random': return Shuffle;
        case 'single': return Repeat1;
        default: return Repeat;
    }
});

const volumeIcon = computed(() => {
    if (currentVolume.value < 0.4) return Volume;
    if (currentVolume.value < 0.8) return Volume1;
    return Volume2;
});

const parseLrcUrl = async (url: string): Promise<{ content: string; timestamp: number }[]> => {
    try {
        const response = await fetch(url);
        const text = stripPhpDiagnostics(await response.text());
        const lrc = Lrc.parse(text);
        if (lrc.lyrics.length === 0) throw new Error(t("music.noLyric"));
        return lrc.lyrics.filter(lyric => lyric.content.trim() !== '');
    } catch (error) {
        return [{ content: t("music.noLyric"), timestamp: 0 }];
    }
}

const onLoadedMetadata = () => {
    if (audioRef.value) {
        duration.value = audioRef.value.duration;
        global.music.audio = audioRef.value;
    }
}

const togglePlay = () => {
    if (!audioRef.value) return;
    if (audioRef.value.paused) {
        void audioRef.value.play().catch(() => undefined);
    } else {
        audioRef.value.pause();
    }
}

const upPause = () => {
    emit("pause");
    global.music.isPlaying = false;
}

const upPlay = () => {
    emit("play");
    global.music.isPlaying = true;
}

const previousSong = () => {
    if (global.music.data.length === 0) return;

    const currentIndex = global.music.data.findIndex(song => song.url === global.music.url) || 0;
    let previousIndex;

    switch (global.music.order) {
        case 'random':
            previousIndex = Math.floor(Math.random() * global.music.data.length);
            break;
        case 'single':
            audioRef.value && (audioRef.value.currentTime = 0, audioRef.value.play());
            return;
        case 'loop':
        default:
            previousIndex = currentIndex - 1;
            if (previousIndex < 0) {
                previousIndex = global.music.data.length - 1;
            }
            break;
    }

    loadSong(global.music.data[previousIndex]);
}

const nextSong = () => {
    if (global.music.data.length === 0) return;

    const currentIndex = global.music.data.findIndex(song => song.url === global.music.url) || 0;
    let nextIndex;

    switch (global.music.order) {
        case 'random':
            nextIndex = Math.floor(Math.random() * global.music.data.length);
            break;
        case 'single':
            audioRef.value && (audioRef.value.currentTime = 0, audioRef.value.play());
            return;
        case 'loop':
        default:
            nextIndex = currentIndex + 1;
            if (nextIndex >= global.music.data.length) {
                nextIndex = 0;
            }
            break;
    }

    loadSong(global.music.data[nextIndex]);
}

const loadSong = async (song: any, autoPlay = true) => {
    global.music.url = song.url;
    global.music.name = song.name;
    global.music.artist = song.artist;
    global.music.pic = song.pic;
    global.music.lrc = song.lrc;

    lyrics.value = await parseLrcUrl(song.lrc);
    currentTime.value = 0;
    previewTime.value = null;
    global.music.curLrc = lyrics.value[0]?.content as string;

    updateMediaSessionMetadata();

    if (audioRef.value) {
        audioRef.value.load();
        autoPlay && setTimeout(() => audioRef.value?.play().catch(() => undefined), 200);
    }
}

const updateCurrentLyric = () => {
    if (lyrics.value.length === 0) return;

    const currentTimeMs = currentTime.value;
    let currentLyricIndex = 0;

    for (let i = 0; i < lyrics.value.length; i++) {
        if (lyrics.value[i]!.timestamp <= currentTimeMs) {
            currentLyricIndex = i;
        } else {
            break;
        }
    }

    global.music.curLrc = lyrics.value[currentLyricIndex]?.content as string;
}

const updateProgress = () => {
    if (audioRef.value) {
        currentTime.value = audioRef.value.currentTime;
        updateCurrentLyric();
    }
}

const onSeekInput = (event: Event) => {
    const input = event.target as HTMLInputElement;
    const value = Number(input.value);
    previewTime.value = null;
    if (!Number.isFinite(value)) return;
    currentTime.value = value;
    const audio = audioRef.value;
    if (audio) {
        audio.currentTime = value;
        if (audio.paused && value > 0) {
            void audio.play().catch(() => undefined);
        }
    }
    seekSlider.handle?.sync?.();
}

const onVolumeInput = (event: Event) => {
    const input = event.target as HTMLInputElement;
    const value = Number(input.value);
    if (!Number.isFinite(value)) return;
    currentVolume.value = value;
    if (audioRef.value) {
        audioRef.value.volume = value;
    }
    volumeSlider.handle?.sync?.();
}

watch(currentTime, () => {
    if (previewTime.value === null) {
        seekSlider.handle?.sync?.();
    }
});

watch(duration, () => {
    nextTick(() => seekSlider.handle?.sync?.());
});

watch(previewTime, (value) => {
    if (value === null) {
        nextTick(() => seekSlider.handle?.sync?.());
    }
});

const toggleOrder = () => {
    const orders = ['random', 'loop', 'single'];
    const currentIndex = orders.indexOf(global.music.order);
    const nextIndex = (currentIndex + 1) % orders.length;
    global.music.order = orders[nextIndex] as string;
}

const toggleCoverMode = () => {
    isStaticMode.value = !isStaticMode.value;
}

const updateMediaSessionMetadata = () => {
    if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({
            title: global.music.name,
            artist: global.music.artist,
            album: '',
            artwork: [
                { src: global.music.pic }
            ]
        });
    }
}

const setupMediaSessionActions = () => {
    if ('mediaSession' in navigator) {
        navigator.mediaSession.setActionHandler('play', () => {
            audioRef.value?.play();
        });
        navigator.mediaSession.setActionHandler('pause', () => {
            audioRef.value?.pause();
        });
        navigator.mediaSession.setActionHandler('previoustrack', () => {
            previousSong();
        });
        navigator.mediaSession.setActionHandler('nexttrack', () => {
            nextSong();
        });
        navigator.mediaSession.setActionHandler('seekto', (details) => {
            if (details.seekTime != null && audioRef.value) {
                audioRef.value.currentTime = details.seekTime;
                currentTime.value = details.seekTime;
            }
        });
    }
}

const loadThemeColor = () => {
    const color = getThemeColorFromImage(coverImg.value as HTMLImageElement);
    if (color) global.music.themeColor = color;
}

watch(() => global.music.url, (newUrl, oldUrl) => {
    if (newUrl && newUrl !== oldUrl) {
        const currentSong = global.music.data.find(song => song.url === newUrl);
        currentSong && loadSong(currentSong);
    }
});

watch(() => global.music.isPlaying, (isPlaying) => {
    if (isPlaying) {
        isStaticMode.value = false;
    } else {
        isStaticMode.value = true;
    }
});

onMounted(async () => {
    try {
        await global.loadMusic(env.music);
        coverImg.value?.addEventListener('load', loadThemeColor);

        if (global.music.data.length > 0 && !global.music.url) {
            const firstSong = global.music.order === 'random'
                ? global.music.data[Math.floor(Math.random() * global.music.data.length)]
                : global.music.data[0];
            loadSong(firstSong, false);
        } else {
            const song = global.music.data.find(song => song.url === global.music.url) || global.music.data[0];
            loadSong(song, false);
        }

        audioRef.value && (audioRef.value.volume = currentVolume.value);
        setupMediaSessionActions();
    } catch (error) {
        console.error('[music]', error);
    }
});

onUnmounted(() => {
    global.music.audio = null;
    global.music.isPlaying = false;
})
</script>

<style scoped>
.player {
    --theme: var(--theme-color);
    --theme-light: color-mix(in srgb, var(--theme) 20%, transparent);
    --theme-dark: color-mix(in srgb, var(--theme) 60%, transparent);
    --play-color: rgb(200, 80, 80);
    --vinyl-black: #1a1a1a;
    --vinyl-gray: #2a2a2a;

    position: relative;
    width: 100%;
    max-width: 460px;
    display: flex;
    padding: 1.25rem;
    border-radius: 24px;
    flex-direction: column;
    color: var(--text-color);
    will-change: transform;
}

.top {
    gap: 1.25rem;
    display: flex;
    flex-direction: row;
    align-items: center;
}

.cover-container {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 110px;
    height: 110px;
    padding: 0;
    border: 0;
    background: transparent;
    flex-shrink: 0;
    border-radius: 20px;
    -webkit-tap-highlight-color: transparent;
}

.cover-container:focus-visible {
    outline: 2px solid var(--theme-color);
    outline-offset: 4px;
}

.vinyl-disc {
    position: absolute;
    width: 140px;
    height: 140px;
    border-radius: 50%;
    background: radial-gradient(circle at center, var(--vinyl-gray) 0%, var(--vinyl-black) 35%, var(--vinyl-gray) 55%, var(--vinyl-black) 100%);
    box-shadow: 0 8px 24px var(--theme-light);
    z-index: 1;
    opacity: 1;
    transform: scale(1);
    transition: opacity 0.4s ease, transform 0.4s ease;
}

.vinyl-disc.rotating {
    animation: rotate 20s linear infinite;
    will-change: transform;
}

.vinyl-disc.hidden {
    opacity: 0;
    transform: scale(0.8);
}

.cover-container img {
    --cover-scale: 0.545;
    width: 100%;
    height: 100%;
    border-radius: 50%;
    object-fit: cover;
    z-index: 4;
    position: relative;
    transform: scale(var(--cover-scale));
    box-shadow:
        0 0 0 7px var(--vinyl-gray),
        0 0 0 11px var(--vinyl-black),
        0 6px 18px var(--theme-light);
    transition: transform 0.4s cubic-bezier(0.25, 0.8, 0.25, 1), border-radius 0.4s ease, box-shadow 0.4s ease;
    will-change: transform;
}

.cover-container img.rotating {
    animation: rotate-cover 20s linear infinite;
    will-change: transform;
}

.cover-container img.static-mode {
    border-radius: 16px;
    transform: scale(1);
    box-shadow: 0 8px 24px var(--theme-light);
}

.cover-center {
    position: absolute;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--vinyl-black);
    z-index: 5;
    opacity: 1;
    transform: scale(1);
    transition: opacity 0.4s ease, transform 0.4s ease;
}

.cover-center.hidden {
    opacity: 0;
    transform: scale(0.5);
}

.cover-shadow {
    position: absolute;
    width: 130px;
    height: 130px;
    border-radius: 50%;
    background: var(--theme);
    filter: blur(28px);
    opacity: 0.3;
    z-index: 0;
}

.info-container {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    min-width: 0;
    width: 100%;
}

.name-artist {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
}

.name-artist>div {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.name-artist .name {
    font-weight: bold;
    font-size: 1.15rem;
}

.name-artist .artist {
    font-size: 0.9rem;
    opacity: 0.7;
}

.cur-lyric {
    font-size: 0.85rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-height: 1.25rem;
    opacity: 0.85;
    width: 100%;
}

.progress-container {
    --qg-height: 28px;
    --qg-rail: 6px;
    --qg-track: color-mix(in srgb, var(--text-color) 16%, transparent);
    --qg-accent: var(--theme-color);
    --qg-rest: var(--theme-color);
    display: flex;
    gap: 0.55rem;
    font-size: 0.8rem;
    align-items: center;
}

.progress-container :deep(.qg-slider) {
    flex: 1;
    min-width: 0;
    width: auto;
}

.cur-time,
.total-time {
    font-size: 0.75rem;
    min-width: 42px;
    text-align: center;
    color: var(--text-color);
    opacity: 0.8;
}

.bottom {
    display: flex;
    justify-content: center;
    margin-top: 1.25rem;
}

.controls {
    display: flex;
    gap: 0.45rem;
    align-items: center;
    justify-content: space-between;
    width: 100%;
}

.volume-control {
    --qg-width: 78px;
    --qg-height: 26px;
    --qg-rail: 4px;
    --qg-track: color-mix(in srgb, var(--text-color) 16%, transparent);
    --qg-accent: var(--theme-color);
    --qg-rest: var(--theme-color);
    display: flex;
    align-items: center;
    gap: 0.35rem;
    color: var(--text-color);
}

.volume-control :deep(.qg-slider) {
    flex: none;
}

.play-control {
    color: var(--play-color);
}

@keyframes rotate {
    to {
        transform: rotate(360deg) translateZ(0);
    }
}

@keyframes rotate-cover {
    from {
        transform: rotate(0deg) scale(var(--cover-scale));
    }

    to {
        transform: rotate(360deg) scale(var(--cover-scale));
    }
}

@media screen and (max-width: 768px) {
    .player {
        padding: 0.875rem;
        border-radius: 20px;
    }

    .top {
        gap: 0.75rem;
        flex-direction: column;
        padding-top: 0.25rem;
    }

    .cover-container {
        width: 112px;
        height: 112px;
    }

    .vinyl-disc {
        width: 140px;
        height: 140px;
    }

    .cover-container img {
        --cover-scale: 0.571;
    }

    .cover-container img.static-mode {
        transform: scale(1);
    }

    .cover-center {
        width: 15px;
        height: 15px;
    }

    .cover-shadow {
        width: 132px;
        height: 132px;
    }

    .info-container {
        width: 100%;
        align-items: center;
        text-align: center;
        gap: 0.625rem;
        margin-top: 0.75rem;
    }

    .name-artist {
        width: 100%;
    }

    .cur-lyric {
        width: 100%;
        max-width: 100%;
    }

    .progress-container {
        width: 100%;
    }

    .controls {
        max-width: 100%;
        gap: 0.35rem;
    }

    .volume-control {
        --qg-width: 64px;
    }
}

@media (prefers-reduced-motion: reduce) {

    .vinyl-disc.rotating,
    .cover-container img.rotating {
        animation: none;
    }

    .vinyl-disc,
    .cover-container img {
        transition: none;
    }
}
</style>
