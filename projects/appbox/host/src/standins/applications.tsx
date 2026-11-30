// Stand-in: Applications: every line of capabilities.md's Applications section (numbered here): the
// organization's apps, each one's builds and versions, its shares, Uninstall, and the App Store.
// ?share=1 opens Refunds' share dialog, ?share=team the Finance team's in Add mode, ?store=1 the App Store.
import { useState, type ComponentType } from 'react'
import { Button, Dialog, DialogContent, DialogTitle, Input } from '@appbox/platform-web'
import { AlertTriangle, ArrowUpRight, Bookmark, BookOpen, Bot, Briefcase, Check, Download, ExternalLink, Globe, LayoutGrid, Link2, Mail, Package, ReceiptText, RotateCcw, Rocket, Search, Share2, Siren, Store, Trash2, Users, Wrench } from 'lucide-react'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'
import { Timeline, TimelineHeader, TimelineIndicator, TimelineItem, TimelineSeparator, TimelineTitle } from '@/components/reui/timeline'
import { Badge } from '@/components/reui/badge'
import { GitCommitHorizontal } from 'lucide-react'
import { paper } from './kit'
import { brand, data } from '@/brand'
import type { App, Build } from '../../../data'
import { HolderFace, ShareDialog, type Holder } from './applications/share-dialog'

type Icon = ComponentType<{ className?: string }>
const icons: Record<string, Icon> = { ReceiptText, Siren, Mail, Briefcase, BookOpen, Bookmark, Package, Wrench, Rocket, Globe }
const buildsOf = (a: App): Build[] => a.name === 'refunds' ? data.applications.builds
  : data.applications.otherBuilds.map((b, i) => ({ ...b, hash: i ? 'e3' + a.build.slice(2) : a.build }))

const css = `
@keyframes ab-rise { from { opacity: 0; transform: translateY(8px) } to { opacity: 1; transform: none } }
@keyframes ab-ping { 0% { transform: scale(1); opacity: .6 } 80%,100% { transform: scale(2.4); opacity: 0 } }
.ab-rise { animation: ab-rise .5s cubic-bezier(.2,.8,.2,1) both }
`
const rise = (i: number) => ({ animationDelay: `${i * 45}ms` })

function Tile({ a, size = 'md' }: { a: { icon: string; from: string; to: string }; size?: 'sm' | 'md' | 'lg' }) {
  const I = icons[a.icon]
  const s = { sm: 'size-9 rounded-[10px] [&_svg]:size-4', md: 'size-11 rounded-xl [&_svg]:size-5', lg: 'size-16 rounded-2xl [&_svg]:size-7' }[size]
  return <span className={cn('relative flex shrink-0 items-center justify-center text-white shadow-md ring-1 ring-black/5 ring-inset', s)} style={{ background: 'var(--palette-text)' }}><span className="absolute inset-0 rounded-[inherit] bg-gradient-to-b from-white/25 to-transparent" /><I /></span>
}
function Dot({ on, pulse }: { on: boolean; pulse?: boolean }) {
  return <span className="relative inline-flex size-2">{pulse && on && <span className="absolute inset-0 rounded-full bg-emerald-500" style={{ animation: 'ab-ping 2s ease-out infinite' }} />}<span className={cn('relative size-2 rounded-full', on ? 'bg-emerald-500' : 'bg-muted-foreground/40')} /></span>
}
const Hash = ({ h }: { h: string }) => <code className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">{h}</code>
const Who = ({ by }: { by: Build['by'] }) => { const p = data.people.approver; return by === 'person'
  ? <span className="inline-flex items-center gap-1.5"><HolderFace h={{ kind: 'person', name: p.name }} className="size-5 [&_*]:text-[9px]" />{p.name}</span>
  : <span className="inline-flex items-center gap-1.5"><span className="flex size-5 items-center justify-center rounded-full bg-gradient-to-br from-(--palette-text) to-(--palette-body) text-white"><Bot className="size-3" /></span>Builder assistant <span className="text-muted-foreground">as {p.name.split(' ')[0]}</span></span> }

export function Applications() {
  const q = new URLSearchParams(location.search)
  const { apps, shares, teamMembers, guests } = data.applications
  const [view, setView] = useState<'library' | 'store'>(q.get('store') ? 'store' : 'library')
  const [list, setList] = useState(apps)
  const [sel, setSel] = useState(apps[0])
  const [published, setPublished] = useState<Record<string, string>>(Object.fromEntries(apps.map((a) => [a.name, a.build])))
  const [sharing, setSharing] = useState<'app' | 'team' | null>(q.get('share') === 'team' ? 'team' : q.get('share') ? 'app' : null)
  const [uninstalling, setUninstalling] = useState<App | null>(null)
  const [query, setQuery] = useState('')
  const shown = list.filter((a) => (a.title + a.name).toLowerCase().includes(query.toLowerCase()))

  return (
    <div className="flex h-full flex-col text-foreground" style={paper}>
      <style>{css}</style>
      <header className="flex items-center gap-4 border-b px-8 py-5">
        <span className="flex size-12 items-center justify-center rounded-2xl text-white shadow-lg shadow-primary/20" style={{ background: brand.mark }}><LayoutGrid className="size-6" /></span>
        <div className="flex-1"><h1 className="text-xl font-semibold tracking-tight">Applications</h1><p className="text-sm text-muted-foreground">{brand.name}’s apps: what each one serves, who it’s shared with, and more from the App Store.</p></div>
        <div className="flex rounded-xl bg-muted p-1" role="tablist">
          {([['library', 'Your apps', LayoutGrid], ['store', 'App Store', Store]] as const).map(([v, l, I]) => (
            <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)} className={cn('flex items-center gap-2 rounded-lg px-4 py-1.5 text-sm font-medium transition-all', view === v ? 'bg-background shadow-sm' : 'text-muted-foreground hover:text-foreground')}><I className="size-4" />{l}</button>
          ))}
        </div>
      </header>

      {view === 'library' ? (
        <div className="grid min-h-0 flex-1 grid-cols-[400px_1fr]">
          {/* 1: apps with title, name, Mounted / Not mounted, Needs rebuild, and the published build */}
          <aside className="flex min-h-0 flex-col border-r bg-muted/20">
            <div className="px-5 pb-3 pt-5">
              <div className="relative"><Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" /><Input className="h-9 rounded-xl bg-background pl-9" placeholder={`Search ${list.length} apps`} value={query} onChange={(e) => setQuery(e.target.value)} /></div>
            </div>
            <div className="min-h-0 flex-1 space-y-1 overflow-auto px-3 pb-4">
              {shown.map((a, i) => (
                <button key={a.name} onClick={() => setSel(a)} style={rise(i)} className={cn('ab-rise flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-all', sel.name === a.name ? 'bg-background shadow-sm ring-1 ring-border' : 'hover:bg-background/60')}>
                  <Tile a={a} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2"><span className="font-medium">{a.title}</span>{a.rebuild && <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700"><AlertTriangle className="size-3" />Needs rebuild</span>}</div>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground"><span className="font-mono">{a.name}</span><span>·</span><Dot on={a.mounted} />{a.mounted ? 'Mounted' : 'Not mounted'}</div>
                  </div>
                  <Hash h={published[a.name]} />
                </button>
              ))}
            </div>
          </aside>
          <Detail key={sel.name} a={sel} published={published[sel.name]} onPublish={(h) => setPublished((p) => ({ ...p, [sel.name]: h }))} onShare={() => setSharing('app')} onTeam={() => setSharing('team')} onUninstall={() => setUninstalling(sel)} />
        </div>
      ) : <AppStore installed={list} />}

      {/* 3: share an app */}
      <ShareDialog open={sharing === 'app'} onOpenChange={(o) => setSharing(o ? 'app' : null)} target={{ name: 'Refunds', kind: 'app', tile: <Tile a={apps[0]} /> }} holders={shares} product={{ subdomain: 'refunds', guests }} />
      <ShareDialog open={sharing === 'team'} onOpenChange={(o) => setSharing(o ? 'team' : null)} mode="add" target={{ name: 'Finance', kind: 'team', tile: <HolderFace h={{ kind: 'team', name: 'Finance' }} className="size-11" /> }} holders={teamMembers} />

      {/* 4: Uninstall, confirmed */}
      <Dialog open={!!uninstalling} onOpenChange={() => setUninstalling(null)}>
        <DialogContent className="sm:max-w-md">
          <div className="flex items-center gap-3">{uninstalling && <Tile a={uninstalling} />}<DialogTitle>Uninstall {uninstalling?.title}?</DialogTitle></div>
          <p className="text-sm text-muted-foreground">Its builds, its versions and everything in it are deleted, and everyone it’s shared with loses it. Export it first to keep a copy.</p>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setUninstalling(null)}>Cancel</Button><Button variant="destructive" onClick={() => { const rest = list.filter((a) => a !== uninstalling); setList(rest); setSel(rest[0]); setUninstalling(null) }}>Uninstall</Button></div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function Detail({ a, published, onPublish, onShare, onTeam, onUninstall }: { a: App; published: string; onPublish: (h: string) => void; onShare: () => void; onTeam: () => void; onUninstall: () => void }) {
  const builds = buildsOf(a)
  const isRefunds = a.name === 'refunds'
  const [versions, setVersions] = useState([{ n: 15, when: '3 min ago', note: 'Saved from the draft, not built yet' }, ...builds.map((b) => ({ n: b.version, when: b.when, note: b.what }))])
  const [putBack, setPutBack] = useState<number | null>(null)
  const pubVersion = builds.find((b) => b.hash === published)?.version
  return (
    <div className="min-h-0 overflow-auto">
      <div className="relative overflow-hidden border-b px-10 pb-7 pt-8">
        <div className="ab-rise relative flex items-center gap-5">
          <Tile a={a} size="lg" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-3"><h2 className="text-2xl font-semibold tracking-tight">{a.title}</h2><Hash h={a.name} /></div>
            <p className="mt-0.5 text-sm text-muted-foreground">{a.purpose}</p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full border bg-background px-2.5 py-1"><Dot on={a.mounted} pulse />{a.mounted ? 'Mounted' : 'Not mounted'}</span>
              <span className="inline-flex items-center gap-1.5 rounded-full border bg-background px-2.5 py-1"><Rocket className="size-3 text-primary" />Published build <span className="font-mono">{published}</span></span>
              {a.rebuild && <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-medium text-amber-700"><AlertTriangle className="size-3" />Needs rebuild: the platform changed since its last build</span>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" className="rounded-xl"><ArrowUpRight className="size-4" />Open</Button>
            <Button className="rounded-xl shadow-md shadow-primary/20" onClick={onShare}><Share2 className="size-4" />Share</Button>
            <Button variant="ghost" size="icon" className="rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive" aria-label={`Uninstall ${a.title}`} onClick={onUninstall}><Trash2 className="size-4" /></Button>
          </div>
        </div>
        {/* 3: who it's shared with, at a glance */}
        {isRefunds && (
          <div className="ab-rise relative mt-6 grid grid-cols-3 gap-3" style={rise(2)}>
            <button onClick={onTeam} className="group flex items-center gap-3 rounded-2xl border bg-background/80 p-3 text-left backdrop-blur transition hover:shadow-md">
              <HolderFace h={{ kind: 'team', name: 'Finance' }} /><div className="flex-1"><div className="text-sm font-medium">Finance team</div><div className="text-xs text-muted-foreground">Editor · {data.applications.teamMembers.length} members</div></div>
              <span className="text-xs text-primary opacity-0 transition group-hover:opacity-100">Add people</span>
            </button>
            <button onClick={onShare} className="flex items-center gap-3 rounded-2xl border bg-background/80 p-3 text-left backdrop-blur transition hover:shadow-md">
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary"><Users className="size-4" /></span><div className="flex-1"><div className="text-sm font-medium">{data.applications.shares.length} shares</div><div className="text-xs text-muted-foreground">People, a team and an API key</div></div>
            </button>
            <button onClick={onShare} className="flex items-center gap-3 rounded-2xl border border-primary/25 bg-primary/[.06] p-3 text-left transition hover:shadow-md">
              <span className="flex size-9 items-center justify-center rounded-xl bg-background text-primary shadow-sm"><Globe className="size-4" /></span><div className="flex-1"><div className="text-sm font-medium">refunds.{brand.domain}</div><div className="text-xs text-muted-foreground">{data.applications.guests} customers sign in as guests</div></div><ExternalLink className="size-4 text-muted-foreground" />
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_420px] gap-8 px-10 py-7">
        {/* 2: builds, when, by whom, hash; Publish an earlier one */}
        <section>
          <div className="mb-4 flex items-baseline justify-between"><h3 className="font-semibold">Builds</h3><span className="text-xs text-muted-foreground">Publishing an earlier build serves it again</span></div>
          {/* the builds as git activity (ReUI timeline): when, by whom, the hash; the published one lit */}
          <Timeline defaultValue={builds.length}>
            {builds.map((b, i) => {
              const live = b.hash === published
              return (
                <TimelineItem key={b.hash} step={i + 1} style={rise(i + 3)} className="ab-rise ms-10 pb-4">
                  <TimelineHeader>
                    <TimelineSeparator className="bg-border group-data-[orientation=vertical]/timeline:-left-7 group-data-[orientation=vertical]/timeline:h-[calc(100%-1.75rem)] group-data-[orientation=vertical]/timeline:translate-y-7" />
                    <TimelineIndicator className={cn('flex size-7 items-center justify-center border-none group-data-[orientation=vertical]/timeline:-left-7', live ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground')}>{live ? <Rocket className="size-3.5" /> : <GitCommitHorizontal className="size-3.5" />}</TimelineIndicator>
                    <div className={cn('flex items-center gap-3 rounded-md border p-3 transition-all', live ? 'border-primary/30 bg-primary/[0.05]' : 'bg-card')}>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2"><TimelineTitle className="font-medium">{b.what}</TimelineTitle>{live && <Badge size="sm" className="rounded-sm">Published</Badge>}</div>
                        <div className="mt-1 flex items-center gap-2.5 text-xs text-muted-foreground"><span>{b.when}</span><span>·</span><Who by={b.by} /><span>·</span><span>version {b.version}</span><Hash h={b.hash} /></div>
                      </div>
                      {!live && <Button size="sm" variant="outline" className="rounded-sm" onClick={() => onPublish(b.hash)}><Rocket className="size-3.5" />Publish</Button>}
                    </div>
                  </TimelineHeader>
                </TimelineItem>
              )
            })}
          </Timeline>
        </section>

        {/* 5: versions with Publish / Put back */}
        <section>
          <div className="mb-4 flex items-baseline justify-between"><h3 className="font-semibold">Versions</h3><Button size="sm" variant="ghost" className="h-7 rounded-lg text-xs text-muted-foreground"><Download className="size-3.5" />Export</Button></div>
          <div className="divide-y rounded-2xl border bg-card">
            {versions.map((v) => (
              <div key={v.n} className="group flex items-center gap-3 px-4 py-3">
                <span className={cn('flex size-8 items-center justify-center rounded-lg text-xs font-semibold tabular-nums', v.n === pubVersion ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground')}>v{v.n}</span>
                <div className="min-w-0 flex-1"><div className="truncate text-sm">{v.note}</div><div className="text-xs text-muted-foreground">{putBack === v.n ? <span className="text-primary">Put back into the draft</span> : v.n === pubVersion ? 'Published' : v.when}</div></div>
                {v.n !== pubVersion && (
                  <div className="flex gap-1 opacity-60 transition group-hover:opacity-100">
                    <Button size="sm" variant="ghost" className="h-7 rounded-lg px-2 text-xs" onClick={() => { const b = builds.find((x) => x.version === v.n); if (b) onPublish(b.hash); else setVersions((vs) => vs.map((x) => x === v ? { ...x, note: 'Building…' } : x)) }}>Publish</Button>
                    <Button size="sm" variant="ghost" className="h-7 rounded-lg px-2 text-xs" onClick={() => setPutBack(v.n)}><RotateCcw className="size-3" />Put back</Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

// 6: App Store: Discover, Installed, Install by URL, add a website
function AppStore({ installed }: { installed: App[] }) {
  const [tab, setTab] = useState<'discover' | 'installed'>(new URLSearchParams(location.search).get('store') === 'installed' ? 'installed' : 'discover')
  const [state, setState] = useState<Record<string, 'installing' | 'installed'>>({})
  const [url, setUrl] = useState('')
  const [site, setSite] = useState({ url: '', added: [] as string[] })
  const install = (t: string) => { setState((s) => ({ ...s, [t]: 'installing' })); setTimeout(() => setState((s) => ({ ...s, [t]: 'installed' })), 1400) }
  const discover = data.applications.store
  const hero = discover[1]
  return (
    <div className="grid min-h-0 flex-1 grid-cols-[1fr_360px]">
      <div className="min-h-0 overflow-auto px-10 py-7">
        <div className="mb-6 flex items-center gap-1">
          {(['discover', 'installed'] as const).map((t) => <button key={t} onClick={() => setTab(t)} className={cn('rounded-full px-4 py-1.5 text-sm font-medium capitalize transition', tab === t ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-muted')}>{t}{t === 'installed' && <span className="ml-1.5 opacity-60">{installed.length}</span>}</button>)}
        </div>
        {tab === 'discover' ? (
          <>
            <div className="ab-rise relative mb-8 flex items-center gap-8 overflow-hidden rounded-3xl p-8 text-white shadow-xl" style={{ background: `linear-gradient(120deg, #0B1220 0%, #134E4A 60%, ${hero.to} 130%)` }}>
              <div className="absolute -right-10 -top-10 size-72 rounded-full bg-white/10 blur-2xl" />
              <Tile a={hero} size="lg" />
              <div className="relative flex-1"><div className="text-xs font-medium uppercase tracking-widest text-white/60">Featured</div><div className="mt-1 text-2xl font-semibold">{hero.title}</div><p className="mt-1 max-w-lg text-sm text-white/75">{hero.about}</p></div>
              <StoreButton s={state[hero.title]} onInstall={() => install(hero.title)} hero />
            </div>
            <div className="grid grid-cols-3 gap-4">
              {discover.filter((d) => d !== hero).map((d, i) => (
                <div key={d.title} style={rise(i)} className="ab-rise group flex flex-col gap-3 rounded-2xl border bg-card p-5 transition-all hover:-translate-y-0.5 hover:shadow-lg">
                  <div className="flex items-start gap-3"><Tile a={d} /><div className="flex-1"><div className="font-medium">{d.title}</div><div className="text-xs text-muted-foreground">{d.by} · {d.installs} installs</div></div></div>
                  <p className="flex-1 text-sm text-muted-foreground">{d.about}</p>
                  <StoreButton s={state[d.title]} onInstall={() => install(d.title)} />
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="divide-y rounded-2xl border bg-card">
            {[...installed, ...discover.filter((d) => state[d.title] === 'installed').map((d) => ({ ...d, name: d.title.toLowerCase().replace(' ', '-'), build: 'new' }))].map((a) => (
              <div key={a.title} className="flex items-center gap-4 px-5 py-3.5"><Tile a={a} size="sm" /><div className="flex-1"><div className="font-medium">{a.title}</div><div className="font-mono text-xs text-muted-foreground">{a.name}</div></div><Hash h={a.build} /><Button size="sm" variant="outline" className="rounded-lg">Open</Button></div>
            ))}
          </div>
        )}
      </div>
      <aside className="space-y-4 border-l bg-muted/20 px-6 py-7">
        <div className="rounded-2xl border bg-card p-5 shadow-sm">
          <div className="mb-1 flex items-center gap-2 font-medium"><Link2 className="size-4 text-primary" />Install by URL</div>
          <p className="mb-3 text-xs text-muted-foreground">An exported app, from a link or a repository.</p>
          <Input className="h-9 rounded-xl font-mono text-xs" placeholder="https://github.com/acme/returns-app" value={url} onChange={(e) => setUrl(e.target.value)} />
          <Button className="mt-2 w-full rounded-xl" disabled={!url}>Install</Button>
        </div>
        <div className="rounded-2xl border bg-card p-5 shadow-sm">
          <div className="mb-1 flex items-center gap-2 font-medium"><Globe className="size-4 text-primary" />Add a website</div>
          <p className="mb-3 text-xs text-muted-foreground">Any site, as an icon on the desktop and a window of its own.</p>
          <Input className="h-9 rounded-xl text-sm" placeholder="linear.app" value={site.url} onChange={(e) => setSite({ ...site, url: e.target.value })} />
          <Button variant="secondary" className="mt-2 w-full rounded-xl" disabled={!site.url} onClick={() => setSite({ url: '', added: [...site.added, site.url] })}>Add to desktop</Button>
          {site.added.map((s) => <div key={s} className="mt-2 flex items-center gap-2 text-sm"><Check className="size-4 text-emerald-600" />{s}</div>)}
        </div>
      </aside>
    </div>
  )
}

function StoreButton({ s, onInstall, hero }: { s?: 'installing' | 'installed'; onInstall: () => void; hero?: boolean }) {
  if (s === 'installed') return <Button size="sm" variant="secondary" className="relative self-start rounded-full px-4"><Check className="size-3.5" />Open</Button>
  return <Button size="sm" disabled={s === 'installing'} onClick={onInstall} className={cn('relative self-start rounded-full px-5', hero && 'bg-white text-slate-900 hover:bg-white/90')}>{s === 'installing' ? <><Spinner className="size-3.5" />Installing</> : 'Install'}</Button>
}
