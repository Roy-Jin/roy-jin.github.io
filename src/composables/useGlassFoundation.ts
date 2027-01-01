import { watch } from 'vue'
import { useGlobal } from '@/stores/global'
import { applyGlassDefaults, applyGlassTheme } from '@/lib/glass/runtime'

/**
 * Bootstraps the Qyin Liquid Glass runtime with the project theme.
 * Call once from the root component setup.
 */
export function useGlassFoundation(): void {
  const global = useGlobal()

  applyGlassDefaults(global.theme)

  watch(
    () => global.theme,
    (theme) => applyGlassTheme(theme),
  )
}
