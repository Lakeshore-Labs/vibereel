// Stand-in: Combine anything (beat "Combine anything"). Dana asks the builder for one app; Social, Refunds
// and Devices snap to Review Recovery through bindings, its kinds, operations and workflow fill in, it is
// published, and it runs: a 1★ review arrives, refund case RC-1042 opens, the returns-desk screen shows it,
// and the public reply waits for approval. ?view=run opens on the run.
import { useEffect, useState, type ReactNode } from 'react'
import { ArrowUp, Check, Code2, FileCode2, Loader2, Lock, MessagesSquare, Monitor, Send, ShieldCheck, Sparkles, Undo2, Workflow, type LucideIcon } from 'lucide-react'
import { brand, BrandMark } from '@/brand'
import { cn } from '@/lib/utils'
import { Logo } from '../../../logos'
import { recovery as r } from '../../../data/meridian'
import { box, css, Label, mono, Stars, startView, useAfter, useTyped } from './social/ui'
import { Phases } from './kit'

const tiles: Record<string, [LucideIcon, string]> = { social: [MessagesSquare, '#A855F7'], refunds: [Undo2, '#5B8CFF'], devices: [Monitor, '#0EA5E9'], recovery: [Sparkles, '#e84e1b'] }
const Tile = ({ app, size = 44 }: { app: string; size?: number }) => {
  const [I, c] = tiles[app]
  return <span className="flex shrink-0 items-center justify-center rounded-[4px] text-white" style={{ width: size, height: size, background: `linear-gradient(135deg, ${c}, ${c}bb)` }}><I style={{ width: size * 0.5, height: size * 0.5 }} /></span>
}

const views = ['ask', 'run'] as const
// The build log, in order, ms apart; the diagram follows its step.
const log: [string, string][] = [
  ['Read Social, Refunds and Devices', '3 apps · their kinds and operations'],
  ['Bound social', 'api/connections/social.yaml · 3 operations'],
  ['Bound refunds', 'api/connections/refunds.yaml · 2 operations'],
  ['Bound devices', 'api/connections/devices.yaml · 1 operation'],
  ['Kinds and operations', 'schema.sql · openapi.yaml'],
  ['Workflow', 'workflows/recovery.yaml · 4 states'],
  ['Published', 'Review Recovery v1 is in effect'],
]
const STEP = 620

export function Recovery() {
  const [phase, setPhase] = useState<'ask' | 'build' | 'run'>(() => startView(views))
  const [step, setStep] = useState(phase === 'run' ? log.length : 0)
  useEffect(() => {
    if (phase !== 'build') return
    if (step < log.length) { const t = setTimeout(() => setStep(step + 1), STEP); return () => clearTimeout(t) }
    const t = setTimeout(() => setPhase('run'), 1500)
    return () => clearTimeout(t)
  }, [phase, step])
  return (
    <div className="grid h-full grid-cols-[440px_minmax(0,1fr)] overflow-hidden text-(--palette-text)" style={{ background: brand.wallpaper }}>
      <style>{css + `@keyframes rc-snap { 0% { opacity: .45; transform: translate(var(--dx), var(--dy)) rotate(var(--rot)) scale(.92) } 75% { opacity: 1; transform: translate(0, 4px) rotate(0) scale(1.01) } 100% { opacity: 1; transform: none } }
@keyframes rc-draw { from { stroke-dashoffset: 1 } to { stroke-dashoffset: 0 } }`}</style>
      <Coder phase={phase} step={step} onBuild={() => setPhase('build')} />
      <main className="relative min-w-0 overflow-hidden">
        {phase !== 'run' ? <Diagram step={phase === 'ask' ? -1 : step} /> : <Run />}
      </main>
    </div>
  )
}

// The builder's coder: Dana's request, then the build log.
function Coder({ phase, step, onBuild }: { phase: string; step: number; onBuild: () => void }) {
  const [ask, typed] = useTyped(r.ask, 500, 95)
  const sent = phase !== 'ask'
  return (
    <aside className="flex flex-col border-r border-(--palette-line) bg-(--palette-surface)">
      <div className="flex items-center gap-3 border-b border-(--palette-line) px-6 py-5">
        <span className="flex size-9 items-center justify-center rounded-[3px] bg-(--palette-text) text-white"><Code2 className="size-4.5" /></span>
        <div className="flex-1"><div className="text-[17px] font-extrabold leading-tight">Builder</div><Label>New app · {brand.name}</Label></div>
        <BrandMark size={30} />
      </div>
      <div className="flex flex-1 flex-col gap-5 overflow-hidden px-6 py-6">
        {sent && (
          <div className="so-rise flex gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-[3px] bg-primary/12 text-[12px] font-bold text-primary">DO</span>
            <div><div className="text-[13px] font-bold">Dana Okafor</div><p className="mt-1 text-[15px] leading-relaxed text-(--palette-body)">{r.ask}</p></div>
          </div>
        )}
        {sent && (
          <ol className="space-y-3">
            {log.map(([t, d], i) => i <= step && (
              <li key={t} className="so-in flex gap-3">
                <span className={cn('mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-[3px] border-2', i < step ? 'border-primary bg-primary text-white' : 'border-primary text-primary')}>
                  {i < step ? <Check className="size-3.5" /> : <Loader2 className="size-3.5 animate-spin" />}
                </span>
                <div className="min-w-0"><div className="text-[14px] font-bold">{t}</div><div className={cn(mono, 'truncate text-[11.5px] text-(--palette-muted)')}>{d}</div></div>
              </li>
            ))}
          </ol>
        )}
        {phase === 'run' && (
          <div className="so-rise mt-auto flex items-center gap-3 rounded-[3px] bg-(--palette-text) px-4 py-3 text-white">
            <span className="relative flex size-2.5"><span className="absolute inset-0 rounded-full bg-primary" style={{ animation: 'so-pulse 1.6s ease-out infinite' }} /><span className="relative size-2.5 rounded-full bg-primary" /></span>
            <span className="text-[14px] font-bold">Review Recovery is running</span><span className="flex-1" /><Label className="text-white/60">v1</Label>
          </div>
        )}
      </div>
      {!sent && (
        <div className="border-t border-(--palette-line) p-5">
          <div className={cn(box, 'p-4 focus-within:border-(--palette-text)')}>
            <p className={cn('min-h-[132px] text-[16px] leading-relaxed', !typed && 'so-caret')}>{ask}</p>
            <div className="mt-3 flex items-center gap-2">
              <Label className="flex-1">Builds from the apps you have</Label>
              <button onClick={onBuild} aria-label="Build" className={cn('flex h-10 items-center gap-1.5 rounded-[3px] px-4 text-[14px] font-bold text-white', typed ? 'so-glow bg-primary' : 'bg-black/25')}><ArrowUp className="size-4" />Build</button>
            </div>
          </div>
        </div>
      )}
    </aside>
  )
}

// Three apps snap to the new one through bindings; the new app's kinds, operations and workflow fill in.
const W = 1480
const xs = [270, 740, 1210]
const from = [['-60px', '70px', '-6deg'], ['0px', '120px', '4deg'], ['-40px', '80px', '5deg']]
function Diagram({ step }: { step: number }) {
  const bound = (i: number) => step >= i + 2 // log step 1 binds part 0
  const appTop = 500, cardTop = 190, cardH = 156
  return (
    <div className="absolute inset-0">
      <div className="absolute left-12 top-10">
        <Label>Builder · Review Recovery</Label>
        <h1 className="mt-1 text-[38px] font-extrabold leading-none tracking-[-0.03em]">Three apps, one new one</h1>
        <p className="mt-2 text-[14.5px] text-(--palette-muted)">Built the same way, so they combine: each binding makes another app’s operations this app’s own.</p>
      </div>
      <svg className="pointer-events-none absolute inset-0" width={W} height={1080}>
        {xs.map((x, i) => {
          const tx = 740 + (i - 1) * 230
          const y0 = cardTop + cardH, ym = (y0 + appTop) / 2
          const path = `M ${x} ${y0} C ${x} ${ym}, ${tx} ${ym}, ${tx} ${appTop}`
          return (
            <g key={i}>
              <path d={path} fill="none" stroke="#d8d3c8" strokeWidth="2" strokeDasharray="5 7" opacity={step >= 0 ? 1 : 0} />
              {bound(i) && <path d={path} fill="none" stroke="var(--primary)" strokeWidth="3" pathLength={1} strokeDasharray="1" style={{ animation: 'rc-draw .5s ease-out both' }} />}
              {bound(i) && <circle cx={x} cy={y0} r="5" fill="var(--primary)" />}
              {bound(i) && <circle cx={tx} cy={appTop} r="6" fill="var(--primary)" className="so-pop" style={{ transformOrigin: `${tx}px ${appTop}px` }} />}
            </g>
          )
        })}
      </svg>
      {r.parts.map((p, i) => (
        <div key={p.app} className={cn(box, 'absolute h-[156px] w-[380px] p-5 transition-[border-color,box-shadow] duration-300', bound(i) && 'border-(--palette-text) shadow-[0_20px_50px_-30px_rgba(0,0,0,.45)]')}
          style={{ left: xs[i] - 190, top: cardTop, ['--dx' as string]: from[i][0], ['--dy' as string]: from[i][1], ['--rot' as string]: from[i][2], animation: step >= 0 ? `rc-snap .8s cubic-bezier(.3,1.2,.4,1) ${i * 120}ms both` : 'none', ...(step < 0 && { opacity: 0.45, transform: `translate(${from[i][0]}, ${from[i][1]}) rotate(${from[i][2]}) scale(.92)` }) }}>
          <div className="flex items-center gap-3">
            <Tile app={p.app} size={44} />
            <div className="flex-1"><div className="text-[20px] font-extrabold tracking-tight">{p.title}</div><div className="text-[13px] text-(--palette-muted)">{p.does}</div></div>
            {bound(i) && <span className={cn(mono, 'so-pop flex items-center gap-1 rounded-[2px] bg-primary px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-white')}><Check className="size-3" />Bound</span>}
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">{p.ops.map((o) => <span key={o} className={cn(mono, 'rounded-[2px] px-1.5 py-0.5 text-[11px] transition-colors', bound(i) ? 'bg-primary/10 text-primary' : 'bg-black/[.05] text-(--palette-muted)')}>{p.alias}.{o}</span>)}</div>
        </div>
      ))}
      {[0, 1, 2].map((i) => bound(i) && (
        <span key={i} className="absolute" style={{ left: (xs[i] + 740 + (i - 1) * 230) / 2, top: (cardTop + cardH + appTop) / 2, transform: 'translate(-50%, -50%)' }}>
          <span className={cn(mono, 'so-pop block rounded-[2px] border border-(--palette-line) bg-(--palette-surface) px-2 py-0.5 text-[11px] text-(--palette-body)')}>api/connections/{r.parts[i].alias}.yaml</span>
        </span>
      ))}
      <AppBlock step={step} top={appTop} />
    </div>
  )
}

function AppBlock({ step, top }: { step: number; top: number }) {
  const kinds = step >= 5, ops = step >= 5, flow = step >= 6, live = step >= 7
  return (
    <div className={cn('absolute left-[360px] w-[760px] rounded-[3px] border-2 bg-(--palette-surface) transition-all duration-500', step >= 1 ? 'border-(--palette-text) shadow-[0_40px_90px_-40px_rgba(0,0,0,.5)]' : 'border-dashed border-(--palette-line)')} style={{ top }}>
      <div className="flex items-center gap-4 border-b border-(--palette-line) px-6 py-4">
        <Tile app="recovery" size={52} />
        <div className="flex-1"><Label>New app</Label><div className="text-[26px] font-extrabold leading-tight tracking-tight">{r.title}</div></div>
        {live ? <span className="so-pop rounded-[3px] bg-(--palette-text) px-3 py-1.5 text-[13px] font-bold text-white">Published · v1</span> : step >= 0 ? <span className={cn(mono, 'flex items-center gap-1.5 text-[12px] text-(--palette-muted)')}><Loader2 className="size-3.5 animate-spin" />Building</span> : null}
      </div>
      <div className="grid grid-cols-[1fr_1fr] divide-x divide-(--palette-line)">
        <div className="px-6 py-4">
          <Label>Kinds</Label>
          <div className="mt-2 space-y-1.5">{r.kinds.map(([k, f], i) => <div key={k} className={cn('leading-tight transition-all duration-500', kinds ? 'opacity-100' : 'translate-y-1 opacity-0')} style={{ transitionDelay: `${i * 120}ms` }}><div className="text-[15px] font-bold">{k}</div><div className={cn(mono, 'text-[11.5px] text-(--palette-muted)')}>{f}</div></div>)}</div>
          <Label className="mt-4 block">Operations</Label>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {r.parts.flatMap((p) => p.ops.map((o) => `${p.alias}.${o}`)).map((o, i) => <span key={o} className={cn(mono, 'rounded-[2px] bg-primary/10 px-1.5 py-0.5 text-[11.5px] text-primary transition-all duration-300', step >= 2 + r.parts.findIndex((p) => o.startsWith(p.alias + '.')) ? 'opacity-100' : 'opacity-0')} style={{ transitionDelay: `${i * 40}ms` }}>{o}</span>)}
            {r.operations.map((o, i) => <span key={o} className={cn(mono, 'rounded-[2px] bg-black/[.05] px-1.5 py-0.5 text-[11.5px] transition-all duration-500', ops ? 'opacity-100' : 'opacity-0')} style={{ transitionDelay: `${200 + i * 80}ms` }}>{o}</span>)}
          </div>
        </div>
        <div className="px-6 py-4">
          <div className="flex items-center gap-2"><Workflow className="size-4 text-(--palette-muted)" /><Label>Workflow · recovery.yaml</Label></div>
          <ol className="relative mt-3 space-y-3">
            {r.workflow.map(([s, op], i) => (
              <li key={s} className={cn('flex items-start gap-3 transition-all duration-500', flow ? 'opacity-100' : 'translate-x-2 opacity-0')} style={{ transitionDelay: `${i * 140}ms` }}>
                <span className={cn('mt-1 flex size-5 shrink-0 items-center justify-center rounded-[2px] text-[11px] font-bold', i === 3 ? 'border-2 border-primary text-primary' : 'bg-(--palette-text) text-white')}>{i + 1}</span>
                <div><div className="text-[14.5px] font-bold leading-tight">{s}</div><div className={cn(mono, 'text-[11.5px] text-primary')}>{op}</div></div>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <div className={cn(mono, 'flex gap-4 border-t border-(--palette-line) px-6 py-3 text-[11px] text-(--palette-muted)')}>
        {['schema.sql', 'openapi.yaml', 'access.fga', 'workflows/recovery.yaml', 'api/connections/ ×3'].map((f, i) => <span key={f} className={cn('flex items-center gap-1 transition-opacity duration-300', step >= (i < 2 ? 5 : i === 3 ? 6 : i === 4 ? 4 : 5) ? 'opacity-100' : 'opacity-30')}><FileCode2 className="size-3" />{f}</span>)}
      </div>
    </div>
  )
}

// It runs: each state of the workflow lights in turn, with what it made.
const BEAT = 1150
function Run() {
  const [at, setAt] = useState(0)
  useEffect(() => { if (at >= 4) return; const t = setTimeout(() => setAt(at + 1), at === 0 ? 500 : BEAT); return () => clearTimeout(t) }, [at])
  const on = (i: number) => at > i
  return (
    <div className="absolute inset-0 flex flex-col justify-center px-12 py-10">
      <div className="flex items-end gap-6">
        <div className="flex-1"><Label>Review Recovery · run 1</Label><h1 className="mt-1 text-[38px] font-extrabold leading-none tracking-[-0.03em]">A 1-star review, recovered</h1></div>
        <div className="flex items-center gap-2">{(['Google', 'Facebook', 'Instagram'] as const).map((c) => <Logo key={c} name={c} size={30} radius={0.2} />)}<span className="ml-1 text-[13px] text-(--palette-muted)">watched by social.onReview</span></div>
      </div>
      <div className="relative mt-12 grid grid-cols-4 gap-6">
        <div className="absolute left-[12.5%] right-[12.5%] top-[15px] h-0.5 bg-(--palette-line)"><div className="h-full origin-left bg-primary transition-transform duration-700 ease-out" style={{ transform: `scaleX(${Math.max(0, Math.min(1, (at - 1) / 3))})` }} /></div>
        {r.workflow.map(([s, op], i) => (
          <div key={s} className="relative flex flex-col items-center text-center">
            <span className={cn('relative z-10 flex size-8 items-center justify-center rounded-[3px] border-2 text-[13px] font-bold transition-all duration-300', on(i) ? (i === 3 ? 'border-primary bg-(--palette-surface) text-primary so-glow' : 'border-primary bg-primary text-white') : 'border-(--palette-line) bg-(--palette-surface) text-(--palette-muted)')}>
              {on(i) && i < 3 ? <Check className="size-4" /> : i + 1}
            </span>
            <div className={cn('mt-2 text-[15px] font-bold transition-opacity', on(i) ? 'opacity-100' : 'opacity-40')}>{s}</div>
            <div className={cn(mono, 'text-[11.5px] transition-opacity', on(i) ? 'text-primary opacity-100' : 'text-(--palette-muted) opacity-40')}>{op}</div>
          </div>
        ))}
      </div>
      <div className="mt-10 grid grid-cols-4 items-start gap-6">
        <Stage on={on(0)}><Review /></Stage>
        <Stage on={on(1)}><Case /></Stage>
        <Stage on={on(2)}><Kiosk /></Stage>
        <Stage on={on(3)}><Reply /></Stage>
      </div>
      <div className={cn(box, 'mt-12 overflow-hidden bg-(--palette-text) text-white')}>
        <div className="flex items-center gap-2 border-b border-white/10 px-5 py-2.5"><Workflow className="size-4 text-primary" /><Label className="text-white/60">Run log · recovery.yaml</Label><span className="flex-1" /><Label className="text-white/40">RecoveryCase rc_1042</Label></div>
        <ol className={cn(mono, 'px-5 py-3 text-[12.5px] leading-[1.9]')}>
          {r.log.map(([t, op, what], i) => (
            <li key={op} className={cn('flex gap-6 transition-all duration-500', on(i) ? 'opacity-100' : 'translate-y-1 opacity-0')}>
              <span className="text-white/40">{t}</span><span className="w-[200px] text-primary">{op}</span><span className="text-white/80">{what}</span>
              {i === 3 && <span className="ml-auto flex items-center gap-1.5 text-primary"><Loader2 className="size-3 animate-spin" />waiting</span>}
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
const Stage = ({ on, children }: { on: boolean; children: ReactNode }) => (
  <div className={cn('transition-all duration-700 ease-out', on ? 'opacity-100' : 'translate-y-4 opacity-0')}>{children}</div>
)

function Review() {
  return (
    <div className={cn(box, 'p-5 shadow-[0_24px_60px_-34px_rgba(0,0,0,.4)]')}>
      <div className="flex items-center gap-3"><Logo name={r.review.channel} size={38} radius={0.2} /><div className="flex-1"><div className="text-[16px] font-bold">{r.review.who}</div><div className={cn(mono, 'text-[11px] text-(--palette-muted)')}>Google review · {r.review.ago}</div></div></div>
      <div className="mt-3"><Stars n={r.review.stars} size={18} /></div>
      <p className="mt-3 text-[19px] font-semibold leading-snug">“{r.review.text}”</p>
      <div className="mt-4 flex gap-1.5">{['1★', 'mentions refund'].map((t) => <span key={t} className={cn(mono, 'flex items-center gap-1 rounded-[2px] bg-primary/10 px-1.5 py-0.5 text-[11px] text-primary')}><Check className="size-3" />{t}</span>)}</div>
    </div>
  )
}

function Case() {
  const f = r.refund
  return (
    <div className={cn(box, 'overflow-hidden shadow-[0_24px_60px_-34px_rgba(0,0,0,.4)]')}>
      <div className="flex items-center gap-3 border-b border-(--palette-line) px-5 py-4"><Tile app="refunds" size={38} /><div className="flex-1"><Label>Refunds · case</Label><div className="text-[22px] font-extrabold leading-tight tracking-tight">{f.id}</div></div></div>
      {/* the case in its four phases, as Refunds' own detail shows a refund (ReUI stepper) */}
      <Phases steps={['Requested', 'Risk checked', 'Awaiting approval', 'Refunded']} at={3} className="border-b border-(--palette-line) px-5 py-3" />
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 px-5 py-4">
        {[['Customer', f.customer], ['Order', f.order], ['Amount', f.amount], ['Risk', f.risk]].map(([k, v]) => <div key={k}><dt><Label>{k}</Label></dt><dd className="text-[16px] font-bold">{v}</dd></div>)}
      </dl>
      <div className="flex items-center gap-2 border-t border-(--palette-line) bg-black/[.025] px-5 py-3 text-[13px]"><Lock className="size-3.5 text-primary" /><span className="font-semibold">{f.reason}</span><span className="text-(--palette-muted)">· waits for an approver</span></div>
    </div>
  )
}

// The returns-desk screen at Riverside: a kiosk, bezel and stand, showing the case.
function Kiosk() {
  const now = useAfter(400)
  return (
    <div className="flex flex-col items-center">
      <div className="w-full rounded-[10px] bg-[#1b1e20] p-3 shadow-[0_30px_60px_-24px_rgba(0,0,0,.55)]">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[3px] bg-(--palette-background) text-(--palette-text)">
          <div className="flex items-center gap-2 bg-(--palette-text) px-3 py-2 text-white"><BrandMark size={20} /><span className="text-[12px] font-bold">{brand.name}</span><span className="flex-1" /><span className={cn(mono, 'text-[10px] text-white/70')}>{r.screen.desk}</span></div>
          <div className="px-4 py-3">
            <Label className="text-primary">Now at the desk</Label>
            <div className={cn('text-[38px] font-extrabold leading-none tracking-[-0.03em] transition-all duration-500', now ? 'opacity-100' : 'translate-y-2 opacity-0')}>{r.refund.id}</div>
            <div className="mt-2 text-[14px] font-bold">{r.screen.line}</div>
            <div className="mt-1 text-[12.5px] text-(--palette-body)">Refund {r.refund.amount} · {r.refund.reason.toLowerCase()}</div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-[1px] bg-black/10"><div className="h-full w-2/3 bg-primary" /></div>
          </div>
        </div>
      </div>
      <div className="h-6 w-10 bg-[#2b2f32]" /><div className="h-2 w-28 rounded-[2px] bg-[#2b2f32]" />
      <div className={cn(mono, 'mt-2 flex items-center gap-1.5 text-[11px] text-(--palette-muted)')}><Monitor className="size-3.5" />{r.screen.place} · devices.showOnScreen</div>
    </div>
  )
}

function Reply() {
  const [text, done] = useTyped(r.reply, 250, 110)
  return (
    <div className={cn(box, 'p-5 shadow-[0_24px_60px_-34px_rgba(0,0,0,.4)]')}>
      <div className="flex items-center gap-3"><BrandMark size={34} /><div className="flex-1"><div className="text-[14.5px] font-bold">Response from the owner</div><div className={cn(mono, 'text-[11px] text-(--palette-muted)')}>Public reply · Google</div></div><Logo name="Google" size={24} radius={0.2} /></div>
      <p className={cn('mt-3 min-h-[120px] text-[14.5px] leading-relaxed text-(--palette-body)', !done && 'so-caret')}>{text}</p>
      <div className="mt-2 flex items-center gap-2 text-[12px] text-(--palette-muted)"><ShieldCheck className="size-3.5 text-emerald-600" />Voice and hard rules checked</div>
      <div className="mt-4 flex items-center gap-2 rounded-[3px] border border-primary bg-primary/[.06] px-3 py-2.5">
        <Lock className="size-4 text-primary" /><span className="flex-1 text-[13.5px] font-bold text-primary">Waiting for approval</span>
        <span className="so-glow flex h-9 items-center gap-1.5 rounded-[3px] bg-primary px-3.5 text-[13px] font-bold text-white"><Send className="size-3.5" />Approve</span>
      </div>
    </div>
  )
}
