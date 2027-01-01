/**
 * Minimal TypeScript surface for the vendored Qyin Liquid Glass 3.0.1 web runtime.
 * The runtime is plain JavaScript; these types only describe what the project uses.
 */

export type GlassType = 'surface' | 'button' | 'tabs' | 'slider' | 'switch'
export type GlassTheme = 'light' | 'dark'
export type GlassReflection = 'crystal' | 'soft' | 'subtle'
export type GlassAppearance = 'persistent' | 'interaction'
export type GlassQuality = 'auto' | 'high' | 'standard' | 'light'
export type GlassNesting = 'blend' | 'through' | 'inherit'
export type GlassContentMotion = 'auto' | 'follow' | 'subtle' | 'fixed'

export type GlassBackdropPainter = (
  ctx: CanvasRenderingContext2D,
  bounds: { left: number; top: number; width: number; height: number },
) => boolean | void

export interface LiveBackdropStatus {
  state: 'missing' | 'ready' | 'live' | 'paused' | 'late' | 'disposed'
  revision: number
  age: number | null
  consumers: number
}

export interface LiveBackdrop {
  publish(stamp?: number): boolean
  pause(): void
  unavailable(): void
  dispose(): void
  readonly status: LiveBackdropStatus
}

export type GlassBackdrop =
  | HTMLCanvasElement
  | HTMLImageElement
  | HTMLVideoElement
  | LiveBackdrop
  | GlassBackdropPainter

export interface GlassOptions {
  theme?: GlassTheme | 'auto'
  light?: GlassOptions
  dark?: GlassOptions
  material?: number
  clarity?: number
  smoothing?: number
  reflection?: GlassReflection
  appearance?: GlassAppearance
  quality?: GlassQuality
  nesting?: GlassNesting
  contentMotion?: GlassContentMotion
  frost?: number
  opacity?: number
  thickness?: number
  refraction?: number
  shine?: number
  elasticity?: number
  follow?: number
  stretch?: number
  release?: number
  damping?: number
  ambient?: boolean
  glint?: boolean
  reduceMotion?: boolean
  radius?: number | [number, number, number, number]
  clip?: string
  backdrop?: GlassBackdrop | null
  readZone?:
    | [number, number, number, number]
    | ((width: number, height: number) => [number, number, number, number] | null)
    | null
  darkInk?: boolean
  interactive?: boolean
  wrapText?: boolean
  isolatePress?: boolean
  keepHostPaint?: boolean
  play?: boolean
  prewarm?: boolean
  inspectable?: boolean
  previewPress?: (on: boolean) => void
  onExpansion?: (progress: number, alpha: number) => void
  timeScale?: number
  // tabs
  keyboard?: boolean
  reselect?: boolean
  highlight?: boolean
  tabMode?: 'smooth' | 'lens' | 'original'
  tabIconScale?: number
  tabTextScale?: number
  tabMask?: boolean
  tabAccent?: boolean
  onSelect?: (index: number, node: HTMLElement) => void
  getSelected?: () => number
  // slider
  defer?: boolean
  onPreview?: (value: number) => void
  onCancel?: () => void
  [key: string]: unknown
}

export interface GlassSettings extends GlassOptions {
  components?: Partial<Record<GlassType, GlassOptions>>
  refreshRate?: number
}

export interface GlassHandle {
  el: HTMLElement
  type: GlassType
  update(options: GlassOptions): void
  refresh(): void
  destroy(): void
  wake(): void
  expansion?: number
  expand?(open: boolean): void
  seekExpansion?(value: number): void
  releaseExpansion?(speed?: number): boolean
  consume?(): void
  pulse?(): void
  previewPress?(on: boolean): void
  sync?(): void
  [key: string]: unknown
}

export interface GlassInspectEntry {
  type: GlassType
  id: string | null
  hidden: boolean
  renderer: 'webgl' | 'layered' | null
  quality: GlassQuality
  source: string | null
  state?: string
  revision?: number
  age?: number | null
  presented?: number
  sampleAge?: number | null
  warnings: string[]
  [key: string]: unknown
}

export interface QyinGlassAPI {
  readonly version: string
  configure(options?: GlassSettings): void
  refresh(): void
  destroy(): void
  inspect(target?: Element | string | null): GlassInspectEntry[]
  get(target: Element | string): GlassHandle | undefined
  surface(target: Element | string, options?: GlassOptions): GlassHandle
  button(target: Element | string, options?: GlassOptions): GlassHandle
  tabs(target: Element | string, options?: GlassOptions): GlassHandle
  slider(target: Element | string, options?: GlassOptions): GlassHandle
  switch(target: Element | string, options?: GlassOptions): GlassHandle
  liveBackdrop(source: HTMLCanvasElement | GlassBackdropPainter, options?: { maxAge?: number }): LiveBackdrop
  registerBackdrop(source: unknown): unknown
  sharedBackdrop(host: HTMLElement, paint: (ctx: CanvasRenderingContext2D, width: number, height: number) => boolean | void): unknown
  optics: {
    draw(...args: unknown[]): boolean
    batch(list: unknown[]): void
    prepare(): void
    denied: WeakSet<object>
    readonly unavailable: boolean
    dispose(): void
    readonly canvas: HTMLCanvasElement | undefined
  }
  readonly tier: string
  readonly frameId: number
  clamp(value: number, min?: number, max?: number): number
  off(el: Element): boolean
  [key: string]: unknown
}

declare global {
  interface Window {
    QyinGlass: QyinGlassAPI
  }
}
