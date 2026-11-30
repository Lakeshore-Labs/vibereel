// Stand-in: Organization, every line of capabilities.md's Organization section (numbered here), with
// people's names, teams as faces, where access comes from, and roles as what they can do.
import { useMemo, useState } from 'react'
import { useTable, type ColumnDef, type ExpandedState } from '@tanstack/react-table'
import { DataGrid, DataGridContainer, dataGridFeatures, type DataGridFeatures } from '@/components/reui/data-grid/data-grid'
import { DataGridTable, DataGridTableRowExpand } from '@/components/reui/data-grid/data-grid-table'
import { Filters } from '@/components/reui/filters/filters'
import { createFilterQuery, createFilterRule } from '@/components/reui/filters/filters-query'
import type { FilterField, FilterQuery, FilterRule } from '@/components/reui/filters/filters-types'
import { Badge } from '@/components/reui/badge'
import { OrgTree } from './kit'
import { Button, Dialog, DialogContent, DialogTitle, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, Input } from '@appbox/platform-web'
import { ArrowUpRight, Building2, Check, CheckCircle2, Clock, Copy, CornerDownRight, Eye, EyeOff, FileText, KeyRound, Link2, Mail, MoreHorizontal, Pencil, Plus, Search, Share2, Shield, ShieldCheck, Trash2, UserRound, Users, X } from 'lucide-react'
import { brand, BrandMark, data } from '@/brand'
import type { Member, Role } from '../../../data'
import { BrandingPanel } from './branding'
import { HolderFace, ShareDialog } from './applications/share-dialog'
import { access } from '../../../data/library'
import type { Holder } from '../../../data'
import { Logo } from '../../../logos'
import { cn } from '@/lib/utils'

const roleIcon = { editor: Pencil, viewer: Eye, guest: UserRound }
const roleTone: Record<Role, string> = {
  editor: 'bg-primary/10 text-primary ring-primary/20',
  viewer: 'bg-(--palette-text)/[.06] text-(--palette-text) ring-(--palette-text)/15',
  guest: 'bg-transparent text-(--palette-muted) ring-(--palette-line)',
}
const teamOf = (name: string) => data.organization.teams.find((t) => t.name === name) ?? data.organization.newTeam

const tones = ['from-(--palette-text) to-(--palette-body)', 'from-primary to-primary', 'from-(--palette-body) to-(--palette-muted)', 'from-(--palette-muted) to-(--palette-body)']
const tone = (s: string) => tones[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % tones.length]
const initials = (n: string) => n.split(' ').map((p) => p[0]).join('')

function Face({ name, size = 'size-9', online, className }: { name: string; size?: string; online?: boolean; className?: string }) {
  return (
    <span className={cn('relative inline-flex shrink-0', className)}>
      <span className={cn('flex items-center justify-center rounded-full bg-gradient-to-br text-[11px] font-semibold text-white ring-2 ring-background', size, tone(name))}>{initials(name)}</span>
      {online !== undefined && <span className={cn('absolute -bottom-0.5 -right-0.5 size-3 rounded-full ring-2 ring-background', online ? 'bg-emerald-500' : 'bg-zinc-300')} />}
    </span>
  )
}
function RoleBadge({ role, className }: { role: Role; className?: string }) {
  const I = roleIcon[role]
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ring-1 ring-inset', roleTone[role], className)}><I className="size-3" />{role}</span>
}
function SearchBox({ placeholder, value, onChange }: { placeholder: string; value?: string; onChange?: (v: string) => void }) {
  return (
    <div className="relative w-80">
      <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input className="h-9 rounded-lg bg-background pl-9 shadow-xs" placeholder={placeholder} value={value} onChange={(e) => onChange?.(e.target.value)} />
      <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded border bg-muted px-1.5 font-mono text-[10px] text-muted-foreground">/</kbd>
    </div>
  )
}
const Card = ({ className, ...p }: React.HTMLAttributes<HTMLDivElement>) => <div className={cn('rounded-2xl border bg-card shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-16px_rgba(15,23,42,0.18)]', className)} {...p} />

type Tab = 'Members' | 'Teams' | 'Access' | 'Roles' | 'Branding'
// The tab, kept across a brand switch, which re-mounts every window.
let keptTab: Tab | null = null
export const Branding = () => <Organization initial="Branding" />

export function Organization({ initial = 'Members' }: { initial?: Tab }) {
  const [tab, setTabState] = useState<Tab>(keptTab ?? initial)
  const setTab = (t: Tab) => { keptTab = t; setTabState(t) }
  const { roles: sentence, holders, matrices } = data.organization
  const [members, setMembers] = useState(data.organization.members)
  const [pending, setPending] = useState(data.organization.invitations)
  const [teams, setTeams] = useState(data.organization.teams.map((t) => t.name))
  const [query, setQuery] = useState('')
  const [fq, setFq] = useState<FilterQuery>(() => createFilterQuery([createFilterRule({ id: 'role', path: ['role'], operator: 'is_any_of', value: [] })]))
  const roleWant = (fq.rules.find((r) => r.type === 'rule' && r.path[0] === 'role') as FilterRule<string[]> | undefined)?.value ?? []
  const [as, setAs] = useState<Role>('editor') // 10: writes for editors only; 15: a guest's view
  const [sharing, setSharing] = useState(false)
  const [instanceHolders, setInstanceHolders] = useState(access.instanceHolders as Holder[])
  const [inviting, setInviting] = useState(false)
  const [removing, setRemoving] = useState<Member | null>(null)
  const can = as === 'editor'
  const me: Role = as
  const shown = members.filter((m) => (!roleWant.length || roleWant.includes(m.role)) && (m.name + m.email).toLowerCase().includes(query.toLowerCase()))
  const counts: Record<Tab, number | null> = { Members: members.length, Teams: teams.length, Access: holders.length, Roles: 5, Branding: null }

  return (
    <div className="flex h-full flex-col bg-zinc-50/60 text-foreground">
      {/* 1: the organization, your role and what it allows */}
      <header className="relative overflow-hidden border-b bg-background px-10 pb-0 pt-7">
        <div className="pointer-events-none absolute -top-24 right-24 h-48 w-[480px] rounded-full bg-primary/15 blur-3xl" />
        <div className="relative flex items-center gap-5">
          <BrandMark size={56} className="shadow-lg shadow-primary/20" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2.5">
              <h1 className="text-[26px] font-semibold tracking-tight">{brand.name}</h1>
              <span className="text-sm text-muted-foreground">{brand.domain}</span>
            </div>
            <p className="mt-0.5 flex items-center gap-2 text-sm text-muted-foreground">You are <RoleBadge role={me} /> {sentence[me]}</p>
          </div>
          <div className={cn('mr-2 flex items-center divide-x rounded-xl border bg-background/80 shadow-xs', as === 'guest' && 'hidden')}>
            {[[members.length, 'Members'], [teams.length, 'Teams'], [pending.length, 'Invited']].map(([n, l]) => (
              <div key={l} className="px-5 py-2 text-center"><div className="text-xl font-semibold tabular-nums tracking-tight">{n}</div><div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{l}</div></div>
            ))}
          </div>
          <div className="flex rounded-lg border bg-muted/60 p-0.5 text-xs font-medium">
            {(['editor', 'viewer', 'guest'] as Role[]).map((r) => (
              <button key={r} onClick={() => setAs(r)} className={cn('rounded-md px-2.5 py-1.5 capitalize transition-all', me === r ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground')}>As {r}</button>
            ))}
          </div>
          {can && <Button onClick={() => setInviting(true)} aria-label="Invite people" className="h-10 rounded-xl px-4 shadow-md shadow-primary/25"><Plus className="size-4" /> Invite people</Button>}
        </div>
        <nav className={cn('relative mt-6 flex gap-6', as === 'guest' && 'invisible')} role="tablist">
          {(['Members', 'Teams', 'Access', 'Roles', 'Branding'] as const).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
              className={cn('-mb-px flex items-center gap-2 border-b-2 pb-3 text-sm font-medium transition-colors', tab === t ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground')}>
              {t}{counts[t] !== null && <span className={cn('rounded-full px-1.5 text-[11px] tabular-nums', tab === t ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground')}>{counts[t]}</span>}
            </button>
          ))}
        </nav>
      </header>

      <div className="min-h-0 flex-1 overflow-auto px-10 py-7">
        {as === 'guest' ? <GuestView /> : <>
        {tab === 'Branding' && <BrandingPanel />}
        {tab === 'Members' && (
          <div className="grid grid-cols-[1fr_340px] gap-6">
            <div className="space-y-4">
              {/* 12: search, filter by role */}
              <div className="flex items-center gap-3">
                <SearchBox placeholder="Search people" value={query} onChange={setQuery} />
                <Filters fields={roleFields(members)} query={fq} onQueryChange={setFq} />
              </div>
              {/* 2: members with avatar and role; 12: access through a team; 5, 6: change and remove */}
              <MembersGrid rows={shown} can={can} onRole={(m, r) => setMembers((ms) => ms.map((x) => (x === m ? { ...x, role: r } : x)))} onRemove={setRemoving} />
            </div>
            {/* 4: pending invitations, expiry, revoke */}
            <aside className="space-y-4">
              <div className="flex h-9 items-center justify-between"><h3 className="text-sm font-semibold tracking-tight">Invitations</h3><span className="text-xs text-muted-foreground">{pending.length} pending</span></div>
              {pending.map((p) => (
                <Card key={p.email} className="p-4">
                  <div className="flex items-start gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-dashed bg-muted/50"><Mail className="size-4 text-muted-foreground" /></span>
                    <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium">{p.email}</div><div className="mt-1"><RoleBadge role={p.role} /></div></div>
                    {can && <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground hover:text-destructive" onClick={() => setPending((ps) => ps.filter((x) => x !== p))}>Revoke</Button>}
                  </div>
                  <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground"><Clock className="size-3.5" />Expires {p.expires}</div>
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-muted"><div className={cn('h-full rounded-full', p.left < 0.4 ? 'bg-amber-400' : 'bg-primary/60')} style={{ width: `${p.left * 100}%` }} /></div>
                </Card>
              ))}
              <Card className="relative overflow-hidden p-4">
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent" />
                <div className="relative text-xs font-medium uppercase tracking-wider text-muted-foreground">Roles here</div>
                {(['editor', 'viewer', 'guest'] as Role[]).map((r) => (
                  <div key={r} className="relative mt-3 flex gap-3"><RoleBadge role={r} className="h-fit w-20 justify-center" /><span className="text-xs text-muted-foreground">{sentence[r]}</span></div>
                ))}
              </Card>
            </aside>
          </div>
        )}

        {tab === 'Teams' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              {/* 13: search teams */}
              <SearchBox placeholder="Search teams" />
              {/* 7: create */}
              {can && <Button variant="outline" className="rounded-lg bg-background" onClick={() => setTeams((t) => [...t, data.organization.newTeam.name])}><Plus className="size-4" /> New team</Button>}
            </div>
            <div className="grid grid-cols-[300px_1fr] items-start gap-5">
            {/* the organization as a tree: its teams, a team inside a team, their people */}
            <Card className="p-4"><div className="mb-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{brand.name}</div><OrgTree teams={teams.map((t) => ({ name: t, people: members.filter((m) => m.teams.includes(t)).map((m) => m.name), inner: t === data.organization.nested.parent ? { name: data.organization.nested.team, people: data.organization.nested.members } : undefined }))} /></Card>
            <div className="grid grid-cols-2 gap-5">
              {teams.map((t) => {
                const faces = members.filter((m) => m.teams.includes(t))
                const info = teamOf(t)
                return (
                  // 11: open, rename; 8: its members; 13: its organization access; 7: delete
                  <Card key={t} className="group overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-lg">
                    <div className="relative h-20 bg-gradient-to-br from-primary/30 to-primary/5">
                      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_120%,rgba(255,255,255,0.35),transparent_60%)]" />
                      {can && <Button variant="ghost" size="icon" className="absolute right-2 top-2 size-8 text-white/90 opacity-0 hover:bg-white/20 hover:text-white group-hover:opacity-100" aria-label={`Delete ${t}`} onClick={() => setTeams((ts) => ts.filter((x) => x !== t))}><Trash2 className="size-4" /></Button>}
                    </div>
                    <div className="relative -mt-7 px-5 pb-5">
                      <div className="flex size-14 items-center justify-center rounded-2xl border-4 border-card bg-background text-lg font-semibold shadow-sm">{t[0]}</div>
                      <div className="mt-3 text-lg font-semibold tracking-tight">{t}</div>
                      <div className="text-sm text-muted-foreground">{info.about}</div>
                      <div className="mt-5 flex items-center justify-between">
                        <div className="flex items-center">
                          <div className="flex -space-x-1.5">{faces.map((m) => <Face key={m.email} name={m.name} size="size-9" />)}</div>
                          {can && <button aria-label={`Add to ${t}`} className={cn('flex size-9 items-center justify-center rounded-full border-2 border-dashed bg-background text-muted-foreground transition-colors hover:border-primary hover:text-primary', faces.length && '-ml-1')}><Plus className="size-4" /></button>}
                        </div>
                        <span className="text-xs tabular-nums text-muted-foreground">{faces.length} {faces.length === 1 ? 'member' : 'members'}</span>
                      </div>
                      {t === data.organization.nested.parent && (
                        <div className="mt-4 rounded-xl border border-dashed border-primary/40 bg-primary/[0.04] p-3">
                          <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-primary"><CornerDownRight className="size-3.5" />A team inside {t}</div>
                          <div className="mt-2 flex items-center gap-3">
                            <span className={cn('flex size-9 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground')}>{data.organization.nested.team[0]}</span>
                            <div className="min-w-0 flex-1"><div className="text-sm font-semibold">{data.organization.nested.team}</div><div className="text-xs text-muted-foreground">{data.organization.nested.about} · {data.organization.nested.holds}</div></div>
                            <div className="flex -space-x-1.5">{data.organization.nested.members.map((n) => <Face key={n} name={n} size="size-7" />)}</div>
                          </div>
                          <div className="mt-2 text-xs text-muted-foreground">Shared with {t}, and its members reach it too.</div>
                        </div>
                      )}
                      <div className="mt-5 flex items-center justify-between border-t pt-4">
                        {info.access ? <span className="flex items-center gap-2 text-sm"><Shield className="size-4 text-primary" /><RoleBadge role={info.access} /> on {brand.name}</span> : <span className="text-sm text-muted-foreground">No organization access</span>}
                        {can && <div className="flex gap-1"><Button size="sm" variant="ghost" className="h-7 px-2 text-xs">Rename</Button><Button size="sm" variant="ghost" className="h-7 px-2 text-xs">Open <ArrowUpRight className="size-3" /></Button></div>}
                      </div>
                    </div>
                  </Card>
                )
              })}
            </div>
            </div>
          </div>
        )}

        {tab === 'Access' && (
          // 9: who holds a role on the organization directly; give to a team or API key; remove. 14: search
          <div className="mx-auto max-w-5xl space-y-5">
            <div className="flex items-center justify-between">
              <SearchBox placeholder="Search access" />
              {can && <Button variant="outline" className="rounded-lg bg-background"><Plus className="size-4" /> Give access</Button>}
            </div>
            {/* a share on one single instance */}
            <Card className="overflow-hidden">
              <div className="flex items-center gap-4 px-5 py-4">
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><FileText className="size-5" /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-sm font-semibold">{access.instance.kind} <span className="font-mono">{access.instance.id}</span><span className="rounded border px-1.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">One instance</span></div>
                  <div className="text-xs text-muted-foreground">{access.instance.title} · in {access.instance.app}</div>
                </div>
                <div className="flex -space-x-1.5">{instanceHolders.map((h) => <HolderFace key={h.name} h={h} className="size-8 ring-2 ring-card" />)}</div>
                <span className="w-20 text-xs text-muted-foreground">{instanceHolders.length} shares</span>
                {can && <Button variant="outline" className="rounded-lg" aria-label={`Share ${access.instance.id}`} onClick={() => setSharing(true)}><Share2 className="size-4" /> Share</Button>}
              </div>
            </Card>
            <Card className="overflow-hidden">
              <div className="flex items-center gap-3 border-b bg-gradient-to-r from-primary/[0.07] to-transparent px-5 py-4">
                <Building2 className="size-5 text-primary" />
                <div><div className="text-sm font-semibold">Who has access to {brand.name}</div><div className="text-xs text-muted-foreground">Roles held on the organization itself. Members also hold one each.</div></div>
              </div>
              {holders.map((h) => (
                <div key={h.name} className="flex items-center gap-4 border-b px-5 py-4 last:border-0">
                  {h.logo ? <Logo name={h.logo} size={40} radius={0.3} /> : <span className="flex size-10 items-center justify-center rounded-xl bg-primary/15 text-primary">{h.kind === 'Team' ? <Users className="size-4" /> : <KeyRound className="size-4" />}</span>}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-sm font-medium">{h.name}<span className="rounded border px-1.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{h.kind}</span></div>
                    <div className="text-xs text-muted-foreground">{h.what}</div>
                  </div>
                  <div className="w-72 text-xs text-muted-foreground">{sentence[h.role]}</div>
                  <RoleBadge role={h.role} />
                  {can && <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive" aria-label={`Remove ${h.name}`}><X className="size-4" /></Button>}
                </div>
              ))}
            </Card>
          </div>
        )}

        {tab === 'Roles' && (
          // 16: what each role of the organization or an app can do, as operations grouped by kind
          <div className="space-y-6">
          <div className="grid grid-cols-[3fr_2fr] items-start gap-6">
            {[...matrices].sort((x, y) => +y.app - +x.app).map((mx) => (
              <Card key={mx.on} className={cn('overflow-hidden', mx.app && 'ring-2 ring-primary/30')}>
                <div className="flex items-center gap-3 border-b px-5 py-4">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary">{mx.app ? <ShieldCheck className="size-4" /> : <Building2 className="size-4" />}</span>
                  <div><div className={cn('font-semibold tracking-tight', mx.app ? 'text-xl' : 'text-sm')}>Roles on {mx.on}</div><div className="text-xs text-muted-foreground">{mx.app ? 'An app' : 'The organization'} · operations by kind</div></div>
                </div>
                <RolesGrid mx={mx} />
              </Card>
            ))}
          </div>
          <div className="grid grid-cols-4 items-start gap-4">
            {access.kinds.map((kd, i) => (
              <Card key={kd.kind} className="overflow-hidden animate-in slide-in-from-bottom-2" style={{ animationDelay: `${i * 80}ms`, animationFillMode: 'both' }}>
                <div className="flex items-center gap-2.5 border-b px-4 py-3"><span className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary"><ShieldCheck className="size-4" /></span><div><div className="text-sm font-semibold">{kd.kind}</div><div className="text-[11px] text-muted-foreground">a kind of {kd.app}</div></div></div>
                {kd.roles.map(([r, ops]) => (
                  <div key={r} className="border-b px-4 py-2.5 last:border-0">
                    <div className="text-xs font-semibold capitalize">{r}</div>
                    <div className="mt-1.5 flex flex-wrap gap-1">{ops.map((o) => <code key={o} className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">{o}</code>)}</div>
                  </div>
                ))}
              </Card>
            ))}
          </div>
          </div>
        )}
        </>}
      </div>

      {/* 3: invite as editor, viewer or guest, the link shown once; 15: what they will see */}
      <Dialog open={inviting} onOpenChange={setInviting}>
        <DialogContent className="gap-5 rounded-2xl sm:max-w-lg">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Mail className="size-5" /></span>
            <div><DialogTitle className="tracking-tight">Invite people to {brand.name}</DialogTitle><p className="text-sm text-muted-foreground">They join with the role you pick.</p></div>
          </div>
          <Invite onSent={(email, role) => { setPending((p) => [{ email, role, expires: 'in 7 days', left: 1 }, ...p]) }} />
        </DialogContent>
      </Dialog>
      <ShareDialog open={sharing} onOpenChange={setSharing} holders={instanceHolders} roles={access.instanceRoles} candidates={access.instanceCandidates as Holder[]}
        onShared={(h) => setInstanceHolders((hs) => [...hs, h])}
        target={{ name: `refund ${access.instance.id}`, kind: 'instance', tile: <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><FileText className="size-5" /></span> }} />
      {/* 6: removal confirmed */}
      <Dialog open={!!removing} onOpenChange={() => setRemoving(null)}>
        <DialogContent className="rounded-2xl sm:max-w-md">
          <div className="flex items-center gap-3">{removing && <Face name={removing.name} size="size-10" />}<DialogTitle>Remove {removing?.name}?</DialogTitle></div>
          <p className="text-sm text-muted-foreground">They lose access to {brand.name} and everything shared with them through it.</p>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setRemoving(null)}>Cancel</Button><Button variant="destructive" onClick={() => { setMembers((ms) => ms.filter((m) => m !== removing)); setRemoving(null) }}>Remove</Button></div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Invite({ onSent }: { onSent: (email: string, role: Role) => void }) {
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<Role>('viewer')
  const [link, setLink] = useState('')
  if (link) return (
    <div className="min-w-0 space-y-4">
      <div className="flex items-center gap-2 text-sm"><CheckCircle2 className="size-4 text-emerald-500" />Invitation sent to <span className="font-medium">{email}</span></div>
      <div>
        <div className="mb-1.5 text-xs text-muted-foreground">The link is shown once. Copy it now.</div>
        <div className="flex items-center gap-2 min-w-0 rounded-xl border bg-muted/50 py-1.5 pl-3 pr-1.5 font-mono text-xs"><Link2 className="size-3.5 text-muted-foreground" /><span className="flex-1 truncate">{link}</span><Button size="sm" variant="outline" className="h-7 bg-background text-xs"><Copy className="size-3" /> Copy</Button></div>
      </div>
      <div className="overflow-hidden rounded-xl border">
        <div className="border-b bg-muted/40 px-4 py-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">What they see</div>
        <div className="flex gap-3 p-4">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl font-bold text-white" style={{ background: brand.mark }}>{brand.name[0]}</div>
          <div>
            <div className="font-medium">{data.people.me.name.split(' ')[0]} invited you to {brand.name} as {role}</div>
            <div className="text-sm text-muted-foreground">{data.organization.roles[role]}</div>
            <Button size="sm" className="mt-3 rounded-lg">Accept and open {brand.name}</Button>
          </div>
        </div>
      </div>
    </div>
  )
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); onSent(email, role); setLink(`https://${brand.domain}/join/${btoa(email).slice(0, 18)}`) }}>
      <div className="relative"><Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input autoFocus className="h-10 rounded-xl pl-9" placeholder={`name@${brand.domain}`} aria-label="Email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
      <div className="grid gap-2">
        {(['editor', 'viewer', 'guest'] as Role[]).map((r) => {
          const I = roleIcon[r]
          return (
            <button type="button" key={r} onClick={() => setRole(r)} aria-pressed={role === r}
              className={cn('flex items-center gap-3 rounded-xl border p-3 text-left transition-all', role === r ? 'border-primary bg-primary/5 ring-4 ring-primary/10' : 'hover:bg-muted/50')}>
              <span className="min-w-0 flex-1"><span className="block text-sm font-medium capitalize">{r}</span><span className="block text-xs text-muted-foreground">{data.organization.roles[r]}</span></span>
              <span aria-hidden className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset', roleTone[r])}><I className="size-4" /></span>
              <span aria-hidden className={cn('flex size-4 shrink-0 items-center justify-center rounded-full border', role === r && 'border-primary bg-primary')}>{role === r && <span className="size-1.5 rounded-full bg-white" />}</span>
            </button>
          )
        })}
      </div>
      <Button type="submit" className="h-10 w-full rounded-xl shadow-md shadow-primary/20" disabled={!email}>Send invitation</Button>
    </form>
  )
}

// 15: a guest's own view: only what is shared with them, and what that reaches
function GuestView() {
  const g = access.guest
  return (
    <div className="mx-auto grid max-w-6xl grid-cols-[1.4fr_1fr] gap-6 animate-in slide-in-from-bottom-2 duration-500">
      <Card className="overflow-hidden">
        <div className="flex items-center gap-4 border-b bg-gradient-to-r from-amber-500/10 to-transparent px-6 py-5">
          <Face name={g.who.name} size="size-12" />
          <div><div className="text-lg font-semibold tracking-tight">{g.who.name}, as a guest sees {brand.name}</div><div className="text-sm text-muted-foreground">{g.from} · reaches only what was shared with them</div></div>
          <RoleBadge role="guest" className="ml-auto" />
        </div>
        <div className="px-6 py-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Shared with {g.who.name.split(' ')[0]}</div>
        {g.shared.map((x) => (
          <div key={x.what} className="flex items-center gap-4 border-t px-6 py-4">
            <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">{x.role === 'member' ? <Users className="size-5" /> : <FileText className="size-5" />}</span>
            <div className="flex-1"><div className="font-medium">{x.what}</div><div className="text-xs text-muted-foreground">{x.detail} · in {x.app}</div></div>
            <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium capitalize">{x.role}</span>
          </div>
        ))}
      </Card>
      <Card className="self-start p-6">
        <div className="flex items-center gap-2 text-sm font-semibold"><EyeOff className="size-4 text-muted-foreground" />Not shared, so not there</div>
        <p className="mt-1 text-xs text-muted-foreground">A guest never sees these, nor that they exist.</p>
        <div className="mt-4 flex flex-wrap gap-2">{g.hidden.map((h) => <span key={h} className="rounded-lg border border-dashed px-3 py-1.5 text-sm text-muted-foreground/70 line-through decoration-muted-foreground/40">{h}</span>)}</div>
      </Card>
      {/* the one refund, as the guest opens it */}
      <Card className="overflow-hidden">
        <div className="flex items-center gap-2 border-b bg-muted/40 px-5 py-2.5 text-xs text-muted-foreground"><FileText className="size-3.5" />refunds.{brand.domain}/refunds/{access.instance.id}<span className="ml-auto rounded-full bg-sky-500/10 px-2 py-0.5 font-medium text-sky-700">read only</span></div>
        <div className="grid grid-cols-4 gap-4 px-5 py-4 text-sm">
          {[['Customer', data.customers[0].name], ['Amount', '$480.00'], ['Reason', 'Duplicate charge'], ['Status', 'Requested']].map(([a, b]) => <div key={a}><div className="text-[11px] uppercase tracking-wider text-muted-foreground">{a}</div><div className="mt-0.5 font-medium">{b}</div></div>)}
        </div>
        <div className="flex items-center gap-2 border-t px-5 py-3 text-xs text-muted-foreground"><Button size="sm" disabled className="rounded-lg">Approve</Button><Button size="sm" variant="outline" disabled className="rounded-lg">Decline</Button><span className="ml-2">Viewer on this refund: deciding it is an approver's.</span></div>
      </Card>
    </div>
  )
}

// The members as a data grid, each column's header with its icon: who, teams, where access comes from, activity, role.
function MembersGrid({ rows, can, onRole, onRemove }: { rows: Member[]; can: boolean; onRole: (m: Member, r: Role) => void; onRemove: (m: Member) => void }) {
  const head = (I: typeof Users, t: string) => () => <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider"><I className="size-3.5" />{t}</span>
  const columns = useMemo<ColumnDef<DataGridFeatures, Member>[]>(() => [
    { id: 'member', header: head(UserRound, 'Member'), cell: ({ row: { original: m } }) => <div className="flex min-w-0 items-center gap-3"><Face name={m.name} online={!!m.online} /><div className="min-w-0"><div className="truncate text-sm font-medium">{m.name}{m.email === data.people.me.email && <span className="ml-1.5 text-xs font-normal text-muted-foreground">(you)</span>}</div><div className="truncate text-xs text-muted-foreground">{m.email}</div></div></div>, size: 260 },
    { id: 'teams', header: head(Users, 'Teams'), cell: ({ row: { original: m } }) => <div className="flex flex-wrap gap-1.5">{m.teams.length ? m.teams.map((t) => <Badge key={t} variant="outline" className="rounded-sm"><span className="size-2 rounded-[2px] bg-primary/70" />{t}</Badge>) : <span className="text-xs text-muted-foreground">No team</span>}</div>, size: 190 },
    { id: 'from', header: head(Shield, 'Access from'), cell: ({ row: { original: m } }) => { const via = m.teams.find((t) => teamOf(t).access); return <div className="text-xs"><div className="flex items-center gap-1.5"><UserRound className="size-3.5 text-muted-foreground" />Direct · <span className="capitalize">{m.role}</span></div>{via && <div className="mt-1 flex items-center gap-1.5 text-primary"><Shield className="size-3.5" /><span className="capitalize">{teamOf(via).access}</span> through {via}</div>}</div> }, size: 200 },
    { id: 'active', header: head(Clock, 'Last active'), cell: ({ row: { original: m } }) => <div className="flex items-center gap-1.5 text-xs text-muted-foreground">{m.online && <span className="size-1.5 rounded-full bg-emerald-500" />}{m.active}</div>, size: 120 },
    { id: 'role', header: head(ShieldCheck, 'Role'), cell: ({ row: { original: m } }) => <RoleBadge role={m.role} className="w-fit" />, size: 110 },
    { id: 'act', header: '', cell: ({ row: { original: m } }) => can ? (
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="size-8" aria-label={`Manage ${m.name}`}><MoreHorizontal className="size-4" /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Role</DropdownMenuLabel>
          {(['editor', 'viewer', 'guest'] as Role[]).map((r) => <DropdownMenuItem key={r} onSelect={() => onRole(m, r)}><Check className={cn('size-4', m.role !== r && 'opacity-0')} /><span className="capitalize">{r}</span></DropdownMenuItem>)}
          <DropdownMenuSeparator />
          <DropdownMenuItem className="text-destructive" onSelect={() => onRemove(m)}><Trash2 className="size-4" /> Remove from {brand.name}…</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    ) : null, size: 48 },
  ], [can, onRole, onRemove])
  const table = useTable({ features: dataGridFeatures, columns, data: rows, getRowId: (m: Member) => m.email })
  return (
    <DataGrid table={table} recordCount={rows.length} tableLayout={{ headerBackground: true }}>
      <DataGridContainer className="rounded-md bg-card"><DataGridTable /></DataGridContainer>
    </DataGrid>
  )
}

// The filter over members: by role, each with how many hold it.
const roleFields = (members: Member[]): FilterField[] => [
  { id: 'role', label: 'Role', type: 'select', defaultOperator: 'is_any_of', searchable: false, icon: <ShieldCheck />,
    options: (['editor', 'viewer', 'guest'] as Role[]).map((r) => { const I = roleIcon[r]; return { value: r, label: `${r[0].toUpperCase()}${r.slice(1)} · ${members.filter((m) => m.role === r).length}`, icon: <I className="size-3.5" /> } }),
    renderValue: ({ options }) => options.length ? <span className="flex gap-1">{options.map((o) => <RoleBadge key={o.value} role={o.value as Role} />)}</span> : <>any role</> },
]

// What each role can do, as a data grid with tree rows: a kind a branch, its operations under it, a column a role.
type RoleRow = { id: string; name: string; who?: string; children?: RoleRow[] }
function RolesGrid({ mx }: { mx: (typeof data.organization.matrices)[number] }) {
  const rows: RoleRow[] = mx.kinds.map(([kind, ops]) => ({ id: kind, name: kind, children: ops.map(([op, who]) => ({ id: `${kind}.${op}`, name: op, who })) }))
  const [expanded, setExpanded] = useState<ExpandedState>(true)
  const columns = useMemo<ColumnDef<DataGridFeatures, RoleRow>[]>(() => [
    { id: 'op', header: 'Operation', cell: ({ row }) => <div className="flex items-center gap-1" style={{ paddingLeft: row.depth * 14 }}>{row.getCanExpand() && <DataGridTableRowExpand row={row} className="-ms-1.5" />}{row.depth ? <code className={cn('font-mono', mx.app ? 'text-[14px] text-foreground' : 'text-[12px] text-muted-foreground')}>{row.original.name}</code> : <span className="text-xs font-semibold">{row.original.name}</span>}</div>, size: mx.app ? 260 : 200 },
    ...mx.roles.map((r): ColumnDef<DataGridFeatures, RoleRow> => ({ id: r, header: () => <span className="block text-center">{r}</span>, cell: ({ row }) => row.original.who === undefined ? null : row.original.who.includes(r.slice(0, 2)) ? <span className={cn('mx-auto flex items-center justify-center rounded-full bg-primary text-primary-foreground', mx.app ? 'size-6' : 'size-5')}><Check className="size-3.5" strokeWidth={3} /></span> : <span className="mx-auto block size-1.5 rounded-full bg-border" />, size: 96 })),
  ], [mx])
  const table = useTable({ features: dataGridFeatures, columns, data: rows, getRowId: (r: RoleRow) => r.id, getSubRows: (r: RoleRow) => r.children, state: { expanded }, onExpandedChange: setExpanded })
  return (
    <DataGrid table={table} recordCount={rows.length} tableLayout={{ dense: !mx.app, headerBackground: true, rowBorder: false }}>
      <DataGridContainer className="rounded-none border-0"><DataGridTable /></DataGridContainer>
    </DataGrid>
  )
}
