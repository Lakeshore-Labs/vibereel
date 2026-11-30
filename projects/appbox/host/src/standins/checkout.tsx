// Stand-in: a checkout (CONTEXT.md): the Refunds export with the scaffolding stamped around it, a regular
// codebase in a repository of its own on the organization's git host. Two views of it: the repository page and
// a code editor, one a click from the other. Builder's Export opens it.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@appbox/platform-web'
import { ArrowLeft, BookOpen, Blocks, Bell, Check, ChevronDown, ChevronRight, CircleDot, Code2, Copy, Download, Eye, FileJson, Files, Folder, FolderOpen, GitBranch, GitCommitHorizontal, GitFork, History, Package, Play, Puzzle, RefreshCw, Search, Settings, SquareTerminal, Star, Tag, X } from 'lucide-react'
import { brand, data, useBrand } from '@/brand'
import { cn } from '@/lib/utils'
import { FileType, getFileType } from '@/components/reui/file-type'
import { Timeline, TimelineHeader, TimelineIndicator, TimelineItem, TimelineSeparator, TimelineTitle } from '@/components/reui/timeline'

const org = () => brand.domain.split('.')[0]
const host = () => `git.${brand.domain}`

// ---------- a small tokenizer: comments, strings, numbers, keywords, types, calls ----------
type Lang = 'go' | 'ts' | 'sql' | 'yaml' | 'md' | 'plain'
export const langOf = (f: string): Lang => f.endsWith('.go') || f.endsWith('go.mod') || f.endsWith('go.work') ? 'go' : /\.(tsx?|json)$/.test(f) ? 'ts' : f.endsWith('.sql') ? 'sql' : /\.(ya?ml|fga)$/.test(f) ? 'yaml' : f.endsWith('.md') ? 'md' : 'plain'
const langName: Record<Lang, string> = { go: 'Go', ts: 'TypeScript JSX', sql: 'SQL', yaml: 'YAML', md: 'Markdown', plain: 'Plain Text' }
const words = (s: string) => new Set(s.split(' '))
const keywords: Record<Lang, Set<string>> = {
  go: words('package import func return if else for range var const type struct interface map chan go defer select case switch default break continue nil true false module require use'),
  ts: words('import from export default function return const let var if else as type interface true false null undefined new typeof await async'),
  sql: words('create table type enum as primary key default not null references unique check alter add column index on where update set returning function returns language and or in uuid text integer timestamptz'),
  yaml: words('true false null model schema type relations define or from'),
  md: words(''), plain: words(''),
}
const comment: Record<Lang, string> = { go: '//.*', ts: '//.*', sql: '--.*', yaml: '#.*', md: '$^', plain: '#.*' }
const color = { kw: 'text-primary', str: 'text-[#b9c99b]', com: 'italic text-[#5d666c]', num: 'text-[#e3b778]', type: 'text-[#86bccd]', fn: 'text-[#f1ece0]', prop: 'text-[#d6a58c]', head: 'font-bold text-[#f1ece0]' }
type Tok = [string, string]
export function tokenize(line: string, lang: Lang): Tok[] {
  if (lang === 'md') return [[/^#/.test(line) ? color.head : /^\s*[-`]/.test(line) ? color.str : '', line]]
  const re = new RegExp(`(${comment[lang]})|("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*'|\`[^\`]*\`)|(\\b\\d[\\d_.]*\\b)|([A-Za-z_$][\\w$]*)(?=(\\s*\\())?`, 'g')
  const out: Tok[] = []
  let at = 0
  const key = lang === 'yaml' ? line.match(/^(\s*-?\s*)([\w$./{}-]+)(?=:)/) : null
  if (key) { out.push(['', key[1]], [color.prop, key[2]]); at = key[0].length }
  const base = at
  for (const m of line.slice(base).matchAll(re)) {
    const i = base + m.index!
    if (i > at) out.push(['', line.slice(at, i)])
    const cls = m[1] ? color.com : m[2] ? color.str : m[3] ? color.num : keywords[lang].has(m[4]) ? color.kw : /^[A-Z]/.test(m[4]) ? color.type : m[5] ? color.fn : ''
    out.push([cls, m[0]]); at = i + m[0].length
  }
  if (at < line.length) out.push(['', line.slice(at)])
  return out
}

// ---------- shared bits ----------
const Label = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cn('font-mono text-[10.5px] font-medium uppercase tracking-[0.14em]', className)}>{children}</div>
const extTone: Record<string, [string, string]> = { go: ['GO', '#7cc4d8'], tsx: ['TSX', '#86a8e8'], ts: ['TS', '#86a8e8'], sql: ['SQL', '#e3b778'], yaml: ['YML', '#d6a58c'], yml: ['YML', '#d6a58c'], md: ['MD', '#c9ccc8'], json: ['{}', '#e3b778'], fga: ['FGA', '#b9c99b'], mod: ['MOD', '#7cc4d8'], work: ['MOD', '#7cc4d8'], gitignore: ['GIT', 'var(--palette-muted)'] }
// A file's type as its icon (ReUI file-type), in the editor's dark tree and on the repository page.
function FileGlyph({ name }: { name: string }) {
  return <span aria-hidden className="flex w-[26px] shrink-0 justify-center"><FileType type={getFileType(name)} variant="light" className="size-4" /></span>
}
// A person's face colour by their part in the story; anyone else in ink.
function faceColor(name: string) {
  const { approver, analyst, agent } = data.people
  return { [approver.name]: 'var(--primary)', [analyst.name]: 'var(--palette-body)', [agent.name]: 'var(--palette-muted)' }[name] ?? 'var(--palette-text)'
}
function Face({ who, size = 20 }: { who: string; size?: number }) {
  if (who === 'Builder') return <span className="flex shrink-0 items-center justify-center rounded-[3px] text-white" style={{ width: size, height: size, background: brand.mark }}><Blocks style={{ width: size * 0.55, height: size * 0.55 }} /></span>
  return <span className="flex shrink-0 items-center justify-center rounded-full font-mono font-semibold text-white" style={{ width: size, height: size, fontSize: size * 0.4, background: faceColor(who) }}>{who.split(' ').map((p) => p[0]).join('')}</span>
}

// The export as JSON: what was published, by whom, and what it carries.
function exported() {
  const { items } = data.builder
  return {
    app: 'refunds', version: 14, published: '2026-10-11T16:02:11Z', by: data.people.approver.email,
    digest: 'sha256:9f2c41e07b…a83d', build: 128,
    kinds: ['Refund', 'Customer'],
    operations: items.filter((i) => i.impl).map((i) => ({ id: i.label, kind: i.kind, implementation: i.impl })),
    pages: ['Refunds', 'Refund'], workflows: ['refund'], bindings: ['stripe', 'linear'],
    files: data.builder.files.length, artifact: 'refunds-v14.tar.zst',
  }
}

// ---------- the two views, one a click from the other ----------
export function Checkout({ initial = 'repo', onClose }: { initial?: 'repo' | 'editor'; onClose?: () => void }) {
  useBrand()
  const [view, setView] = useState(initial)
  const [file, setFile] = useState('operations/approve_refund.go')
  const open = (f: string) => { setFile(f); setView('editor') }
  return view === 'repo' ? <RepoPage onOpen={open} onClose={onClose} /> : <CodeEditor file={file} onBack={() => setView('repo')} onClose={onClose} />
}
export const Editor = () => <Checkout initial="editor" />
export const Repo = () => <Checkout initial="repo" />

// ---------- the repository page on the organization's git host ----------
function RepoPage({ onOpen, onClose }: { onOpen: (f: string) => void; onClose?: () => void }) {
  const [proto, setProto] = useState<'https' | 'ssh'>('ssh')
  const [branch, setBranch] = useState('main')
  const { sources: src, files: checkoutFiles, commits, lastTouch } = data.checkout
  const url = proto === 'ssh' ? `git@${host()}:${org()}/refunds.git` : `https://${host()}/${org()}/refunds.git`
  const top = [...new Set(checkoutFiles.map((f) => f.split('/')[0]))].sort((a, b) => Number(b.includes('.') === false) - Number(a.includes('.') === false) || a.localeCompare(b))
  const isDir = (n: string) => checkoutFiles.some((f) => f.startsWith(n + '/'))
  const download = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(exported(), null, 2)], { type: 'application/json' })); a.download = 'refunds-v14.json'; a.click() }
  return (
    <div className="flex h-full flex-col bg-(--palette-background) text-(--palette-text)" style={{ backgroundImage: brand.wallpaper }}>
      {/* the org's git host */}
      <header className="flex h-12 shrink-0 items-center gap-4 border-b border-(--palette-line) bg-(--palette-text) px-5 text-(--palette-background)">
        <span className="flex size-6 items-center justify-center rounded-[3px] bg-primary"><GitBranch className="size-3.5 text-white" /></span>
        <span className="font-mono text-[12.5px] tracking-tight">{host()}</span>
        <div className="ml-4 flex w-[340px] items-center gap-2 rounded-[3px] border border-white/15 bg-white/5 px-2.5 py-1 text-[12px] text-white/50"><Search className="size-3.5" /> Search or jump to…<kbd className="ml-auto rounded-[2px] border border-white/15 px-1 font-mono text-[10px]">/</kbd></div>
        <nav className="ml-2 flex gap-5 font-mono text-[10.5px] uppercase tracking-[0.14em] text-white/60"><span>Repositories</span><span>Reviews</span><span>Releases</span></nav>
        <span className="ml-auto"><Bell className="size-4 text-white/60" /></span>
        <Face who={data.people.approver.name} size={24} />
        {onClose && <button aria-label="Close" onClick={onClose} className="rounded-[3px] p-1 text-white/60 hover:bg-white/10 hover:text-white"><X className="size-4" /></button>}
      </header>

      <div className="min-h-0 flex-1 overflow-auto">
        {/* repository header */}
        <div className="border-b border-(--palette-line) bg-(--palette-background)/90 px-10 pt-6">
          <div className="flex items-center gap-3">
            <BookOpen className="size-5 text-(--palette-muted)" />
            <h1 className="text-[22px] tracking-tight"><span className="text-(--palette-muted)">{org()}</span><span className="mx-1.5 text-[#b8b2a5]">/</span><span className="font-extrabold">refunds</span></h1>
            <span className="rounded-[3px] border border-(--palette-line) px-1.5 py-px font-mono text-[10px] uppercase tracking-[0.14em] text-(--palette-muted)">Private</span>
            <span className="rounded-[3px] bg-primary/10 px-1.5 py-px font-mono text-[10px] uppercase tracking-[0.14em] text-primary">Checkout · v14</span>
            <div className="ml-auto flex gap-2">
              {[[Eye, 'Watching', 6], [GitFork, 'Fork', 1], [Star, 'Star', 12]].map(([I, l, n]) => { const Icon = I as typeof Eye; return (
                <span key={l as string} className="flex items-center gap-1.5 rounded-[3px] border border-(--palette-line) bg-white px-2.5 py-1 text-[12px] font-medium"><Icon className="size-3.5 text-(--palette-muted)" />{l as string}<span className="rounded-[2px] bg-[#efece5] px-1 font-mono text-[10.5px]">{n as number}</span></span>
              ) })}
            </div>
          </div>
          <nav className="mt-5 flex gap-7 font-mono text-[11px] uppercase tracking-[0.14em]">
            {[[Code2, 'Code', ''], [GitCommitHorizontal, 'Commits', '214'], [GitBranch, 'Branches', '3'], [Tag, 'Tags', '14'], [CircleDot, 'Reviews', '2'], [Settings, 'Settings', '']].map(([I, l, n], i) => { const Icon = I as typeof Eye; return (
              <span key={l as string} className={cn('flex items-center gap-1.5 border-b-2 pb-2.5', i === 0 ? 'border-primary text-(--palette-text)' : 'border-transparent text-(--palette-muted)')}><Icon className="size-3.5" />{l as string}{n && <span className="rounded-[2px] bg-[#e8e4da] px-1 text-[10px]">{n as string}</span>}</span>
            ) })}
          </nav>
        </div>

        <div className="grid grid-cols-[1fr_300px] gap-8 px-10 py-6">
          <main className="min-w-0 space-y-5">
            {/* branch, stats, code */}
            <div className="flex items-center gap-3">
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="outline" size="sm" className="rounded-[3px] bg-white font-mono"><GitBranch className="size-3.5" />{branch}<ChevronDown className="size-3.5 opacity-60" /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-60">
                  <DropdownMenuLabel>Switch branch</DropdownMenuLabel>
                  {data.checkout.branches.map((b) => <DropdownMenuItem key={b} onSelect={() => setBranch(b)} className="font-mono text-[12.5px]">{b === branch ? <Check className="size-3.5" /> : <span className="w-3.5" />}{b}{b === 'main' && <span className="ml-auto font-mono text-[10px] uppercase tracking-wider text-muted-foreground">default</span>}</DropdownMenuItem>)}
                </DropdownMenuContent>
              </DropdownMenu>
              <span className="flex items-center gap-1.5 text-[12.5px] text-(--palette-body)"><GitBranch className="size-3.5 text-(--palette-muted)" /><b>3</b> branches</span>
              <span className="flex items-center gap-1.5 text-[12.5px] text-(--palette-body)"><Tag className="size-3.5 text-(--palette-muted)" /><b>14</b> tags</span>
              <span className="ml-auto flex w-[220px] items-center gap-2 rounded-[3px] border border-(--palette-line) bg-white px-2.5 py-1.5 text-[12px] text-(--palette-muted)"><Search className="size-3.5" />Go to file</span>
              <DropdownMenu>
                <DropdownMenuTrigger asChild><Button size="sm" className="rounded-[3px]"><Code2 className="size-4" />Code<ChevronDown className="size-3.5 opacity-80" /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-[380px] rounded-[4px] p-0">
                  <div className="border-b p-3">
                    <div className="flex items-center justify-between"><Label className="text-(--palette-muted)">Clone</Label>
                      <div className="flex rounded-[3px] border p-0.5 font-mono text-[10.5px] uppercase tracking-wider">{(['https', 'ssh'] as const).map((p) => <button key={p} onClick={(e) => { e.preventDefault(); setProto(p) }} className={cn('rounded-[2px] px-2 py-0.5', proto === p ? 'bg-(--palette-text) text-white' : 'text-(--palette-muted)')}>{p}</button>)}</div>
                    </div>
                    <div className="mt-2 flex items-center gap-2 rounded-[3px] border bg-(--palette-background) px-2.5 py-1.5 font-mono text-[11.5px]"><span className="flex-1 truncate">{url}</span><Copy className="size-3.5 text-(--palette-muted)" /></div>
                  </div>
                  <div className="p-1">
                    <DropdownMenuItem onSelect={() => onOpen('operations/approve_refund.go')} className="gap-2.5 py-2"><SquareTerminal className="size-4 text-primary" />Open in editor</DropdownMenuItem>
                    {/* 4: export the published build, as a checkout */}
                    <DropdownMenuItem className="gap-2.5 py-2"><Download className="size-4" />Download ZIP</DropdownMenuItem>
                    <DropdownMenuSeparator />
                    {/* 4: download as JSON */}
                    <DropdownMenuItem onSelect={download} className="gap-2.5 py-1.5 text-[12px] text-muted-foreground"><FileJson className="size-3.5" />Download as JSON</DropdownMenuItem>
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* latest commit and the files */}
            <section className="overflow-hidden rounded-[4px] border border-(--palette-line) bg-white shadow-[0_1px_0_rgba(20,24,27,.04)]">
              <div className="flex items-center gap-2.5 border-b border-(--palette-line) bg-[#f3f0e9] px-4 py-2.5 text-[12.5px]">
                <Face who={commits[0].who} /><b className="font-semibold">{commits[0].who}</b>{commits[0].via && <span className="text-(--palette-muted)">as {commits[0].via}</span>}<span className="truncate">{commits[0].msg}</span>
                <span className="ml-auto font-mono text-[11px] text-(--palette-muted)">{commits[0].sha} · {commits[0].age}</span>
                <span className="flex items-center gap-1.5 font-mono text-[11px]"><History className="size-3.5" />214 commits</span>
              </div>
              {top.map((n) => (
                <button key={n} onClick={() => onOpen(isDir(n) ? checkoutFiles.find((f) => f.startsWith(n + '/'))! : n)} className="grid w-full grid-cols-[240px_1fr_110px] items-center gap-4 border-b border-[#ece8df] px-4 py-[7px] text-left text-[13px] last:border-0 hover:bg-[#faf8f4]">
                  <span className="flex items-center gap-2">{isDir(n) ? <Folder className="size-4 fill-primary/15 text-primary" /> : <span className="flex w-4 justify-center"><FileGlyph name={n} /></span>}<span className={cn(isDir(n) && 'font-medium')}>{n}</span></span>
                  <span className="truncate text-(--palette-muted)">{lastTouch[n]?.[0]}</span>
                  <span className="text-right font-mono text-[11px] text-(--palette-muted)">{lastTouch[n]?.[1]}</span>
                </button>
              ))}
            </section>

            {/* the README, rendered */}
            <section className="rounded-[4px] border border-(--palette-line) bg-white">
              <div className="flex items-center gap-2 border-b border-(--palette-line) px-4 py-2.5"><BookOpen className="size-4 text-(--palette-muted)" /><Label>README.md</Label></div>
              <Markdown src={src['README.md']} />
            </section>

            {/* history */}
            <section className="rounded-[4px] border border-(--palette-line) bg-white">
              <div className="flex items-center gap-2 border-b border-(--palette-line) px-4 py-2.5"><History className="size-4 text-(--palette-muted)" /><Label>Commits on main</Label></div>
              {/* the commits as git activity (ReUI timeline, its c-timeline-4 pattern) */}
              <Timeline className="px-4 py-3">
                {commits.map(({ who, via, msg, sha, age }, i) => (
                  <TimelineItem key={sha} step={i + 1} className="group-data-[orientation=vertical]/timeline:ms-9 group-data-[orientation=vertical]/timeline:not-last:pb-3">
                    <TimelineHeader>
                      <TimelineSeparator className="bg-(--palette-line) group-data-[orientation=vertical]/timeline:-left-9 group-data-[orientation=vertical]/timeline:h-[calc(100%-1.75rem)] group-data-[orientation=vertical]/timeline:translate-y-7" />
                      <TimelineIndicator className="flex size-[26px] items-center justify-center border-none bg-transparent group-data-[orientation=vertical]/timeline:-left-9"><Face who={who} size={26} /></TimelineIndicator>
                      <div className="flex items-center gap-3">
                        <div className="min-w-0 flex-1"><TimelineTitle className="truncate text-[13.5px] font-medium">{msg}</TimelineTitle><div className="text-[11.5px] text-(--palette-muted)"><b className="font-semibold text-(--palette-body)">{who}</b>{via && <> as {via}</>} committed {age}</div></div>
                        {msg.startsWith('Publish') && <span className="flex items-center gap-1 rounded-[3px] bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] text-primary"><Tag className="size-3" />{msg.slice(8)}</span>}
                        <span className="rounded-[3px] border border-(--palette-line) px-1.5 py-0.5 font-mono text-[11px]">{sha}</span>
                      </div>
                    </TimelineHeader>
                  </TimelineItem>
                ))}
              </Timeline>
            </section>
          </main>

          {/* about, languages, releases */}
          <aside className="space-y-6 text-[13px]">
            <div>
              <Label className="text-(--palette-muted)">About</Label>
              <p className="mt-2 leading-relaxed text-(--palette-body)">Customer refunds for {brand.name}: request, approve or decline, with a risk check and a Finance review.</p>
              <div className="mt-2 font-mono text-[12px] text-primary">refunds.{brand.domain}</div>
              <div className="mt-3 flex flex-wrap gap-1.5">{data.checkout.topics.map((t) => <span key={t} className="rounded-[3px] bg-(--palette-text)/[0.06] px-1.5 py-0.5 font-mono text-[10.5px]">{t}</span>)}</div>
              <div className="mt-3 space-y-1.5 text-[12.5px] text-(--palette-body)">{[[BookOpen, 'Readme'], [Star, '12 stars'], [Eye, '6 watching'], [GitFork, '1 fork']].map(([I, l]) => { const Icon = I as typeof Eye; return <div key={l as string} className="flex items-center gap-2"><Icon className="size-3.5 text-(--palette-muted)" />{l as string}</div> })}</div>
            </div>
            <div className="border-t border-(--palette-line) pt-5">
              <Label className="text-(--palette-muted)">Releases <span className="ml-1 rounded-[2px] bg-[#e8e4da] px-1">14</span></Label>
              <div className="mt-3 flex items-start gap-2.5"><Tag className="mt-0.5 size-4 text-primary" /><div><div className="flex items-center gap-2 font-semibold">v14<span className="rounded-[3px] border border-primary/40 px-1.5 font-mono text-[9.5px] uppercase tracking-wider text-primary">Latest</span></div><div className="text-[12px] text-(--palette-muted)">Published by {data.people.approver.name} · 2 days ago</div></div></div>
              <div className="mt-2 pl-[26px] font-mono text-[11px] text-(--palette-muted)">+ 13 releases</div>
            </div>
            <div className="border-t border-(--palette-line) pt-5">
              <Label className="text-(--palette-muted)">Contributors</Label>
              <div className="mt-3 flex gap-1.5">{['Builder', data.people.approver.name, data.people.analyst.name, data.people.agent.name].map((w) => <Face key={w} who={w} size={28} />)}</div>
            </div>
            <div className="border-t border-(--palette-line) pt-5">
              <Label className="text-(--palette-muted)">Languages</Label>
              <div className="mt-3 flex h-2 overflow-hidden rounded-[2px]">{langs().map(([l, p, c]) => <span key={l} style={{ width: `${p}%`, background: c }} />)}</div>
              <div className="mt-3 grid grid-cols-2 gap-y-1.5 text-[12px]">{langs().map(([l, p, c]) => <span key={l} className="flex items-center gap-1.5"><i className="size-2 rounded-[1px]" style={{ background: c }} /><b className="font-semibold">{l}</b><span className="font-mono text-[11px] text-(--palette-muted)">{p}%</span></span>)}</div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}
const langColors = ['var(--primary)', 'var(--palette-text)', 'var(--palette-muted)', 'var(--palette-line)']
const langs = () => data.checkout.langs.map(([l, p], i): [string, number, string] => [l, p, langColors[i]])

function inline(s: string) {
  return s.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((p, i) => p.startsWith('`') ? <code key={i} className="rounded-[2px] bg-(--palette-text)/[0.06] px-1 py-px font-mono text-[0.86em]">{p.slice(1, -1)}</code> : p.startsWith('**') ? <b key={i}>{p.slice(2, -2)}</b> : p)
}
function Markdown({ src }: { src: string }) {
  const out: ReactNode[] = []
  const lines = src.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]
    if (l.startsWith('```')) {
      const code: string[] = []
      while (!lines[++i]?.startsWith('```') && i < lines.length) code.push(lines[i])
      out.push(<pre key={i} className="rounded-[4px] bg-(--palette-text) px-4 py-3 font-mono text-[12.5px] leading-6 text-[#e8e4da]">{code.map((c) => <div key={c}><span className="select-none text-primary">$ </span>{c}</div>)}</pre>)
    } else if (l.startsWith('# ')) out.push(<h2 key={i} className="border-b border-[#ece8df] pb-2 text-[28px] font-extrabold tracking-tight">{l.slice(2)}</h2>)
    else if (l.startsWith('## ')) out.push(<h3 key={i} className="pt-2 text-[17px] font-bold tracking-tight">{l.slice(3)}</h3>)
    else if (l.startsWith('- ')) out.push(<li key={i} className="ml-5 list-disc text-(--palette-body) marker:text-primary">{inline(l.slice(2))}</li>)
    else if (l) out.push(<p key={i} className="leading-relaxed text-(--palette-body)">{inline(l)}</p>)
  }
  return <article className="space-y-3 px-8 py-6 text-[14px]">{out}</article>
}

// ---------- the code editor ----------
type Node = { name: string; path: string; kids?: Node[] }
function tree(paths: string[]): Node[] {
  const root: Node = { name: '', path: '', kids: [] }
  for (const p of paths) {
    let at = root
    p.split('/').forEach((part, i, all) => {
      const path = all.slice(0, i + 1).join('/')
      let n = at.kids!.find((k) => k.name === part)
      if (!n) at.kids!.push((n = { name: part, path, kids: i < all.length - 1 ? [] : undefined }))
      at = n
    })
  }
  const sort = (ns: Node[]): Node[] => ns.sort((a, b) => Number(!a.kids) - Number(!b.kids) || a.name.localeCompare(b.name)).map((n) => (n.kids && sort(n.kids), n))
  return sort(root.kids!)
}

function Terminal() {
  const lines = data.checkout.terminal
  const [n, setN] = useState(0)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (n >= lines.length) return
    const t = setTimeout(() => setN(n + 1), lines[n].k === 'cmd' ? 420 : 85)
    return () => clearTimeout(t)
  }, [n, lines])
  useEffect(() => { if (end.current) end.current.scrollTop = end.current.scrollHeight }, [n])
  return (
    <div ref={end} className="min-h-0 flex-1 overflow-auto px-4 py-2 font-mono text-[12px] leading-[19px]">
      <style>{`@keyframes ck-type { from { width: 0 } } @keyframes ck-blink { 50% { opacity: 0 } }`}</style>
      {lines.slice(0, n).map((l, i) => l.k === 'cmd' ? (
        <div key={i} className="flex whitespace-pre"><span className="text-[#86bccd]">~/refunds</span><span className="text-primary">&nbsp;$&nbsp;</span><span className="inline-block overflow-hidden text-[#f1ece0]" style={{ width: `${l.s.length}ch`, animation: `ck-type .35s steps(${l.s.length}) both` }}>{l.s}</span></div>
      ) : <div key={i} className={cn('whitespace-pre', { out: 'text-[#c9ccc8]', dim: 'text-[#6b7378]', ok: 'text-[#9fcf8f]' }[l.k])}>{l.s}</div>)}
      <div className="flex"><span className="text-[#86bccd]">~/refunds</span><span className="text-primary">&nbsp;$&nbsp;</span><span className="inline-block h-[15px] w-[7px] translate-y-[2px] bg-[#f1ece0]" style={{ animation: 'ck-blink 1s steps(1) infinite' }} /></div>
    </div>
  )
}

function CodeEditor({ file: initialFile, onBack, onClose }: { file: string; onBack: () => void; onClose?: () => void }) {
  const src = data.checkout.sources
  const nodes = useMemo(() => tree(data.checkout.files), [])
  const [tabs, setTabs] = useState(['README.md', initialFile])
  const [active, setActive] = useState(initialFile)
  const [openDirs, setOpenDirs] = useState(new Set(['operations', 'web', 'web/src', 'web/src/pages', 'db']))
  const [cur, setCur] = useState<Record<string, number>>({})
  const lang = langOf(active)
  const lines = src[active].split('\n')
  const line = cur[active] ?? Math.min(lines.length, 12)
  const openFile = (f: string) => { setTabs((t) => (t.includes(f) ? t : [...t, f])); setActive(f) }
  const closeTab = (f: string) => { const t = tabs.filter((x) => x !== f); setTabs(t); if (active === f && t.length) setActive(t[t.length - 1]) }
  const toggle = (p: string) => setOpenDirs((s) => { const n = new Set(s); if (n.has(p)) n.delete(p); else n.add(p); return n })

  const renderNodes = (ns: Node[], depth: number): ReactNode => ns.map((n) => n.kids ? (
    <div key={n.path}>
      <button onClick={() => toggle(n.path)} className="flex w-full items-center gap-1 py-[3px] pr-2 text-left text-[13px] text-[#c9ccc8] hover:bg-white/[0.04]" style={{ paddingLeft: 8 + depth * 12 }}>
        {openDirs.has(n.path) ? <ChevronDown className="size-3.5 shrink-0 text-(--palette-muted)" /> : <ChevronRight className="size-3.5 shrink-0 text-(--palette-muted)" />}
        {openDirs.has(n.path) ? <FolderOpen className="size-3.5 shrink-0 text-primary/80" /> : <Folder className="size-3.5 shrink-0 text-primary/80" />}<span className="ml-1">{n.name}</span>
      </button>
      {openDirs.has(n.path) && renderNodes(n.kids, depth + 1)}
    </div>
  ) : (
    <button key={n.path} onClick={() => openFile(n.path)} className={cn('relative flex w-full items-center gap-1 py-[3px] pr-2 text-left text-[13px]', n.path === active ? 'bg-primary/[0.14] text-(--palette-background)' : 'text-[#b8bcb8] hover:bg-white/[0.04]')} style={{ paddingLeft: 8 + depth * 12 + 6 }}>
      {n.path === active && <span className="absolute inset-y-0 left-0 w-[2px] bg-primary" />}
      <FileGlyph name={n.name} /><span className="truncate">{n.name}</span>
      {n.path === 'operations/approve_refund.go' && <span aria-hidden className="ml-auto font-mono text-[10px] text-[#e3b778]">M</span>}
    </button>
  ))

  return (
    <div className="flex h-full flex-col bg-(--palette-text) text-[#c9ccc8]">
      {/* title bar */}
      <div className="flex h-9 shrink-0 items-center gap-3 border-b border-black/40 bg-[#0e1113] px-3 text-[12px]">
        <button onClick={onBack} className="flex items-center gap-1.5 rounded-[3px] px-2 py-1 font-mono text-[11px] text-[#9aa0a4] hover:bg-white/5 hover:text-white"><ArrowLeft className="size-3.5" />Repository</button>
        <div className="mx-auto flex w-[460px] items-center justify-center gap-2 rounded-[3px] border border-white/10 bg-white/[0.04] py-1 text-[11.5px] text-[#9aa0a4]"><Search className="size-3.5" />refunds <span className="text-[#5d666c]">— {host()}/{org()}/refunds</span></div>
        <span className="w-[110px] text-right">{onClose && <button aria-label="Close" onClick={onClose} className="rounded-[3px] p-1 text-[#9aa0a4] hover:bg-white/10 hover:text-white"><X className="size-4" /></button>}</span>
      </div>

      <div className="flex min-h-0 flex-1">
        {/* activity bar */}
        <div className="flex w-12 shrink-0 flex-col items-center gap-1 border-r border-black/40 bg-[#0e1113] py-2">
          {[Files, Search, GitBranch, Play, Puzzle].map((I, i) => <span key={i} className={cn('relative flex size-12 items-center justify-center', i === 0 ? 'text-(--palette-background)' : 'text-[#5d666c]')}>{i === 0 && <span className="absolute inset-y-2 left-0 w-[2px] bg-primary" />}<I className="size-[22px]" strokeWidth={1.5} />{i === 2 && <span className="absolute right-2.5 top-2.5 flex size-4 items-center justify-center rounded-full bg-primary font-mono text-[9px] font-bold text-white">1</span>}</span>)}
          <span className="mt-auto flex size-12 items-center justify-center text-[#5d666c]"><Settings className="size-[22px]" strokeWidth={1.5} /></span>
        </div>

        {/* explorer */}
        <aside className="flex w-[264px] shrink-0 flex-col border-r border-black/40 bg-[#111416]">
          <Label className="px-5 py-3 text-[#9aa0a4]">Explorer</Label>
          <div className="flex items-center gap-1 px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#e8e4da]"><ChevronDown className="size-3.5" />refunds</div>
          <div className="min-h-0 flex-1 overflow-auto pb-3">{renderNodes(nodes, 0)}</div>
          <div className="border-t border-black/40 px-3 py-2"><Label className="flex items-center gap-1 text-(--palette-muted)"><ChevronRight className="size-3" />Outline</Label></div>
          <div className="border-t border-black/40 px-3 py-2"><Label className="flex items-center gap-1 text-(--palette-muted)"><ChevronRight className="size-3" />Timeline</Label></div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* tabs */}
          <div className="flex h-9 shrink-0 bg-[#0e1113]">
            {tabs.map((t) => (
              <div key={t} onClick={() => setActive(t)} className={cn('group relative flex cursor-pointer items-center gap-1 border-r border-black/40 pl-2 pr-1.5 text-[12.5px]', t === active ? 'bg-(--palette-text) text-[#f1ece0]' : 'text-[#7d858a] hover:text-[#c9ccc8]')}>
                {t === active && <span className="absolute inset-x-0 top-0 h-[2px] bg-primary" />}
                <FileGlyph name={t} />{t.split('/').pop()}
                <button aria-label={`Close ${t}`} onClick={(e) => { e.stopPropagation(); closeTab(t) }} className={cn('ml-1 rounded-[2px] p-0.5 hover:bg-white/10', t !== active && 'opacity-0 group-hover:opacity-100')}><X className="size-3" /></button>
              </div>
            ))}
          </div>
          {/* breadcrumb */}
          <div className="flex h-6 shrink-0 items-center gap-1 px-4 text-[11.5px] text-[#7d858a]">
            {['refunds', ...active.split('/')].map((p, i, all) => <span key={i} className="flex items-center gap-1">{i > 0 && <ChevronRight className="size-3" />}<span className={cn(i === all.length - 1 && 'text-[#c9ccc8]')}>{p}</span></span>)}
          </div>

          {/* code */}
          <div className="flex min-h-0 flex-1">
            <div key={active} className="min-h-0 flex-1 overflow-auto py-1 font-mono text-[13px] leading-[21px] animate-in fade-in duration-200">
              {lines.map((l, i) => (
                <div key={i} onClick={() => setCur((c) => ({ ...c, [active]: i + 1 }))} className={cn('flex', i + 1 === line && 'bg-white/[0.045] shadow-[inset_0_1px_0_rgba(255,255,255,.03),inset_0_-1px_0_rgba(255,255,255,.03)]')}>
                  <span className={cn('w-14 shrink-0 select-none pr-5 text-right tabular-nums', i + 1 === line ? 'text-[#e8e4da]' : 'text-[#454d52]')}>{i + 1}</span>
                  <span className="whitespace-pre pr-8 text-[#c9ccc8]" style={{ tabSize: 4 }}>{tokenize(l, lang).map(([c, s], j) => <span key={j} className={c}>{s}</span>)}{i + 1 === line && <span className="ml-px inline-block h-[17px] w-[2px] translate-y-[3px] bg-primary" style={{ animation: 'ck-blink 1.1s steps(1) infinite' }} />}</span>
                </div>
              ))}
            </div>
            {/* minimap */}
            <div className="relative w-[84px] shrink-0 border-l border-black/30 px-2 py-2">
              <div className="absolute inset-x-0 top-1 h-[120px] bg-white/[0.05]" />
              {lines.map((l, i) => <div key={i} className="mb-px h-[2px] rounded-[1px]" style={{ width: Math.min(64, l.replace(/\t/g, '    ').trimEnd().length * 1.2), marginLeft: (l.length - l.trimStart().length) * 3, background: /^\s*(\/\/|--|#)/.test(l) ? '#3c4448' : i + 1 === line ? 'var(--primary)' : '#4a5257' }} />)}
            </div>
          </div>

          {/* terminal */}
          <section className="flex h-[262px] shrink-0 flex-col border-t border-black/50 bg-[#101315]">
            <div className="flex h-8 shrink-0 items-center gap-5 px-4">
              {['Problems', 'Output', 'Debug console', 'Terminal', 'Ports'].map((t) => <Label key={t} className={cn('flex h-full items-center border-b', t === 'Terminal' ? 'border-primary text-[#f1ece0]' : 'border-transparent text-[#5d666c]')}>{t}</Label>)}
              <span className="ml-auto flex items-center gap-1.5 font-mono text-[11px] text-[#7d858a]"><SquareTerminal className="size-3.5" />zsh</span>
            </div>
            <Terminal />
          </section>
        </div>
      </div>

      {/* status bar */}
      <footer className="flex h-6 shrink-0 items-center gap-4 bg-primary px-3 font-mono text-[11px] text-white">
        <span className="flex items-center gap-1"><GitBranch className="size-3.5" />main</span>
        <span className="flex items-center gap-1"><RefreshCw className="size-3" />0↓ 1↑</span>
        <span className="flex items-center gap-1"><Package className="size-3" />{host()}/{org()}/refunds</span>
        <span className="ml-auto">Ln {line}, Col {(lines[line - 1]?.length ?? 0) + 1}</span>
        <span>{lang === 'go' ? 'Tab Size: 4' : 'Spaces: 2'}</span>
        <span>UTF-8</span><span>LF</span>
        <span>{langName[lang]}</span>
        <span>Go 1.23</span>
        <Bell className="size-3.5" />
      </footer>
    </div>
  )
}
