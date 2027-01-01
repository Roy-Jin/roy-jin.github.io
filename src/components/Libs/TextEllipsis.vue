<template>
    <LineClamp as="span" v-model:expanded="expanded" :text="computedText" :max-lines="maxLines">
        <template v-if="expandActive" #after="{ clamped, expanded, toggle }">
            <span v-if="clamped && !expanded" @click="(event) => toggleFromEvent(event, toggle)"
                @keydown.enter.prevent="toggleFromEvent($event, toggle)" @keydown.space.prevent="toggleFromEvent($event, toggle)"
                role="button" tabindex="0" class="text-ellipsis">
                [{{ t('tips.expand') }}]
            </span>
            <span v-else-if="expanded && !clamped" @click="(event) => toggleFromEvent(event, toggle)"
                @keydown.enter.prevent="toggleFromEvent($event, toggle)" @keydown.space.prevent="toggleFromEvent($event, toggle)"
                role="button" tabindex="0" class="text-ellipsis">
                [{{ t('tips.collapse') }}]
            </span>
        </template>
    </LineClamp>
</template>

<script setup lang='ts'>
import { computed, ref, useSlots } from 'vue';
import { LineClamp } from "vue-clamp";
import { useI18n } from 'vue-i18n';

const slots = useSlots();
const expanded = ref(false);
const { t } = useI18n();
const props = defineProps({
    text: {
        type: String,
        default: ''
    },
    maxLines: {
        type: Number,
        default: 2
    },
    expandActive: {
        type: Boolean,
        default: false
    }
});

const toggleFromEvent = (event: Event, toggle: () => void) => {
    event.stopPropagation();
    toggle();
};

const computedText = computed(() => {
    if (slots.default) {
        const slotContent = slots.default();
        if (slotContent.length > 0) {
            return slotContent.map(node => {
                if (typeof node.children === 'string') {
                    return node.children;
                }
                return '';
            }).join('');
        }
    }
    return props.text;
});
</script>

<style scoped>
.text-ellipsis {
    font-weight: normal;
    color: var(--theme-color);
    border-radius: 4px;

    &:focus-visible {
        outline: 2px solid var(--theme-color);
        outline-offset: 2px;
    }
}
</style>
