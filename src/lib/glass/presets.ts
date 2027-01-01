import type { GlassOptions } from '@/lib/qyin-glass/types'

/**
 * 全站统一磨砂玻璃：柔雾磨砂材质、柔和反光、不做折射原色还原。
 * 所有表面（头部、菜单、按钮、播放器、弹窗、内容卡片）共用同一套磨砂基调。
 */
const GLASS_FROSTED_BASE: Readonly<GlassOptions> = Object.freeze({
  material: 0.78,
  clarity: 0,
  smoothing: 0,
  reflection: 'soft',
})

/** 柔雾材质：阅读层卡片（Today、Repo、个人简介、语录）。 */
export const GLASS_FROST: Readonly<GlassOptions> = GLASS_FROSTED_BASE

/**
 * 兼容旧引用：交互层现与全站统一为磨砂玻璃。
 */
export const GLASS_CRYSTAL: Readonly<GlassOptions> = GLASS_FROSTED_BASE

/** 主题/语言等连续切换栏：磨砂连续镜片。 */
export const GLASS_TABS: Readonly<GlassOptions> = Object.freeze({
  ...GLASS_FROSTED_BASE,
  tabMode: 'smooth',
  keyboard: true,
})

/** 单个动作按钮：磨砂按压。 */
export const GLASS_BUTTON: Readonly<GlassOptions> = Object.freeze({
  ...GLASS_FROSTED_BASE,
})

/** 可拖动滑块（音乐进度、音量）：磨砂轨道与滑块。 */
export const GLASS_SLIDER: Readonly<GlassOptions> = Object.freeze({
  ...GLASS_FROSTED_BASE,
})

/** 开关（若后续使用）：磨砂。 */
export const GLASS_SWITCH: Readonly<GlassOptions> = Object.freeze({
  ...GLASS_FROSTED_BASE,
})

/** 浮层 / 弹窗 / 播放器面板：略厚一点的磨砂玻璃。 */
export const GLASS_CRYSTAL_PANEL: Readonly<GlassOptions> = Object.freeze({
  ...GLASS_FROSTED_BASE,
  material: 0.84,
})

/** 全局控件默认配置：按钮、切换栏、滑块、开关统一磨砂材质。 */
export const GLASS_CONTROL_COMPONENTS: Readonly<Partial<Record<'button' | 'tabs' | 'slider' | 'switch', GlassOptions>>> = Object.freeze({
  button: GLASS_BUTTON,
  tabs: GLASS_TABS,
  slider: GLASS_SLIDER,
  switch: GLASS_SWITCH,
})
