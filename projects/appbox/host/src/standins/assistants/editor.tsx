// Stand-in: one assistant configured (beat "Assistants"): Finance's Refunds Desk. Its instructions, its
// provider, model and harness (open models on the organization's own servers included), which operations it may see per app, a spend limit and "ask before writes", shared with
// Finance; a live summary of what it can do, and a test chat where it proposes and waits for a yes.
// Covers capabilities.md's Assistants lines 2 (edit) and 3 (share); the grid, delete and the team's
// chats are on the Assistants stand-in.
import { useEffect, useState, type ReactNode } from 'react'
import { ArrowLeft, Check, CornerDownLeft, Loader2, Lock, Plus, Send, Share2, ShieldCheck, Sparkles, Undo2, Users, X } from 'lucide-react'
import { brand, data } from '@/brand'
import { cn } from '@/lib/utils'
import { Switch as UISwitch } from '@/components/ui/switch'
import { Bubble, BubbleContent } from '@/components/ui/bubble'
import { Logo } from '../../../../logos'
import { editor } from '../../../../data/meridian'

type Op = (typeof editor.apps)[number]['ops'][number] & { app: string; logo: string }
const css = `
@keyframes ae-in { from { opacity: 0; transform: translateY(6px) scale(.97) } to { opacity: 1; transform: none } }
@keyframes ae-flash { 0% { background: color-mix(in oklab, var(--primary) 22%, transparent) } 100% { background: transparent } }
@keyframes ae-pop { 0% { transform: scale(1) } 35% { transform: scale(1.18); color: var(--primary) } 100% { transform: scale(1) } }
@keyframes ae-up { from { transform: translateY(100%) } to { transform: none } }
@keyframes ae-ping { 0% { transform: scale(1); opacity: .7 } 100% { transform: scale(2.6); opacity: 0 } }
.ae-in { animation: ae-in .45s cubic-bezier(.2,.8,.2,1) both }
.ae-flash { animation: ae-flash 1.6s ease-out both }
.ae-pop { display: inline-block; animation: ae-pop .6s cubic-bezier(.3,1.5,.5,1) both }
.ae-up { animation: ae-up .6s cubic-bezier(.2,.8,.2,1) both }
`
const Label = ({ children, className }: { children: ReactNode; className?: string }) => <span className={cn('[font-family:var(--font-mono)] text-[10.5px] font-medium uppercase tracking-[0.12em] text-(--palette-muted)', className)}>{children}</span>
const box = 'rounded-[3px] border border-(--palette-line) bg-(--palette-surface)'

// shadcn's switch, square as the brand is.
function Switch({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return <UISwitch checked={on} onCheckedChange={onClick} aria-label={label} className="h-[22px] w-[40px] rounded-[3px] data-[state=checked]:bg-primary data-[state=unchecked]:bg-black/15 [&>span]:size-4 [&>span]:rounded-[2px] [&>span]:data-[state=checked]:translate-x-[20px]" />
}
const Meter = ({ n, label }: { n: number; label: string }) => (
  <div className="flex items-center gap-2"><Label className="text-[9.5px]">{label}</Label><div className="flex gap-[3px]">{[1, 2, 3, 4, 5].map((i) => <span key={i} className={cn('h-[6px] w-3 rounded-[1px]', i <= n ? 'bg-(--palette-text)' : 'bg-black/10')} />)}</div></div>
)
const Mark = ({ logo, size = 18 }: { logo: string; size?: number }) => logo === 'Pi'
  ? <span className="inline-flex shrink-0 items-center justify-center rounded-[3px] bg-(--palette-text) font-bold text-white" style={{ width: size, height: size, fontSize: size * 0.62 }}>π</span>
  : logo === 'Refunds'
  ? <span className="inline-flex shrink-0 items-center justify-center rounded-[3px] bg-primary text-white" style={{ width: size, height: size }}><Undo2 style={{ width: size * 0.6, height: size * 0.6 }} /></span>
  : logo
  ? <Logo name={logo} size={size} radius={0.15} />
  : <span className="inline-flex shrink-0 items-center justify-center rounded-[3px] bg-(--palette-text) text-white" style={{ width: size, height: size }}><Sparkles style={{ width: size * 0.55, height: size * 0.55 }} /></span>

export function AssistantEditor() {
  const a = data.assistants.list[0]
  const [lines, setLines] = useState(a.instructions.split('\n').filter(Boolean))
  const [draft, setDraft] = useState('')
  const [added, setAdded] = useState<number | null>(null)
  const [provider, setProvider] = useState(editor.providers[0].name)
  const [model, setModel] = useState(a.model)
  const [harness, setHarness] = useState(editor.harnesses[0].name)
  const [ops, setOps] = useState<Op[]>(editor.apps.flatMap((g) => g.ops.map((o) => ({ ...o, app: g.app, logo: g.logo }))))
  const [limit, setLimit] = useState(editor.limit)
  const [askWrites, setAskWrites] = useState(false)
  const [shares, setShares] = useState<string[]>([])
  const [sharing, setSharing] = useState(false)
  const [testing, setTesting] = useState(false)
  const [rev, setRev] = useState(0)
  const [changed, setChanged] = useState<string | null>(null) // the summary row to flash
  const touch = (what: string) => { setRev((r) => r + 1); setChanged(what) }

  const id = (o: Op) => `${o.app}/${o.name}`
  const set = (o: Op, patch: Partial<Op>) => { setOps((l) => l.map((x) => (id(x) === id(o) ? { ...x, ...patch } : x))); touch(id(o)) }
  const asks = (o: Op) => !!o.write && (askWrites || !!o.approval)
  const groups: [string, string, Op[]][] = [
    ['Reads', 'freely', ops.filter((o) => o.on && !o.write)],
    ['Changes', 'on its own', ops.filter((o) => o.on && o.write && !asks(o))],
    ['Asks first', 'proposes, waits for a yes', ops.filter((o) => o.on && asks(o))],
    ['Never', 'cannot see', ops.filter((o) => !o.on)],
  ]
  const prov = editor.providers.find((p) => p.name === provider)!
  const m = prov.models.find((x) => x.name === model) ?? prov.models[0]
  const h = editor.harnesses.find((x) => x.name === harness)!
  const pickProvider = (p: (typeof editor.providers)[number]) => { setProvider(p.name); setModel(p.models[0].name); touch('model') }
  const open = 'rounded-[2px] bg-emerald-600/10 px-1.5 [font-family:var(--font-mono)] text-[9.5px] font-semibold uppercase leading-[17px] tracking-[0.08em] text-emerald-700'

  return (
    <div className="relative flex h-full flex-col bg-(--palette-background) text-(--palette-text)" style={{ background: brand.wallpaper }}>
      <style>{css}</style>
      {/* the assistant, who it is shared with, and whether its changes are in effect */}
      <header className="relative z-20 flex items-center gap-5 border-b border-(--palette-line) bg-(--palette-surface)/80 px-10 py-5 backdrop-blur">
        <button className="flex items-center gap-1.5 text-(--palette-muted)"><ArrowLeft className="size-4" /><Label>Assistants</Label></button>
        <span className="h-8 w-px bg-(--palette-line)" />
        <span className="flex size-12 items-center justify-center rounded-[3px] text-white" style={{ background: brand.mark }}><Sparkles className="size-6" /></span>
        <div className="min-w-0 flex-1">
          <h1 className="text-[28px] font-extrabold leading-none tracking-[-0.02em]">{a.name}</h1>
          <div className="mt-1.5 flex items-center gap-2 text-[13px] text-(--palette-muted)">Finance’s assistant · acts as the member who asks it, never more</div>
        </div>
        <div key={rev} className="flex items-center gap-2 text-[12.5px] text-(--palette-muted)">
          <span className="relative flex size-2">{rev > 0 && <span className="absolute inset-0 rounded-full bg-emerald-500" style={{ animation: 'ae-ping 1s ease-out' }} />}<span className="relative size-2 rounded-full bg-emerald-500" /></span>
          {rev ? 'In effect · just now' : `In effect · ${a.updated}`}
        </div>
        {/* 3: share it */}
        <div className="flex items-center gap-2">
          <span className="flex size-8 items-center justify-center rounded-full bg-(--palette-text) text-[11px] font-semibold text-white ring-2 ring-white">{data.people.approver.name.split(' ').map((p) => p[0]).join('')}</span>
          {shares.map((s) => <span key={s} className="ae-in flex h-8 items-center gap-1.5 rounded-[3px] border border-primary/40 bg-primary/10 px-2.5 text-[13px] font-medium"><Users className="size-3.5 text-primary" />{s}<span className="text-(--palette-muted)">· can chat</span></span>)}
        </div>
        <div className="relative">
          <button onClick={() => setSharing((v) => !v)} className={cn(box, 'flex h-10 items-center gap-2 px-4 text-sm font-semibold')}><Share2 className="size-4" />Share</button>
          {sharing && (
            <div className={cn(box, 'ae-in absolute right-0 top-12 z-20 w-[360px] p-2 shadow-xl')}>
              <Label className="block px-2 pb-2 pt-1">Share with a team · can chat</Label>
              {editor.teams.map((t) => (
                <button key={t.name} aria-label={t.name} onClick={() => { setShares((s) => [...s, t.name]); setSharing(false); touch('share') }} className="flex w-full items-center gap-3 rounded-[3px] px-2 py-2.5 text-left hover:bg-black/[.04]">
                  <span className="flex size-8 items-center justify-center rounded-[3px] bg-primary/10 text-primary"><Users className="size-4" /></span>
                  <span className="flex-1"><span className="block text-sm font-semibold">{t.name}</span><span className="block text-xs text-(--palette-muted)">{t.detail}</span></span>
                  <Plus className="size-4 text-(--palette-muted)" />
                </button>
              ))}
            </div>
          )}
        </div>
        <button onClick={() => setTesting(true)} className="flex h-10 items-center gap-2 rounded-[3px] bg-primary px-5 text-sm font-semibold text-white shadow-sm">Test</button>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_620px] gap-8 px-10 py-7">
        {/* 2: edit its instructions, model and operations */}
        <div className="flex min-h-0 flex-col gap-4">
          <section className={cn(box, 'px-5 py-4')}>
            <div className="mb-2 flex items-baseline gap-3"><Label className="text-(--palette-text)">01 · Instructions</Label><span className="text-xs text-(--palette-muted)">What it is for, and how it behaves</span></div>
            <ol className="[font-family:var(--font-mono)] text-[13px] leading-[1.6]">
              {lines.map((l, i) => (
                <li key={i} className={cn('flex gap-4 rounded-[2px] px-2', i === added && 'ae-flash')}>
                  <span className="w-4 shrink-0 text-right text-(--palette-muted)/60">{i + 1}</span>
                  <span className={cn(i === added && 'font-semibold')}>{l}</span>{i === added && <span className="ae-in self-center rounded-[2px] bg-primary px-1.5 text-[10px] font-semibold uppercase leading-[16px] tracking-[0.1em] text-white">new</span>}
                </li>
              ))}
            </ol>
            <div className="mt-2 flex items-center gap-3 rounded-[3px] border border-dashed border-(--palette-line) px-3 py-2">
              <Plus className="size-4 text-primary" />
              <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add a line to the instructions"
                onKeyDown={(e) => { if (e.key === 'Enter' && draft.trim()) { setLines((l) => [...l, `- ${draft.trim()}`]); setAdded(lines.length); setDraft(''); touch('rule') } }}
                className="flex-1 bg-transparent [font-family:var(--font-mono)] text-[13px] outline-none placeholder:text-(--palette-muted)/70" />
              <CornerDownLeft className="size-3.5 text-(--palette-muted)" />
            </div>
          </section>

          <section className={cn(box, 'px-5 py-4')}>
            <div className="mb-2.5 flex items-baseline gap-3"><Label className="text-(--palette-text)">02 · Provider, model, harness</Label><span className="text-xs text-(--palette-muted)">Any provider; open models run on your own servers. Cost per chat from its last 30 days</span></div>
            <div className="flex flex-wrap gap-1.5">
              {editor.providers.map((p) => (
                <button key={p.name} aria-label={`Provider ${p.name}`} onClick={() => pickProvider(p)} className={cn('flex h-9 items-center gap-2 rounded-[3px] border px-2.5 text-[13px] font-semibold transition-all duration-300', p.name === provider ? 'border-primary bg-primary/[.06] shadow-[0_0_0_1px_var(--primary)]' : 'border-(--palette-line) bg-(--palette-surface) hover:bg-black/[.03]')}>
                  {p.via ? <span className="flex gap-0.5">{p.via.map((v) => <Logo key={v} name={v} size={18} radius={0.15} />)}</span> : <Mark logo={p.logo} />}{p.name}
                  {p.open && <span className={open}>Open</span>}
                </button>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {prov.models.map((x) => {
                const on = x.name === m.name
                return (
                  <button key={provider + x.name} onClick={() => { setModel(x.name); touch('model') }} className={cn('ae-in relative rounded-[3px] border px-3.5 py-2.5 text-left transition-all duration-300', on ? 'border-primary bg-primary/[.05] shadow-[0_0_0_1px_var(--primary)]' : 'border-(--palette-line) bg-(--palette-surface) hover:bg-black/[.02]')}>
                    <div className="flex items-center gap-2"><Mark logo={x.open && prov.via ? 'Hugging Face' : prov.logo} /><span className="text-[14px] font-bold tracking-tight">{x.name}</span>{x.open && <span className={open}>Open model</span>}</div>
                    <div className="mt-2 flex items-center gap-4"><span className="flex items-baseline gap-1"><span className="text-[19px] font-extrabold tabular-nums tracking-tight">{x.cost}</span><span className="text-xs text-(--palette-muted)">a chat</span></span><Meter n={x.speed} label="Speed" /><Label>{x.context} context</Label></div>
                    <div className={cn('mt-1 text-[11.5px]', x.open ? 'text-emerald-700' : 'text-(--palette-muted)')}>{x.note ?? (x.open ? 'Runs on your servers · no data leaves them' : `Hosted by ${prov.name}`)}</div>
                    <span className={cn('absolute right-3 top-2.5 flex size-5 items-center justify-center rounded-[2px] bg-primary text-white transition-all duration-300', on ? 'scale-100 opacity-100' : 'scale-50 opacity-0')}><Check className="size-3.5" /></span>
                  </button>
                )
              })}
            </div>
            <div className="mt-3 grid grid-cols-[auto_1fr_1fr_1fr] gap-2">
              <Label className="self-center pr-2">Harness</Label>
              {editor.harnesses.map((x) => (
                <button key={x.name} aria-label={`Harness ${x.name}`} onClick={() => { setHarness(x.name); touch('harness') }} className={cn('flex items-start gap-2.5 rounded-[3px] border px-3 py-2 text-left transition-all duration-300', x.name === harness ? 'border-primary bg-primary/[.05] shadow-[0_0_0_1px_var(--primary)]' : 'border-(--palette-line) bg-(--palette-surface)')}>
                  <Mark logo={x.logo} size={20} />
                  <span className="min-w-0"><span className="flex items-baseline gap-1.5"><span className="text-[13px] font-bold">{x.name}</span><span className="[font-family:var(--font-mono)] text-[9.5px] uppercase tracking-[0.08em] text-(--palette-muted)">{x.tag}</span></span><span className="block text-[11.5px] leading-snug text-(--palette-muted)">{x.what}</span></span>
                </button>
              ))}
            </div>
          </section>

          <section className={cn(box, 'flex min-h-0 flex-1 flex-col px-5 py-4')}>
            <div className="mb-3 flex items-baseline gap-3"><Label className="text-(--palette-text)">03 · Operations it may see</Label><span className="text-xs text-(--palette-muted)">Per app; never more than the member’s own role allows</span>
              <span className="ml-auto flex items-center gap-1.5 text-xs text-(--palette-muted)"><span className="size-1.5 rounded-full bg-amber-500" />changes data</span></div>
            <div className="grid min-h-0 flex-1 grid-cols-2 gap-3">
              {[editor.apps.slice(0, 1), editor.apps.slice(1)].map((col, c) => (
                <div key={c} className="space-y-3">
                  {col.map((g) => (
                    <div key={g.app} className="rounded-[3px] border border-(--palette-line)">
                      <div className="flex items-center gap-2 border-b border-(--palette-line) bg-black/[.025] px-3 py-1"><Mark logo={g.logo} size={16} /><span className="text-[13px] font-bold">{g.app}</span>
                        <span className="ml-auto text-[11px] tabular-nums text-(--palette-muted)">{ops.filter((o) => o.app === g.app && o.on).length}/{g.ops.length} on</span></div>
                      {ops.filter((o) => o.app === g.app).map((o) => (
                        <div key={o.name} className={cn('flex h-[33px] items-center gap-2 border-b border-(--palette-line)/60 px-3 last:border-0 transition-opacity duration-300', !o.on && 'opacity-55')}>
                          <span className="[font-family:var(--font-mono)] text-[12.5px]">{o.name}</span>
                          {o.write && <span className="size-1.5 rounded-full bg-amber-500" />}
                          <span className="text-[11px] text-(--palette-muted)">{o.kind}</span>
                          <span className="ml-auto flex items-center gap-1.5">
                            {o.approvers !== undefined && (
                              <button onClick={() => set(o, { approvers: !o.approvers })} className={cn('flex h-6 items-center gap-1 rounded-[3px] border px-2 text-[11px] font-medium transition-all duration-300', o.approvers ? 'border-primary bg-primary text-white' : 'border-dashed border-(--palette-line) text-(--palette-muted)')}>
                                <ShieldCheck className="size-3" />Approvers only
                              </button>
                            )}
                            {o.on && asks(o) && <span className="ae-in flex h-6 items-center gap-1 rounded-[3px] bg-amber-500/12 px-2 text-[11px] font-medium text-amber-800"><Lock className="size-3" />{o.approval ? 'Needs approval' : 'Asks first'}</span>}
                            <Switch on={o.on} label={`${o.app} ${o.name}`} onClick={() => set(o, { on: !o.on })} />
                          </span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </section>

        </div>

        {/* what this assistant can do, live as the settings change */}
        <div className="flex min-h-0 flex-col gap-4">
        <aside className="relative min-h-0 flex-1 overflow-hidden rounded-[3px] border border-(--palette-text) bg-(--palette-surface)">
          <div className="flex items-center gap-2 bg-(--palette-text) px-5 py-3 text-white"><Sparkles className="size-4 text-primary" /><Label className="text-white/80">What {a.name} can do</Label><span className="ml-auto [font-family:var(--font-mono)] text-[10.5px] text-white/50">LIVE</span></div>
          <div className="grid grid-cols-4 border-b border-(--palette-line)">
            {groups.map(([t, , l]) => (
              <div key={t} className="border-r border-(--palette-line) px-4 py-3 last:border-0">
                <span key={l.length + t} className={cn('ae-pop text-[34px] font-extrabold leading-none tabular-nums', t === 'Asks first' && 'text-amber-600', t === 'Never' && 'text-(--palette-muted)')}>{l.length}</span>
                <Label className="mt-1 block">{t}</Label>
              </div>
            ))}
          </div>
          <div className="space-y-4 px-5 py-4">
            {groups.map(([t, sub, l]) => (
              <div key={t}>
                <div className="mb-1.5 flex items-baseline gap-2"><span className="text-[13px] font-bold">{t}</span><span className="text-xs text-(--palette-muted)">{sub}</span></div>
                <div className="flex min-h-7 flex-wrap gap-1.5">
                  {l.map((o) => (
                    <span key={id(o) + t + (o.approvers ? '+' : '')} className={cn('ae-in flex h-7 items-center gap-1.5 rounded-[3px] border px-2 text-[12px]', changed === id(o) || (changed === 'ask' && o.write) ? 'ae-flash border-primary/50' : 'border-(--palette-line)', t === 'Never' && 'text-(--palette-muted)')}>
                      <Mark logo={o.logo} size={14} />{o.does}{o.approvers && <span className="text-primary">· approvers only</span>}
                    </span>
                  ))}
                  {!l.length && <span className="text-xs text-(--palette-muted)">nothing</span>}
                </div>
              </div>
            ))}
            <div className="space-y-2 border-t border-(--palette-line) pt-4 text-[13px]">
              {[
                ['model', 'Model', <><Mark logo={prov.logo} size={14} />{m.name} · about {m.cost} a chat{m.open && <span className="text-emerald-700">· your servers</span>}</>],
                ['harness', 'Harness', <><Mark logo={h.logo} size={14} />{h.name}</>],
                ['limit', 'Spend', <>Stops at ${limit} a month</>],
                ['rule', 'Rule', <span className="[font-family:var(--font-mono)] text-[12px]">{added !== null ? lines[added].slice(2) : 'No refund promised before approval.'}</span>],
                ['share', 'Shared', <>{shares.length ? `${shares.join(', ')} · can chat` : 'Only its editors'}</>],
              ].map(([k, l, v]) => (
                <div key={k as string} className="flex items-center gap-3">
                  <Label className="w-16">{l}</Label>
                  <span key={k === changed ? rev : 0} className={cn('flex flex-1 items-center gap-1.5 rounded-[2px] px-1.5 py-0.5', k === changed && 'ae-flash')}>{v}</span>
                </div>
              ))}
            </div>
          </div>
          {testing && <TestChat onClose={() => setTesting(false)} askWrites={askWrites} />}
        </aside>
          <section className={cn(box, 'grid grid-cols-2 divide-x divide-(--palette-line)')}>
            <div className="px-5 py-4">
              <div className="mb-2.5 flex items-baseline gap-3"><Label className="text-(--palette-text)">04 · Monthly spend limit</Label></div>
              <div className="relative grid grid-cols-4 rounded-[3px] bg-black/[.05] p-1">
                <span className="absolute inset-y-1 left-1 rounded-[2px] bg-(--palette-surface) shadow-sm transition-transform duration-500 ease-[cubic-bezier(.3,1.3,.5,1)]" style={{ width: 'calc((100% - 8px) / 4)', transform: `translateX(${editor.limits.indexOf(limit) * 100}%)` }} />
                {editor.limits.map((l) => <button key={l} onClick={() => { setLimit(l); touch('limit') }} className={cn('relative py-1.5 text-sm font-semibold tabular-nums transition-colors', l === limit ? 'text-(--palette-text)' : 'text-(--palette-muted)')}>${l}</button>)}
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-[1px] bg-black/[.07]"><div className="h-full bg-primary transition-all duration-700" style={{ width: `${(editor.spent / limit) * 100}%` }} /></div>
              <div className="mt-1.5 text-xs tabular-nums text-(--palette-muted)">${editor.spent.toFixed(2)} of ${limit} this month · stops, then tells the editors</div>
            </div>
            <div className="flex items-start gap-4 px-5 py-4">
              <div className="flex-1">
                <Label className="text-(--palette-text)">05 · Ask before writes</Label>
                <p className="mt-2 text-[13px] leading-snug text-(--palette-muted)">Every operation that changes data is proposed first, and runs only on the member’s yes.</p>
              </div>
              <Switch on={askWrites} label="Ask before writes" onClick={() => { setAskWrites((v) => !v); touch('ask') }} />
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

// A side chat with the assistant as it is now: it reads freely, then proposes the refund and waits.
function TestChat({ onClose, askWrites }: { onClose: () => void; askWrites: boolean }) {
  const t = editor.test
  const [sent, setSent] = useState(false)
  const [n, setN] = useState(0) // 1, 2: the steps done; 3: replying; 4: the proposal
  const [chars, setChars] = useState(0)
  useEffect(() => {
    if (!sent) return
    const ts = [setTimeout(() => setN(1), 700), setTimeout(() => setN(2), 1300), setTimeout(() => setN(3), 1800), setTimeout(() => setN(4), 3000)]
    return () => ts.forEach(clearTimeout)
  }, [sent])
  useEffect(() => {
    if (n < 3 || chars >= t.reply.length) return
    const i = setTimeout(() => setChars((c) => Math.min(t.reply.length, c + 3)), 16)
    return () => clearTimeout(i)
  }, [n, chars, t.reply.length])
  return (
    <div className="ae-up absolute inset-x-0 bottom-0 top-[118px] flex flex-col border-t-2 border-primary bg-(--palette-surface) shadow-[0_-20px_40px_-20px_rgba(0,0,0,.25)]">
      <div className="flex items-center gap-3 border-b border-(--palette-line) px-5 py-3">
        <Label className="text-(--palette-text)">Test chat</Label><span className="text-xs text-(--palette-muted)">as {t.as} · Finance, approver</span>
        <button aria-label="Close test" onClick={onClose} className="ml-auto text-(--palette-muted)"><X className="size-4" /></button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden px-5 py-4">
        {!sent && <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
          <Sparkles className="size-6 text-primary" /><p className="text-sm text-(--palette-muted)">Try it as a member would. Nothing it proposes runs without a yes.</p>
          <button onClick={() => setSent(true)} className={cn(box, 'ae-in px-4 py-2 text-sm font-medium')}>{t.ask}</button>
        </div>}
        {sent && <>
          <Bubble align="end" className="ae-in"><BubbleContent className="rounded-[3px] bg-(--palette-text) text-sm text-white">{t.ask}</BubbleContent></Bubble>
          {t.steps.map(([app, op, out], i) => n >= i && (
            <div key={op} className="ae-in flex items-center gap-2.5 [font-family:var(--font-mono)] text-[12px]">
              {n > i ? <Check className="size-3.5 text-emerald-600" /> : <Loader2 className="size-3.5 animate-spin text-(--palette-muted)" />}
              <Mark logo={app} size={14} /><span>{app}.{op}</span><span className="text-(--palette-muted)">{n > i ? out : '…'}</span>
            </div>
          ))}
          {n >= 3 && <p className="text-[14px] leading-relaxed">{t.reply.slice(0, chars)}</p>}
          {n >= 4 && (
            <div className="ae-in rounded-[3px] border-2 border-primary bg-primary/[.04] p-4">
              <div className="flex items-center gap-2"><span className="relative flex size-2"><span className="absolute inset-0 rounded-full bg-primary" style={{ animation: 'ae-ping 1.4s ease-out infinite' }} /><span className="relative size-2 rounded-full bg-primary" /></span><Label className="text-primary">Waiting on you</Label></div>
              <div className="mt-2 text-[20px] font-extrabold tracking-tight">{t.propose}</div>
              <div className="mt-1.5 flex items-center gap-2 [font-family:var(--font-mono)] text-[12px] text-(--palette-muted)"><Logo name="Stripe" size={14} radius={0.15} />stripe.create_refund {t.call}</div>
              <div className="mt-3 flex flex-wrap gap-1.5 text-[11.5px]">
                <span className="flex items-center gap-1 rounded-[3px] bg-amber-500/12 px-2 py-1 font-medium text-amber-800"><Lock className="size-3" />Needs approval</span>
                {askWrites && <span className="rounded-[3px] bg-amber-500/12 px-2 py-1 font-medium text-amber-800">Ask before writes</span>}
                <span className="rounded-[3px] bg-black/[.05] px-2 py-1">Rule: over $250</span>
              </div>
              <div className="mt-4 flex gap-2"><button className={cn(box, 'flex-1 py-2 text-sm font-semibold')}>Decline</button><button className="flex-[2] rounded-[3px] bg-primary py-2 text-sm font-semibold text-white">Approve $480.00</button></div>
            </div>
          )}
        </>}
      </div>
      <div className="flex items-center gap-2 border-t border-(--palette-line) px-5 py-3"><input disabled placeholder={`Message ${data.assistants.list[0].name}`} className="flex-1 bg-transparent text-sm outline-none" /><Send className="size-4 text-(--palette-muted)" /></div>
    </div>
  )
}
