// Stand-in: the Refunds app's workflow, its graph on the left lighting up as run 1042 moves through it,
// the run's steps on the right. Plays by itself; finance's approval waits for Dana, then the refund goes out.
import { useEffect, useState } from 'react'
import { BadgeDollarSign, Check, Clock, GitBranch, Landmark, Maximize, Minus, Play, Plus, ShieldCheck, Sparkles, Undo2, UserCheck, Workflow as WorkflowIcon, Zap } from 'lucide-react'
import { Badge } from '@/components/reui/badge'
import { Timeline, TimelineContent, TimelineHeader, TimelineIndicator, TimelineItem, TimelineSeparator, TimelineTitle } from '@/components/reui/timeline'
import { Spinner } from '@/components/ui/spinner'
import { Marker, MarkerContent, MarkerIcon } from '@/components/ui/marker'
import { cn } from '@/lib/utils'
import { data } from '@/brand'

type Node = { id: string; kind: string; label: string; impl: string; icon: typeof Check; tone: string; x: number; y: number }
const nodes: Node[] = [
  { id: 'requested', kind: 'Trigger', label: 'Refund requested', impl: 'refunds.requested', icon: Undo2, tone: 'bg-(--palette-text)', x: 30, y: 320 },
  { id: 'risk', kind: 'Operation', label: 'Check risk', impl: 'customers.getRisk', icon: ShieldCheck, tone: 'bg-(--palette-text)', x: 286, y: 320 },
  { id: 'auto', kind: 'Operation', label: 'Refund now', impl: 'stripe.refunds.create', icon: BadgeDollarSign, tone: 'bg-(--palette-muted)', x: 542, y: 150 },
  { id: 'fraud', kind: 'Connection', label: 'Fraud check', impl: 'stripe.radar.score', icon: Sparkles, tone: 'bg-(--palette-body)', x: 542, y: 490 },
  { id: 'finance', kind: 'Approval', label: 'Finance approves', impl: 'asks Finance · 2 days', icon: UserCheck, tone: 'bg-primary', x: 798, y: 490 },
  { id: 'refund', kind: 'Operation', label: 'Refund issued', impl: 'stripe.refunds.create', icon: Landmark, tone: 'bg-(--palette-text)', x: 1054, y: 320 },
]
const edges: [string, string, string?][] = [['requested', 'risk'], ['risk', 'auto', 'under $50 · low risk'], ['risk', 'fraud', 'otherwise'], ['fraud', 'finance'], ['auto', 'refund'], ['finance', 'refund']]
const path = ['requested', 'risk', 'fraud', 'finance', 'refund']
// when each step of the path finishes, in ms from the start; finance waits for a person
const doneAt = [900, 1900, 2900, 5600, 6700]
const W = 190, H = 92, TOP = 72
const at = (id: string) => nodes.find((n) => n.id === id)!
const curve = (a: string, b: string) => {
  const s = at(a), e = at(b), x1 = s.x + W, y1 = s.y + H / 2, x2 = e.x, y2 = e.y + H / 2, mx = (x1 + x2) / 2
  return { d: `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`, mid: [mx, (y1 + y2) / 2] as const }
}
const Face = ({ name, className }: { name: string; className?: string }) => (
  <span className={cn('inline-flex size-5 items-center justify-center rounded-full bg-gradient-to-br text-[9px] font-semibold text-white', name === data.people.agent.name ? 'from-(--palette-text) to-(--palette-body)' : 'from-rose-400 to-orange-400', className)}>{name.split(' ').map((p) => p[0]).join('')}</span>
)

export function Workflow() {
  const { run } = data, steps = run.steps, approver = data.people.approver.name
  const [t, setT] = useState(0)
  useEffect(() => {
    const start = performance.now()
    const id = setInterval(() => setT(performance.now() - start), 100)
    return () => clearInterval(id)
  }, [])
  const step = doneAt.filter((d) => t >= d).length
  const done = new Set(path.slice(0, step))
  const current = path[step]
  const waiting = current === 'finance'
  const finished = step === path.length
  const status = finished ? { label: 'Succeeded', dot: 'bg-emerald-500', text: 'text-emerald-700', bg: 'bg-emerald-500/10 ring-emerald-500/20' }
    : waiting ? { label: 'Waiting for approval', dot: 'bg-amber-500', text: 'text-amber-700', bg: 'bg-amber-500/10 ring-amber-500/25' }
    : { label: 'Running', dot: 'bg-primary', text: 'text-primary', bg: 'bg-primary/10 ring-primary/20' }
  const secs = Math.min(t, doneAt[doneAt.length - 1]) / 1000

  return (
    <div className="flex h-full bg-background text-foreground">
      <div className="relative min-w-0 flex-1 overflow-hidden border-r bg-zinc-50/70 bg-[radial-gradient(color-mix(in_oklab,var(--border)_90%,transparent)_1.2px,transparent_1.2px)] [background-size:24px_24px]">
        {/* header: the workflow, and run 1042 with its status and duration */}
        <div className="absolute inset-x-0 top-0 z-10 flex h-[72px] items-center gap-4 border-b bg-background/80 px-6 backdrop-blur-md">
          <span className="flex size-10 items-center justify-center rounded-xl bg-(--palette-text) text-white shadow-md shadow-primary/25"><WorkflowIcon className="size-5" /></span>
          <div className="min-w-0">
            <div className="flex items-center gap-2"><h2 className="text-lg font-semibold tracking-tight">Refunds</h2><Badge variant="success-light" size="sm">Published</Badge><span className="font-mono text-xs text-muted-foreground">workflows/refund.yaml</span></div>
            <p className="text-xs text-muted-foreground">Checks risk, refunds small orders at once, sends the rest through fraud and finance.</p>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <span className={cn('inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset transition-colors duration-500', status.bg, status.text)}>
              <span className="relative flex size-2">{!finished && <span className={cn('absolute inset-0 animate-ping rounded-full opacity-60', status.dot)} />}<span className={cn('relative size-2 rounded-full', status.dot)} /></span>
              Run {run.id} · {status.label}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border bg-background px-3 py-1 font-mono text-xs tabular-nums text-muted-foreground"><Clock className="size-3.5" />{secs.toFixed(1)}s</span>
          </div>
        </div>

        {/* edges: dashed when untaken, lit along the run's path, a pulse travelling the edge in flight */}
        <svg className="absolute inset-0 size-full" style={{ top: TOP }}>
          <defs>
            <linearGradient id="wf-lit" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1300" y2="0"><stop offset="0" stopColor="var(--color-primary)" /><stop offset="1" stopColor="var(--color-primary)" /></linearGradient>
            <filter id="wf-glow" filterUnits="userSpaceOnUse" x="0" y="0" width="1400" height="900"><feGaussianBlur stdDeviation="4" /></filter>
          </defs>
          {edges.map(([a, b]) => {
            const { d } = curve(a, b)
            const lit = done.has(a) && (done.has(b) || current === b)
            const flying = done.has(a) && current === b
            const skipped = (a === 'risk' && b === 'auto' || a === 'auto') && done.has('risk')
            return (
              <g key={a + b}>
                <path d={d} fill="none" stroke="var(--color-border)" strokeWidth={2} strokeDasharray="5 6" className={cn('transition-opacity duration-700', (lit || skipped) && 'opacity-40')} />
                {lit && <path d={d} fill="none" stroke="url(#wf-lit)" strokeWidth={6} opacity={0.18} filter="url(#wf-glow)" />}
                {lit && <path d={d} fill="none" stroke="url(#wf-lit)" strokeWidth={3} strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={0} className="[animation:wf-draw_.6s_ease-out]" />}
                {lit && <path d={d} fill="none" stroke="white" strokeOpacity={0.7} strokeWidth={1.5} strokeDasharray="2 14"><animate attributeName="stroke-dashoffset" from="32" to="0" dur="0.8s" repeatCount="indefinite" /></path>}
                {flying && (
                  <g>
                    <circle r="10" fill="var(--color-primary)" opacity="0.25" filter="url(#wf-glow)"><animateMotion dur="1.1s" repeatCount="indefinite" path={d} /></circle>
                    <circle r="4.5" fill="white" stroke="var(--color-primary)" strokeWidth="2.5"><animateMotion dur="1.1s" repeatCount="indefinite" path={d} /></circle>
                  </g>
                )}
              </g>
            )
          })}
        </svg>
        <style>{'@keyframes wf-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}'}</style>

        <div className="absolute inset-0" style={{ top: TOP }}>
          {/* branch labels */}
          {edges.filter((e) => e[2]).map(([a, b, label]) => {
            const { mid } = curve(a, b)
            const taken = done.has(a) && (done.has(b) || current === b)
            return (
              <span key={label} style={{ left: mid[0], top: mid[1] }}
                className={cn('absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border bg-background px-2.5 py-0.5 text-[11px] font-medium shadow-xs transition-colors duration-500',
                  taken ? 'border-primary/30 text-primary' : 'text-muted-foreground')}>
                <GitBranch className="mr-1 inline size-3" />{label}
              </span>
            )
          })}
          {nodes.map((n) => {
            const state = done.has(n.id) ? 'done' : current === n.id ? (waiting ? 'waiting' : 'active') : n.id === 'auto' && done.has('risk') ? 'skipped' : 'idle'
            const Icon = n.icon
            return (
              <div key={n.id} style={{ left: n.x, top: n.y, width: W, height: H }}
                className={cn('absolute flex flex-col justify-between rounded-md border bg-card p-3 shadow-[0_1px_2px_rgba(15,23,42,0.05),0_10px_30px_-18px_rgba(15,23,42,0.35)] transition-all duration-500',
                  state === 'active' && 'scale-[1.04] border-primary/60 shadow-[0_0_0_4px_color-mix(in_oklab,var(--color-primary)_15%,transparent),0_18px_40px_-16px_color-mix(in_oklab,var(--color-primary)_55%,transparent)]',
                  state === 'waiting' && 'scale-[1.04] border-amber-400 shadow-[0_0_0_4px_rgba(245,158,11,0.15),0_18px_40px_-16px_rgba(245,158,11,0.5)]',
                  state === 'done' && 'border-primary/30',
                  state === 'skipped' && 'opacity-45 saturate-0')}>
                <div className="flex items-center gap-2">
                  <span className={cn('flex size-7 items-center justify-center rounded-lg text-white shadow-sm', n.tone)}><Icon className="size-3.5" /></span>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{n.kind}</span>
                  <span className="ml-auto">
                    {state === 'done' && <span className="flex size-5 items-center justify-center rounded-full bg-emerald-500 text-white animate-in zoom-in"><Check className="size-3" strokeWidth={3} /></span>}
                    {state === 'active' && <Spinner className="size-4 text-primary" />}
                    {state === 'waiting' && <span className="flex items-center gap-1 rounded-full bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-700"><Face name={approver} className="size-3.5 text-[6px]" />Waiting</span>}
                    {state === 'skipped' && <span className="text-[10px] text-muted-foreground">Skipped</span>}
                  </span>
                </div>
                <div>
                  <div className="truncate text-sm font-semibold tracking-tight">{n.label}</div>
                  <div className="truncate font-mono text-[11px] text-muted-foreground">{n.impl}</div>
                </div>
              </div>
            )
          })}
        </div>

        {/* zoom controls and minimap */}
        <div className="absolute bottom-5 left-5 flex flex-col overflow-hidden rounded-xl border bg-background/90 shadow-sm backdrop-blur">
          {[Plus, Minus, Maximize].map((I, i) => <button key={i} className="flex size-9 items-center justify-center border-b text-muted-foreground last:border-0 hover:bg-muted"><I className="size-4" /></button>)}
        </div>
        <div className="absolute bottom-5 left-[72px] rounded-lg border bg-background/90 px-2.5 py-1 font-mono text-[11px] text-muted-foreground shadow-sm backdrop-blur">100%</div>
        <div className="absolute bottom-5 right-5 h-[118px] w-[200px] overflow-hidden rounded-xl border bg-background/90 p-2 shadow-sm backdrop-blur">
          <svg viewBox="0 100 1290 520" className="size-full">
            {edges.map(([a, b]) => <path key={a + b} d={curve(a, b).d} fill="none" strokeWidth={8} className={done.has(a) && (done.has(b) || current === b) ? 'stroke-primary' : 'stroke-border'} />)}
            {nodes.map((n) => <rect key={n.id} x={n.x} y={n.y} width={W} height={H} rx={18} className={cn(done.has(n.id) ? 'fill-primary' : current === n.id ? (waiting ? 'fill-amber-400' : 'fill-primary/60') : 'fill-muted-foreground/25')} />)}
            <rect x="4" y="104" width="1282" height="512" rx="20" fill="none" className="stroke-primary/50" strokeWidth={8} />
          </svg>
        </div>
      </div>

      {/* the run: who or what did each step, and when */}
      <aside className="flex w-[400px] shrink-0 flex-col">
        <div className="border-b px-6 pb-5 pt-6">
          <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><Play className="size-3.5" />Run {run.id}<span className="text-border">/</span>Started {run.started}</div>
          <div className="mt-1.5 text-xl font-semibold tracking-tight">{run.title}</div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[['Trigger', 'event'], ['Steps', `${step}/${path.length}`], ['Path', 'via finance']].map(([k, v]) => (
              <div key={k} className="rounded-xl border bg-muted/30 px-3 py-2"><div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{k}</div><div className="text-sm font-medium tabular-nums">{v}</div></div>
            ))}
          </div>
        </div>
        {/* the calls the run made, as a tool-call log */}
        <div className="space-y-1.5 border-b px-6 py-3">
          <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">Calls</div>
          {[['customers.getRisk', ShieldCheck, 1], ['stripe.radar.score', Sparkles, 3], ['finance · asks ' + approver.split(' ')[0], UserCheck, 4], ['stripe.refunds.create', Landmark, 5]].filter(([, , k]) => step >= (k as number) - (k === 4 ? 1 : 0)).map(([label, I]) => {
            const Icon = I as typeof Check
            return <Marker key={label as string} className="animate-in fade-in slide-in-from-bottom-1"><MarkerIcon><Icon /></MarkerIcon><MarkerContent className="font-mono text-xs">{label as string}</MarkerContent></Marker>
          })}
        </div>
        <div className="min-h-0 flex-1 overflow-auto px-6 py-5">
          <Timeline value={step}>
            {steps.map((s, i) => {
              const state = i < step ? 'done' : i === step ? (i === 3 ? 'waiting' : 'active') : 'idle'
              return (
                <TimelineItem key={s.title} step={i + 1} className={cn('ms-10 pb-6 transition-opacity duration-500', state === 'idle' && 'opacity-45')}>
                  <TimelineHeader>
                    <TimelineSeparator className="group-data-[orientation=vertical]/timeline:-left-7 group-data-[orientation=vertical]/timeline:h-[calc(100%-1.5rem-0.25rem)] group-data-[orientation=vertical]/timeline:translate-y-7" />
                    <div className="flex items-baseline justify-between gap-2">
                      <TimelineTitle className="text-sm font-semibold tracking-tight">{state === 'waiting' ? s.wait : s.title}</TimelineTitle>
                      <span className="font-mono text-[11px] tabular-nums text-muted-foreground">{state === 'done' ? s.at : state === 'idle' ? '' : 'now'}</span>
                    </div>
                    <TimelineIndicator className={cn('flex size-6 items-center justify-center border-none transition-colors duration-500 group-data-[orientation=vertical]/timeline:-left-7',
                      state === 'done' ? 'bg-emerald-500 text-white' : state === 'waiting' ? 'bg-amber-500/15 text-amber-600 ring-4 ring-amber-500/10' : state === 'active' ? 'bg-primary/10 text-primary ring-4 ring-primary/10' : 'bg-muted text-muted-foreground')}>
                      {state === 'done' ? <Check className="size-3.5" strokeWidth={3} /> : state === 'waiting' ? <Clock className="size-3.5 animate-pulse" /> : state === 'active' ? <Spinner className="size-3.5" /> : <span className="size-1.5 rounded-full bg-muted-foreground/40" />}
                    </TimelineIndicator>
                  </TimelineHeader>
                  <TimelineContent className="mt-1.5 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      {s.face ? <Face name={s.who} /> : <span className="flex size-5 items-center justify-center rounded-md bg-muted"><Zap className="size-3" /></span>}
                      <span className={cn(!s.face && 'font-mono')}>{s.who}</span>
                    </div>
                    {state === 'waiting'
                      ? <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 px-3 py-2 text-xs text-amber-800">Finance approves refunds over $50. {approver.split(' ')[0]} has been asked on their desktop.</div>
                      : state !== 'idle' && <div className={cn('text-sm text-foreground/80', i === 3 && 'rounded-xl border bg-muted/40 px-3 py-2 italic')}>{state === 'done' ? s.note : i === 3 ? '' : 'Running…'}</div>}
                  </TimelineContent>
                </TimelineItem>
              )
            })}
          </Timeline>
        </div>
      </aside>
    </div>
  )
}
