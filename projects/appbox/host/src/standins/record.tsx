// Stand-in: the record of chats and runs (beat "On the record"): every turn and run, who acted and as whom,
// what it touched, its tokens, latency and cost; filters by member, assistant, app and date; totals that follow
// the filters; a turn opened into its steps, its operation calls and its model calls; an export.
// Capabilities: Assistants 4 (read the team's chats), Assistant tray 6 (chat status), CONTEXT.md's Model call and Step.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Bot, Check, ChevronDown, ChevronRight, CircleDot, Cpu, Download, FileJson, FileSpreadsheet, Filter, MessageSquare, Play, Search, Sparkles, Workflow, X, Zap } from 'lucide-react'
import { brand, BrandMark } from '@/brand'
import { cn } from '@/lib/utils'
import { Donut } from './kit'
import { record, type RecordRow, type RecordStep } from '../../../data/library'

const Label = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cn('font-mono text-[10.5px] font-medium uppercase tracking-[0.14em]', className)}>{children}</div>
const money = (n: number) => (n === 0 ? '$0.000' : `$${n.toFixed(3)}`)
const k = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n))
const secs = (ms: number) => `${(ms / 1000).toFixed(2)}s`

// A number that runs to its new value.
function useRun(to: number, ms = 600) {
  const [v, setV] = useState(to)
  const from = useRef(to)
  useEffect(() => {
    const start = performance.now(), a = from.current
    let raf = 0
    const tick = (t: number) => { const p = Math.min(1, (t - start) / ms), e = 1 - (1 - p) ** 3; const x = a + (to - a) * e; setV(x); from.current = x; if (p < 1) raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [to, ms])
  return v
}
function Total({ label, value, fmt, accent }: { label: string; value: number; fmt: (n: number) => string; accent?: boolean }) {
  const v = useRun(value)
  return (
    <div className="px-6 py-4">
      <Label className="text-(--palette-muted)">{label}</Label>
      <div className={cn('mt-1 text-[34px] font-extrabold leading-none tracking-tight tabular-nums', accent && 'text-primary')}>{fmt(v)}</div>
    </div>
  )
}

type Menu = 'member' | 'assistant' | 'app' | 'range'
const initials = (n: string) => n.split(' ').filter((p) => /^[A-Z]/.test(p)).map((p) => p[0]).join('').slice(0, 2)
function Face({ name, size = 22 }: { name: string; size?: number }) {
  const bot = record.assistants.includes(name)
  return <span className={cn('flex shrink-0 items-center justify-center font-mono font-semibold text-white', bot ? 'rounded-[3px]' : 'rounded-full')} style={{ width: size, height: size, fontSize: size * 0.4, background: bot ? 'var(--primary)' : 'var(--palette-text)' }}>{bot ? <Sparkles style={{ width: size * 0.55, height: size * 0.55 }} /> : initials(name)}</span>
}

export function RecordPage() {
  const [f, setF] = useState<Record<Menu, string | null>>({ member: null, assistant: null, app: null, range: 'Last 7 days' })
  const [menu, setMenu] = useState<Menu | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)
  const [exported, setExported] = useState<string | null>(null)
  const rows = record.rows.filter((r) => (!f.member || r.actor === f.member) && (!f.assistant || r.assistant === f.assistant) && (!f.app || r.app.includes(f.app)) && (f.range !== 'Today' || r.day === 'Today'))
  const sum = (key: 'ops' | 'models' | 'tokens' | 'cost') => rows.reduce((a, r) => a + r[key], 0)
  const opts: Record<Menu, string[]> = { member: record.members, assistant: record.assistants, app: record.apps, range: record.ranges }
  const name: Record<Menu, string> = { member: 'Member', assistant: 'Assistant', app: 'App', range: 'Date' }
  const row = record.rows.find((r) => r.id === open)
  useEffect(() => { if (exported) { const t = setTimeout(() => setExported(null), 2600); return () => clearTimeout(t) } }, [exported])

  return (
    <div className="flex h-full flex-col bg-(--palette-background) text-(--palette-text)" style={{ backgroundImage: brand.wallpaper }} onClick={() => { setMenu(null); setExporting(false) }}>
      {/* header */}
      <header className="flex h-16 shrink-0 items-center gap-4 border-b border-(--palette-line) bg-(--palette-background)/90 px-8 backdrop-blur">
        <BrandMark size={32} />
        <div>
          <Label className="text-primary">{brand.name} · Record</Label>
          <div className="text-[17px] font-extrabold tracking-tight">Every chat and every run, on the record</div>
        </div>
        <div className="ml-auto flex w-[360px] items-center gap-2 rounded-[3px] border border-(--palette-line) bg-white px-3 py-2 text-[13px] text-(--palette-muted)"><Search className="size-4" />Search turns, operations, instances<kbd className="ml-auto rounded-[2px] border border-(--palette-line) px-1 font-mono text-[10px]">/</kbd></div>
        <div className="relative" onClick={(e) => e.stopPropagation()}>
          <button onClick={() => setExporting(!exporting)} className="flex h-9 items-center gap-2 rounded-[3px] bg-(--palette-text) px-4 text-[13px] font-semibold text-white shadow-sm transition hover:bg-black"><Download className="size-4" />Export<ChevronDown className="size-3.5 opacity-70" /></button>
          {exporting && (
            <div className="absolute right-0 top-11 z-30 w-[300px] rounded-[4px] border border-(--palette-line) bg-white p-1.5 shadow-xl animate-in fade-in slide-in-from-top-1 duration-150">
              <Label className="px-2.5 pb-1.5 pt-1 text-(--palette-muted)">{rows.length} {rows.length === 1 ? 'entry' : 'entries'} · as filtered</Label>
              {[[FileSpreadsheet, 'CSV', 'One row a step, for a spreadsheet'], [FileJson, 'JSON', 'Turns, steps and model calls, nested']].map(([I, l, d]) => { const Icon = I as typeof Download; return (
                <button key={l as string} onClick={() => { setExporting(false); setExported(`record-2026-10-13.${(l as string).toLowerCase()}`) }} className="flex w-full items-center gap-3 rounded-[3px] px-2.5 py-2 text-left hover:bg-(--palette-background)">
                  <Icon className="size-4 text-primary" /><span><span className="block text-[13px] font-semibold">Export as {l as string}</span><span className="block text-[11.5px] text-(--palette-muted)">{d as string}</span></span>
                </button>
              ) })}
            </div>
          )}
        </div>
      </header>

      {/* filters */}
      <div className="flex shrink-0 items-center gap-2 border-b border-(--palette-line) px-8 py-3">
        <Filter className="mr-1 size-4 text-(--palette-muted)" />
        {(['member', 'assistant', 'app', 'range'] as Menu[]).map((m) => (
          <div key={m} className="relative" onClick={(e) => e.stopPropagation()}>
            <button aria-label={`Filter by ${name[m]}`} onClick={() => setMenu(menu === m ? null : m)}
              className={cn('flex h-8 items-center gap-1.5 rounded-[3px] border px-3 text-[13px] transition', f[m] && m !== 'range' ? 'border-primary bg-primary/10 text-(--palette-text)' : 'border-(--palette-line) bg-white')}>
              <span className="text-(--palette-muted)">{name[m]}</span><span className="font-semibold">{f[m] ?? 'All'}</span><ChevronDown className="size-3.5 text-(--palette-muted)" />
            </button>
            {menu === m && (
              <div className="absolute left-0 top-10 z-30 w-[240px] rounded-[4px] border border-(--palette-line) bg-white p-1.5 shadow-xl animate-in fade-in slide-in-from-top-1 duration-150">
                {m !== 'range' && <button onClick={() => { setF({ ...f, [m]: null }); setMenu(null) }} className="flex w-full items-center gap-2 rounded-[3px] px-2.5 py-1.5 text-left text-[13px] hover:bg-(--palette-background)"><Check className={cn('size-3.5 text-primary', f[m] && 'opacity-0')} />All</button>}
                {opts[m].map((o) => (
                  <button key={o} onClick={() => { setF({ ...f, [m]: o }); setMenu(null); setOpen(null) }} className="flex w-full items-center gap-2 rounded-[3px] px-2.5 py-1.5 text-left text-[13px] hover:bg-(--palette-background)">
                    <Check className={cn('size-3.5 text-primary', f[m] !== o && 'opacity-0')} />{m === 'member' || m === 'assistant' ? <Face name={o} size={18} /> : null}{o}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
        {(f.member || f.assistant || f.app) && <button onClick={() => setF({ ...f, member: null, assistant: null, app: null })} className="flex h-8 items-center gap-1 rounded-[3px] px-2 text-[12.5px] text-(--palette-muted) hover:text-(--palette-text)"><X className="size-3.5" />Clear</button>}
        <span className="ml-auto font-mono text-[11px] uppercase tracking-[0.14em] text-(--palette-muted)">{rows.filter((r) => r.kind === 'turn').length} turns · {rows.filter((r) => r.kind === 'run').length} runs</span>
      </div>

      {/* totals, as filtered */}
      <div className="grid shrink-0 grid-cols-6 divide-x divide-(--palette-line) border-b border-(--palette-line) bg-white/70">
        <Total label="Turns" value={rows.filter((r) => r.kind === 'turn').length} fmt={(n) => String(Math.round(n))} />
        <Total label="Runs" value={rows.filter((r) => r.kind === 'run').length} fmt={(n) => String(Math.round(n))} />
        <Total label="Operation calls" value={sum('ops')} fmt={(n) => String(Math.round(n))} />
        <Total label="Model calls" value={sum('models')} fmt={(n) => String(Math.round(n))} />
        <Total label="Tokens" value={sum('tokens')} fmt={(n) => `${n.toFixed(1)}k`} />
        <Total label="Cost" value={sum('cost')} fmt={money} accent />
      </div>

      <div className={cn('grid min-h-0 flex-1 transition-[grid-template-columns] duration-500', row ? 'grid-cols-[minmax(0,1fr)_880px]' : 'grid-cols-[minmax(0,1fr)_0px]')}>
        {/* the timeline of turns and runs */}
        <main className="min-h-0 overflow-auto px-8 py-5">
          {(['Today', 'Yesterday'] as const).map((day) => {
            const list = rows.filter((r) => r.day === day)
            if (!list.length) return null
            return (
              <section key={day} className="mb-5">
                <Label className="mb-2 text-(--palette-muted)">{day} · Oct {day === 'Today' ? 13 : 12}</Label>
                <div className="overflow-hidden rounded-[4px] border border-(--palette-line) bg-white">
                  {list.map((r) => <Row key={r.id} r={r} open={open === r.id} narrow={!!row} onOpen={() => setOpen(open === r.id ? null : r.id)} />)}
                </div>
              </section>
            )
          })}
        </main>
        <aside className="min-h-0 overflow-hidden border-l border-(--palette-line) bg-white">
          {row && <Detail key={row.id} r={row} onClose={() => setOpen(null)} />}
        </aside>
      </div>

      {exported && (
        <div className="fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-[4px] bg-(--palette-text) px-4 py-3 text-[13px] text-white shadow-2xl animate-in fade-in slide-in-from-bottom-2">
          <Check className="size-4 text-primary" />Exported <span className="font-mono">{exported}</span><span className="text-white/50">· {rows.length} entries, every step</span>
        </div>
      )}
    </div>
  )
}

function Row({ r, open, narrow, onOpen }: { r: RecordRow; open: boolean; narrow: boolean; onOpen: () => void }) {
  return (
    <button onClick={onOpen} aria-label={r.title}
      className={cn('relative grid w-full items-center gap-4 border-b border-(--palette-line) px-4 py-3 text-left transition last:border-0 animate-in fade-in duration-300', narrow ? 'grid-cols-[52px_minmax(0,1fr)_86px_70px]' : 'grid-cols-[52px_minmax(0,1.4fr)_minmax(0,0.9fr)_minmax(0,1fr)_86px_86px_70px]', open ? 'bg-primary/[0.07]' : 'hover:bg-(--palette-background)')}>
      {open && <span className="absolute inset-y-0 left-0 w-[3px] bg-primary" />}
      <span className="font-mono text-[12px] tabular-nums text-(--palette-muted)">{r.at}</span>
      <span className="min-w-0">
        <span className="flex items-center gap-2">
          <span className={cn('rounded-[2px] px-1.5 py-px font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em]', r.kind === 'turn' ? 'bg-(--palette-text) text-white' : 'border border-(--palette-text) text-(--palette-text)')}>{r.kind}</span>
          <span className="truncate text-[14px] font-semibold">{r.title}</span>
        </span>
        <span className="mt-1 flex items-center gap-1.5 text-[12.5px] text-(--palette-body)">
          {r.assistant ? <><Face name={r.assistant} size={16} /><b className="font-semibold">{r.assistant}</b><span className="text-(--palette-muted)">as</span><Face name={r.actor} size={16} />{r.actor}</> : <><Workflow className="size-3.5 text-(--palette-muted)" /><span className="text-(--palette-muted)">started by</span>{r.actor}</>}
        </span>
      </span>
      {!narrow && <span className="flex flex-wrap gap-1">{r.app.map((a) => <span key={a} className="rounded-[2px] border border-(--palette-line) px-1.5 py-px font-mono text-[10.5px] uppercase tracking-wider text-(--palette-body)">{a}</span>)}</span>}
      {!narrow && <span className="min-w-0 truncate font-mono text-[11.5px] text-(--palette-muted)">{r.touched.slice(0, 2).join(' · ') || '—'}</span>}
      {!narrow && <span className="text-right font-mono text-[12px] tabular-nums text-(--palette-body)">{r.tokens ? `${r.tokens.toFixed(1)}k tok` : '—'}</span>}
      <span className="text-right font-mono text-[12.5px] font-semibold tabular-nums">{money(r.cost)}</span>
      <span className={cn('flex items-center justify-end gap-1.5 font-mono text-[10.5px] uppercase tracking-wider', r.status === 'waiting' ? 'text-primary' : r.status === 'failed' ? 'text-rose-600' : 'text-(--palette-muted)')}><span className={cn('size-1.5 rounded-full', r.status === 'waiting' ? 'animate-pulse bg-primary' : r.status === 'failed' ? 'bg-rose-500' : 'bg-emerald-500')} />{r.status}</span>
    </button>
  )
}

// A turn opened: its steps in order, each call and each model call with its own tokens, latency and cost.
function Detail({ r, onClose }: { r: RecordRow; onClose: () => void }) {
  const full = r.id === 'acme'
  const steps: RecordStep[] = full ? record.acme.steps : [
    { t: 'said', who: r.actor, text: r.title, at: `${r.at}:02` },
    { t: 'model', n: 1, route: 'anthropic / claude-sonnet-5.5', tokensIn: Math.round(r.tokens * 600), tokensOut: Math.round(r.tokens * 60), ms: Math.round(r.ms * 0.4), cost: r.cost * 0.6 },
    { t: 'call', app: r.app[0], op: r.app[0] === 'Refunds' ? 'listRefunds' : 'list_issues', impl: 'generated', args: '{ }', result: r.touched[0] ?? 'ok', ms: 140, touched: r.touched.slice(0, 1).map((x) => [x.split(' ')[0], x.split(' ').slice(1).join(' '), 'read'] as [string, string, 'read']) },
  ]
  const [shown, setShown] = useState<Set<number>>(new Set())
  const [costs, setCosts] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)
  const models = steps.flatMap((s, i) => (s.t === 'model' ? [{ i, label: `Call ${s.n}`, route: s.route, cost: s.cost }] : s.t === 'call' && s.inner ? [{ i, label: `${s.op} prompt`, route: s.inner.route, cost: s.inner.cost }] : []))
  const tokensIn = steps.reduce((a, s) => a + (s.t === 'model' ? s.tokensIn : s.t === 'call' && s.inner ? s.inner.tokensIn : 0), 0)
  const tokensOut = steps.reduce((a, s) => a + (s.t === 'model' ? s.tokensOut : s.t === 'call' && s.inner ? s.inner.tokensOut : 0), 0)
  const all = shown.size === steps.length
  const toggle = (i: number) => setShown((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n })
  return (
    <div className="flex h-full w-[880px] flex-col animate-in fade-in slide-in-from-right-4 duration-500">
      <div className="border-b border-(--palette-line) px-7 pb-5 pt-5">
        <div className="flex items-center gap-2">
          <Label className="text-primary">{r.kind === 'turn' ? `Turn ${full ? record.acme.turn : 1} · ${full ? record.acme.chat : r.title}` : r.title}</Label>
          <button aria-label="Close" onClick={onClose} className="ml-auto rounded-[3px] p-1 text-(--palette-muted) hover:bg-(--palette-background)"><X className="size-4" /></button>
        </div>
        <h2 className="mt-1.5 text-[24px] font-extrabold leading-tight tracking-tight">{r.title}</h2>
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px]">
          {r.assistant && <span className="flex items-center gap-1.5"><Face name={r.assistant} size={20} /><b>{r.assistant}</b><span className="text-(--palette-muted)">as</span><Face name={r.actor} size={20} /><b>{r.actor}</b></span>}
          <span className="flex items-center gap-1.5 text-(--palette-body)"><Cpu className="size-3.5 text-(--palette-muted)" />{full ? record.acme.model : 'claude-sonnet-5.5'}</span>
          <span className="font-mono text-[12px] text-(--palette-muted)">{r.at}:07 · {secs(r.ms)}</span>
          <span className={cn('ml-auto flex items-center gap-1.5 rounded-[2px] px-2 py-0.5 font-mono text-[10.5px] uppercase tracking-wider', r.status === 'waiting' ? 'bg-primary/10 text-primary' : 'bg-(--palette-background) text-(--palette-muted)')}><CircleDot className="size-3" />{r.status === 'waiting' ? 'Waiting on approval' : r.status}</span>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {r.touched.map((t) => <span key={t} className="rounded-[2px] bg-(--palette-background) px-2 py-0.5 font-mono text-[11px] text-(--palette-body) ring-1 ring-(--palette-line)">{t}</span>)}
        </div>
      </div>

      <div className="flex items-center gap-3 px-7 pb-1 pt-4">
        <Label className="text-(--palette-muted)">{steps.length} steps · {steps.filter((s) => s.t === 'call').length} operation calls · {models.length} model calls</Label>
        <button onClick={() => setShown(all ? new Set() : new Set(steps.map((_, i) => i)))} className="ml-auto flex items-center gap-1 rounded-[3px] border border-(--palette-line) px-2.5 py-1 text-[12px] font-medium hover:border-primary/50">{all ? 'Collapse all' : 'Expand all'}<ChevronDown className={cn('size-3.5 transition', all && 'rotate-180')} /></button>
      </div>

      <div ref={scroller} className="relative min-h-0 flex-1 overflow-auto px-7 pb-4 pt-2">
        <span className="absolute bottom-6 left-[43px] top-4 w-px bg-(--palette-line)" />
        {steps.map((s, i) => <Step key={i} s={s} open={shown.has(i)} lit={costs && (s.t === 'model' || (s.t === 'call' && !!s.inner))} actor={r.actor} onToggle={() => toggle(i)} />)}
      </div>

      {/* the turn's total: each model call's cost, summed */}
      <div className="relative border-t border-(--palette-line) bg-(--palette-background)">
        {costs && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-(--palette-line) bg-white px-7 py-3 font-mono text-[12.5px] animate-in fade-in slide-in-from-bottom-2 duration-300">
            <Donut slices={models.map((m) => ({ name: m.label, value: m.cost }))} total={String(models.length)} label="calls" className="mr-2 size-[64px]" />
            {models.map((m, i) => (
              <span key={m.label} className="flex items-center gap-2">{i > 0 && <span className="text-(--palette-muted)">+</span>}<span className="rounded-[3px] bg-primary/10 px-2 py-1"><span className="text-(--palette-body)">{m.label}</span> <b className="text-primary">{money(m.cost)}</b></span></span>
            ))}
            <span className="text-(--palette-muted)">=</span><b className="rounded-[3px] bg-primary px-2 py-1 text-white">{money(r.cost)}</b>
          </div>
        )}
        <button onClick={() => { if (!costs) { setShown(new Set()); scroller.current?.scrollTo({ top: 0, behavior: 'smooth' }) } setCosts(!costs) }} aria-label="Total cost" className="flex w-full items-center gap-6 px-7 py-4 text-left">
          <span><Label className="text-(--palette-muted)">Model calls</Label><span className="text-[20px] font-extrabold tabular-nums">{models.length}</span></span>
          <span><Label className="text-(--palette-muted)">Tokens in · out</Label><span className="text-[20px] font-extrabold tabular-nums">{k(tokensIn)} · {k(tokensOut)}</span></span>
          <span><Label className="text-(--palette-muted)">Latency</Label><span className="text-[20px] font-extrabold tabular-nums">{secs(r.ms)}</span></span>
          <span className="ml-auto text-right"><Label className="text-primary">Total cost {costs ? '' : '· by call'}</Label><span className={cn('block text-[34px] font-extrabold leading-none tabular-nums transition', costs && 'text-primary')}>{money(r.cost)}</span></span>
        </button>
      </div>
    </div>
  )
}

const implTone: Record<string, string> = { generated: 'text-(--palette-muted) ring-(--palette-line)', 'connection operation': 'text-(--palette-text) ring-(--palette-text)/30', prompt: 'text-primary ring-primary/30', Go: 'text-(--palette-body) ring-(--palette-body)/30' }
function Step(p: { s: RecordStep; open: boolean; lit: boolean; actor: string; onToggle: () => void }) {
  const el = useRef<HTMLDivElement>(null)
  useEffect(() => { if (p.open) setTimeout(() => el.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60) }, [p.open])
  return <div ref={el}><StepBody {...p} /></div>
}
function StepBody({ s, open, lit, actor, onToggle }: { s: RecordStep; open: boolean; lit: boolean; actor: string; onToggle: () => void }) {
  const dot = (icon: ReactNode, cls?: string) => <span className={cn('relative z-10 flex size-[30px] shrink-0 items-center justify-center rounded-[3px] border bg-white', cls)}>{icon}</span>
  if (s.t === 'said') return (
    <div className="flex gap-3 py-2">
      {dot(s.who === 'Refunds Desk' ? <Sparkles className="size-4 text-primary" /> : <MessageSquare className="size-4" />, 'border-(--palette-line)')}
      <div className="min-w-0 flex-1 rounded-[4px] border border-(--palette-line) bg-(--palette-background) px-3.5 py-2.5">
        <div className="flex items-center gap-2 text-[12px]"><b>{s.who}</b><span className="font-mono text-(--palette-muted)">{s.at}</span></div>
        <div className="mt-0.5 text-[13.5px] leading-snug">{s.text}</div>
      </div>
    </div>
  )
  if (s.t === 'ask') return (
    <div className="flex gap-3 py-2">
      {dot(<Play className="size-3.5 text-primary" />, 'border-primary/50')}
      <div className="flex flex-1 items-center gap-3 rounded-[4px] border border-dashed border-primary/60 bg-primary/[0.05] px-3.5 py-2.5 text-[13.5px]"><span className="font-semibold">Asked {actor.split(' ')[0]}:</span>{s.text}<span className="ml-auto flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider text-primary"><span className="size-1.5 animate-pulse rounded-full bg-primary" />waiting</span></div>
    </div>
  )
  if (s.t === 'model') return (
    <div className="py-1.5">
      <button onClick={onToggle} aria-label={`Model call ${s.n}`} className="flex w-full items-center gap-3 text-left">
        {dot(<Bot className="size-4" />, cn('border-(--palette-text) transition', lit && 'border-primary bg-primary text-white'))}
        <span className={cn('flex flex-1 items-center gap-3 rounded-[4px] px-3.5 py-2 transition', lit ? 'bg-primary/10' : 'hover:bg-(--palette-background)')}>
          <Label className="text-(--palette-text)">Model call {s.n}</Label>
          <span className="font-mono text-[12px] text-(--palette-muted)">{s.route}</span>
          <span className="ml-auto font-mono text-[12px] tabular-nums text-(--palette-body)">{k(s.tokensIn)} → {k(s.tokensOut)}</span>
          <span className="w-14 text-right font-mono text-[12px] tabular-nums text-(--palette-muted)">{secs(s.ms)}</span>
          <span className="w-16 text-right font-mono text-[13px] font-semibold tabular-nums text-primary">{money(s.cost)}</span>
          <ChevronRight className={cn('size-3.5 text-(--palette-muted) transition', open && 'rotate-90')} />
        </span>
      </button>
      {open && (
        <div className="ml-[42px] mt-1.5 grid grid-cols-4 gap-px overflow-hidden rounded-[4px] border border-(--palette-line) bg-(--palette-line) animate-in fade-in slide-in-from-top-1 duration-200">
          {[['Input', `${s.tokensIn.toLocaleString()} tok`], ['Output', `${s.tokensOut.toLocaleString()} tok`], ['Latency', secs(s.ms)], ['Cost', money(s.cost)]].map(([a, b]) => <div key={a} className="bg-white px-3 py-2"><Label className="text-(--palette-muted)">{a}</Label><div className="font-mono text-[13px] font-semibold">{b}</div></div>)}
        </div>
      )}
    </div>
  )
  return (
    <div className="py-1.5">
      <button onClick={onToggle} aria-label={`${s.app} ${s.op}`} className="flex w-full items-center gap-3 text-left">
        {dot(<Zap className="size-4 text-primary" />, 'border-(--palette-line)')}
        <span className="flex flex-1 items-center gap-2.5 rounded-[4px] px-3.5 py-2 hover:bg-(--palette-background)">
          <span className="font-mono text-[11px] uppercase tracking-wider text-(--palette-muted)">{s.app}</span>
          <span className="font-mono text-[13.5px] font-semibold">{s.op}</span>
          <span className={cn('rounded-[2px] px-1.5 py-px font-mono text-[10px] ring-1', implTone[s.impl])}>{s.impl}</span>
          <span className="text-[12px] text-(--palette-muted)">as {actor}</span>
          <span className="ml-auto truncate font-mono text-[12px] text-(--palette-body)">{s.result}</span>
          <span className="w-14 text-right font-mono text-[12px] tabular-nums text-(--palette-muted)">{s.ms} ms</span>
          <ChevronRight className={cn('size-3.5 text-(--palette-muted) transition', open && 'rotate-90')} />
        </span>
      </button>
      {open && (
        <div className="ml-[42px] mt-1.5 space-y-2 rounded-[4px] border border-(--palette-line) bg-(--palette-background)/60 p-3 animate-in fade-in slide-in-from-top-1 duration-200">
          <div className="grid grid-cols-[70px_1fr] gap-y-1 font-mono text-[12px]">
            <span className="text-(--palette-muted)">args</span><span>{s.args}</span>
            <span className="text-(--palette-muted)">result</span><span>{s.result}</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Label className="mr-1 text-(--palette-muted)">Touched</Label>
            {s.touched.map(([kind, id, how]) => <span key={id} className={cn('rounded-[2px] px-2 py-0.5 font-mono text-[11px] ring-1', how === 'created' ? 'bg-primary/10 text-primary ring-primary/40' : 'bg-white ring-(--palette-line)')}>{kind} {id} · {how}</span>)}
          </div>
          {s.inner && <div className={cn('flex items-center gap-3 rounded-[3px] border px-3 py-1.5 text-[12px] transition', lit ? 'border-primary bg-primary/10' : 'border-(--palette-line) bg-white')}><Bot className="size-3.5" /><span className="font-semibold">Its prompt's model call</span><span className="font-mono text-(--palette-muted)">{s.inner.route}</span><span className="ml-auto font-mono tabular-nums">{k(s.inner.tokensIn)} → {k(s.inner.tokensOut)}</span><span className="font-mono font-semibold text-primary">{money(s.inner.cost)}</span></div>}
        </div>
      )}
    </div>
  )
}
