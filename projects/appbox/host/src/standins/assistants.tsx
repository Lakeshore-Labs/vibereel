// Stand-in: Assistants, every line of capabilities.md's Assistants section (numbered here):
// 1 the data grid, sorted and paged; 2 new, edit, delete (editor only); 3 share; 4 the team's chats.
import { useState } from 'react'
import { Avatar, AvatarFallback, Badge, Button, Dialog, DialogContent, DialogTitle, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, Input } from '@appbox/platform-web'
import { ArrowDown, ArrowUp, Bot, Check, ChevronLeft, ChevronRight, Cpu, Eye, KeyRound, Lock, MessageSquare, MoreHorizontal, Pencil, Plus, Search, Share2, Sparkles, Trash2, User, Users, X, Zap } from 'lucide-react'
import { brand, data } from '@/brand'
import { Logo, brands } from '../../../logos'
import { cn } from '@/lib/utils'
import type { Assistant } from '../../../data'
import { Insights, Recommendation } from './assistants/insights'

type Tab = 'settings' | 'access' | 'chats'
type SortKey = 'name' | 'ops' | 'chats' | 'updated'
const order = ['2h ago', 'yesterday', '3d ago', '1w ago', 'just now']

export const initials = (n: string) => n.split(' ').map((p) => p[0]).join('').slice(0, 2)
// A tiny inline sparkline.
function spark(values: number[], w = 72, h = 22) {
  const max = Math.max(...values), min = Math.min(...values)
  return values.map((v, i) => `${(i / (values.length - 1)) * w},${h - 2 - ((v - min) / (max - min || 1)) * (h - 4)}`).join(' ')
}

const Tile = ({ a, size = 'size-9' }: { a: Assistant; size?: string }) => (
  <span className={cn('flex shrink-0 items-center justify-center rounded-xl text-white shadow-sm', size)} style={{ background: `linear-gradient(135deg, ${a.tint}, ${a.tint}aa)` }}><Bot className="size-1/2" /></span>
)
const Face = ({ name, className }: { name: string; className?: string }) => (
  <Avatar className={cn('size-7 ring-2 ring-card', className)}><AvatarFallback className="bg-primary/10 text-[10px] font-semibold text-primary">{initials(name)}</AvatarFallback></Avatar>
)

export function Assistants() {
  const [list, setList] = useState(data.assistants.list)
  const [sel, setSel] = useState('refunds-desk')
  const [tab, setTab] = useState<Tab>('settings')
  const [sort, setSort] = useState<{ key: SortKey; up: boolean }>({ key: 'chats', up: false })
  const [query, setQuery] = useState('')
  const [asViewer, setAsViewer] = useState(false) // 2: writes for editors only
  const [deleting, setDeleting] = useState<Assistant | null>(null)
  const can = !asViewer
  const a = list.find((x) => x.id === sel) ?? list[0]
  const total = (x: Assistant) => x.chats.reduce((s, n) => s + n, 0)
  const val = (x: Assistant) => sort.key === 'name' ? x.name : sort.key === 'ops' ? x.ops.length : sort.key === 'chats' ? total(x) : -order.indexOf(x.updated)
  const rows = list.filter((x) => x.name.toLowerCase().includes(query.toLowerCase()))
    .sort((p, q) => { const d = val(p) < val(q) ? -1 : val(p) > val(q) ? 1 : 0; return sort.up ? d : -d })
  const update = (patch: Partial<Assistant>) => setList((l) => l.map((x) => (x.id === a.id ? { ...x, ...patch } : x)))
  const open = (id: string, t: Tab) => { setSel(id); setTab(t) }

  const Head = ({ k, children, className }: { k: SortKey; children: React.ReactNode; className?: string }) => (
    <th className={cn('px-4 py-2.5 text-left text-xs font-medium text-muted-foreground', className)}>
      <button className="inline-flex items-center gap-1 hover:text-foreground" onClick={() => setSort((s) => ({ key: k, up: s.key === k ? !s.up : k === 'name' }))}>
        {children}{sort.key === k && (sort.up ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
      </button>
    </th>
  )

  return (
    <div className="flex h-full flex-col bg-background text-foreground">
      <style>{`@keyframes ab-rise{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}.ab-rise{animation:ab-rise .45s cubic-bezier(.2,.7,.2,1) both}`}</style>
      <header className="flex items-center gap-4 border-b px-8 py-6">
        <div className="relative flex size-14 items-center justify-center rounded-2xl text-white shadow-lg shadow-primary/20" style={{ background: brand.mark }}>
          <Sparkles className="size-7" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight">Assistants</h1>
          <p className="text-sm text-muted-foreground">Decide what each assistant knows, which model it runs on, and which operations it may touch.</p>
        </div>
        <div className="hidden gap-8 pr-4 lg:flex">
          {[[list.length, 'Assistants'], [list.reduce((s, x) => s + total(x), 0), 'Chats this month'], ['$14.20', 'Model spend']].map(([n, l]) => (
            <div key={l} className="text-right"><div className="text-2xl font-semibold tabular-nums tracking-tight">{n}</div><div className="text-xs text-muted-foreground">{l}</div></div>
          ))}
        </div>
        <Button variant="ghost" size="sm" onClick={() => setAsViewer((v) => !v)}><Eye className="size-4" />{asViewer ? 'View as editor' : 'View as viewer'}</Button>
        {/* 2: new, editor only */}
        {can && <Button onClick={() => { const id = `new-${list.length}`; setList((l) => [...l, { id, name: 'Untitled assistant', tint: '#64748B', model: data.assistants.models[0], instructions: '', ops: [], shares: [], chats: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], updated: 'just now', by: data.people.me.name }]); open(id, 'settings') }}><Plus className="size-4" /> New assistant</Button>}
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_600px]">
        {/* 1: the data grid, sorted and paged */}
        <section className="flex min-h-0 flex-col gap-4 overflow-auto px-8 py-6">
          <div className="flex items-center gap-3">
            <div className="relative max-w-sm flex-1"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" /><Input className="pl-9" placeholder="Search assistants" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
            <span className="text-xs text-muted-foreground">Sorted by {sort.key}, {sort.up ? 'ascending' : 'descending'}</span>
          </div>
          <div className="shrink-0 overflow-hidden rounded-2xl border bg-card shadow-sm">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/40">
                <tr><Head k="name">Name</Head><th className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground">Model</th><Head k="ops">Operations</Head><th className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground">Shared with</th><Head k="chats">Chats</Head><Head k="updated">Updated</Head><th className="w-10" /></tr>
              </thead>
              <tbody className="divide-y">
                {rows.map((x, i) => (
                  <tr key={x.id} onClick={() => setSel(x.id)} style={{ animationDelay: `${i * 60}ms` }}
                    className={cn('ab-rise cursor-pointer transition-colors hover:bg-muted/40', x.id === a.id && 'bg-primary/[0.06] hover:bg-primary/[0.08]')}>
                    <td className="px-4 py-3.5"><div className="flex items-center gap-3"><Tile a={x} /><div><div className="font-medium">{x.name}</div><div className="text-xs text-muted-foreground">by {x.by}</div></div></div></td>
                    <td className="px-4"><span className="inline-flex items-center gap-1.5 rounded-md border bg-background px-2 py-0.5 text-xs"><Cpu className="size-3 text-muted-foreground" />{x.model}</span></td>
                    <td className="px-4"><div className="font-medium tabular-nums">{x.ops.length}</div><div className="text-xs text-muted-foreground">{[...new Set(x.ops.map((o) => o.split('/')[0]))].join(', ') || 'none'}</div></td>
                    <td className="px-4"><div className="flex -space-x-1.5">{x.shares.slice(0, 3).map((s) => <Face key={s.name} name={s.name} />)}</div></td>
                    <td className="px-4"><div className="flex items-center gap-2"><svg width="72" height="22" className="text-primary"><polyline points={spark(x.chats)} fill="none" stroke={x.tint} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" /></svg><span className="tabular-nums">{total(x)}</span></div></td>
                    <td className="px-4 text-muted-foreground">{x.updated}</td>
                    <td className="pr-3" onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`Manage ${x.name}`}><MoreHorizontal className="size-4" /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => open(x.id, 'settings')}><Pencil className="size-4" />{can ? 'Edit' : 'View'}</DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => open(x.id, 'access')}><Share2 className="size-4" />Share…</DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => open(x.id, 'chats')}><MessageSquare className="size-4" />Team's chats</DropdownMenuItem>
                          {can && <><DropdownMenuSeparator /><DropdownMenuItem className="text-destructive" onSelect={() => setDeleting(x)}><Trash2 className="size-4" />Delete…</DropdownMenuItem></>}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex items-center justify-between border-t px-4 py-2.5 text-xs text-muted-foreground">
              <span className="tabular-nums">1–{rows.length} of {rows.length} · 10 per page</span>
              <div className="flex items-center gap-1"><Button variant="ghost" size="icon" className="size-7" disabled aria-label="Previous page"><ChevronLeft className="size-4" /></Button><span className="rounded-md bg-muted px-2 py-0.5 font-medium text-foreground">1</span><Button variant="ghost" size="icon" className="size-7" disabled aria-label="Next page"><ChevronRight className="size-4" /></Button></div>
            </div>
          </div>
          <div className="grid grid-cols-3 items-start gap-4">
            {/* 4: the team's latest chats, across assistants */}
            <div className="rounded-2xl border bg-card p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between"><h3 className="text-sm font-semibold">Latest team chats</h3><button className="text-xs text-primary hover:underline" onClick={() => open('refunds-desk', 'chats')}>View all</button></div>
              <div className="space-y-3">
                {data.assistants.chats.slice(0, 3).map((c, i) => (
                  <button key={i} onClick={() => open('refunds-desk', 'chats')} className="flex w-full items-center gap-3 text-left">
                    <Face name={c.who} className="size-8" />
                    <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium">{c.title}</div><div className="text-xs text-muted-foreground">{c.who} with Refunds Desk · {c.when}</div></div>
                    <span className={cn('size-2 rounded-full', c.status === 'Done' ? 'bg-emerald-500' : 'animate-pulse bg-amber-500')} />
                  </button>
                ))}
              </div>
            </div>
            {/* model spend and activity, as insights; a model recommendation */}
            <div className="rounded-2xl border bg-card p-5 shadow-sm"><Insights list={list} /></div>
            <div className="space-y-3">
              <Recommendation />
              <div className="flex items-start gap-2.5 rounded-2xl border border-dashed bg-gradient-to-r from-primary/[0.06] to-transparent px-4 py-3 text-xs leading-relaxed">
                <Zap className="mt-0.5 size-3.5 shrink-0 text-primary" />
                <span className="text-muted-foreground">An assistant acts as the member who asks it, never more: it sees only the operations you choose here that the member's role also allows.</span>
              </div>
            </div>
          </div>
        </section>

        {/* the selected assistant */}
        <aside key={a.id} className="flex min-h-0 flex-col border-l bg-muted/20 animate-in fade-in slide-in-from-right-2 duration-300">
          <div className="flex items-center gap-3 px-6 pt-5">
            <Tile a={a} size="size-11" />
            <div className="min-w-0 flex-1"><div className="text-lg font-semibold tracking-tight">{a.name}</div><div className="text-xs text-muted-foreground">Updated {a.updated} by {a.by}</div></div>
            {!can && <Badge variant="secondary"><Lock className="size-3" />Read only</Badge>}
            {can && <Button variant="ghost" size="icon" aria-label="Delete" onClick={() => setDeleting(a)}><Trash2 className="size-4" /></Button>}
          </div>
          <nav className="mx-6 mt-4 grid grid-cols-3 rounded-lg bg-muted p-1 text-sm" role="tablist">
            {([['settings', 'Settings'], ['access', `Access · ${a.shares.length}`], ['chats', "Team's chats"]] as const).map(([t, l]) => (
              <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cn('rounded-md py-1.5 font-medium transition-all', tab === t ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground')}>{l}</button>
            ))}
          </nav>
          <div className="min-h-0 flex-1 overflow-auto px-6 py-5">
            {tab === 'settings' && <Settings a={a} can={can} update={update} />}
            {tab === 'access' && <Access a={a} can={can} update={update} />}
            {tab === 'chats' && <Chats />}
          </div>
        </aside>
      </div>

      {/* 2: delete, confirmed */}
      <Dialog open={!!deleting} onOpenChange={() => setDeleting(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogTitle>Delete {deleting?.name}?</DialogTitle>
          <p className="text-sm text-muted-foreground">Members can no longer chat with it. Its chats stay on the record.</p>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setDeleting(null)}>Cancel</Button><Button variant="destructive" onClick={() => { setList((l) => l.filter((x) => x !== deleting)); if (deleting?.id === sel) setSel(list.find((x) => x !== deleting)?.id ?? ''); setDeleting(null) }}>Delete</Button></div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// 2: edit name, instructions, model, operations by app
function Settings({ a, can, update }: { a: Assistant; can: boolean; update: (p: Partial<Assistant>) => void }) {
  const { apps, models } = data.assistants
  const toggle = (id: string) => update({ ops: a.ops.includes(id) ? a.ops.filter((o) => o !== id) : [...a.ops, id] })
  const label = 'mb-1.5 block text-xs font-medium text-muted-foreground'
  return (
    <div className="space-y-5">
      <div><label className={label}>Name</label><Input value={a.name} disabled={!can} onChange={(e) => update({ name: e.target.value })} /></div>
      <div>
        <label className={label}>Model</label>
        <div className="grid grid-cols-2 gap-2">
          {models.map((m) => (
            <button key={m} disabled={!can} onClick={() => update({ model: m })} className={cn('flex items-center gap-2 rounded-lg border bg-background px-3 py-2 text-left text-sm transition-all', a.model === m ? 'border-primary ring-2 ring-primary/15' : 'hover:bg-muted/60')}>
              <Cpu className={cn('size-4', a.model === m ? 'text-primary' : 'text-muted-foreground')} /><span className="flex-1 font-medium">{m}</span>{a.model === m && <Check className="size-4 text-primary" />}
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className={label}>Instructions</label>
        <textarea value={a.instructions} disabled={!can} onChange={(e) => update({ instructions: e.target.value })} rows={5} placeholder="What this assistant is for, and how it should behave."
          className="w-full resize-none rounded-lg border bg-background px-3 py-2.5 font-mono text-[12.5px] leading-relaxed shadow-xs outline-none focus:ring-2 focus:ring-primary/20" />
      </div>
      <div>
        <div className="mb-2 flex items-baseline justify-between"><label className={label}>Operations it may see</label><span className="text-xs tabular-nums text-muted-foreground">{a.ops.length} of {apps.reduce((s, x) => s + x.ops.length, 0)}</span></div>
        <div className="space-y-2">
          {apps.map((g) => {
            const on = g.ops.filter((o) => a.ops.includes(`${g.app}/${o.name}`)).length
            return (
              <div key={g.app} className="rounded-xl border bg-card p-3">
                <div className="mb-2 flex items-center gap-2 text-sm">{brands[g.app] && <Logo name={g.app} size={20} radius={0.28} />}<span className="font-semibold">{g.app}</span><span className="text-xs text-muted-foreground">{on}/{g.ops.length}</span>
                  {can && <button className="ml-auto text-xs text-primary hover:underline" onClick={() => update({ ops: on === g.ops.length ? a.ops.filter((o) => !o.startsWith(`${g.app}/`)) : [...new Set([...a.ops, ...g.ops.map((o) => `${g.app}/${o.name}`)])] })}>{on === g.ops.length ? 'None' : 'All'}</button>}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {g.ops.map((o) => {
                    const id = `${g.app}/${o.name}`, checked = a.ops.includes(id)
                    return (
                      <button key={id} disabled={!can} onClick={() => toggle(id)} title={`${o.kind}${o.write ? ' · changes data' : ''}`}
                        className={cn('inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-xs transition-all', checked ? 'border-primary/30 bg-primary/10 text-foreground' : 'bg-background text-muted-foreground hover:bg-muted')}>
                        <span className={cn('flex size-3.5 items-center justify-center rounded-[4px] border', checked ? 'border-primary bg-primary text-primary-foreground' : 'bg-background')}>{checked && <Check className="size-2.5" />}</span>
                        {o.name}{o.write && <span className="size-1.5 rounded-full bg-amber-500" />}
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground"><span className="size-1.5 rounded-full bg-amber-500" /> changes data: the assistant stops and asks before it runs one</p>
      </div>
      {can && <div className="flex justify-end gap-2 border-t pt-4"><Button variant="ghost">Discard</Button><Button>Save changes</Button></div>}
    </div>
  )
}

// 3: who it is shared with; share and unshare
function Access({ a, can, update }: { a: Assistant; can: boolean; update: (p: Partial<Assistant>) => void }) {
  const [who, setWho] = useState('')
  const [role, setRole] = useState<'viewer' | 'editor'>('viewer')
  const icon = (w: string) => (w.startsWith('Team') || w.startsWith('Organization') ? Users : w.startsWith('API') ? KeyRound : User)
  return (
    <div className="space-y-4">
      {can && (
        <form className="rounded-xl border bg-card p-3" onSubmit={(e) => { e.preventDefault(); if (who) { update({ shares: [...a.shares, { name: who, what: who.includes('@') ? 'Person' : 'Team', role }] }); setWho('') } }}>
          <div className="flex gap-2">
            <Input placeholder="Add a person, a team or an API key" value={who} onChange={(e) => setWho(e.target.value)} />
            <select value={role} onChange={(e) => setRole(e.target.value as 'viewer' | 'editor')} className="rounded-md border bg-background px-2 text-sm"><option value="viewer">Viewer</option><option value="editor">Editor</option></select>
            <Button type="submit">Share</Button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">{role === 'viewer' ? 'Can chat with this assistant.' : 'Can chat with it, change its settings, and decide who has access to it.'}</p>
        </form>
      )}
      <div className="divide-y rounded-xl border bg-card">
        {a.shares.map((s) => { const I = icon(s.what); return (
          <div key={s.name} className="flex items-center gap-3 px-4 py-3 animate-in fade-in">
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary"><I className="size-4" /></span>
            <div className="min-w-0 flex-1"><div className="font-medium">{s.name}</div><div className="truncate text-xs text-muted-foreground">{s.what}</div></div>
            <Badge variant={s.role === 'editor' ? 'default' : 'secondary'} className="capitalize">{s.role}</Badge>
            {can && <Button variant="ghost" size="icon" aria-label={`Remove ${s.name}`} onClick={() => update({ shares: a.shares.filter((x) => x !== s) })}><X className="size-4" /></Button>}
          </div>
        ) })}
        {a.shares.length === 0 && <div className="px-4 py-6 text-center text-sm text-muted-foreground">Only editors of {brand.name} can use it.</div>}
      </div>
    </div>
  )
}

// 4: the team's chats with this assistant, each readable
function Chats() {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <div className="space-y-2">
      {data.assistants.chats.map((c, i) => (
        <div key={i} className={cn('rounded-xl border bg-card transition-shadow', open === i && 'shadow-md ring-1 ring-primary/20')}>
          <button className="flex w-full items-center gap-3 px-4 py-3 text-left" onClick={() => setOpen(open === i ? null : i)}>
            <Face name={c.who} className="size-8" />
            <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium">{c.title}</div><div className="text-xs text-muted-foreground">{c.who} · {c.when} · {c.turns} turns</div></div>
            <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-medium', c.status === 'Done' ? 'bg-emerald-500/10 text-emerald-700' : 'bg-amber-500/10 text-amber-700')}>{c.status}</span>
            <span className="w-12 text-right text-xs tabular-nums text-muted-foreground">${c.cost.toFixed(3)}</span>
          </button>
          {open === i && (
            <div className="space-y-2 border-t px-4 py-3 animate-in fade-in slide-in-from-top-1">
              {data.assistants.transcript.map((t, j) => t.from === 'step'
                ? <div key={j} className="ml-11 flex items-center gap-2 font-mono text-[11px] text-muted-foreground"><Check className="size-3 text-emerald-600" />{t.text}</div>
                : <div key={j} className="flex gap-3 text-sm"><span className="w-8 shrink-0 pt-0.5 text-[11px] font-medium text-muted-foreground">{t.from === 'Refunds Desk' ? 'AI' : initials(t.from)}</span><p className={cn('rounded-xl px-3 py-2', t.from === 'Refunds Desk' ? 'bg-muted' : 'bg-primary/10')}>{t.text}</p></div>)}
              <p className="pt-1 text-[11px] text-muted-foreground">Read only. You see this because you are an editor of the assistant.</p>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
