// Stand-in: the Share dialog, every line of capabilities.md's Share dialog section (numbered here), reused
// for an app (with "Publish as product": its own address and branding for guests), and for a team (Add mode).
import { useState, type ReactNode } from 'react'
import { Avatar, AvatarFallback, Button, Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, Dialog, DialogContent, DialogTitle, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, Input, Popover, PopoverContent, PopoverTrigger } from '@appbox/platform-web'
import { Check, ChevronDown, Globe, KeyRound, Lock, Plus, ShieldCheck, Sparkles, UserPlus, Users, X } from 'lucide-react'
import { brand, data } from '@/brand'
import type { Holder, HolderKind } from '../../../../data'
import { cn } from '@/lib/utils'

import { Logo } from '../../../../logos'
export type { Holder }
export type ShareTarget = { name: string; kind: 'app' | 'team' | 'instance'; tile: ReactNode }

const kindLabel: Record<HolderKind, string> = { person: 'People', team: 'Teams', key: 'Your API keys' }

const initials = (n: string) => n.split(' ').map((p) => p[0]).join('').slice(0, 2)
export function HolderFace({ h, className }: { h: Pick<Holder, 'kind' | 'name' | 'logo'>; className?: string }) {
  if (h.kind === 'person') return <Avatar className={cn('size-9', className)}><AvatarFallback className="bg-gradient-to-br from-primary/15 to-primary/5 text-xs font-semibold text-primary">{initials(h.name)}</AvatarFallback></Avatar>
  if ('logo' in h && h.logo) return <Logo name={h.logo} size={36} radius={0.3} />
  const Icon = h.kind === 'team' ? Users : KeyRound
  return <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl', h.kind === 'team' ? 'bg-violet-500/10 text-violet-600' : 'bg-amber-500/10 text-amber-600', className)}><Icon className="size-4" /></span>
}

function RolePicker({ role, roles, onPick, compact }: { role: string; roles: Record<string, string>; onPick: (r: string) => void; compact?: boolean }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className={cn('inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-medium capitalize transition-colors hover:bg-muted', !compact && 'border bg-background shadow-xs')}>{role}<ChevronDown className="size-3.5 text-muted-foreground" /></button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        {Object.entries(roles).map(([r, s]) => (
          <DropdownMenuItem key={r} onSelect={() => onPick(r)} className="items-start gap-3 py-2">
            <Check className={cn('mt-0.5 size-4 text-primary', r !== role && 'opacity-0')} />
            <div><div className="text-sm font-medium capitalize">{r}</div><div className="text-xs text-muted-foreground">{s}</div></div>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function ShareDialog({ open, onOpenChange, target, holders: initial, mode = 'share', product, roles: ownRoles, candidates: ownCandidates, onShared }: {
  open: boolean; onOpenChange: (o: boolean) => void; target: ShareTarget; holders: Holder[]; mode?: 'share' | 'add'
  product?: { subdomain: string; guests: number }
  /** An instance's own roles and who may be offered, in place of the app's. */
  roles?: Record<string, string>; candidates?: Holder[]; onShared?: (h: Holder) => void
}) {
  const add = mode === 'add'
  const { member } = data.share
  const appRoles = ownRoles ?? data.share.roles, candidates = ownCandidates ?? data.share.candidates
  const roles = add ? { member } : appRoles
  const [holders, setHolders] = useState(initial)
  const [picking, setPicking] = useState(false)
  const [who, setWho] = useState<Holder | null>(null)
  const [role, setRole] = useState(add ? 'member' : 'viewer')
  // 3: Add mode for a team excludes the team itself; nobody already holding a share is offered again.
  const offered = candidates.filter((c) => !(add && c.kind === 'team' && c.name === target.name) && !holders.some((h) => h.name === c.name))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn('gap-0 overflow-hidden p-0', product ? 'sm:max-w-[1040px]' : 'sm:max-w-[600px]')}>
        <div className={cn('grid min-w-0', product && 'grid-cols-[minmax(0,1fr)_420px]')}>
          <div className="flex min-w-0 flex-col">
            <div className="flex items-center gap-3.5 border-b px-6 pb-5 pt-6">
              {target.tile}
              <div>
                <DialogTitle className="text-lg">{add ? `Add to ${target.name}` : `Share ${target.name}`}</DialogTitle>
                <p className="text-sm text-muted-foreground">{add ? 'People, teams and API keys added become members of the team.' : target.kind === 'instance' ? 'This one record only: a role here reaches nothing else.' : 'Give a role to a person, a team or one of your API keys.'}</p>
              </div>
            </div>

            {/* 2: give access to a person, a team or one of your API keys, with a role and its sentence; 3: Add gives member */}
            <div className="space-y-3 border-b bg-muted/30 px-6 py-5">
              <div className="flex items-center gap-2">
                <Popover open={picking} onOpenChange={setPicking}>
                  <PopoverTrigger asChild>
                    <button className="flex h-10 flex-1 items-center gap-2.5 rounded-xl border bg-background px-3 text-left text-sm shadow-xs transition hover:border-primary/40">
                      {who ? <><HolderFace h={who} className="size-6 rounded-lg" /><span className="font-medium">{who.name}</span><span className="truncate text-muted-foreground">{who.detail}</span></> : <><UserPlus className="size-4 text-muted-foreground" /><span className="text-muted-foreground">Add a person, team or API key</span></>}
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-[380px] p-0">
                    <Command>
                      <CommandInput placeholder="Search people, teams, API keys" />
                      <CommandList>
                        <CommandEmpty>No one matches.</CommandEmpty>
                        {(['person', 'team', 'key'] as HolderKind[]).map((k) => (
                          <CommandGroup key={k} heading={kindLabel[k]}>
                            {offered.filter((c) => c.kind === k).map((c) => (
                              <CommandItem key={c.name} value={c.name} onSelect={() => { setWho(c); setPicking(false) }} className="gap-2.5">
                                <HolderFace h={c} className="size-7 rounded-lg" /><div><div className="text-sm font-medium">{c.name}</div><div className="text-xs text-muted-foreground">{c.detail}</div></div>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        ))}
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                {add ? <span className="rounded-lg border bg-background px-3 py-2 text-sm font-medium shadow-xs">Member</span> : <RolePicker role={role} roles={roles} onPick={setRole} />}
                <Button className="h-10 rounded-xl px-4" disabled={!who} onClick={() => { if (who) { setHolders((hs) => [...hs, { ...who, role }]); onShared?.({ ...who, role }); setWho(null) } }}>{add ? 'Add' : 'Share'}</Button>
              </div>
              <p className="flex items-center gap-1.5 pl-1 text-xs text-muted-foreground"><ShieldCheck className="size-3.5 text-primary" /><span className="font-medium capitalize text-foreground">{role}:</span> {roles[role]}</p>
            </div>

            {/* 1: who has access, each holder by name and role; Remove */}
            <div className="flex-1 px-6 py-4">
              <div className="mb-2 flex items-center justify-between"><h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Who has access</h3><span className="text-xs text-muted-foreground">{holders.length} shares</span></div>
              <div className="-mx-2 space-y-0.5">
                {holders.map((h) => (
                  <div key={h.name} className="group flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-muted/50">
                    <HolderFace h={h} />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium">{h.name}</div>
                      <div className="truncate text-xs text-muted-foreground">{h.detail}</div>
                      {!add && <div className="truncate text-xs text-muted-foreground/80">{appRoles[h.role]}</div>}
                    </div>
                    {add ? <span className="px-2.5 text-sm capitalize text-muted-foreground">{h.role}</span> : <RolePicker compact role={h.role} roles={roles} onPick={(r) => setHolders((hs) => hs.map((x) => (x === h ? { ...x, role: r } : x)))} />}
                    <Button variant="ghost" size="icon" className="size-8 text-muted-foreground opacity-0 transition group-hover:opacity-100 hover:text-destructive" aria-label={`Remove ${h.name}`} onClick={() => setHolders((hs) => hs.filter((x) => x !== h))}><X className="size-4" /></Button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {product && <ProductPanel name={target.name} {...product} />}
        </div>
      </DialogContent>
    </Dialog>
  )
}

// The app shared on its own, as a product: its own address, your name, customers sign in as guests.
function ProductPanel({ name, subdomain, guests }: { name: string; subdomain: string; guests: number }) {
  const [on, setOn] = useState(true)
  const [title, setTitle] = useState(`${brand.name} ${name}`)
  const [accent, setAccent] = useState(brand.palette.primary)
  const host = `${subdomain}.${brand.domain}`
  return (
    <aside className="relative flex flex-col gap-5 overflow-hidden border-l bg-gradient-to-b from-primary/[0.06] via-background to-background px-6 py-6">
      <div className="pointer-events-none absolute -right-24 -top-24 size-64 rounded-full opacity-30 blur-3xl" style={{ background: accent }} />
      <div className="relative flex items-start gap-3 pr-7">
        <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary"><Sparkles className="size-4" /></span>
        <div className="flex-1"><div className="font-semibold">Publish as a product</div><p className="text-xs text-muted-foreground">Customers sign in at its own address, under your name, as guests.</p></div>
        <button role="switch" aria-checked={on} aria-label="Publish as a product" onClick={() => setOn(!on)} className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors', on ? 'bg-primary' : 'bg-muted-foreground/30')}>
          <span className={cn('absolute top-0.5 size-5 rounded-full bg-white shadow transition-all', on ? 'left-[22px]' : 'left-0.5')} />
        </button>
      </div>

      <div className={cn('relative space-y-5 transition-opacity', !on && 'pointer-events-none opacity-40')}>
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-muted-foreground">Address</span>
          <div className="flex h-10 items-center rounded-xl border bg-background px-3 text-sm shadow-xs">
            <Globe className="mr-2 size-4 text-muted-foreground" /><span className="font-medium">{subdomain}</span><span className="text-muted-foreground">.{brand.domain}</span>
            <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700"><Lock className="size-3" />Live</span>
          </div>
        </label>
        <div className="grid grid-cols-[1fr_auto] gap-3">
          <label className="space-y-1.5"><span className="text-xs font-medium text-muted-foreground">Name customers see</span><Input className="h-10 rounded-xl" value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <div className="space-y-1.5"><span className="text-xs font-medium text-muted-foreground">Colour</span>
            <div className="flex h-10 items-center gap-1.5">{[brand.palette.primary, brand.palette.accent, '#7C5CFF', '#F2994A'].map((c) => <button key={c} aria-label={`Colour ${c}`} onClick={() => setAccent(c)} className={cn('size-6 rounded-full ring-offset-2 transition', accent === c && 'ring-2 ring-foreground/60')} style={{ background: c }} />)}</div>
          </div>
        </div>

        {/* What a guest sees at the address */}
        <div className="overflow-hidden rounded-2xl border bg-background shadow-lg shadow-primary/5">
          <div className="flex items-center gap-2 border-b bg-muted/40 px-3 py-2">
            <span className="flex gap-1">{['#FF5F57', '#FEBC2E', '#28C840'].map((c) => <i key={c} className="size-2.5 rounded-full" style={{ background: c }} />)}</span>
            <span className="mx-auto flex items-center gap-1 rounded-md bg-background px-3 py-0.5 text-[11px] text-muted-foreground"><Lock className="size-2.5" />{host}</span>
          </div>
          <div className="flex flex-col items-center gap-3 px-8 py-6" style={{ background: `linear-gradient(180deg, ${accent}14, transparent 70%)` }}>
            <span className="flex size-10 items-center justify-center rounded-xl text-lg font-bold text-white shadow-md" style={{ background: `linear-gradient(135deg, ${brand.palette.background}, ${accent})` }}>{brand.name[0]}</span>
            <div className="text-center"><div className="font-semibold">Sign in to {title}</div><div className="text-xs text-muted-foreground">{brand.tagline}</div></div>
            <div className="w-full space-y-2"><div className="h-8 rounded-lg border bg-background px-2.5 text-[11px] leading-8 text-muted-foreground">you@{data.customers[0].slug.replace('-', '')}.com</div><div className="h-8 rounded-lg text-center text-xs font-medium leading-8 text-white" style={{ background: accent }}>Continue</div></div>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-xl border bg-background px-3 py-2.5">
          <div className="flex -space-x-2">{['NW', 'AC', 'GL', 'BX'].map((i) => <Avatar key={i} className="size-7 ring-2 ring-background"><AvatarFallback className="bg-muted text-[10px] font-semibold">{i}</AvatarFallback></Avatar>)}</div>
          <div className="flex-1 text-sm"><span className="font-medium">{guests} customers</span><span className="text-muted-foreground"> sign in as guests</span></div>
          <Button size="sm" variant="outline" className="rounded-lg"><Plus className="size-3.5" /> Invite</Button>
        </div>
      </div>
    </aside>
  )
}
