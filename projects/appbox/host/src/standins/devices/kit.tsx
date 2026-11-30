// The devices page's shared pieces: the one clock every animation reads, labels, panels, and the live
// telemetry sparkline.
import { useEffect, useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** Milliseconds since mount, every frame: the page is screen-recorded at 60fps. */
export function useClock() {
  const [now, setNow] = useState(0)
  useEffect(() => {
    let raf = 0
    const start = performance.now()
    const tick = (t: number) => { setNow(t - start); raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  return now
}

export const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
/** 0→1 over [from, from+ms], eased out. */
export const ease = (t: number, from: number, ms: number) => 1 - (1 - clamp((t - from) / ms)) ** 3
const hash = (n: number) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x) }

export const mono = '[font-family:var(--font-mono)]'
export const panel = 'rounded-[3px] border border-(--palette-line) bg-(--palette-surface)'
export const Label = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span className={cn(mono, 'text-[10.5px] font-medium uppercase tracking-[0.12em] text-(--palette-muted)', className)}>{children}</span>
)
export const Dot = ({ on, size = 8 }: { on: boolean; size?: number }) => (
  <span className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
    {on && <span className="absolute inset-0 rounded-full bg-emerald-500 opacity-60" style={{ animation: 'dv-ping 1.8s cubic-bezier(0,0,.2,1) infinite' }} />}
    <span className={cn('relative rounded-full', on ? 'bg-emerald-500' : 'bg-(--palette-muted)/50')} style={{ width: size, height: size }} />
  </span>
)

/** A telemetry series scrolling left as it arrives; flat and dashed when the device is offline. */
export function Spark({ t, seed, base, amp, w = 240, h = 46, live = true, color = 'var(--primary)' }: { t: number; seed: number; base: number; amp: number; w?: number; h?: number; live?: boolean; color?: string }) {
  const n = 40, shift = (t / 1000) * 2.4, i0 = Math.floor(shift), f = shift - i0
  const v = (i: number) => base + amp * (Math.sin(i * 0.31 + seed) * 0.55 + Math.sin(i * 0.11 + seed * 3) * 0.3 + (hash(i + seed * 97) - 0.5) * 0.5)
  const pts = Array.from({ length: n + 1 }, (_, k) => [((k - f) / (n - 1)) * w, h - 4 - ((v(i0 + k) - (base - amp)) / (amp * 2)) * (h - 8)] as const)
  const line = pts.map(([x, y], k) => `${k ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('')
  const [lx, ly] = pts[n - 1]
  if (!live) return <svg width={w} height={h} className="block"><path d={`M0,${h - 6}H${w}`} stroke="var(--palette-line)" strokeWidth="1.5" strokeDasharray="4 4" /></svg>
  return (
    <svg width={w} height={h} className="block overflow-visible">
      <defs><linearGradient id={`sp${seed}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".18" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient>
        <clipPath id={`sc${seed}`}><rect width={w} height={h + 4} y={-2} /></clipPath></defs>
      <g clipPath={`url(#sc${seed})`}>
        <path d={`${line}L${w},${h}L0,${h}Z`} fill={`url(#sp${seed})`} />
        <path d={line} fill="none" stroke={color} strokeWidth="1.6" strokeLinejoin="round" />
      </g>
      <circle cx={lx} cy={ly} r="3" fill={color} />
      <circle cx={lx} cy={ly} r={3 + ((t / 90) % 10)} fill="none" stroke={color} opacity={1 - ((t / 90) % 10) / 10} />
    </svg>
  )
}
/** The series' latest value, for the number beside it. */
export const reading = (t: number, seed: number, base: number, amp: number) => {
  const i = Math.floor((t / 1000) * 2.4) + 38
  return base + amp * (Math.sin(i * 0.31 + seed) * 0.55 + Math.sin(i * 0.11 + seed * 3) * 0.3 + (hash(i + seed * 97) - 0.5) * 0.5)
}

export const css = `
@keyframes dv-ping { 75%, 100% { transform: scale(2.4); opacity: 0 } }
@keyframes dv-rise { from { opacity: 0; transform: translateY(12px) } to { opacity: 1; transform: none } }
@keyframes dv-in-right { from { transform: translateX(104%) } to { transform: none } }
@keyframes dv-fade { from { opacity: 0 } to { opacity: 1 } }
@keyframes dv-pop { 0% { opacity: 0; transform: scale(.92) } 100% { opacity: 1; transform: none } }
@keyframes dv-ripple { 0% { transform: scale(.4); opacity: .9 } 100% { transform: scale(2.6); opacity: 0 } }
@keyframes dv-sweep { from { transform: translateX(-100%) } to { transform: translateX(100%) } }
.dv-rise { animation: dv-rise .55s cubic-bezier(.2,.8,.2,1) both }
`
