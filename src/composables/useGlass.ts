import { onBeforeUnmount, onMounted, toValue, watch, type MaybeRefOrGetter } from 'vue'
import { glass } from '@/lib/qyin-glass'
import type { GlassHandle, GlassOptions, GlassType } from '@/lib/qyin-glass/types'

type GlassTarget = MaybeRefOrGetter<HTMLElement | null | undefined>
type GlassOptionsSource = MaybeRefOrGetter<GlassOptions>

export interface GlassLazyOptions {
  /** 仅在元素进入视口附近时才创建玻璃实例（适合列表 / 弹窗中的大量卡片） */
  lazy?: boolean
  rootMargin?: string
}

// 懒加载实例逐帧创建，避免一次挂载大量 WebGL 镜片造成掉帧
const lazyQueue: Array<() => void> = []
let lazyFrame = 0
const flushLazy = () => {
  lazyFrame = 0
  const task = lazyQueue.shift()
  if (task) task()
  if (lazyQueue.length) lazyFrame = requestAnimationFrame(flushLazy)
}
const enqueueLazy = (task: () => void) => {
  lazyQueue.push(task)
  if (!lazyFrame) lazyFrame = requestAnimationFrame(flushLazy)
}

function createGlass(
  type: GlassType,
  target: GlassTarget,
  options: GlassOptionsSource,
  behavior: GlassLazyOptions = {},
) {
  let handle: GlassHandle | null = null
  let classObserver: MutationObserver | null = null
  let intersectionObserver: IntersectionObserver | null = null
  let mounted = false

  const stopClassGuard = () => {
    classObserver?.disconnect()
    classObserver = null
  }

  const stopIntersectionObserver = () => {
    intersectionObserver?.disconnect()
    intersectionObserver = null
  }

  /**
   * Vue 的 :class 动态绑定会整体重写 className，把运行库直接加在宿主上的
   * qg-host / qg-relative / qg-<type> 等类抹掉，导致镜片失去定位或玻璃样式。
   * 这里监听 class 变化，一旦结构性类被覆盖就恢复全部 qg-* 状态类。
   * (Vue 的 class 更新与这里的恢复都在同一微任务周期内完成，不会造成可见闪烁)
   */
  const startClassGuard = (el: HTMLElement) => {
    stopClassGuard()
    const structural = ['qg-host', `qg-${type}`]
    if (el.classList.contains('qg-relative')) structural.push('qg-relative')

    classObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.attributeName !== 'class') continue
        const missing = structural.filter((cls) => !el.classList.contains(cls))
        if (!missing.length) continue
        const previous = (mutation.oldValue ?? '')
          .split(/\s+/)
          .filter((cls) => cls.startsWith('qg-'))
        for (const cls of [...missing, ...previous]) {
          if (cls && !el.classList.contains(cls)) el.classList.add(cls)
        }
      }
    })
    classObserver.observe(el, {
      attributes: true,
      attributeFilter: ['class'],
      attributeOldValue: true,
    })
  }

  const destroy = () => {
    stopClassGuard()
    stopIntersectionObserver()
    handle?.destroy()
    handle = null
  }

  const createHandle = (el: HTMLElement) => {
    if (handle) return
    handle = glass[type](el, toValue(options))
    startClassGuard(el)
  }

  const startFor = (el: HTMLElement | null | undefined) => {
    if (!el) return
    if (!behavior.lazy || typeof IntersectionObserver === 'undefined') {
      createHandle(el)
      return
    }
    stopIntersectionObserver()
    intersectionObserver = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        stopIntersectionObserver()
        enqueueLazy(() => {
          if (!mounted || handle) return
          if (toValue(target) === el) createHandle(el)
        })
      },
      { rootMargin: behavior.rootMargin ?? '160px 0px' },
    )
    intersectionObserver.observe(el)
  }

  onMounted(() => {
    mounted = true
    startFor(toValue(target))
  })

  onBeforeUnmount(() => {
    mounted = false
    destroy()
  })

  watch(
    () => toValue(target),
    (el) => {
      if (!mounted) return
      destroy()
      startFor(el)
    },
    { flush: 'post' },
  )

  watch(
    () => toValue(options),
    (value) => {
      handle?.update(value)
    },
    { deep: true },
  )

  return {
    get handle() {
      return handle
    },
    refresh: () => handle?.refresh(),
    destroy,
  }
}

/**
 * 在 Vue 组件生命周期内挂载 / 更新 / 销毁一个 Qyin 玻璃实例。
 * 业务事件、焦点与状态仍归宿主元素所有。
 */
export function useGlass(type: GlassType, target: GlassTarget, options: GlassOptionsSource = {}) {
  return createGlass(type, target, options)
}

export function useGlassSurface(target: GlassTarget, options: GlassOptionsSource = {}, behavior: GlassLazyOptions = {}) {
  return createGlass('surface', target, options, behavior)
}

export function useGlassButton(target: GlassTarget, options: GlassOptionsSource = {}) {
  return createGlass('button', target, options)
}

export function useGlassTabs(target: GlassTarget, options: GlassOptionsSource = {}) {
  return createGlass('tabs', target, options)
}

export function useGlassSlider(target: GlassTarget, options: GlassOptionsSource = {}) {
  return createGlass('slider', target, options)
}

export function useGlassSwitch(target: GlassTarget, options: GlassOptionsSource = {}) {
  return createGlass('switch', target, options)
}
