// What the Social and Recovery stand-ins share: the Lakeshore look's pieces and two timers.
import { Rating } from '@/components/reui/rating'
import { useEffect, useState, type ReactNode } from 'react'
import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'

export const css = `
@keyframes so-rise { from { opacity: 0; transform: translateY(12px) } to { opacity: 1; transform: none } }
@keyframes so-in { from { opacity: 0; transform: translateX(-16px) } to { opacity: 1; transform: none } }
@keyframes so-pop { 0% { opacity: 0; transform: scale(.86) } 70% { opacity: 1; transform: scale(1.03) } 100% { transform: none } }
@keyframes so-glow { 0%, 100% { box-shadow: 0 0 0 0 color-mix(in oklab, var(--primary) 0%, transparent) } 50% { box-shadow: 0 0 0 7px color-mix(in oklab, var(--primary) 22%, transparent) } }
@keyframes so-shimmer { from { background-position: -200% 0 } to { background-position: 200% 0 } }
@keyframes so-caret { 50% { opacity: 0 } }
@keyframes so-dash { to { stroke-dashoffset: -24 } }
@keyframes so-pulse { 0% { transform: scale(1); opacity: .55 } 100% { transform: scale(2.4); opacity: 0 } }
@keyframes so-flip { 0% { transform: rotateX(0) } 50% { transform: rotateX(90deg) } 100% { transform: rotateX(0) } }
.so-rise { animation: so-rise .55s cubic-bezier(.2,.8,.2,1) both }
.so-in { animation: so-in .5s cubic-bezier(.2,.8,.2,1) both }
.so-pop { animation: so-pop .5s cubic-bezier(.3,1.3,.5,1) both }
.so-glow { animation: so-glow 1.6s ease-in-out infinite }
.so-shimmer { background: linear-gradient(90deg, rgba(20,24,27,.04), rgba(20,24,27,.10), rgba(20,24,27,.04)); background-size: 200% 100%; animation: so-shimmer 1.2s linear infinite }
.so-caret::after { content: ''; display: inline-block; width: 2px; height: 1.05em; margin-left: 2px; vertical-align: -0.15em; background: var(--primary); animation: so-caret 1s step-end infinite }
`

export const box = 'rounded-[3px] border border-(--palette-line) bg-(--palette-surface)'
export const mono = '[font-family:var(--font-mono)]'

export const Label = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span className={cn(mono, 'text-[10.5px] font-medium uppercase tracking-[0.12em] text-(--palette-muted)', className)}>{children}</span>
)

// A review's stars (ReUI rating), in the primary.
export const Stars = ({ n, size = 14 }: { n: number; size?: number }) => (
  <Rating rating={n} className="gap-0.5 [&_svg]:size-(--s)" style={{ '--s': `${size}px` } as React.CSSProperties} />
)

/** True once ms have passed since mount (or since go turned true). */
export function useAfter(ms: number, go = true) {
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (!go) return
    const t = setTimeout(() => setOn(true), ms)
    return () => clearTimeout(t)
  }, [ms, go])
  return on
}

/** text typed out from delay ms on, cps characters a second; [shown, done]. */
export function useTyped(text: string, delay = 0, cps = 70, go = true): [string, boolean] {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!go) return
    let raf = 0
    const start = performance.now() + delay
    const tick = (t: number) => { const k = Math.max(0, Math.min(text.length, Math.floor(((t - start) / 1000) * cps))); setN(k); if (k < text.length) raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [text, delay, cps, go])
  return [text.slice(0, n), n >= text.length]
}

/** The page's starting view from ?view=, for stills; otherwise the first. */
export const startView = <T extends string>(views: readonly T[]): T => {
  const v = new URLSearchParams(location.search).get('view') as T | null
  return v && views.includes(v) ? v : views[0]
}
