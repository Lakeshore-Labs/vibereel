// Stand-in: Connections, every line of capabilities.md's Connections section (numbered here):
// the organization's connections, a connection's credential and operations, the apps that bind it,
// the connect prompt a member sees, and its operation views as desktop items.
import { useEffect, useState } from 'react'
import { Button, Dialog, DialogContent, DialogTitle, Input } from '@appbox/platform-web'
import { AlertTriangle, AppWindow, ArrowRight, Building2, Check, ChevronRight, Eye, Globe, KeyRound, Lock, LogOut, Pencil, Play, Plug, Plus, RefreshCw, Search, ShieldCheck, Sparkles, Trash2, User } from 'lucide-react'
import { Spinner } from '@/components/ui/spinner'
import { brand, data } from '@/brand'
import type { Auth, Connection as Conn, ConnOp, Hint } from '../../../data'
import { Logo as SharedLogo } from '../../../logos'
import { cn } from '@/lib/utils'
import { IconTile } from '@/components/reui/icon-tile'
import { paper } from './kit'

type Status = Conn['status']
function rank(o: { on: boolean; hint: Hint }) { return o.on ? (o.hint === 'write' ? 0 : 1) : o.hint === 'destructive' ? 2 : 3 }
const byRank = (ops: ConnOp[]) => [...ops].sort((a, b) => rank(a) - rank(b))

const authLabel: Record<Auth, string> = { oauth: 'OAuth', header: 'Static header', none: 'No authentication' }
const statusLabel: Record<Status, string> = { connected: 'Connected', not: 'Not connected', noauth: 'No authentication' }
const statusDot: Record<Status, string> = { connected: 'bg-emerald-500', not: 'bg-zinc-300', noauth: 'bg-(--palette-muted)' }
const hintStyle: Record<Hint, string> = { read: 'bg-black/[.03] text-(--palette-body) ring-(--palette-line)', write: 'bg-amber-50 text-amber-700 ring-amber-200', destructive: 'bg-rose-50 text-rose-700 ring-rose-200' }
const HintIcon = { read: Eye, write: Pencil, destructive: AlertTriangle }

const css = `
@keyframes cx-in { from { opacity: 0; transform: translateY(8px) scale(.985) } to { opacity: 1; transform: none } }
@keyframes cx-pop { 0% { opacity: 0; transform: scale(.6) } 70% { transform: scale(1.06) } 100% { opacity: 1; transform: none } }
@keyframes cx-ping { 0% { box-shadow: 0 0 0 0 rgb(16 185 129 / .45) } 100% { box-shadow: 0 0 0 7px rgb(16 185 129 / 0) } }
@keyframes cx-sheen { from { background-position: 200% 0 } to { background-position: -200% 0 } }
.cx-in { animation: cx-in .5s cubic-bezier(.2,.8,.2,1) both }
.cx-pop { animation: cx-pop .55s cubic-bezier(.2,.8,.2,1) both }
.cx-live { animation: cx-ping 1.6s ease-out infinite }
`

function Logo({ name, size = 40, className }: { name: string; color?: string; fg?: string; size?: number; className?: string }) {
  return <span className={cn('inline-flex shrink-0 shadow-sm ring-1 ring-black/5', className)} style={{ borderRadius: size * 0.28 }}><SharedLogo name={name} size={size} radius={0.28} /></span>
}

const Dot = ({ s }: { s: Status }) => <span className={cn('inline-block size-2 rounded-full', statusDot[s], s === 'connected' && 'cx-live')} />

function Toggle({ on, onChange, label }: { on: boolean; onChange: () => void; label: string }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={onChange}
      className={cn('relative h-5 w-9 shrink-0 rounded-full transition-colors duration-300', on ? 'bg-primary' : 'bg-zinc-200')}>
      <span className={cn('absolute top-0.5 size-4 rounded-full bg-white shadow transition-all duration-300', on ? 'left-[18px]' : 'left-0.5')} />
    </button>
  )
}

function HintPill({ h }: { h: Hint }) {
  const I = HintIcon[h]
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium capitalize ring-1 ring-inset', hintStyle[h])}><I className="size-3" />{h}</span>
}

// ?story=before: Refunds does not exist yet, so nothing here mentions it: Stripe is Dunning's alone.
const before = new URLSearchParams(location.search).get('story') === 'before'
const refundless = (c: Conn): Conn => (c.id === 'stripe' ? { ...c, sub: 'Payments, invoices, subscriptions', apps: c.apps.filter((a) => a !== 'Refunds'), views: c.views.filter((v) => v !== 'Refunds') } : c)

export function Connections() {
  const { list: conns, registry, bindings } = data.connections
  const [list, setList] = useState(() => (before ? conns.map(refundless) : conns))
  const [sel, setSel] = useState('stripe')
  const [tab, setTab] = useState<'operations' | 'apps' | 'views'>('operations')
  const stripeOps = before ? data.connections.stripeOps.filter((o) => !o.name.includes('refund')) : data.connections.stripeOps
  const [opsOf, setOpsOf] = useState<Record<string, ConnOp[]>>(() => Object.fromEntries(Object.entries({ ...data.connections.otherOps, stripe: stripeOps }).map(([id, os]) => [id, byRank(os)])))
  const [opFilter, setOpFilter] = useState<'all' | Hint | 'enabled'>('all')
  const [refreshing, setRefreshing] = useState(false)
  const [adding, setAdding] = useState(false)
  const [connecting, setConnecting] = useState<Conn | null>(null)
  const [removing, setRemoving] = useState<Conn | null>(null)
  const [prompt, setPrompt] = useState<'open' | 'refused' | null>(null)
  const [view, setView] = useState<string | null>(null)
  const c = list.find((x) => x.id === sel) ?? list[0]
  const ops = opsOf[c.id] ?? []
  const setOps = (f: (os: ConnOp[]) => ConnOp[]) => setOpsOf((m) => ({ ...m, [c.id]: f(m[c.id] ?? []) }))
  const count = (x: Conn) => (opsOf[x.id] ? [opsOf[x.id].filter((o) => o.on).length, opsOf[x.id].length] : [x.enabled, x.ops])
  const [enabled, total] = count(c)
  const shownOps = ops.filter((o) => opFilter === 'all' || (opFilter === 'enabled' ? o.on : o.hint === opFilter))
  const connected = list.filter((x) => x.status !== 'not')
  const refresh = () => { setRefreshing(true); setTimeout(() => setRefreshing(false), 1400) }

  return (
    <div className="flex h-full flex-col text-foreground" style={paper}>
      <style>{css}</style>
      {/* 1: the organization's connections */}
      <header className="flex items-center gap-4 border-b border-black/5 bg-white/70 px-8 py-5 backdrop-blur">
        <div className="flex size-12 items-center justify-center rounded-2xl text-white shadow-lg shadow-primary/25" style={{ background: brand.mark }}><Plug className="size-6" /></div>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-semibold tracking-tight">Connections</h1>
          <p className="text-sm text-muted-foreground">The tools {brand.name} already runs, connected once and used by every app, run and assistant.</p>
        </div>
        <div className="mr-2 hidden items-center -space-x-2 lg:flex">
          {connected.slice(0, 7).map((x, i) => <span key={x.id} style={{ animationDelay: `${i * 70}ms` }} className="cx-pop"><Logo name={x.name} color={x.color} size={30} className="ring-2 ring-white" /></span>)}
          <span className="flex h-[30px] items-center rounded-full bg-zinc-100 px-2.5 text-xs font-medium text-zinc-600 ring-2 ring-white">{connected.length} connected</span>
        </div>
        {/* 6: what a member sees */}
        <Button variant="ghost" size="sm" onClick={() => setPrompt('open')}><User className="size-4" /> As a member</Button>
        {/* 2, 8: add by URL or from the MCP Registry */}
        <Button onClick={() => setAdding(true)} className="shadow-md shadow-primary/20"><Plus className="size-4" /> Add connection</Button>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-[360px_1fr]">
        {/* 1: list, each Connected / Not connected / No authentication */}
        <aside className="min-h-0 overflow-auto border-r border-black/5 p-4">
          <div className="relative mb-3"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" /><Input className="h-9 rounded-lg bg-white pl-9" placeholder="Search connections" /></div>
          {(['In use', 'Available to connect'] as const).map((group) => (
            <div key={group} className="mb-4">
              <div className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{group}</div>
              {list.filter((x) => (group === 'In use') === (x.status !== 'not')).map((x, i) => (
                <button key={x.id} onClick={() => setSel(x.id)} style={{ animationDelay: `${i * 35}ms` }}
                  className={cn('cx-in group flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-all', sel === x.id ? 'bg-white shadow-sm ring-1 ring-black/5' : 'hover:bg-white/70')}>
                  {/* the tool in a tile, its status on the corner (ReUI icon-tile) */}
                  <span className="relative inline-flex" aria-hidden="true">
                    <IconTile variant="elevated" className="size-9 overflow-hidden rounded-[4px] p-0"><Logo name={x.name} color={x.color} fg={x.fg} size={36} /></IconTile>
                    <span className={cn('absolute -end-0.5 -top-0.5 size-3 rounded-full border-2 border-background', x.status === 'not' ? 'bg-(--palette-line)' : 'bg-success')} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-sm font-medium">{x.name}{x.status !== 'not' && !x.mine && x.auth !== 'none' && <Building2 className="size-3 text-muted-foreground" aria-label="Organization credential" />}</div>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><Dot s={x.status} />{statusLabel[x.status]}{x.status !== 'not' && <span>· {count(x).join('/')} ops</span>}</div>
                  </div>
                  {x.status === 'not'
                    ? <span onClick={(e) => { e.stopPropagation(); setConnecting(x) }} className="rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary hover:bg-primary/15">Connect</span>
                    : <ChevronRight className={cn('size-4 text-muted-foreground/50 transition-transform', sel === x.id && 'translate-x-0.5 text-foreground')} />}
                </button>
              ))}
            </div>
          ))}
          <button onClick={() => setAdding(true)} className="relative w-full overflow-hidden rounded-xl border border-dashed border-primary/30 bg-primary/[.03] p-4 text-left transition-colors hover:bg-primary/[.06]">
            <div className="flex items-center gap-2 text-sm font-medium text-primary"><Sparkles className="size-4" /> Browse the MCP Registry</div>
            <div className="mt-1 text-xs text-muted-foreground">Stripe, Jira, Sentry, Notion and thousands more.</div>
          </button>
        </aside>

        <main key={c.id} className="cx-in min-h-0 overflow-auto px-10 py-8">
          {/* connection header: URL, how it authenticates, status */}
          <div className="flex items-start gap-5">
            <Logo name={c.name} color={c.color} fg={c.fg} size={64} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-3">
                <h2 className="text-2xl font-semibold tracking-tight">{c.name}</h2>
                <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset', c.status === 'connected' ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : c.status === 'noauth' ? 'bg-sky-50 text-sky-700 ring-sky-200' : 'bg-zinc-50 text-zinc-600 ring-zinc-200')}><Dot s={c.status} />{statusLabel[c.status]}</span>
              </div>
              <p className="mt-0.5 text-sm text-muted-foreground">{c.sub}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-2.5 py-1 font-mono text-zinc-700"><Globe className="size-3.5" />{c.url}</span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-2.5 py-1 text-zinc-700">{c.auth === 'oauth' ? <ShieldCheck className="size-3.5" /> : c.auth === 'header' ? <KeyRound className="size-3.5" /> : <Lock className="size-3.5" />}{authLabel[c.auth]}</span>
                {c.apps.length > 0 && <span className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-100 px-2.5 py-1 text-zinc-700"><AppWindow className="size-3.5" />Used by {c.apps.join(' and ')}</span>}
              </div>
            </div>
            {/* 4: disconnect me; remove from organization (confirmed) */}
            <div className="flex gap-2">
              {c.status === 'not' ? <Button onClick={() => setConnecting(c)}><Plug className="size-4" /> Connect</Button>
                : c.mine && <Button variant="outline" size="sm" onClick={() => setList((l) => l.map((x) => (x.id === c.id ? { ...x, mine: false } : x)))}><LogOut className="size-4" /> Disconnect me</Button>}
              <Button variant="ghost" size="sm" className="text-rose-600 hover:bg-rose-50 hover:text-rose-700" onClick={() => setRemoving(c)}><Trash2 className="size-4" /> Remove from {brand.name}</Button>
            </div>
          </div>

          {/* connection credential: yours vs the organization's shared one; 3: connect or save a header value */}
          {c.auth !== 'none' && (
            <div className="mt-7 grid grid-cols-2 gap-4">
              {[{ who: 'Your credential', icon: User, has: c.mine, line: c.mine ? (c.auth === 'oauth' ? `Signed in as ${data.people.me.email} · 3 days ago` : 'Authorization: Bearer ••••••••3f9a') : 'You have none: calls use the organization’s', act: c.mine ? 'Disconnect me' : 'Connect my own' },
                { who: `${brand.name}'s shared credential`, icon: Building2, has: c.status !== 'not', line: c.status !== 'not' ? `Set by ${data.people.approver.name} · used by every member without their own` : 'None yet', act: c.status !== 'not' ? 'Replace' : 'Set shared' }].map((k, i) => (
                <div key={k.who} className={cn('rounded-2xl border bg-white p-4 shadow-[0_1px_2px_rgb(0_0_0/.04)]', i === 0 && c.mine && 'ring-1 ring-primary/30')}>
                  <div className="flex items-center gap-3">
                    <span className={cn('flex size-9 items-center justify-center rounded-xl', k.has ? 'bg-emerald-50 text-emerald-600' : 'bg-zinc-100 text-zinc-500')}><k.icon className="size-4" /></span>
                    <div className="min-w-0 flex-1"><div className="flex items-center gap-2 text-sm font-medium">{k.who}{i === 0 && c.mine && <span className="rounded bg-primary/10 px-1.5 text-[10px] font-semibold uppercase text-primary">In use</span>}{i === 1 && !c.mine && k.has && <span className="rounded bg-primary/10 px-1.5 text-[10px] font-semibold uppercase text-primary">In use</span>}</div><div className="truncate text-xs text-muted-foreground">{k.line}</div></div>
                    <Button variant="ghost" size="sm" onClick={() => (k.act === 'Disconnect me' ? setList((l) => l.map((x) => (x.id === c.id ? { ...x, mine: false } : x))) : setConnecting(c))}>{k.act}</Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <nav className="mt-8 flex gap-1 border-b" role="tablist">
            {([['operations', `Operations · ${enabled}/${total}`], ['apps', `Apps · ${c.apps.length}`], ['views', `Views · ${c.views.length}`]] as const).map(([t, l]) => (
              <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cn('-mb-px border-b-2 px-3 py-2.5 text-sm font-medium transition-colors', tab === t ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground')}>{l}</button>
            ))}
          </nav>

          {tab === 'operations' && (
            // 8: choose which tools to enable, Refresh tools, read/write/destructive hints; 7: refreshOperations
            <div className="pt-5">
              <div className="mb-4 flex items-center gap-2">
                {(['all', 'enabled', 'read', 'write', 'destructive'] as const).map((f) => (
                  <button key={f} onClick={() => setOpFilter(f)} className={cn('rounded-full px-3 py-1 text-xs font-medium capitalize transition-colors', opFilter === f ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200')}>{f}</button>
                ))}
                <span className="ml-auto text-xs text-muted-foreground">{refreshing ? 'Asking the server…' : `As the server last showed them to your credential · 2 min ago`}</span>
                <Button variant="outline" size="sm" onClick={refresh}><RefreshCw className={cn('size-4', refreshing && 'animate-spin')} /> Refresh tools</Button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {shownOps.map((o, i) => (
                  <div key={o.name} style={{ animationDelay: `${i * 18}ms` }} className={cn('cx-in flex items-center gap-3 rounded-xl border bg-white px-3.5 py-2.5 transition-all', o.on ? 'border-primary/25 shadow-[0_1px_3px_rgb(91_140_255/.12)]' : 'opacity-80')}>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2"><code className="truncate text-[13px] font-medium">{o.name}</code><HintPill h={o.hint} /></div>
                      <div className="truncate text-xs text-muted-foreground">{o.desc}</div>
                    </div>
                    <Toggle label={`Enable ${o.name}`} on={o.on} onChange={() => setOps((os) => os.map((x) => (x === o ? { ...x, on: !x.on } : x)))} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'apps' && (
            // 5: "This app uses": each app's binding of this connection
            <div className="grid grid-cols-2 gap-4 pt-5">
              {c.apps.map((a) => {
                const b = bindings[a] ?? { alias: c.id, ops: ops.filter((o) => o.on).slice(0, 3).map((o) => o.name) }
                return (
                  <div key={a} className="cx-in rounded-2xl border bg-white p-5">
                    <div className="flex items-center gap-3">
                      <span className="flex size-10 items-center justify-center rounded-xl text-white" style={{ background: brand.mark }}><AppWindow className="size-5" /></span>
                      <div className="flex-1"><div className="font-semibold">{a}</div><div className="text-xs text-muted-foreground">This app uses {c.name} as <code className="rounded bg-zinc-100 px-1">{b.alias}</code></div></div>
                      <Button variant="ghost" size="sm"><RefreshCw className="size-3.5" /> Bind again</Button>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-1.5">{b.ops.map((o) => <code key={o} className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs">{b.alias}.{o}</code>)}</div>
                  </div>
                )
              })}
              <button onClick={() => setPrompt('open')} className="flex flex-col items-start justify-center rounded-2xl border border-dashed p-5 text-left text-sm text-muted-foreground transition-colors hover:bg-zinc-50">
                <span className="font-medium text-foreground">What a member without {c.name} sees</span>
                <span>The connect prompt when an app opens, or a call is refused</span>
              </button>
            </div>
          )}

          {tab === 'views' && (
            // 7: operation views as desktop items: listOperations, readView, call
            <div className="pt-5">
              <p className="mb-4 text-sm text-muted-foreground">Each view is an item on your desktop. Open one to read it, or call an operation from it.</p>
              <div className="flex flex-wrap gap-6">
                {c.views.map((v, i) => (
                  <button key={v} onDoubleClick={() => setView(v)} onClick={() => setView(v)} style={{ animationDelay: `${i * 60}ms` }} className="cx-pop group flex w-28 flex-col items-center gap-2 rounded-xl p-2 transition-colors hover:bg-primary/5">
                    <span className="relative transition-transform group-hover:-translate-y-0.5"><Logo name={c.name} color={c.color} size={64} /><span className="absolute -bottom-1 -right-1 flex size-6 items-center justify-center rounded-lg bg-white shadow ring-1 ring-black/5"><AppWindow className="size-3.5" /></span></span>
                    <span className="text-center text-xs font-medium">{c.name} {v}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="max-h-[85vh] overflow-auto sm:max-w-3xl">
          <DialogTitle>Add a connection to {brand.name}</DialogTitle>
          <AddConnection onPick={(name) => { setAdding(false); const x = list.find((y) => y.name === name); setConnecting(x ?? { ...conns[9], id: name.toLowerCase(), name, color: registry.find((r) => r.name === name)?.color ?? '#333', auth: registry.find((r) => r.name === name)?.auth ?? 'oauth', url: `https://mcp.${name.toLowerCase().replace(/\s/g, '')}.com/mcp` }) }} />
        </DialogContent>
      </Dialog>

      <Dialog open={!!connecting} onOpenChange={() => setConnecting(null)}>
        <DialogContent className="sm:max-w-md">
          {connecting && <Connect c={connecting} onDone={() => { setList((l) => (l.some((x) => x.id === connecting.id) ? l : [...l, connecting]).map((x) => (x.id === connecting.id ? { ...x, status: 'connected', mine: true, ops: x.ops || 12, enabled: x.enabled || 5 } : x))); setSel(connecting.id); setConnecting(null) }} />}
        </DialogContent>
      </Dialog>

      {/* 4: removal confirmed */}
      <Dialog open={!!removing} onOpenChange={() => setRemoving(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogTitle>Remove {removing?.name} from {brand.name}?</DialogTitle>
          <p className="text-sm text-muted-foreground">Every member's credential and the shared one are deleted.{removing?.apps.length ? ` ${removing.apps.join(' and ')} will ask to connect again.` : ''}</p>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setRemoving(null)}>Cancel</Button><Button variant="destructive" onClick={() => { setList((l) => l.filter((x) => x !== removing)); setSel('stripe'); setRemoving(null) }}>Remove</Button></div>
        </DialogContent>
      </Dialog>

      {/* 6: the connect prompt when the app opens, or when a call is refused */}
      <Dialog open={!!prompt} onOpenChange={() => setPrompt(null)}>
        <DialogContent className="overflow-hidden p-0 sm:max-w-lg">
          <DialogTitle className="sr-only">Connect prompt</DialogTitle>
          <div className="flex gap-1 border-b bg-zinc-50 p-1.5 pr-12 text-xs">
            {(['open', 'refused'] as const).map((p) => <button key={p} onClick={() => setPrompt(p)} className={cn('flex-1 rounded-md py-1.5 font-medium', prompt === p ? 'bg-white shadow-sm' : 'text-muted-foreground')}>{p === 'open' ? 'When Incidents opens' : 'When a call is refused'}</button>)}
          </div>
          <div className="p-6">
            {prompt === 'open' ? (
              <>
                <div className="flex items-center gap-3"><span className="flex size-11 items-center justify-center rounded-xl text-white" style={{ background: brand.mark }}><AppWindow className="size-5" /></span><div><div className="font-semibold">Incidents needs a few connections</div><div className="text-sm text-muted-foreground">This app uses:</div></div></div>
                <div className="mt-4 divide-y rounded-xl border">
                  {['sentry', 'atlassian', 'grafana', 'slack'].map((id) => { const x = (list.find((y) => y.id === id) ?? conns.find((y) => y.id === id))!; const ok = x.status === 'connected'; return (
                    <div key={id} className="flex items-center gap-3 px-3 py-2.5">
                      <Logo name={x.name} color={x.color} size={30} />
                      <div className="flex-1 text-sm"><div className="font-medium">{x.name}</div><div className="text-xs text-muted-foreground">{ok ? (x.mine ? 'Your credential' : `${brand.name}'s shared credential`) : 'You are not connected'}</div></div>
                      {ok ? <Check className="size-4 text-emerald-600" /> : <Button size="sm" onClick={() => { setPrompt(null); setConnecting(x) }}>Connect</Button>}
                    </div>) })}
                </div>
                <div className="mt-4 flex justify-end"><Button variant="ghost" size="sm" onClick={() => setPrompt(null)}>Open without Slack</Button></div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-3"><Logo name="HubSpot" color="#FF7A59" size={44} /><div><div className="font-semibold">Connect HubSpot to continue</div><div className="text-sm text-muted-foreground">Dunning called <code className="rounded bg-zinc-100 px-1">crm.get_contact</code>, and it was refused: you have no HubSpot credential.</div></div></div>
                <div className="mt-5 flex justify-end gap-2"><Button variant="ghost" onClick={() => setPrompt(null)}>Not now</Button><Button onClick={() => { setPrompt(null); setConnecting(list.find((x) => x.id === 'hubspot') ?? conns[9]) }}>Connect HubSpot <ArrowRight className="size-4" /></Button></div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* 7: an operation view opened as a window: readView, then call */}
      <Dialog open={!!view} onOpenChange={() => setView(null)}>
        <DialogContent className="overflow-hidden p-0 sm:max-w-3xl">
          <DialogTitle className="sr-only">{c.name} {view}</DialogTitle>
          {view && <OperationView c={c} view={view} />}
        </DialogContent>
      </Dialog>
    </div>
  )
}

// 2: by URL with an optional static header; 8: MCP Registry directory and OAuth client ID/secret
function AddConnection({ onPick }: { onPick: (name: string) => void }) {
  const [mode, setMode] = useState<'registry' | 'url'>('registry')
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')
  const [auth, setAuth] = useState<Auth>('oauth')
  const { registry } = data.connections
  const cats = ['All', ...new Set(registry.map((r) => r.cat))]
  const shown = registry.filter((r) => (cat === 'All' || r.cat === cat) && r.name.toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="space-y-4">
      <div className="inline-flex rounded-lg bg-zinc-100 p-1 text-sm">
        {([['registry', 'MCP Registry'], ['url', 'By URL']] as const).map(([m, l]) => <button key={m} onClick={() => setMode(m)} className={cn('rounded-md px-3 py-1 font-medium', mode === m ? 'bg-white shadow-sm' : 'text-muted-foreground')}>{l}</button>)}
      </div>
      {mode === 'registry' ? (
        <>
          <div className="relative"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" /><Input autoFocus className="pl-9" placeholder="Search thousands of MCP servers" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="flex flex-wrap gap-1.5">{cats.map((x) => <button key={x} onClick={() => setCat(x)} className={cn('rounded-full px-2.5 py-0.5 text-xs font-medium', cat === x ? 'bg-zinc-900 text-white' : 'bg-zinc-100 text-zinc-600')}>{x}</button>)}</div>
          <div className="grid grid-cols-4 gap-2.5">
            {shown.map((r, i) => (
              <button key={r.name} onClick={() => onPick(r.name)} style={{ animationDelay: `${i * 20}ms` }} className="cx-in flex items-center gap-2.5 rounded-xl border bg-white p-2.5 text-left transition-all hover:-translate-y-0.5 hover:shadow-md">
                <Logo name={r.name} color={r.color} fg={r.fg} size={32} />
                <div className="min-w-0"><div className="truncate text-sm font-medium">{r.name}</div><div className="truncate text-[11px] text-muted-foreground">{r.sub}</div></div>
              </button>
            ))}
          </div>
        </>
      ) : (
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); onPick('Avalara') }}>
          <label className="block text-sm font-medium">Server URL<Input className="mt-1 font-mono" defaultValue="https://mcp.avalara.com/mcp" /></label>
          <div className="grid grid-cols-3 gap-2">
            {(['oauth', 'header', 'none'] as Auth[]).map((a) => <button type="button" key={a} onClick={() => setAuth(a)} className={cn('rounded-lg border p-2.5 text-left text-sm', auth === a ? 'border-primary bg-primary/5' : 'hover:bg-zinc-50')}><div className="font-medium">{authLabel[a]}</div></button>)}
          </div>
          {auth === 'header' && <div className="grid grid-cols-[1fr_2fr] gap-2"><Input placeholder="Header" defaultValue="Authorization" /><Input placeholder="Value, optional: each member can set their own" type="password" /></div>}
          {auth === 'oauth' && (
            <div className="rounded-xl border bg-zinc-50 p-3">
              <div className="mb-2 text-xs text-muted-foreground">OAuth client, if the server does not register one itself</div>
              <div className="grid grid-cols-2 gap-2"><Input placeholder="Client ID" /><Input placeholder="Client secret" type="password" /></div>
            </div>
          )}
          <Button type="submit" className="w-full">Add connection</Button>
        </form>
      )}
    </div>
  )
}

// 3: connect through an OAuth popup, or save a header value
function Connect({ c, onDone }: { c: Conn; onDone: () => void }) {
  const [step, setStep] = useState<'ask' | 'popup' | 'done'>('ask')
  const [shared, setShared] = useState(false)
  useEffect(() => {
    if (step === 'popup') { const t = setTimeout(() => setStep('done'), 1600); return () => clearTimeout(t) }
    if (step === 'done') { const t = setTimeout(onDone, 900); return () => clearTimeout(t) }
  }, [step, onDone])
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-center gap-3 pt-2">
        <span className="flex size-12 items-center justify-center rounded-2xl text-lg font-bold text-white" style={{ background: brand.mark }}>{brand.name[0]}</span>
        <span className="flex gap-1">{[0, 1, 2].map((i) => <span key={i} className={cn('size-1.5 rounded-full bg-zinc-300', step === 'popup' && 'animate-pulse bg-primary')} style={{ animationDelay: `${i * 150}ms` }} />)}</span>
        <Logo name={c.name} color={c.color} fg={c.fg} size={48} />
      </div>
      <DialogTitle className="text-center">{step === 'done' ? `${c.name} connected` : `Connect ${c.name}`}</DialogTitle>
      {step === 'done' ? <div className="cx-pop mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-500 text-white"><Check className="size-6" /></div>
        : step === 'popup' ? <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground"><Spinner /> Finish signing in in the {c.name} window…</div>
        : (
          <>
            <div className="grid grid-cols-2 gap-2 text-sm">
              {[[false, 'Just me', 'Your own credential'], [true, `All of ${brand.name}`, 'Shared with members who have none']].map(([v, t, s]) => (
                <button key={String(v)} onClick={() => setShared(v as boolean)} className={cn('rounded-lg border p-2.5 text-left', shared === v ? 'border-primary bg-primary/5' : 'hover:bg-zinc-50')}><div className="font-medium">{t as string}</div><div className="text-xs text-muted-foreground">{s as string}</div></button>
              ))}
            </div>
            {c.auth === 'header'
              ? <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); setStep('done') }}><label className="text-xs text-muted-foreground">Authorization header value</label><Input autoFocus type="password" placeholder="Bearer pat-na1-…" /><Button type="submit" className="w-full"><KeyRound className="size-4" /> Save</Button></form>
              : <Button className="w-full" onClick={() => setStep('popup')}>Continue with {c.name} <ArrowRight className="size-4" /></Button>}
            <p className="text-center text-xs text-muted-foreground">{c.auth === 'header' ? 'Sealed; nobody can read it back.' : `Opens ${c.name} in a popup; ${brand.name} keeps the token sealed.`}</p>
          </>
        )}
    </div>
  )
}

function OperationView({ c, view }: { c: Conn; view: string }) {
  const [ran, setRan] = useState<'idle' | 'running' | 'done'>('idle')
  const rows = data.connections.viewRows
  return (
    <div>
      <div className="flex items-center gap-2 border-b bg-zinc-50/80 px-4 py-2.5">
        <span className="flex gap-1.5"><span className="size-3 rounded-full bg-[#FF5F57]" /><span className="size-3 rounded-full bg-[#FEBC2E]" /><span className="size-3 rounded-full bg-[#28C840]" /></span>
        <Logo name={c.name} color={c.color} size={20} className="ml-2" />
        <span className="text-sm font-medium">{c.name} {view}</span>
        <code className="ml-auto mr-8 text-[11px] text-muted-foreground">readView · list_{view.toLowerCase().replace(/\s/g, '_')}</code>
      </div>
      <div className="grid grid-cols-[1fr_260px]">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted-foreground"><tr>{['ID', 'Name', 'Amount', 'Status'].map((h) => <th key={h} className="px-4 py-2 font-medium">{h}</th>)}</tr></thead>
          <tbody className="divide-y">{rows.map((r) => <tr key={r[0]} className="hover:bg-zinc-50">{r.map((v, i) => <td key={i} className={cn('px-4 py-2.5', i === 0 && 'font-mono text-xs text-muted-foreground', i === 2 && 'tabular-nums')}>{i === 3 ? <span className={cn('rounded-full px-2 py-0.5 text-xs', v === 'Paid' ? 'bg-emerald-50 text-emerald-700' : v === 'Open' ? 'bg-sky-50 text-sky-700' : 'bg-rose-50 text-rose-700')}>{v}</span> : v}</td>)}</tr>)}</tbody>
        </table>
        <div className="space-y-2 border-l bg-zinc-50/50 p-4">
          <div className="flex items-center gap-2 text-sm font-medium">Call <code className="text-xs">create_refund</code><HintPill h="write" /></div>
          <Input placeholder="charge" defaultValue="ch_3Pq8f2" className="bg-white font-mono text-xs" />
          <Input placeholder="amount" defaultValue="12000" className="bg-white font-mono text-xs" />
          <Button size="sm" className="w-full" onClick={() => { setRan('running'); setTimeout(() => setRan('done'), 900) }}>{ran === 'running' ? <Spinner /> : <Play className="size-3.5" />} Run</Button>
          {ran === 'done' && <pre className="cx-in rounded-lg bg-zinc-900 p-2.5 text-[11px] text-emerald-300">{'{ "id": "re_1Pq9", "status": "succeeded" }'}</pre>}
        </div>
      </div>
    </div>
  )
}
