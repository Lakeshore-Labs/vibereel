// Stand-in: Builder, every line of capabilities.md's Builder section (numbered here). An app explorer:
// apps and the selected app's source on the left, the item's detail and code in the center, its build on the right.
import { useEffect, useState, type ReactNode } from 'react'
import { Button, Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, Dialog, DialogContent, DialogTitle, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger, Input, Popover, PopoverContent, PopoverTrigger } from '@appbox/platform-web'
import { AlertTriangle, ArrowUpRight, Blocks, Box, Check, ChevronDown, ChevronRight, CircleDashed, CloudOff, Database, Download, ExternalLink, FileCode2, FileText, Folder, GitBranch, Info, LayoutTemplate, Link2, Lock, Package, Palette, Plug, Plus, RotateCcw, Search, Shapes, ShieldCheck, Sparkles, Trash2, Upload, Workflow as WorkflowIcon, Zap } from 'lucide-react'
import { Badge } from '@/components/reui/badge'
import { Alert, AlertDescription, AlertTitle } from '@/components/reui/alert'
import { FileTree, Phases, PermissionTree } from './kit'
import { CodeBlock as CodeBlockR } from '@/components/reui/code-block/code-block'
import { Frame, FrameHeader, FramePanel, FrameTitle } from '@/components/reui/frame'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'
import { brand, data } from '@/brand'
import { Logo } from '../../../logos'
import CodeBlock, { type DiffRow } from '@/beautifui/primitives/CodeBlock'
import LoadingState from '@/beautifui/primitives/LoadingState'
import { Checkout } from './checkout'
import { anatomy } from '../../../data/library'
import type { BuilderApp as App, Group, Impl, SourceItem as Item } from '../../../data'

const fileCode = (f: string) => (f === 'access.fga' ? data.builder.fga : data.builder.items.find((i) => i.file === f)?.code ?? '')

// ---------- code views: Beautiful UI's CodeBlock, stretched to its pane and scrolling ----------
const fill = '[&>div]:flex [&>div]:h-full [&>div]:max-w-none [&>div]:flex-col [&>div>div:last-child]:min-h-0 [&>div>div:last-child]:flex-1 [&>div>div:last-child]:overflow-auto'
function Code({ code, file, className }: { code: string; file: string; className?: string }) {
  return (
    <div className={cn('relative flex min-h-0 flex-col', fill, className)}>
      <CodeBlock filename={file} lines={code.split('\n')} />
      {/* 3: source is read-only */}
      <span className="pointer-events-none absolute right-[84px] top-3 inline-flex items-center gap-1 rounded-full bg-field px-2 py-0.5 text-[10.5px] font-medium text-ink-3 shadow-hairline"><Lock className="size-2.5" /> read-only</span>
    </div>
  )
}

// ---------- vocabulary ----------
const groups: { id: Group; label: string; icon: typeof Box }[] = [
  { id: 'pages', label: 'Pages', icon: LayoutTemplate },
  { id: 'kinds', label: 'Kinds', icon: Shapes },
  { id: 'operations', label: 'Operations', icon: Zap },
  { id: 'workflows', label: 'Workflows', icon: WorkflowIcon },
  { id: 'access', label: 'Access rules', icon: ShieldCheck },
  { id: 'components', label: 'Components', icon: Box },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'connections', label: 'Connections', icon: Plug },
]
const implTone: Record<Impl, string> = {
  generated: 'bg-black/[.04] text-(--palette-muted) ring-(--palette-line)',
  'SQL function': 'bg-background text-(--palette-text) ring-(--palette-text)/30',
  Go: 'bg-(--palette-text) text-white ring-(--palette-text)',
  prompt: 'bg-primary/10 text-primary ring-primary/30',
  'connection operation': 'bg-background text-primary ring-primary/40',
}
const implSay: Record<Impl, string> = {
  generated: 'Generated from the kind · no code',
  'SQL function': 'A SQL function in schema.sql',
  Go: 'Go, compiled at save',
  prompt: 'A prompt, through the gateway',
  'connection operation': 'stripe.refunds.create, via the binding',
}
const ImplTag = ({ impl, short }: { impl: Impl; short?: boolean }) => (
  <span className={cn('inline-flex shrink-0 items-center rounded-md px-1.5 py-0.5 text-[10px] font-medium ring-1 ring-inset', implTone[impl])}>{short ? { generated: 'gen', 'SQL function': 'sql', Go: 'go', prompt: 'prompt', 'connection operation': 'conn' }[impl] : impl}</span>
)
const AppTile = ({ app, size = 'size-7' }: { app: App; size?: string }) => (
  <span className={cn('flex shrink-0 items-center justify-center rounded-lg text-[11px] font-bold text-white shadow-sm', size)} style={{ background: 'var(--palette-text)' }}>{app.title[0]}</span>
)
const Eyebrow = ({ children }: { children: ReactNode }) => <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{children}</div>

const approveDiff: DiffRow[] = [
  { old: 34, cur: 34, type: 'ctx', pieces: [{ text: '\tif r.Status != "requested" {' }] },
  { old: 35, cur: 35, type: 'ctx', pieces: [{ text: '\t\treturn nil, fmt.Errorf("refund %s is %s", r.ID, r.Status)' }] },
  { old: 36, cur: 36, type: 'ctx', pieces: [{ text: '\t}' }] },
  { old: 37, cur: null, type: 'del', pieces: [{ text: '\tif r.Amount > 50000 && req.Note == "" {' }] },
  { old: null, cur: 37, type: 'add', pieces: [{ text: '\tif r.Amount > 50000 && ' }, { text: 'r.Risk != "low" && ', change: 'add' }, { text: 'req.Note == "" {' }] },
  { old: 38, cur: 38, type: 'ctx', pieces: [{ text: '\t\treturn nil, api.Refuse("over $500 needs a note")' }] },
  { old: 39, cur: 39, type: 'ctx', pieces: [{ text: '\t}' }] },
  { old: null, cur: 40, type: 'add', pieces: [{ text: '\tcard := risk.Card(ctx, r.Customer) // shown on the Refund page' }] },
  { old: null, cur: 41, type: 'add', pieces: [{ text: '\t_ = card' }] },
  { old: null, cur: 42, type: 'add', pieces: [{ text: '\ts.log.Info("approve", "refund", r.ID, "risk", r.Risk)' }] },
]
type BuildState = { phase: 'running' | 'ok'; step: number }
const stages = ['schema', 'operations', 'web', 'artifact']

export function Builder() {
  const { items, files } = data.builder
  const [apps, setApps] = useState(data.builder.apps)
  const [appName, setAppName] = useState('refunds')
  const [sel, setSel] = useState('op-approve')
  const [mode, setMode] = useState<'explorer' | 'files'>('explorer')
  const [file, setFile] = useState('operations/approve_refund.go')
  const [open, setOpen] = useState<Record<string, boolean>>({ pages: true, kinds: false, operations: true, workflows: true, access: true, components: false, appearance: false, connections: true })
  const [dialog, setDialog] = useState<null | 'new' | 'export' | 'install' | 'delete' | 'write'>(null)
  const [searching, setSearching] = useState(false)
  const [build, setBuild] = useState<BuildState>({ phase: 'ok', step: 4 })
  const app = apps.find((a) => a.name === appName)!
  const item = items.find((i) => i.id === sel)!

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'k' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); setSearching(true) } }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [])
  useEffect(() => {
    if (build.phase !== 'running') return
    const t = setTimeout(() => setBuild((b) => (b.step >= 3 ? { phase: 'ok', step: 4 } : { ...b, step: b.step + 1 })), 700)
    return () => clearTimeout(t)
  }, [build])
  const rebuild = () => setBuild({ phase: 'running', step: 0 })

  return (
    <div className="flex h-full flex-col bg-background text-foreground">
      {/* header */}
      <header className="relative flex items-center gap-4 border-b px-6 py-4">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
        <div className="flex size-11 items-center justify-center rounded-xl text-white shadow-lg shadow-primary/20" style={{ background: brand.mark }}><Blocks className="size-5" /></div>
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight">Builder</h1>
          <p className="text-sm text-muted-foreground">Read, build and ship {brand.name}'s apps, from source to a published version.</p>
        </div>
        {/* 9: every app's operations, searchable */}
        <button onClick={() => setSearching(true)} className="mx-auto flex w-[420px] items-center gap-2.5 rounded-xl border bg-muted/40 px-3.5 py-2 text-sm text-muted-foreground shadow-xs transition hover:border-primary/40 hover:bg-background">
          <Search className="size-4" /> Search operations in every app
          <kbd className="ml-auto rounded-md border bg-background px-1.5 py-0.5 font-mono text-[10px]">⌘K</kbd>
        </button>
        {/* 6: install */}
        <Button variant="outline" onClick={() => setDialog('install')}><Upload className="size-4" /> Install</Button>
        {/* 2: new app */}
        <Button onClick={() => setDialog('new')} className="shadow-md shadow-primary/25"><Plus className="size-4" /> New app</Button>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* left: apps and the app's source */}
        <aside className="flex w-[290px] shrink-0 flex-col border-r bg-muted/30">
          {/* 1: apps, pick one */}
          <div className="space-y-0.5 border-b p-3">
            <div className="mb-1.5 flex items-center justify-between px-2"><Eyebrow>Apps</Eyebrow><span className="text-[11px] tabular-nums text-muted-foreground">{apps.length}</span></div>
            {apps.map((a) => (
              <button key={a.name} onClick={() => setAppName(a.name)}
                className={cn('flex w-full items-center gap-2.5 rounded-lg px-2 py-1 text-left text-sm transition', a.name === appName ? 'bg-background font-medium shadow-sm ring-1 ring-border' : 'text-foreground/80 hover:bg-background/60', a.state !== 'ok' && 'opacity-70')}>
                <AppTile app={a} size="size-6" />
                <span className="flex-1 truncate">{a.title}</span>
                {/* 5: refused, or not on this host */}
                {a.state === 'refused' && <Lock className="size-3.5 text-muted-foreground" />}
                {a.state === 'absent' && <CloudOff className="size-3.5 text-muted-foreground" />}
                {a.version && <span className="font-mono text-[10px] tabular-nums text-muted-foreground">v{a.version}</span>}
              </button>
            ))}
          </div>
          {app.state === 'ok' && (
            <>
              <div className="m-3 mb-2 flex gap-1 rounded-lg bg-muted p-0.5">
                {(['explorer', 'files'] as const).map((m) => (
                  <button key={m} onClick={() => setMode(m)} className={cn('flex-1 rounded-md py-1 text-xs font-medium capitalize transition', mode === m ? 'bg-background shadow-sm ring-1 ring-border' : 'text-muted-foreground hover:text-foreground')}>{m}</button>
                ))}
              </div>
              <div className="min-h-0 flex-1 overflow-auto px-3 pb-3">
                {mode === 'explorer' ? groups.map((g) => {
                  const list = items.filter((i) => i.group === g.id)
                  return (
                    // 7: explorer over pages, kinds, operations, workflows, components, appearance; and the connection bindings
                    <div key={g.id} className="group/g mb-0.5">
                      <div className="flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs font-medium text-muted-foreground hover:bg-background/60">
                        <button className="flex flex-1 items-center gap-1.5" onClick={() => setOpen((o) => ({ ...o, [g.id]: !o[g.id] }))}>
                          {open[g.id] ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
                          <g.icon className="size-3.5" /><span>{g.label}</span><span className="tabular-nums opacity-60">{list.length}</span>
                        </button>
                        {/* 7: create with assistant */}
                        <AssistantPopover title={`Create ${g.label.toLowerCase().replace(/s$/, '')} with Assistant`} placeholder={`A ${g.label.toLowerCase().replace(/s$/, '')} for ${app.title}…`}>
                          <button aria-label={`Create ${g.label}`} className="rounded p-0.5 opacity-0 transition hover:bg-muted group-hover/g:opacity-100"><Plus className="size-3.5" /></button>
                        </AssistantPopover>
                      </div>
                      {open[g.id] && list.map((i) => (
                        <button key={i.id} onClick={() => setSel(i.id)}
                          className={cn('relative ml-4 flex w-[calc(100%-1rem)] items-center gap-2 rounded-md px-2 py-[3px] text-left text-[13px] transition', sel === i.id ? 'bg-primary/10 font-medium text-primary' : 'hover:bg-background/70')}>
                          {sel === i.id && <span className="absolute -left-2 top-1.5 h-4 w-0.5 rounded-full bg-primary" />}
                          <span className={cn('flex-1 truncate', g.id === 'operations' && 'font-mono text-[12px]')}>{i.label}</span>
                          {i.impl && <ImplTag impl={i.impl} short />}
                          {g.id === 'connections' && <span className={cn('size-1.5 rounded-full', i.id === 'conn-stripe' ? 'bg-emerald-500' : 'bg-amber-400')} />}
                        </button>
                      ))}
                    </div>
                  )
                }) : (
                  // 3: the app's source files, as a file tree
                  <FileTree paths={files} selected={file} onSelect={setFile} root="refunds" />
                )}
              </div>
            </>
          )}
        </aside>

        {/* center */}
        <main className="flex min-w-0 flex-1 flex-col bg-[radial-gradient(var(--border)_1px,transparent_1px)] [background-size:20px_20px]">
          {app.state !== 'ok' ? <Refused app={app} onInstall={() => setDialog('install')} />
            : app.name !== 'refunds' ? <OtherApp app={app} />
            : mode === 'files' ? <div className="flex min-h-0 flex-1 flex-col p-6"><Code className="flex-1" file={file} code={fileCode(file)} /></div>
            : <Detail item={item} app={app} onPick={setSel} />}
        </main>

        {/* right: build */}
        <aside className="flex w-[340px] shrink-0 flex-col gap-4 overflow-auto border-l bg-muted/20 p-4">
          {app.state === 'ok' ? <BuildPanel app={app} build={build} onRebuild={rebuild} onDialog={setDialog} /> : (
            <div className="rounded-xl border border-dashed p-5 text-sm text-muted-foreground">No build to show for {app.title}.</div>
          )}
        </aside>
      </div>

      {/* 9: operations of every app */}
      <CommandDialog open={searching} onOpenChange={setSearching} title="Search operations" className="sm:max-w-xl">
        <Command>
        <CommandInput placeholder="Search operations in every app…" />
        <CommandList className="max-h-[420px]">
          <CommandEmpty>No operation matches.</CommandEmpty>
          {apps.filter((a) => a.state === 'ok').map((a) => (
            <CommandGroup key={a.name} heading={a.title}>
              {(a.name === 'refunds' ? items.filter((i) => i.impl).map((i) => i.label) : a.ops).map((op) => {
                const it = items.find((i) => i.label === op && i.impl)
                return (
                  <CommandItem key={op} value={`${a.title} ${op}`} onSelect={() => { setAppName(a.name); setMode('explorer'); if (it) setSel(it.id); setSearching(false) }}>
                    <AppTile app={a} size="size-5" /><span className="font-mono text-[13px]">{op}</span>
                    <span className="flex-1 text-xs text-muted-foreground">{it?.kind}</span>
                    <span>{it?.impl ? <ImplTag impl={it.impl} /> : <ImplTag impl="generated" />}</span>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          ))}
        </CommandList>
        </Command>
      </CommandDialog>

      <Dialog open={dialog === 'new'} onOpenChange={() => setDialog(null)}>
        <DialogContent className="sm:max-w-lg"><NewApp onCreate={(name) => setApps((as) => [...as, { name, title: name[0].toUpperCase() + name.slice(1), color: '#0EA5E9', version: null, state: 'ok', ops: [] }])} /></DialogContent>
      </Dialog>
      <Dialog open={dialog === 'export'} onOpenChange={() => setDialog(null)}>
        <DialogContent showCloseButton={false} className="h-[820px] gap-0 overflow-hidden rounded-[6px] p-0 sm:max-w-[1500px]"><ExportView onClose={() => setDialog(null)} /></DialogContent>
      </Dialog>
      <Dialog open={dialog === 'install'} onOpenChange={() => setDialog(null)}>
        {/* 6: install */}
        <DialogContent className="sm:max-w-md">
          <DialogTitle>Install an app</DialogTitle>
          <p className="text-sm text-muted-foreground">Install an exported app on this host. It builds, and its published version is ready to open.</p>
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed bg-muted/30 px-6 py-10 text-center text-sm transition hover:border-primary/50 hover:bg-primary/5">
            <Package className="size-7 text-primary" /><span className="font-medium">Drop an export here</span><span className="text-xs text-muted-foreground">expenses-v4.json, or choose a file</span>
            <input type="file" accept=".json" className="hidden" />
          </label>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setDialog(null)}>Cancel</Button><Button onClick={() => { setApps((as) => as.map((a) => (a.name === 'expenses' ? { ...a, state: 'ok', version: 4 } : a))); setDialog(null) }}>Install Expenses</Button></div>
        </DialogContent>
      </Dialog>
      <Dialog open={dialog === 'write'} onOpenChange={() => setDialog(null)}>
        {/* 6: write files */}
        <DialogContent className="sm:max-w-xl">
          <DialogTitle>Write files to {app.title}</DialogTitle>
          <p className="text-sm text-muted-foreground">These files replace the draft's; a build starts when they land.</p>
          <div className="divide-y rounded-xl border font-mono text-xs">
            {data.builder.writes.map(([s, f, d]) => (
              <div key={f} className="flex items-center gap-3 px-3 py-2"><span className={cn('w-4 font-semibold', s === 'A' ? 'text-emerald-600' : 'text-amber-600')}>{s}</span><span className="flex-1">{f}</span><span className="text-muted-foreground">{d}</span></div>
            ))}
          </div>
          <div className={cn('max-h-[260px] overflow-auto', fill)}><CodeBlock variant="Diff" filename="operations/approve_refund.go" diff={approveDiff} /></div>
          <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setDialog(null)}>Cancel</Button><Button onClick={() => { setDialog(null); rebuild() }}>Write {data.builder.writes.length} files</Button></div>
        </DialogContent>
      </Dialog>
      <Dialog open={dialog === 'delete'} onOpenChange={() => setDialog(null)}>
        {/* 6: delete */}
        <DialogContent className="sm:max-w-md"><DeleteApp app={app} onCancel={() => setDialog(null)} onDelete={() => { setApps((as) => as.filter((a) => a !== app)); setAppName('incidents'); setDialog(null) }} /></DialogContent>
      </Dialog>
    </div>
  )
}

// ---------- center views ----------
function Detail({ item, app, onPick }: { item: Item; app: App; onPick: (id: string) => void }) {
  const { items } = data.builder
  const g = groups.find((x) => x.id === item.group)!
  return (
    <div key={item.id} className="flex min-h-0 flex-1 flex-col gap-4 p-6 animate-in slide-in-from-bottom-1 duration-300">
      <Anatomy at={item.group} />
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><AppTile app={app} size="size-4" /> {app.title} <ChevronRight className="size-3" /> {g.label} <ChevronRight className="size-3" /> <span className="text-foreground">{item.label}</span></div>
      <div className="flex items-start gap-4">
        <span className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15"><g.icon className="size-5" /></span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h2 className={cn('text-2xl font-semibold tracking-tight', item.group === 'operations' && 'font-mono text-xl')}>{item.group === 'connections' ? 'Bindings' : item.group === 'access' ? 'Access rules' : item.label}</h2>
            {item.impl && <ImplTag impl={item.impl} />}
            {item.kind && <Badge variant="primary-light" size="sm">{item.kind}</Badge>}
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">{blurb(item)}</p>
        </div>
        {/* 7: edit with assistant, for this item */}
        <AssistantPopover title={`Edit ${item.label} with Assistant`} placeholder={`Change ${item.label}…`}>
          <Button variant="outline" size="sm"><Sparkles className="size-4 text-primary" /> Edit with Assistant</Button>
        </AssistantPopover>
      </div>
      {item.group === 'operations' && <Operation item={item} onPick={onPick} />}
      {item.group === 'pages' && <PageView item={item} />}
      {item.group === 'kinds' && <KindView item={item} onPick={onPick} />}
      {item.group === 'workflows' && <WorkflowView item={item} onPick={onPick} />}
      {item.group === 'access' && <AccessView item={item} onPick={onPick} />}
      {item.group === 'appearance' && <AppearanceView item={item} />}
      {item.group === 'components' && <Code className="flex-1" file={item.file} code={item.code} />}
      {item.group === 'connections' && <><Bindings /><Code className="flex-1" file={item.file} code={items.find((i) => i.id === 'conn-stripe')!.code} /></>}
    </div>
  )
}
function blurb(i: Item) {
  if (i.impl === 'generated') return `Generated from schema.sql: no code to keep. Runs as ${i.label} on ${i.kind}.`
  if (i.impl) return `Implemented as ${i.impl === 'Go' ? 'Go' : `a ${i.impl}`} · ${i.file}`
  return { pages: `Page at ${i.note}`, kinds: `A kind of ${'Refunds'}, ${i.note}`, workflows: `Runs ${i.note}`, access: 'Who may run which operation: roles on the app and on each refund, in access.fga', components: 'A component the pages use', appearance: 'How the app looks: colours, type, shape', connections: 'Connections this app calls, bound to the organization\'s' }[i.group as string] ?? ''
}

function Operation({ item, onPick }: { item: Item; onPick: (id: string) => void }) {
  // one operation of each implementation
  const impls = (['generated', 'SQL function', 'Go', 'prompt', 'connection operation'] as Impl[]).map((k) => data.builder.items.find((i) => i.impl === k && (i.id === item.id || !data.builder.items.some((j) => j.id === item.id && j.impl === k)))!).filter(Boolean)
  const usedBy: [string, string][] = item.label === 'getRisk' ? [['Refund page', 'page-refund'], ['refund workflow', 'wf-refund']] : item.label === 'issueRefund' ? [['approveRefund', 'op-approve']] : [['Refunds page', 'page-refunds'], ['refund workflow', 'wf-refund']]
  return (
    <>
      <div className="grid grid-cols-[1.25fr_1fr_0.8fr_1fr] gap-3">
        <div className={cn('rounded-xl border px-4 py-3 shadow-xs ring-1 ring-inset', implTone[item.impl!])}><Eyebrow>Implementation</Eyebrow><div className="mt-1 truncate text-[13px] font-semibold">{implSay[item.impl!]}</div></div>
        {[['Route', `${item.label.startsWith('list') || item.label.startsWith('get') ? 'GET' : 'POST'} /${item.kind === 'Customer' ? 'customers/{id}/risk' : item.label.startsWith('list') || item.label.startsWith('request') ? 'refunds' : `refunds/{id}/${item.label.replace('Refund', '').toLowerCase()}`}`], ['Who can run it', item.label.startsWith('approve') || item.label.startsWith('decline') ? 'Approver' : 'Requester, Approver'], ['Last 24 hours', '37 calls · p50 42 ms']].map(([k, v]) => (
          <div key={k} className="rounded-xl border bg-card px-4 py-3 shadow-xs"><Eyebrow>{k}</Eyebrow><div className="mt-1 truncate font-mono text-[13px] font-medium">{v}</div></div>
        ))}
      </div>
      {/* every implementation of an operation, one tab each: the open one's code (ReUI code-block in a frame) */}
      <Tabs value={item.id} onValueChange={onPick} className="min-h-0 flex-1">
        <Frame dense spacing="sm" className="flex h-full min-h-0 flex-col">
          <FrameHeader className="flex-row items-center gap-2">
            <FrameTitle className="font-mono text-xs">{item.file}</FrameTitle>
            <TabsList className="ml-auto bg-transparent">
              {impls.map((o) => <TabsTrigger key={o.id} value={o.id} className="gap-1.5 font-mono text-[11px]">{o.label}<ImplTag impl={o.impl!} short /></TabsTrigger>)}
            </TabsList>
          </FrameHeader>
          <FramePanel className="min-h-0 flex-1 overflow-auto p-0!">
            <CodeBlockR code={item.code} language={item.file.split('.').pop()} variant="ghost" showLineNumbers />
          </FramePanel>
        </Frame>
      </Tabs>
      <div className="flex items-center gap-2 text-xs text-muted-foreground">Called by {usedBy.map(([l, id]) => <button key={id} onClick={() => onPick(id)} className="inline-flex items-center gap-1 rounded-md border bg-card px-2 py-0.5 font-medium text-foreground hover:border-primary/40">{l}<ArrowUpRight className="size-3" /></button>)}</div>
    </>
  )
}

function PageView({ item }: { item: Item }) {
  const [reset, setReset] = useState(false)
  useEffect(() => { if (reset) { const t = setTimeout(() => setReset(false), 1200); return () => clearTimeout(t) } }, [reset])
  const rows = data.refunds.map((x) => [x.order, x.customer, x.amount, x.status])
  const first = data.refunds[0]
  const tone: Record<string, string> = { requested: 'bg-amber-50 text-amber-700', approved: 'bg-emerald-50 text-emerald-700', declined: 'bg-rose-50 text-rose-700' }
  return (
    <div className="grid min-h-0 flex-1 grid-cols-[1fr_1.1fr] gap-4">
      <div className="flex flex-col overflow-hidden rounded-xl border bg-card shadow-sm">
        <div className="flex items-center gap-2 border-b bg-muted/40 px-3 py-2">
          <span className="flex gap-1"><i className="size-2 rounded-full bg-rose-300" /><i className="size-2 rounded-full bg-amber-300" /><i className="size-2 rounded-full bg-emerald-300" /></span>
          <span className="flex-1 truncate rounded-md bg-background px-2 py-0.5 text-center font-mono text-[11px] text-muted-foreground ring-1 ring-border">refunds.{brand.domain}{item.note}</span>
          {/* 7: open page, reset page */}
          <Button size="xs" variant="ghost" onClick={() => setReset(true)}><RotateCcw className={cn('size-3', reset && 'animate-spin')} /> Reset page</Button>
          <Button size="xs"><ExternalLink className="size-3" /> Open page</Button>
        </div>
        <div className={cn('flex-1 p-4 transition-opacity duration-500', reset && 'opacity-30')}>
          <div className="mb-3 flex items-center justify-between"><div className="text-base font-semibold">{item.label === 'Refunds' ? 'Refunds' : `Refund ${first.order}`}</div><span className="rounded-md bg-primary px-2 py-1 text-[11px] font-medium text-primary-foreground">{item.label === 'Refunds' ? 'Request refund' : 'Approve'}</span></div>
          {item.label === 'Refunds' ? (
            <div className="divide-y rounded-lg border text-xs">
              {rows.map((r) => <div key={r[0]} className="grid grid-cols-[70px_1fr_80px_80px] items-center px-3 py-2"><span className="font-mono text-muted-foreground">{r[0]}</span><span>{r[1]}</span><span className="text-right tabular-nums">{r[2]}</span><span className="text-right"><span className={cn('rounded px-1.5 py-0.5 text-[10px] font-medium', tone[r[3]])}>{r[3]}</span></span></div>)}
            </div>
          ) : (
            <div className="space-y-2 text-xs">
              {[['Customer', first.customer], ['Amount', first.amount], ['Reason', data.builder.pageReason], ['Status', first.status]].map(([k, v]) => <div key={k} className="flex justify-between border-b pb-2"><span className="text-muted-foreground">{k}</span><span className="font-medium">{v}</span></div>)}
              <div className="rounded-lg bg-amber-50 p-3 text-amber-800"><b>Risk: medium</b> · Three refunds in 90 days</div>
            </div>
          )}
        </div>
      </div>
      <Code file={item.file} code={item.code} />
    </div>
  )
}

function KindView({ item, onPick }: { item: Item; onPick: (id: string) => void }) {
  const { items, kindFields } = data.builder
  const ops = items.filter((i) => i.kind === item.label)
  return (
    <div className="grid min-h-0 flex-1 grid-cols-[1fr_1fr] gap-4">
      <div className="space-y-4">
        <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
          <div className="border-b bg-muted/40 px-4 py-2"><Eyebrow>Fields</Eyebrow></div>
          {kindFields[item.label].map(([f, t, n]) => (
            <div key={f} className="flex items-center gap-3 border-b px-4 py-2 text-sm last:border-0"><span className="w-28 font-mono text-[12.5px]">{f}</span><span className="flex-1 font-mono text-[12px] text-blue-600">{t}</span>{n && <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">{n}</span>}</div>
          ))}
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <Eyebrow>Operations on {item.label}</Eyebrow>
          <div className="mt-2 flex flex-wrap gap-1.5">{ops.map((o) => <button key={o.id} onClick={() => onPick(o.id)} className="inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 font-mono text-xs hover:border-primary/40">{o.label}<ImplTag impl={o.impl!} short /></button>)}</div>
        </div>
      </div>
      <Code file={item.file} code={item.code} />
    </div>
  )
}

// The app's anatomy, the part shown lit: its kinds, operations, pages, workflows and access rules.
function Anatomy({ at }: { at: Group }) {
  const { items } = data.builder
  const parts: [Group, string, typeof Box, number][] = [['kinds', 'Kinds', Shapes, 2], ['operations', 'Operations', Zap, items.filter((i) => i.group === 'operations').length], ['pages', 'Pages', LayoutTemplate, 2], ['workflows', 'Workflows', WorkflowIcon, 1], ['access', 'Access rules', ShieldCheck, anatomy.access.length]]
  return (
    <div className="grid shrink-0 grid-cols-5 overflow-hidden rounded-xl border bg-card shadow-xs">
      {parts.map(([g, l, I, n]) => (
        <div key={g} className={cn('relative flex items-center gap-2.5 border-r px-4 py-2.5 transition-colors duration-500 last:border-0', g === at ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}>
          <I className="size-4" /><span className="text-[13px] font-semibold">{l}</span><span className="ml-auto font-mono text-[12px] tabular-nums opacity-80">{n}</span>
        </div>
      ))}
    </div>
  )
}

// The access rules: each relation, who may hold it, and the operations it reaches; access.fga beside.
function AccessView({ item, onPick }: { item: Item; onPick: (id: string) => void }) {
  const { items } = data.builder
  return (
    <div className="grid min-h-0 flex-1 grid-cols-[1.15fr_1fr] gap-4">
      {/* each rule a branch, who holds it beside it; its leaves the operations it reaches */}
      <div className="self-start overflow-hidden rounded-xl border bg-card p-3 shadow-sm">
        <PermissionTree groups={anatomy.access.map(([kind, rel, who, ops]) => ({ id: rel, label: <span className="flex items-center gap-2"><span className="font-mono text-primary">{rel}</span><span className="font-mono text-[11px] font-normal text-muted-foreground">on {kind}</span><span className="text-[12px] font-normal">· {who}</span></span>, items: ops.map((o) => ({ id: `${rel}:${o}`, label: o, on: true, aside: (() => { const it = items.find((x) => x.label === o && x.impl); return it ? <button onClick={(e) => { e.stopPropagation(); onPick(it.id) }}><ImplTag impl={it.impl!} short /></button> : null })() })) }))} />
      </div>
      <Code file={item.file} code={item.code} />
    </div>
  )
}

// 8: a workflow, its diagram, source and the operations it calls
function WorkflowView({ item, onPick }: { item: Item; onPick: (id: string) => void }) {
  const nodes = [
    { id: 'start', x: 16, y: 70, t: 'refunds.requested', s: 'event' },
    { id: 'risk', x: 186, y: 70, t: 'risk', s: 'getRisk' },
    { id: 'small', x: 356, y: 12, t: 'small', s: 'approveRefund' },
    { id: 'finance', x: 356, y: 128, t: 'finance', s: 'ask team:Finance' },
    { id: 'decide', x: 526, y: 128, t: 'decide', s: 'approve / decline' },
    { id: 'notify', x: 696, y: 70, t: 'notify', s: 'linear.issues.create' },
  ]
  const at = (id: string) => nodes.find((n) => n.id === id)!
  const W = 150, H = 48
  const edges = [['start', 'risk'], ['risk', 'small'], ['risk', 'finance'], ['finance', 'decide'], ['small', 'notify'], ['decide', 'notify']]
  const called: [string, string, Impl][] = [['getRisk', 'op-risk', 'prompt'], ['approveRefund', 'op-approve', 'Go'], ['declineRefund', 'op-decline', 'SQL function'], ['linear.issues.create', 'conn-linear', 'connection operation']]
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <div className="flex h-[200px] shrink-0 justify-center overflow-hidden rounded-xl border bg-card shadow-sm"><div className="relative h-full w-[862px]">
        <svg className="absolute inset-0 size-full">
          {edges.map(([a, b]) => { const s = at(a), e = at(b); const x1 = s.x + W, y1 = s.y + H / 2, x2 = e.x, y2 = e.y + H / 2, m = (x1 + x2) / 2
            return <path key={a + b} d={`M${x1},${y1} C${m},${y1} ${m},${y2} ${x2},${y2}`} fill="none" className="stroke-primary/40" strokeWidth={1.5} strokeDasharray="5 5"><animate attributeName="stroke-dashoffset" from="20" to="0" dur="1s" repeatCount="indefinite" /></path> })}
        </svg>
        {nodes.map((n) => (
          <div key={n.id} style={{ left: n.x, top: n.y, width: W, height: H }} className={cn('absolute flex flex-col justify-center rounded-lg border bg-background px-3 shadow-sm', n.id === 'start' && 'border-primary/40 bg-primary/5')}>
            <span className="truncate text-xs font-semibold">{n.t}</span><span className="truncate font-mono text-[10.5px] text-muted-foreground">{n.s}</span>
          </div>
        ))}
      </div></div>
      <div className="grid min-h-0 flex-1 grid-cols-[1.5fr_1fr] gap-4">
        <Code file={item.file} code={item.code} />
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <Eyebrow>Operations it calls</Eyebrow>
          <div className="mt-3 space-y-1.5">
            {called.map(([l, id, impl]) => (
              <button key={l} onClick={() => onPick(id)} className="flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left transition hover:border-primary/40 hover:bg-primary/[0.03]">
                <Zap className="size-3.5 text-primary" /><span className="flex-1 truncate font-mono text-[12.5px]">{l}</span><ImplTag impl={impl} short />
              </button>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-muted/50 px-3 py-2 text-xs text-muted-foreground"><GitBranch className="size-3.5" /> 1,042 runs · last 4 min ago</div>
        </div>
      </div>
    </div>
  )
}

function AppearanceView({ item }: { item: Item }) {
  return (
    <div className="grid min-h-0 flex-1 grid-cols-[1fr_1fr] gap-4">
      <div className="space-y-4 rounded-xl border bg-card p-5 shadow-sm">
        <Eyebrow>Colours</Eyebrow>
        <div className="flex gap-3">{[['Primary', brand.palette.primary], ['Accent', brand.palette.accent], ['Surface', brand.palette.surface], ['Muted', brand.palette.muted]].map(([n, c]) => <div key={n} className="flex-1"><div className="h-14 rounded-lg ring-1 ring-black/5" style={{ background: c }} /><div className="mt-1.5 text-xs font-medium">{n}</div><div className="font-mono text-[10px] text-muted-foreground">{c}</div></div>)}</div>
        <Eyebrow>Type and shape</Eyebrow>
        <div className="flex items-center gap-4"><span className="text-3xl font-semibold tracking-tight">Aa</span><span className="text-sm">{brand.font}</span><span className="ml-auto rounded-lg border px-3 py-1 text-xs">radius lg</span><span className="rounded-lg border px-3 py-1 text-xs">comfortable</span></div>
      </div>
      <Code file={item.file} code={item.code} />
    </div>
  )
}

// 6: bind a connection
function Bindings() {
  const [linear, setLinear] = useState<string | null>(null)
  const rows = [
    { name: 'stripe', ops: ['stripe.refunds.create', 'stripe.radar.score'], bound: `Stripe · ${brand.name} live`, color: '#635BFF' },
    { name: 'linear', ops: ['linear.issues.create'], bound: linear, color: '#5E6AD2' },
  ]
  return (
    <div className="grid grid-cols-2 gap-4">
      {rows.map((r) => (
        <div key={r.name} className="rounded-xl border bg-card p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <Logo name={r.name === 'stripe' ? 'Stripe' : 'Linear'} size={40} radius={0.3} />
            <div className="flex-1"><div className="font-mono font-semibold">{r.name}</div><div className="text-xs text-muted-foreground">binding</div></div>
            {r.bound ? <Badge variant="success-light" size="sm">Bound</Badge> : <Badge variant="warning-light" size="sm">Not bound</Badge>}
          </div>
          <div className="mt-4 space-y-1">{r.ops.map((o) => <div key={o} className="flex items-center gap-2 font-mono text-xs text-muted-foreground"><Zap className="size-3" />{o}</div>)}</div>
          <div className="mt-4 flex items-center gap-2 border-t pt-3">
            {r.bound ? <><Link2 className="size-4 text-emerald-600" /><span className="flex-1 text-sm">{r.bound}</span></> : <span className="flex-1 text-sm text-muted-foreground">Calls fail until it is bound.</span>}
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button size="sm" variant={r.bound ? 'ghost' : 'default'}><Plug className="size-3.5" /> {r.bound ? 'Change' : 'Bind connection'}</Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>{brand.name}'s connections</DropdownMenuLabel>
                {(r.name === 'stripe' ? [`Stripe · ${brand.name} live`, 'Stripe · test mode'] : ['Linear · Support', 'Linear · Engineering']).map((c) => <DropdownMenuItem key={c} onSelect={() => r.name === 'linear' && setLinear(c)}><Plug className="size-4" />{c}</DropdownMenuItem>)}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      ))}
    </div>
  )
}

// 5: a refusal, or not on this host
function Refused({ app, onInstall }: { app: App; onInstall: () => void }) {
  return (
    <div className="flex flex-1 items-center justify-center p-10">
      <div className="max-w-md rounded-2xl border bg-card p-8 text-center shadow-lg animate-in fade-in zoom-in-95 duration-300">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-muted">{app.state === 'refused' ? <Lock className="size-6 text-muted-foreground" /> : <CloudOff className="size-6 text-muted-foreground" />}</span>
        <h2 className="mt-4 text-xl font-semibold tracking-tight">{app.state === 'refused' ? `${app.title} refused` : `${app.title} is not on this host`}</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">{app.why}</p>
        {app.state === 'refused' ? <div className="mt-4 rounded-lg bg-muted/60 px-3 py-2 font-mono text-xs text-muted-foreground">403 · getFile · role editor required</div>
          : <Button className="mt-5" onClick={onInstall}><Upload className="size-4" /> Install {app.title}</Button>}
      </div>
    </div>
  )
}
function OtherApp({ app }: { app: App }) {
  return (
    <div className="p-6">
      <div className="flex items-center gap-3"><AppTile app={app} size="size-10" /><div><h2 className="text-2xl font-semibold tracking-tight">{app.title}</h2><p className="text-sm text-muted-foreground">{app.ops.length} operations · v{app.version ?? '—'}</p></div></div>
      <div className="mt-6 grid grid-cols-2 gap-3">{app.ops.map((o) => <div key={o} className="flex items-center gap-2 rounded-xl border bg-card px-4 py-3 shadow-xs"><Zap className="size-4 text-primary" /><span className="font-mono text-sm">{o}</span><span className="ml-auto"><ImplTag impl="generated" /></span></div>)}</div>
    </div>
  )
}

// ---------- right panel ----------
function BuildPanel({ app, build, onRebuild, onDialog }: { app: App; build: BuildState; onRebuild: () => void; onDialog: (d: 'export' | 'delete' | 'write') => void }) {
  const running = build.phase === 'running'
  return (
    <>
      {/* 2: the build state and its diagnostics */}
      <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
        <div className="flex items-center gap-2 px-4 pt-4">
          <span className="relative flex size-2.5">{!running && <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />}<span className={cn('relative inline-flex size-2.5 rounded-full', running ? 'bg-amber-400' : 'bg-emerald-500')} /></span>
          <span className="text-sm font-semibold">{running ? 'Building…' : 'Build succeeded'}</span>
          <span className="ml-auto font-mono text-[11px] tabular-nums text-muted-foreground">#{running ? 129 : 128}</span>
        </div>
        <div className="px-4 pb-1 pt-0.5 text-xs text-muted-foreground">{running ? <span className="mt-1 block"><LoadingState variant="Drive" label={`Building ${stages[build.step] ?? 'artifact'} from the draft`} /></span> : '41s · 3 min ago · from the draft'}</div>
        <Phases steps={stages} at={running ? build.step + 1 : stages.length + 1} loading={running} className="mt-3 px-4" />
        <div className="mt-3 border-t px-2 py-2">
          <div className="flex items-center justify-between px-2 pb-1"><Eyebrow>Diagnostics</Eyebrow><span className="text-[11px] tabular-nums text-muted-foreground">0 errors · 1 warning</span></div>
          {[{ i: AlertTriangle, v: 'warning' as const, m: 'declineRefund has no description', f: 'openapi.yaml:48' }, { i: Info, v: 'default' as const, m: 'RiskCard is unused', f: 'web/src/pages/refund.tsx:7' }].map((d) => (
            <Alert key={d.m} variant={d.v} className="mb-1.5 rounded-md px-2.5 py-1.5 last:mb-0 [&>svg]:text-primary"><d.i /><AlertTitle className="text-xs font-medium">{d.m}</AlertTitle><AlertDescription className="font-mono text-[10.5px]">{d.f}</AlertDescription></Alert>
          ))}
        </div>
        <div className="border-t p-2"><Button variant="ghost" size="sm" className="w-full" disabled={running} onClick={onRebuild}><RotateCcw className="size-3.5" /> Build again</Button></div>
      </section>

      {/* versions: published and the draft */}
      <section className="rounded-xl border bg-card p-4 shadow-sm">
        <Eyebrow>Versions</Eyebrow>
        <div className="mt-3 flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200"><Check className="size-4" /></span>
          <div className="flex-1"><div className="text-sm font-medium">v{app.version ?? 1} published</div><div className="text-xs text-muted-foreground">{data.people.approver.name} · 2 days ago</div></div>
          <Badge variant="success-light" size="sm">Live</Badge>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600 ring-1 ring-amber-200"><FileCode2 className="size-4" /></span>
          <div className="flex-1"><div className="text-sm font-medium">Draft</div><div className="text-xs text-muted-foreground">3 changes since v{app.version ?? 1}</div></div>
          <Button size="xs" variant="outline">Publish v{(app.version ?? 1) + 1}</Button>
        </div>
      </section>

      {/* 7: edit with assistant */}
      <AssistantPopover title={`Edit ${app.title} with Assistant`} placeholder={`Change ${app.title}…`} side="left">
        <button className="group relative overflow-hidden rounded-xl p-4 text-left text-white shadow-lg shadow-primary/20" style={{ background: 'var(--palette-text)' }}>
          <span className="absolute -right-6 -top-6 size-24 rounded-full bg-white/15 blur-xl transition group-hover:scale-125" />
          <div className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="size-4" /> Edit with Assistant</div>
          <div className="mt-1 text-xs text-white/80">Describe a change; it writes the source and builds a draft.</div>
        </button>
      </AssistantPopover>

      <section className="grid grid-cols-2 gap-2">
        {/* 4: export */}
        <Button variant="outline" className="justify-start" onClick={() => onDialog('export')}><Download className="size-4" /> Export</Button>
        {/* 6: write files */}
        <Button variant="outline" className="justify-start" onClick={() => onDialog('write')}><FileCode2 className="size-4" /> Write files</Button>
        {/* 6: delete */}
        <Button variant="ghost" className="col-span-2 justify-start text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => onDialog('delete')}><Trash2 className="size-4" /> Delete {app.title}…</Button>
      </section>
    </>
  )
}

function AssistantPopover({ children, title, placeholder, side }: { children: ReactNode; title: string; placeholder: string; side?: 'left' | 'bottom' }) {
  return (
    <Popover>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent side={side} align="start" className="w-96 rounded-xl p-0">
        <div className="flex items-center gap-2 border-b px-4 py-3 text-sm font-semibold"><Sparkles className="size-4 text-primary" />{title}</div>
        <div className="space-y-3 p-4">
          <textarea autoFocus rows={3} placeholder={placeholder} className="w-full resize-none rounded-lg border bg-muted/30 px-3 py-2 text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/15" />
          <div className="flex flex-wrap gap-1.5">{data.builder.suggestions.map((s) => <span key={s} className="cursor-pointer rounded-full border px-2.5 py-1 text-xs text-muted-foreground hover:border-primary/40 hover:text-foreground">{s}</span>)}</div>
          <Button size="sm" className="w-full"><Sparkles className="size-3.5" /> Start</Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

// 2: new app, a-z0-9 name, then its build and diagnostics
function NewApp({ onCreate }: { onCreate: (name: string) => void }) {
  const [name, setName] = useState('')
  const [step, setStep] = useState(-1)
  const ok = /^[a-z][a-z0-9]{1,30}$/.test(name)
  useEffect(() => { if (step >= 0 && step < 4) { const t = setTimeout(() => setStep(step + 1), 600); return () => clearTimeout(t) } }, [step])
  if (step >= 0) return (
    <div className="space-y-4">
      <DialogTitle>{step < 4 ? `Building ${name}…` : `${name} is built`}</DialogTitle>
      {step < 4 && <LoadingState variant="Drive" label={`Building ${name}: ${stages[step]}`} />}
      <div className="space-y-2">{stages.map((s, i) => (
        <div key={s} className="flex items-center gap-3 rounded-lg border px-3 py-2 text-sm">{i < step ? <Check className="size-4 text-emerald-600" /> : i === step ? <Spinner className="size-4" /> : <CircleDashed className="size-4 text-muted-foreground" />}<span className="flex-1">{s}</span><span className="font-mono text-xs text-muted-foreground">{i < step ? `${(i + 1) * 3}s` : ''}</span></div>
      ))}</div>
      {step >= 4 && <div className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-800"><Info className="mr-1 inline size-3.5" /> 1 diagnostic · schema.sql has no tables yet; ask the Assistant for some.</div>}
    </div>
  )
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (ok) { onCreate(name); setStep(0) } }}>
      <DialogTitle>New app</DialogTitle>
      <div className="space-y-1.5">
        <div className="flex items-center rounded-lg border focus-within:ring-2 focus-within:ring-primary/20"><Input autoFocus className="border-0 font-mono shadow-none focus-visible:ring-0" placeholder="inventory" value={name} onChange={(e) => setName(e.target.value)} /><span className="pr-3 font-mono text-xs text-muted-foreground">.{brand.domain}</span></div>
        <p className={cn('text-xs', name && !ok ? 'text-destructive' : 'text-muted-foreground')}>Lowercase letters and digits, starting with a letter.</p>
      </div>
      <Button type="submit" className="w-full" disabled={!ok}>Create and build</Button>
    </form>
  )
}

// 4: export the published build as a checkout: the app becomes a repository of its own, then view it;
// Download ZIP and Download as JSON are in its Code menu
function ExportView({ onClose }: { onClose: () => void }) {
  const { files: checkoutFiles, stamped } = data.checkout
  const [n, setN] = useState(0)
  const steps = [`Export the published build · v14, build #128`, `Stamp the checkout · go.mod, go.work, Taskfile.yml, web/`, `Commit · ${checkoutFiles.length} files`, `Pushed to git.${brand.domain}/${brand.domain.split('.')[0]}/refunds`]
  const shown = Math.min(n, checkoutFiles.length), step = Math.min(steps.length, Math.floor(n / 6))
  const done = n >= checkoutFiles.length + 8
  useEffect(() => { if (!done) { const t = setTimeout(() => setN(n + 1), 95); return () => clearTimeout(t) } }, [n, done])
  if (done) return <><DialogTitle className="sr-only">Refunds, a repository</DialogTitle><Checkout initial="repo" onClose={onClose} /></>
  return (
    <div className="grid h-full grid-cols-[1fr_1.1fr] bg-(--palette-background)" style={{ backgroundImage: brand.wallpaper }}>
      <div className="flex flex-col justify-center gap-8 px-16">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-primary">Export · Refunds v14</div>
          <DialogTitle className="mt-3 text-[40px] font-extrabold leading-[1.05] tracking-tight">Refunds becomes<br />a repository.</DialogTitle>
          <p className="mt-3 max-w-md text-[15px] text-muted-foreground">The published build, with the scaffolding stamped around it: a regular codebase, built with Go and Vite, on {brand.name}'s git host.</p>
        </div>
        <div className="space-y-3">
          {steps.map((s, i) => (
            <div key={s} className={cn('flex items-center gap-3 text-[14px] transition-opacity duration-300', i > step && 'opacity-30')}>
              <span className={cn('flex size-6 items-center justify-center rounded-[3px] border', i < step ? 'border-primary bg-primary text-white' : 'border-foreground/20')}>{i < step ? <Check className="size-3.5" /> : i === step ? <Spinner className="size-3.5" /> : null}</span>
              <span className={cn(i === steps.length - 1 && 'font-mono text-[13px]')}>{s}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="flex items-center pr-16">
        <div className="w-full overflow-hidden rounded-[4px] bg-(--palette-text) shadow-2xl">
          <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-white/50"><GitBranch className="size-3.5 text-primary" />{brand.domain.split('.')[0]}/refunds · main</div>
          <div className="h-[520px] space-y-[3px] px-5 py-4 font-mono text-[12.5px]">
            {checkoutFiles.slice(0, shown).map((f) => (
              <div key={f} className="flex items-center gap-3 animate-in fade-in slide-in-from-left-1 duration-200">
                <span className="w-14 text-[#9fcf8f]">create</span><span className="flex-1 text-[#e8e4da]">{f}</span>
                <span className={cn('rounded-[2px] px-1.5 text-[10px] uppercase tracking-wider', stamped.includes(f) ? 'bg-primary/20 text-primary' : 'text-white/35')}>{stamped.includes(f) ? 'stamped' : 'exported'}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function DeleteApp({ app, onCancel, onDelete }: { app: App; onCancel: () => void; onDelete: () => void }) {
  const [typed, setTyped] = useState('')
  return (
    <div className="space-y-4">
      <DialogTitle>Delete {app.title}?</DialogTitle>
      <p className="text-sm text-muted-foreground">Its source, builds, versions and data go from this host. Pages and workflows stop.</p>
      <Input placeholder={`Type ${app.name} to confirm`} value={typed} onChange={(e) => setTyped(e.target.value)} className="font-mono" />
      <div className="flex justify-end gap-2"><Button variant="ghost" onClick={onCancel}>Cancel</Button><Button variant="destructive" disabled={typed !== app.name} onClick={onDelete}>Delete</Button></div>
    </div>
  )
}
