// The organization's brand, white-labelling the whole host: brand.json is Meridian (the default),
// brands/*.json the others. ?brand=<id> picks one at load; setBrand(id) re-skins the running OS.
// `brand` and `data` are objects mutated in place, so every stand-in reading brand.x or data.x sees the current one.
// --palette-<name> carries each palette colour to CSS.
import { useSyncExternalStore } from 'react'
import meridian from '../../brand.json'
import fernhill from '../../brands/fernhill.json'
import juniper from '../../brands/juniper.json'
import larkspur from '../../brands/larkspur.json'
import northwind from '../../brands/northwind.json'
import tidewell from '../../brands/tidewell.json'
import { datasets, type DataSet } from '../../data'
import { Mark } from './marks'

// The look a brand gives the host; its voice and music are the film's, not the OS's.
export type Brand = Omit<typeof meridian, 'voice' | 'music'>
export const brands = { meridian, northwind, larkspur, fernhill, tidewell, juniper } satisfies Record<string, Brand>
export type BrandId = keyof typeof brands

const asked = new URLSearchParams(location.search).get('brand')
let current: BrandId = asked && asked in brands ? (asked as BrandId) : 'meridian'
export const brand: Brand = structuredClone(brands[current])
/** The brand's mock data: people, apps, runs, connections. Mutated in place too, like `brand`. */
export const data: DataSet = structuredClone(datasets[current])

const style = document.createElement('style')
document.head.append(style)
function apply() {
  const p = brand.palette
  // The kits' tokens (shadcn, ReUI, Beautiful UI) from the brand: its paper, ink and line, near-square corners, and
  // charts with one series in ink and the highlighted one in the primary, the rest greys.
  const kit = { background: p.background, foreground: p.text, card: p.surface, 'card-foreground': p.text, popover: p.surface, 'popover-foreground': p.text,
    primary: p.primary, 'primary-foreground': p.surface, secondary: p.background, 'secondary-foreground': p.text, muted: p.background, 'muted-foreground': p.muted,
    'kit-accent': `color-mix(in srgb, ${p.text} 5%, ${p.surface})`, 'kit-accent-foreground': p.text, border: p.line, input: p.line, ring: p.primary,
    'chart-1': p.text, 'chart-2': p.primary, 'chart-3': p.muted, 'chart-4': p.line, 'chart-5': p.body,
    // Beautiful UI's own names: its page, ink ramp, hairlines and accent (shadcn's hover surface is `kit-accent`).
    page: p.background, canvas: p.background, surface: p.surface, inset: p.background, hover: `color-mix(in srgb, ${p.text} 4%, ${p.surface})`, 'hover-2': `color-mix(in srgb, ${p.text} 9%, ${p.surface})`,
    ink: p.text, 'ink-2': p.body, 'ink-3': p.muted, line: p.line, 'line-strong': `color-mix(in srgb, ${p.text} 14%, ${p.line})`, 'line-soft': `color-mix(in srgb, ${p.surface} 50%, ${p.line})`, field: p.background,
    accent: p.primary, 'accent-ink': p.primary, 'accent-tint': `color-mix(in srgb, ${p.primary} 10%, ${p.surface})`,
    sidebar: p.background, 'sidebar-foreground': p.text, 'sidebar-primary': p.primary, 'sidebar-primary-foreground': p.surface, 'sidebar-accent': p.surface, 'sidebar-accent-foreground': p.text, 'sidebar-border': p.line, 'sidebar-ring': p.primary }
  style.textContent = `:root:root { ${Object.entries(kit).map(([k, v]) => `--${k}: ${v};`).join(' ')} --font-sans: '${brand.font}', ui-sans-serif, system-ui, sans-serif; --font-mono: '${brand.mono}', ui-monospace, monospace; --radius: 4px; ${Object.entries(p).map(([k, v]) => `--palette-${k}: ${v};`).join(' ')} }
body { font-family: var(--font-sans); }
[data-home-icon] { color: ${brand.onWallpaper} !important; text-shadow: none !important; }
.wallpaper-brand { background: ${brand.wallpaper}; }`
  document.title = brand.name
}
apply()

const listeners = new Set<() => void>()
export function setBrand(id: BrandId) {
  if (id === current) return
  current = id
  Object.assign(brand, structuredClone(brands[id]))
  Object.assign(data, structuredClone(datasets[id]))
  apply()
  const url = new URL(location.href)
  url.searchParams.set('brand', id)
  history.replaceState(null, '', url)
  listeners.forEach((l) => l())
}
/** The current brand's id; re-renders the caller when it changes. */
export const useBrand = () => useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => current)

// Each brand's logo (marks.tsx), as the current brand's by default.
export const BrandMark = ({ id = current, size = 40, className }: { id?: BrandId; size?: number; className?: string }) => <Mark id={id} b={brands[id]} size={size} className={className} />
