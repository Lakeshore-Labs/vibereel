// Stand-in: the checkout in a developer's hands (beat "For developers"), playing on its own: clone the
// repository, build it with Go, run it locally; then Claude Code, connected to the running app over MCP,
// adds the operation refundReason, the build passes, and the Refunds page shows the change.
// Terminal styling is generic, not any product's UI.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, Circle, GitBranch, Globe, Lock, Plug, RotateCw, Sparkles, SquareTerminal } from 'lucide-react'
import { brand } from '@/brand'
import { cn } from '@/lib/utils'
import { Marker, MarkerContent, MarkerIcon } from '@/components/ui/marker'
import { devterm, type DevLine } from '../../../data/library'
import { langOf, tokenize } from './checkout'

const T = { claude: 5.8, editYaml: 9.3, writeGo: 9.9, built: 11.0, reason: 12.2 }

// Seconds since mount, ticking.
function useClock() {
  const [t, setT] = useState(0)
  useEffect(() => { const start = performance.now(); const i = setInterval(() => setT((performance.now() - start) / 1000), 40); return () => clearInterval(i) }, [])
  return t
}
// How much of `s` is typed by `t`, from `at`, at `cps` characters a second.
const typed = (s: string, at: number, t: number, cps = 60) => s.slice(0, Math.max(0, Math.floor((t - at) * cps)))

function Window({ title, icon, children, className, right }: { title: ReactNode; icon?: ReactNode; children: ReactNode; className?: string; right?: ReactNode }) {
  return (
    <div className={cn('flex min-h-0 flex-col overflow-hidden rounded-[6px] bg-(--palette-text) shadow-[0_30px_80px_-30px_rgba(20,24,27,.55)] ring-1 ring-black/40', className)}>
      <div className="flex h-9 shrink-0 items-center gap-3 border-b border-white/[0.07] bg-[#0e1113] px-3">
        <span className="flex gap-1.5">{['#3a4045', '#3a4045', '#3a4045'].map((c, i) => <i key={i} className="size-2.5 rounded-full" style={{ background: c }} />)}</span>
        <span className="flex items-center gap-2 font-mono text-[11.5px] text-[#9aa0a4]">{icon}{title}</span>
        <span className="ml-auto">{right}</span>
      </div>
      {children}
    </div>
  )
}

function Line({ l, t }: { l: DevLine; t: number }) {
  if (l.k === 'cmd') {
    const s = typed(l.s, l.at, t), done = s.length === l.s.length
    return <div className="whitespace-pre"><span className="text-[#86bccd]">{l.s.startsWith('git clone') || l.s.startsWith('cd ') ? '~' : '~/refunds'}</span><span className="text-primary"> $ </span><span className="text-[#f1ece0]">{s}</span>{!done && <Caret />}</div>
  }
  if (l.k === 'you') {
    const s = typed(l.s, l.at, t, 42), done = s.length === l.s.length
    return <div className="my-1.5 flex gap-2 rounded-[3px] border border-white/10 bg-white/[0.04] px-3 py-2"><span className="text-primary">›</span><span className="text-[#f1ece0]">{s}{!done && <Caret />}</span></div>
  }
  if (l.k === 'tool') {
    const done = t > l.at + 0.45
    return (
      // a tool call, as a marker in the run log (ReUI marker)
      <Marker className="font-mono text-[13.5px] animate-in fade-in duration-200">
        <MarkerIcon className="flex items-center justify-center">{done ? <Check className="size-3.5 text-[#9fcf8f]" /> : <Circle className="size-3 animate-pulse text-primary" />}</MarkerIcon>
        <MarkerContent className="text-[#e8e4da]">{l.s}</MarkerContent>
        {done && <span className={cn('ml-auto', l.d?.startsWith('+') || l.d?.startsWith('✓') ? 'text-[#9fcf8f]' : 'text-[#9aa0a4]')}>{l.d}</span>}
      </Marker>
    )
  }
  if (l.k === 'say') return <div className="mt-2 flex gap-2 text-[#f1ece0] animate-in fade-in duration-300"><Sparkles className="mt-0.5 size-3.5 shrink-0 text-primary" />{typed(l.s, l.at, t, 90)}</div>
  return <div className={cn('whitespace-pre animate-in fade-in duration-150', { out: 'text-[#c9ccc8]', dim: 'text-[#6b7378]', ok: 'text-[#9fcf8f]' }[l.k])}>{l.s}</div>
}
const Caret = () => <span className="ml-px inline-block h-[14px] w-[7px] translate-y-[2px] animate-pulse bg-[#f1ece0]" />

function Pane({ pane, t, className }: { pane: 'shell' | 'claude'; t: number; className?: string }) {
  const lines = devterm.lines.filter((l) => l.pane === pane && t >= l.at)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => { end.current?.scrollTo({ top: end.current.scrollHeight }) }, [lines.length, t])
  return <div ref={end} className={cn('min-h-0 overflow-hidden px-5 py-3 font-mono text-[13.5px] leading-[23px]', className)}>{lines.map((l, i) => <Line key={i} l={l} t={t} />)}</div>
}

export function DevTerm() {
  const t = useClock()
  const claude = t >= T.claude
  const serving = t >= 4.7
  const built = t >= T.built
  const editor = t >= T.editYaml
  const goFile = t >= T.writeGo
  const reason = t >= T.reason
  const code = devterm.code.split('\n')
  const shownLines = goFile ? Math.min(code.length, Math.floor((t - T.writeGo) * 22) + 1) : 0
  // The checkout's openapi.yaml as it is, before Claude Code adds to it.
  const base = ['openapi: 3.1.0', 'info:', '  title: Refunds', '  version: "14"', 'paths:', '  /refunds:', '    get:', '      operationId: listRefunds', '      x-kind: Refund', '    post:', '      operationId: requestRefund', '      x-kind: Refund', '  /refunds/{id}/approve:', '    post:', '      operationId: approveRefund', '      x-implementation: go']
  const yaml = ['  /refunds/{id}/reason:', '    get:', '      operationId: refundReason', '      x-kind: Refund', '      summary: Why a refund was requested', '      x-implementation: go']
  return (
    <div className="relative h-full overflow-hidden bg-(--palette-background) text-(--palette-text)" style={{ backgroundImage: brand.wallpaper }}>
      <div className="absolute inset-10 grid grid-cols-[1.12fr_1fr] gap-6">
        {/* the terminal: the shell, then Claude Code beside the running server */}
        <Window title={t >= 3.5 ? '~/refunds — zsh' : '~ — zsh'} icon={<SquareTerminal className="size-3.5" />} right={<span className="font-mono text-[11px] text-[#5d666c]">{claude ? '2 panes' : '1 pane'}</span>}>
          <div className="flex min-h-0 flex-1 flex-col">
            <Pane pane="shell" t={t} className={cn('transition-[flex-basis] duration-700', claude ? 'basis-[40%]' : 'basis-full')} />
            {claude && (
              <div className="flex min-h-0 flex-1 flex-col border-t border-white/10 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex h-8 shrink-0 items-center gap-2 bg-white/[0.03] px-5 font-mono text-[11px] text-[#9aa0a4]">
                  <Sparkles className="size-3.5 text-primary" />claude
                  {t > 6.5 && <span className="ml-auto flex items-center gap-1.5 text-[#9fcf8f] animate-in fade-in"><Plug className="size-3" />refunds · MCP · localhost:8080/mcp</span>}
                </div>
                <Pane pane="claude" t={t} className="flex-1" />
              </div>
            )}
          </div>
        </Window>

        <div className="grid min-h-0 grid-rows-[1.15fr_1fr] gap-6">
          {/* the editor, following what Claude Code writes */}
          <Window title={goFile ? devterm.file : 'api/openapi.yaml'} icon={<GitBranch className="size-3.5" />} right={editor && <span className="font-mono text-[11px] text-[#9fcf8f] animate-in fade-in">{goFile ? '+22' : '+16'}</span>} >
            <div className="min-h-0 flex-1 overflow-hidden py-2 font-mono text-[13px] leading-[21px]">
              {!goFile && base.map((l, i) => (
                <div key={`b${i}`} className="flex"><span className="w-12 shrink-0 pr-4 text-right text-[#454d52]">{i + 1}</span><span className="whitespace-pre text-[#c9ccc8]">{tokenize(l, langOf('x.yaml')).map(([c, s], j) => <span key={j} className={c}>{s}</span>)}</span></div>
              ))}
              {!editor ? null
                : !goFile ? yaml.map((l, i) => (
                  <div key={i} className="flex bg-[#9fcf8f]/[0.07] animate-in fade-in slide-in-from-left-1" style={{ animationDelay: `${i * 60}ms`, animationFillMode: 'both' }}><span className="w-12 shrink-0 pr-4 text-right text-[#9fcf8f]">+</span><span className="whitespace-pre text-[#c9ccc8]">{tokenize(l, langOf('x.yaml')).map(([c, s], j) => <span key={j} className={c}>{s}</span>)}</span></div>
                )) : code.slice(0, shownLines).map((l, i) => (
                  <div key={i} className="flex"><span className="w-12 shrink-0 pr-4 text-right text-[#454d52]">{i + 1}</span><span className="whitespace-pre text-[#c9ccc8]" style={{ tabSize: 4 }}>{tokenize(l, langOf(devterm.file)).map(([c, s], j) => <span key={j} className={c}>{s}</span>)}</span></div>
                ))}
            </div>
            {built && <div className="flex items-center gap-2 border-t border-white/[0.07] px-4 py-2 font-mono text-[11.5px] text-[#9fcf8f] animate-in fade-in"><Check className="size-3.5" />go build ./... · 0 errors · 1.9s</div>}
          </Window>

          {/* the app, running locally */}
          <div className={cn('flex min-h-0 flex-col overflow-hidden rounded-[6px] bg-white shadow-[0_30px_80px_-30px_rgba(20,24,27,.45)] ring-1 ring-(--palette-line) transition-all duration-700', serving ? 'opacity-100' : 'translate-y-3 opacity-0')}>
            <div className="flex h-9 shrink-0 items-center gap-3 border-b border-(--palette-line) bg-(--palette-background) px-3">
              <RotateCw className={cn('size-3.5 text-(--palette-muted)', built && !reason && 'animate-spin')} />
              <span className="flex flex-1 items-center gap-1.5 rounded-[3px] bg-white px-2.5 py-0.5 font-mono text-[11.5px] text-(--palette-body) ring-1 ring-(--palette-line)"><Lock className="size-3 text-(--palette-muted)" />localhost:8080/refunds</span>
              <Globe className="size-3.5 text-(--palette-muted)" />
            </div>
            <div className="min-h-0 flex-1 overflow-hidden px-5 py-4">
              <div className="flex items-center"><span className="text-[20px] font-extrabold tracking-tight">Refunds</span><span className="ml-2 rounded-[2px] bg-(--palette-background) px-1.5 font-mono text-[10px] uppercase tracking-wider text-(--palette-muted)">local · v14{built ? '+1' : ''}</span><span className="ml-auto rounded-[3px] bg-primary px-2.5 py-1 text-[12px] font-semibold text-white">Request refund</span></div>
              <table className="mt-3 w-full text-[13px]">
                <thead><tr className="border-b border-(--palette-line) text-left font-mono text-[10.5px] uppercase tracking-wider text-(--palette-muted)"><th className="py-2 font-medium">Refund</th><th className="font-medium">Customer</th><th className="text-right font-medium">Amount</th>{reason && <th className="bg-primary/10 pl-3 font-medium text-primary animate-in fade-in">Reason · new</th>}<th className="pl-3 font-medium">Status</th></tr></thead>
                <tbody>
                  {devterm.rows.map(([id, who, amt, why, st], i) => (
                    <tr key={id} className="border-b border-(--palette-line) last:border-0">
                      <td className="py-2 font-mono text-[12px]">{id}</td><td>{who}</td><td className="text-right tabular-nums">{amt}</td>
                      {reason && <td className="bg-primary/[0.06] pl-3 animate-in fade-in">{why}</td>}
                      <td className="pl-3"><span className={cn('rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] uppercase', st === 'approved' ? 'bg-emerald-50 text-emerald-700' : st === 'declined' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700')}>{st}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
