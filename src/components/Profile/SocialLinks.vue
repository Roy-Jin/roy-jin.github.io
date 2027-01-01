<template>
    <div class="social-links">
        <SocialLinkButton v-for="link in socialLinks" :key="link.name" :name="link.name" :href="link.href"
            :color="link.color" :icon="link.icon" @select="handleClick" />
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

<script setup lang='ts'>
import { computed, ref } from 'vue';
import { useEnv } from '@/stores/env';
import { ConfirmDialog, QR, TextEllipsis } from '@/components/Libs';
import { useI18n } from 'vue-i18n';
import { QrCodeIcon, XIcon } from '@lucide/vue';
import SocialLinkButton from './SocialLinkButton.vue';

const { t } = useI18n();
const env = useEnv();

const dialogShow = ref(false);
const dialogTitle = ref('');
const isQrShow = ref(false);
const pendingUrl = ref('');

const socialLinks = computed(() => {
    return env.social.map(link => {
        if (!link.color || !link.icon || !link.href || !link.name) {
            console.warn(`Invalid social link: ${JSON.stringify(link)}. Missing required properties.`);
            return null;
        }
        return link;
    }).filter(link => link !== null);
});

const handleClick = (url: string) => {
    pendingUrl.value = url;
    dialogTitle.value = t('tips.openLink.title');
    dialogShow.value = true;
};

const onDialogConfirm = () => {
    window.open(pendingUrl.value, '_blank');
};
</script>

<style scoped>
.social-links {
    gap: 1rem;
    padding: .5rem;
    display: flex;
    flex-wrap: wrap;
    flex-direction: row;
    align-items: center;
    justify-content: space-evenly;
}
</style>
