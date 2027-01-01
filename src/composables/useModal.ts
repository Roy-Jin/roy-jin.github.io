import { nextTick, onBeforeUnmount, ref, watch, type Ref } from 'vue'
import { pushEscHandler, popEscHandler } from '@/utils'

/** 当前打开中的模态浮层数量（供背景动画暂停高性能开销） */
export const modalOpenCount = ref(0)

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]',
].join(',')

interface ModalBehaviorOptions {
  closeOnEsc?: boolean
  lockScroll?: boolean
  trapFocus?: boolean
  initialFocus?: (root: HTMLElement) => HTMLElement | null
}

let scrollLockCount = 0
let previousBodyOverflow = ''

const lockScroll = () => {
  if (scrollLockCount === 0) {
    previousBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  }
  scrollLockCount++
}

const unlockScroll = () => {
  if (scrollLockCount <= 0) return
  scrollLockCount--
  if (scrollLockCount === 0) {
    document.body.style.overflow = previousBodyOverflow
  }
}

const getFocusable = (root: HTMLElement): HTMLElement[] => {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((el) => {
    if (el.hasAttribute('disabled') || el.closest('[inert]')) return false
    return el.getClientRects().length > 0
  })
}

/**
 * 统一模态行为：ESC 栈、滚动锁定、焦点陷阱与焦点归还。
 * Popup 与 ConfirmDialog 共用，保证打开 / 取消 / 关闭行为一致。
 */
export function useModalBehavior(
  active: () => boolean,
  container: Ref<HTMLElement | null>,
  onClose: () => void,
  options: ModalBehaviorOptions = {},
) {
  let activated = false
  let escPushed = false
  let previousFocus: HTMLElement | null = null

  const handleEsc = () => {
    onClose()
  }

  const onKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Tab') return
    const root = container.value
    if (!root) return
    const focusables = getFocusable(root)
    if (focusables.length === 0) {
      event.preventDefault()
      root.focus({ preventScroll: true })
      return
    }
    const first = focusables[0]!
    const last = focusables[focusables.length - 1]!
    const current = document.activeElement
    if (event.shiftKey) {
      if (current === first || current === root || !root.contains(current)) {
        event.preventDefault()
        last.focus({ preventScroll: true })
      }
    } else if (current === last || !root.contains(current)) {
      event.preventDefault()
      first.focus({ preventScroll: true })
    }
  }

  const activate = async () => {
    modalOpenCount.value++
    if (options.lockScroll !== false) lockScroll()
    if (options.closeOnEsc !== false) {
      pushEscHandler(handleEsc)
      escPushed = true
    }
    previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null

    await nextTick()
    if (!activated) return
    const root = container.value
    if (!root) return

    if (options.trapFocus !== false) {
      document.addEventListener('keydown', onKeydown, true)
    }
    const target = options.initialFocus?.(root) ?? getFocusable(root)[0] ?? root
    target.focus({ preventScroll: true })
  }

  const deactivate = () => {
    modalOpenCount.value = Math.max(0, modalOpenCount.value - 1)
    if (options.lockScroll !== false) unlockScroll()
    if (escPushed) {
      popEscHandler()
      escPushed = false
    }
    document.removeEventListener('keydown', onKeydown, true)
    if (previousFocus && previousFocus.isConnected) {
      previousFocus.focus({ preventScroll: true })
    }
    previousFocus = null
  }

  watch(
    active,
    async (open) => {
      if (open && !activated) {
        activated = true
        await activate()
      } else if (!open && activated) {
        activated = false
        deactivate()
      }
    },
    { immediate: true },
  )

  onBeforeUnmount(() => {
    if (activated) {
      activated = false
      deactivate()
    }
  })
}
