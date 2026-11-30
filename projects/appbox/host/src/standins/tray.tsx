// Stand-in: the assistant tray, every line of capabilities.md's Assistant tray section (numbered here):
// 1 the Sparkles button and the sheet; 2 your chats, New chat; 3 ask and watch the turn stream;
// 4 a question answered through a form, Cancel declines, a refused answer; 5 the chat survives a reload;
// 6 edit or regenerate a turn (ask.follows), the chat's status; 7 assistant, response style, edit an earlier message, full screen.
// ?chat=acme opens the refund approval chat.
import { useEffect, useRef, useState } from 'react'
import { Avatar, AvatarFallback, Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, Input } from '@appbox/platform-web'
import { ArrowUp, Blocks, Bot, Check, ChevronDown, CircleSlash, Cpu, Database, FileCode2, GitBranch, Hammer, Maximize2, MessageSquarePlus, Minimize2, Pencil, RefreshCw, RotateCcw, Search, ShieldCheck, Sparkles, Workflow, X } from 'lucide-react'
import { brand, data } from '@/brand'
import { cn } from '@/lib/utils'
import { Spinner } from '@/components/ui/spinner'
import { initials } from './assistants'
import ThinkingState from '@/beautifui/primitives/ThinkingState'
import TaskRows, { type TaskRow } from '@/beautifui/primitives/TaskRows'
import ToolChips, { type ToolStep } from '@/beautifui/primitives/ToolChips'
import ApprovalCard from '@/beautifui/primitives/ApprovalCard'
import { StreamText } from '@/beautifui/atoms/StreamText'
import { Shimmer } from '@/beautifui/atoms/Shimmer'
import { EntityChip } from '@/beautifui/atoms/EntityChip'
import { ValuePill } from '@/beautifui/atoms/ValuePill'
import PromptBar from '@/beautifui/primitives/PromptBar'
import ContextCards from '@/beautifui/primitives/ContextCards'
import { Alert, AlertDescription, AlertTitle } from '@/components/reui/alert'
import { toast } from 'sonner'

type ChatId = 'setup' | 'acme' | 'globex' | 'digest' | 'new'
type Status = 'Running' | 'Waiting on you' | 'Done' | 'Declined'

const assistantOf = (id: string) => data.assistants.list.find((x) => x.id === id)!
// The prompt bar's lists: the organization's models, its apps and connections to @, a few commands.
const models = [...new Set(data.assistants.list.map((a) => a.model))].map((m) => ({ key: m, name: m, tag: m.includes('Opus') ? 'Deepest' : m.includes('Haiku') ? 'Fastest' : 'Balanced' }))
const sources = [
  { key: 'attach', name: 'Add photos & files', desc: 'Upload from your computer', glyph: 'clip', attach: true },
  { key: 'refunds', name: data.own.app, desc: `${data.own.card.count} ${data.own.card.label}`, glyph: 'layers' },
  { key: 'stripe', name: 'Stripe', desc: 'Payments, refunds, Radar', glyph: 'chart' },
  { key: 'linear', name: 'Linear', desc: 'Issues and projects', glyph: 'layers' },
  { key: 'slack', name: 'Slack', desc: 'Read and post in channels', brand: 'slack' },
]
const commands = [
  { key: 'approve', name: '/approve', desc: 'Approve what waits on you' },
  { key: 'refund', name: '/refund', desc: 'Request a refund' },
  { key: 'summarize', name: '/summarize', desc: 'Digest the chat so far' },
]
const tiny = 'text-[11px] font-medium uppercase tracking-wider text-muted-foreground'
const keyframes = `@keyframes tr-rise{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}.tr-rise{animation:tr-rise .45s cubic-bezier(.2,.7,.2,1) both}
@keyframes tr-shimmer{from{background-position:-200% 0}to{background-position:200% 0}}.tr-shimmer{background:linear-gradient(90deg,transparent,color-mix(in oklab,var(--primary) 18%,transparent),transparent);background-size:200% 100%;animation:tr-shimmer 1.6s linear infinite}
@keyframes tr-caret{50%{opacity:0}}.tr-caret{animation:tr-caret 1s step-end infinite}`

const Tile = ({ id, size = 'size-8' }: { id: string; size?: string }) => {
  const a = assistantOf(id)
  return <span className={cn('flex shrink-0 items-center justify-center rounded-lg text-white shadow-sm', size)} style={{ background: 'var(--palette-text)' }}><Bot className="size-1/2" /></span>
}
const Me = ({ className }: { className?: string }) => <Avatar className={cn('size-8', className)}><AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">{initials(data.people.approver.name)}</AvatarFallback></Avatar>

// Reveals n items one after another, as a turn streams; starts when go turns true.
function useStream(count: number, go = true, ms = 420) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!go || n >= count) return
    const t = setTimeout(() => setN(n + 1), n === 0 ? 250 : ms)
    return () => clearTimeout(t)
  }, [n, go, count, ms])
  return n
}
const useAfter = (ms: number) => { const [on, setOn] = useState(false); useEffect(() => { const t = setTimeout(() => setOn(true), ms); return () => clearTimeout(t) }, [ms]); return on }

export function Tray() {
  const { chats } = data.tray
  const assistants = data.assistants.list
  const q = new URLSearchParams(location.search).get('chat') as ChatId | null
  const saved = localStorage.getItem('tray.chat') as ChatId | null
  const [chat, setChat] = useState<ChatId>(q ?? saved ?? 'setup')
  const [restored] = useState(!q && !!saved) // 5: reopened after a reload
  const [full, setFull] = useState(true) // 7: full screen, or 1: the sheet over the windows
  const [style, setStyle] = useState<'Concise' | 'Detailed'>('Concise')
  const [status, setStatus] = useState<Record<string, Status>>({ setup: 'Running', acme: 'Running', globex: 'Done', digest: 'Done', new: 'Done' })
  const [who, setWho] = useState(chats.find((c) => c.id === chat)?.who ?? 'builder')
  useEffect(() => { localStorage.setItem('tray.chat', chat) }, [chat])
  const pick = (id: ChatId) => { setChat(id); setWho(chats.find((c) => c.id === id)?.who ?? who) }
  const setS = (s: Status) => setStatus((x) => ({ ...x, [chat]: s }))

  const conversation = (
    <Conversation key={chat} chat={chat} who={who} style={style} setStyle={setStyle} status={status[chat]} setStatus={setS} narrow={!full}
      head={
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" aria-label={full ? 'Show as sheet' : 'Full screen'} onClick={() => setFull((f) => !f)}>{full ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}</Button>
          {!full && <Button variant="ghost" size="icon" aria-label="Close" onClick={() => setFull(true)}><X className="size-4" /></Button>}
        </div>
      } />
  )

  return (
    <div className="relative flex h-full bg-background text-foreground">
      <style>{keyframes}</style>
      {full ? (
        <>
          {/* 2: your chats; pick one; New chat */}
          <aside className="flex w-72 shrink-0 flex-col border-r bg-muted/30">
            <div className="px-4 pt-5">
              <div className="flex items-center gap-3 px-1 pb-4">
                <button aria-label="Show as sheet" onClick={() => setFull(false)} className="flex size-10 items-center justify-center rounded-xl text-white shadow-lg shadow-primary/25 transition-transform hover:scale-105" style={{ background: brand.mark }}><Sparkles className="size-5" /></button>
                <div><div className="font-semibold tracking-tight">Assistant</div><div className="text-xs text-muted-foreground">{assistants.length} assistants in {brand.name}</div></div>
              </div>
              <AssistantPicker who={who} setWho={setWho} />
              <Button className="mt-3 w-full justify-start" variant="outline" onClick={() => { setChat('new') }}><MessageSquarePlus className="size-4" /> New chat<kbd className="ml-auto text-[10px] text-muted-foreground">⌘N</kbd></Button>
            </div>
            <div className="min-h-0 flex-1 overflow-auto px-3 py-4">
              {(['Today', 'Yesterday'] as const).map((g) => (
                <div key={g} className="mb-4">
                  <div className={cn(tiny, 'px-2 pb-1.5')}>{g}</div>
                  {chats.filter((c) => c.group === g).map((c) => (
                    <button key={c.id} onClick={() => pick(c.id)} className={cn('flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors', chat === c.id ? 'bg-background shadow-sm ring-1 ring-border' : 'hover:bg-background/60')}>
                      <Tile id={c.who} size="size-7" />
                      <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium">{c.title}</div><div className="truncate text-xs text-muted-foreground">{assistantOf(c.who).name} · {c.when}</div></div>
                      <StatusDot s={status[c.id]} />
                    </button>
                  ))}
                </div>
              ))}
            </div>
            {/* 5: the chat stays open across a reload */}
            {restored && <div className="m-3 flex items-center gap-2 rounded-lg border bg-background px-3 py-2 text-xs text-muted-foreground animate-in fade-in slide-in-from-bottom-2"><RotateCcw className="size-3.5 text-primary" />Reopened where you left off</div>}
          </aside>
          <main className="min-w-0 flex-1">{conversation}</main>
          <Record chat={chat} who={who} status={status[chat]} />
        </>
      ) : (
        // 1: the sheet over the windows, opened by the Sparkles button, shown because assistants exist
        <div className="relative flex-1 overflow-hidden" style={{ background: brand.wallpaper }}>
          <div className="absolute left-10 top-10 h-[60%] w-[46%] rounded-2xl border border-white/10 bg-white/10 backdrop-blur-sm" />
          <div className="absolute left-[30%] top-[28%] h-[55%] w-[34%] rounded-2xl border border-white/10 bg-white/15 backdrop-blur-sm" />
          <div className="absolute inset-y-3 right-3 w-[480px] overflow-hidden rounded-2xl border bg-background shadow-2xl animate-in slide-in-from-right-8 fade-in duration-300">{conversation}</div>
        </div>
      )}
      {!full && <button aria-label="Assistant" onClick={() => setFull((f) => !f)} title={`Shown because ${assistants.length} assistants exist`}
        className="absolute bottom-5 left-5 z-10 flex size-12 items-center justify-center rounded-full text-white shadow-xl shadow-primary/30 ring-4 ring-background transition-transform hover:scale-105" style={{ background: brand.mark }}><Sparkles className="size-5" /></button>}
    </div>
  )
}

// 7: choose the assistant
function AssistantPicker({ who, setWho }: { who: string; setWho: (s: string) => void }) {
  const a = assistantOf(who)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex w-full items-center gap-3 rounded-xl border bg-background px-3 py-2.5 text-left shadow-sm transition-shadow hover:shadow-md">
          <Tile id={who} /><div className="min-w-0 flex-1"><div className="text-sm font-medium">{a.name}</div><div className="truncate text-xs text-muted-foreground">{a.model}</div></div><ChevronDown className="size-4 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64" align="start">
        <DropdownMenuLabel>Chat with</DropdownMenuLabel>
        {data.assistants.list.map((x) => <DropdownMenuItem key={x.id} onSelect={() => setWho(x.id)}><Tile id={x.id} size="size-6" /><span className="flex-1">{x.name}</span>{x.id === who && <Check className="size-4" />}</DropdownMenuItem>)}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

const StatusDot = ({ s }: { s: Status }) => s === 'Running' ? <Spinner className="size-3.5 text-primary" /> : <span className={cn('size-2 rounded-full', s === 'Waiting on you' ? 'animate-pulse bg-amber-500' : s === 'Declined' ? 'bg-muted-foreground/40' : 'bg-emerald-500')} />
// 6: the chat's status
const StatusPill = ({ s }: { s: Status }) => (
  <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium', s === 'Running' ? 'bg-primary/10 text-primary' : s === 'Waiting on you' ? 'bg-amber-500/10 text-amber-700' : s === 'Declined' ? 'bg-muted text-muted-foreground' : 'bg-emerald-500/10 text-emerald-700')}>
    <StatusDot s={s} />{s}
  </span>
)

function Conversation({ chat, who, style, setStyle, status, setStatus, narrow, head }: {
  chat: ChatId; who: string; style: string; setStyle: (s: 'Concise' | 'Detailed') => void; status: Status; setStatus: (s: Status) => void; narrow: boolean; head: React.ReactNode
}) {
  const c = data.tray.chats.find((x) => x.id === chat)
  const title = c?.title ?? 'New chat'
  const name = assistantOf(who).name
  const end = useRef<HTMLDivElement>(null)
  const [extra, setExtra] = useState<string[]>([])
  useEffect(() => { const t = setInterval(() => end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }), 400); return () => clearInterval(t) }, [])

  return (
    <div className="flex h-full flex-col">
      <header className={cn('flex items-center gap-3 border-b py-3.5', narrow ? 'px-4' : 'px-8')}>
        <Tile id={who} />
        <div className="min-w-0 flex-1"><div className="truncate font-semibold tracking-tight">{title}</div><div className="text-xs text-muted-foreground">{name} · acting as {data.people.approver.name}</div></div>
        <StatusPill s={status} />
        {/* 7: response style */}
        {!narrow && <div className="flex rounded-lg bg-muted p-0.5 text-xs">{(['Concise', 'Detailed'] as const).map((s) => <button key={s} onClick={() => setStyle(s)} className={cn('rounded-md px-2.5 py-1 font-medium transition-all', style === s ? 'bg-background shadow-sm' : 'text-muted-foreground')}>{s}</button>)}</div>}
        {head}
      </header>
      <div className="min-h-0 flex-1 overflow-auto">
        <div className={cn('mx-auto space-y-6 py-8', narrow ? 'px-4' : 'max-w-3xl px-8')}>
          {chat === 'setup' && <SetupTurn setStatus={setStatus} />}
          {chat === 'acme' && <AcmeTurn setStatus={setStatus} />}
          {c?.ask && <Asked text={c.ask} />}
          {c?.reply && <Said text={c.reply} />}
          {chat === 'new' && extra.length === 0 && (
            <div className="flex flex-col items-center py-16 text-center tr-rise">
              <div className="flex size-14 items-center justify-center rounded-2xl text-white shadow-lg" style={{ background: brand.mark }}><Sparkles className="size-6" /></div>
              <h2 className="mt-4 text-xl font-semibold tracking-tight">What should {name} do?</h2>
              <div className="mt-5 flex flex-wrap justify-center gap-2">{data.tray.suggestions.map((s) => <button key={s} onClick={() => { setExtra((x) => [...x, s]); setStatus('Running') }} className="rounded-full border bg-card px-3 py-1.5 text-sm transition-colors hover:bg-muted">{s}</button>)}</div>
            </div>
          )}
          {extra.map((t, i) => <div key={i} className="space-y-4"><Asked text={t} /><Said text="Looking at the Refunds app now." live /></div>)}
          <div ref={end} />
        </div>
      </div>
      {/* 3: ask, in Beautiful UI's prompt bar: attach, @ a data source, the model, send */}
      <div className={cn('pb-5 pt-2 [&_.max-w-xl]:max-w-none', narrow ? 'px-4' : 'mx-auto w-full max-w-3xl px-8')}>
        <PromptBar demo={false} placeholder={`Ask ${name}…`} models={models} model={assistantOf(who).model} sources={sources} commands={commands} onSend={(t) => { if (t) { setExtra((x) => [...x, t]); setStatus('Running') } }} />
      </div>
    </div>
  )
}

// 6, 7: an earlier message, editable; a turn, regenerable
function Asked({ text }: { text: string }) {
  const [edit, setEdit] = useState(false)
  const [v, setV] = useState(text)
  return (
    <div className="group flex justify-end gap-3 tr-rise">
      <div className="max-w-[80%]">
        {edit ? (
          <div className="rounded-2xl border bg-card p-2"><textarea value={v} onChange={(e) => setV(e.target.value)} rows={3} className="w-full resize-none bg-transparent p-1 text-sm outline-none" /><div className="flex justify-end gap-2"><Button size="sm" variant="ghost" onClick={() => setEdit(false)}>Cancel</Button><Button size="sm" onClick={() => setEdit(false)}>Send as a new turn</Button></div></div>
        ) : <div className="rounded-2xl rounded-tr-md bg-primary px-4 py-2.5 text-sm leading-relaxed text-primary-foreground shadow-sm">{v}</div>}
        {!edit && <div className="mt-1 flex justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100"><button onClick={() => setEdit(true)} className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-muted"><Pencil className="size-3" />Edit</button></div>}
      </div>
      <Me />
    </div>
  )
}
function Said({ text, live, children }: { text: string; live?: boolean; children?: React.ReactNode }) {
  const [done, setDone] = useState(false)
  return (
    <div className="group flex gap-3 tr-rise">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg text-white" style={{ background: brand.mark }}><Sparkles className="size-4" /></span>
      <div className="min-w-0 flex-1 space-y-3">
        <p className="pt-1 text-[14px] leading-relaxed text-ink"><StreamText text={text} charsPerTick={3} tickMs={12} caret={live || !done} onDone={() => setDone(true)} /></p>
        {done && children}
        {/* 6: regenerate a turn, or follow on from it (ask.follows) */}
        {done && <div className="flex gap-1 opacity-60 transition-opacity group-hover:opacity-100"><button className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-muted"><RefreshCw className="size-3" />Regenerate</button><button className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-muted"><GitBranch className="size-3" />Follow on from here</button></div>}
      </div>
    </div>
  )
}

// 3: the turn's build steps, streaming as task rows
function BuildRows({ n }: { n: number }) {
  const { setupSteps } = data.tray
  const running = n < setupSteps.length
  const rows: TaskRow[] = setupSteps.slice(0, Math.min(n + 1, setupSteps.length)).map((s, i) => ({
    key: `s${i}`, label: s.title, amount: s.file, status: i < n ? 'done' : 'running', step: i + 1,
    details: [{ label: s.detail, meta: `${s.ms}ms` }],
  }))
  return (
    <div className="ml-11 space-y-2 tr-rise">
      <div className="flex items-center gap-2 px-0.5 text-[13px] font-medium">
        <Hammer className="size-3.5 text-ink-3" />
        {running ? <Shimmer>{`Building the ${data.own.app} app`}</Shimmer> : <span className="text-ink-2">Built {data.own.app} in {setupSteps.length} steps</span>}
        <span className="ml-auto text-[12px] tabular-nums text-ink-3">{(setupSteps.slice(0, n).reduce((s, x) => s + x.ms, 0) / 1000).toFixed(1)}s</span>
      </div>
      <TaskRows variant="List" rows={rows} labels={{ completed: 'Done' }} stagger={false} className="max-w-none!" />
    </div>
  )
}

// 4: the question the turn asks, answered through a form; Cancel declines; a refused answer shown
function SetupTurn({ setStatus }: { setStatus: (s: Status) => void }) {
  const { setupSteps, setupAsk, setupPlan } = data.tray
  const people = data.people
  const [planned, setPlanned] = useState(false)
  const n = useStream(setupSteps.length, planned)
  const built = n >= setupSteps.length
  const [intro, setIntro] = useState(false)
  const [limit, setLimit] = useState('250')
  const [risk, setRisk] = useState('Low')
  const [approver, setApprover] = useState('Finance team')
  const [refused, setRefused] = useState('')
  const [answer, setAnswer] = useState<'none' | 'sent' | 'declined'>('none')
  const asking = intro && answer === 'none'
  useEffect(() => { if (asking) setStatus('Waiting on you') }, [asking])
  return (
    <>
      <Asked text={setupAsk} />
      {/* 3: the turn thinks, then streams its steps */}
      <div className="ml-11 tr-rise"><ThinkingState rows={setupPlan} active={`Planning the ${data.own.app} app`} done={`Planned ${data.own.app}`} onSettled={() => setPlanned(true)} /></div>
      {planned && <BuildRows n={n} />}
      {built && <div className="ml-11 text-[14px] leading-relaxed text-ink tr-rise"><StreamText text="Refunds builds clean with 0 diagnostics. Before I publish it, three answers:" charsPerTick={3} tickMs={10} caret={!intro} onDone={() => setIntro(true)} /></div>}
      {asking && (
        <form className="ml-11 overflow-hidden rounded-card bg-surface shadow-raised tr-rise"
          onSubmit={(e) => { e.preventDefault(); if (Number(limit) > 1000) setRefused('Refused: the auto-refund limit can be at most $1,000. Change it and send again.'); else { setRefused(''); setAnswer('sent'); setStatus('Done') } }}>
          <div className="flex items-center gap-3 border-b border-line px-5 py-3.5">
            <span className="flex size-7 items-center justify-center rounded-lg bg-accent-tint text-accent-ink"><Sparkles className="size-3.5" /></span>
            <div className="flex-1"><div className="text-[14px] font-medium text-ink">Before I publish Refunds</div><div className="text-[12px] text-ink-3">Builder needs three answers. The turn waits for you.</div></div>
            <ValuePill tone="orange">Waiting on you</ValuePill>
          </div>
          <div className="grid grid-cols-3 gap-4 p-5">
            <label className="space-y-1.5"><span className="text-[12px] font-medium text-ink-2">Refund right away up to</span>
              <div className="relative"><span className="absolute left-3 top-2 text-sm text-muted-foreground">$</span><Input className={cn('pl-6 tabular-nums', refused && 'border-destructive ring-2 ring-destructive/15')} value={limit} onChange={(e) => setLimit(e.target.value)} /></div></label>
            <div className="space-y-1.5"><span className="text-[12px] font-medium text-ink-2">Skip the fraud check when risk is</span>
              <div className="flex rounded-md bg-field p-0.5 shadow-hairline">{['Low', 'Medium'].map((r) => <button type="button" key={r} onClick={() => setRisk(r)} className={cn('flex-1 rounded px-2 py-1 text-sm transition-all', risk === r ? 'bg-surface font-medium shadow-btn' : 'text-ink-2')}>{r}</button>)}</div></div>
            <label className="space-y-1.5"><span className="text-[12px] font-medium text-ink-2">Who approves the rest</span>
              <select value={approver} onChange={(e) => setApprover(e.target.value)} className="h-9 w-full rounded-md border bg-background px-2 text-sm">{['Finance team', people.analyst.name, people.approver.name].map((o) => <option key={o}>{o}</option>)}</select></label>
          </div>
          {refused && <div className="mx-5 mb-4 flex items-center gap-2 rounded-lg bg-red-tint px-3 py-2 text-sm text-red animate-in fade-in"><CircleSlash className="size-4" />{refused}</div>}
          <div className="flex justify-end gap-2 border-t border-line bg-inset px-5 py-3">
            <Button type="button" variant="ghost" onClick={() => { setAnswer('declined'); setStatus('Declined') }}>Cancel</Button>
            <Button type="submit">Send answer</Button>
          </div>
        </form>
      )}
      {answer === 'sent' && (
        <>
          <div className="ml-11 flex items-center gap-2 text-xs text-muted-foreground tr-rise"><Check className="size-3.5 text-emerald-600" />You answered: up to ${limit}, skip on {risk.toLowerCase()} risk, {approver} approves</div>
          <Said text={`Refunds is published. Requests up to $${limit} with ${risk.toLowerCase()} risk are refunded right away; everything else runs the fraud check and goes to ${approver} for approval.`}>
            <div className="flex gap-2"><Button size="sm"><FileCode2 className="size-4" />Open Refunds</Button><Button size="sm" variant="outline"><Workflow className="size-4" />See the workflow</Button></div>
          </Said>
        </>
      )}
      {answer === 'declined' && <div className="ml-11 flex items-center gap-2 rounded-xl border border-dashed px-4 py-3 text-sm text-muted-foreground tr-rise"><CircleSlash className="size-4" />You declined. Builder stopped; nothing was published.</div>}
    </>
  )
}

// 4: the approval question on a changing operation, showing who it acts as, the operation and its arguments
function AcmeTurn({ setStatus }: { setStatus: (s: Status) => void }) {
  const { acmeAsk, acmeReply, acmeArgs: args } = data.tray
  const acmeTools: ToolStep[] = data.tray.acmeTools.map((t) => ({ ...t, mono: true }))
  const { approver } = data.people, customer = data.customers[0]
  const looked = useAfter(2300)
  const [answer, setAnswer] = useState<'none' | 'approved' | 'declined'>('none')
  const picked = useRef<number | undefined>(undefined) // the card's onSubmitted sees its answers a render late
  const asking = looked && answer === 'none'
  useEffect(() => { if (asking) setStatus('Waiting on you') }, [asking])
  // the approval, brought into view as it appears
  const ask = (el: HTMLDivElement | null) => { if (el) setTimeout(() => el.scrollIntoView({ block: 'end', behavior: 'smooth' }), 100) }
  return (
    <>
      <Asked text={acmeAsk} />
      {/* 3: the turn's tool calls, streaming */}
      <div className="ml-11 tr-rise"><ToolChips steps={acmeTools} diffs={[]} labels={{ header: `Looked into ${customer.name} · ${acmeTools.length} tool calls · 1.1s`, more: '' }} className="min-h-0! max-w-xl!" /></div>
      {/* what it read before it answered: each call's result, from the brand's own calls */}
      <div className="ml-11 tr-rise"><ContextCards labels={{ header: 'What it read', count: String(data.tray.acmeTools.length) }} chunks={data.tray.acmeTools.map((t) => ({
        title: t.label, chars: t.chip.split(' → ')[1] ?? '', body: t.detail.map((d) => d.text).join(' · '), source: t.label.replace(' · ', '.').toLowerCase(),
        badge: t.icon === 'run' ? 'API' : 'OP', tone: t.icon === 'run' ? 'bg-ink' : 'bg-primary',
      }))} className="max-w-none" /></div>
      {looked && (
        <Said text={acmeReply}>
          {answer === 'none' && <Alert variant="warning" className="rounded-md border-primary/30 bg-primary/[.05] tr-rise [&>svg]:text-primary"><ShieldCheck /><AlertTitle>This write needs your say</AlertTitle><AlertDescription>{data.own.approval.op} acts as you; nothing changes until you decide.</AlertDescription></Alert>}
          {answer === 'none' && (
            <div ref={ask} className="flex scroll-mb-28 items-start gap-4 tr-rise [&_button:disabled]:bg-black/[.06] [&_button:disabled]:text-(--palette-muted)">
              <ApprovalCard resettable={false} questions={[{ q: 'Approve this change?', type: 'radio', options: ['Approve', 'Decline'] }]}
                labels={{ customPlaceholder: 'Reply instead…', send: 'Send', skip: 'Later' }}
                onAnswerChange={(_, a) => { picked.current = a[0] }}
                onSubmitted={() => { const ok = picked.current === 0; setAnswer(ok ? 'approved' : 'declined'); setStatus(ok ? 'Done' : 'Declined'); if (ok) toast('Approved by you', { description: `${data.own.approval.op} · ${data.own.approval.value} · as ${approver.name}` }) }} />
              <div className="min-w-0 flex-1 overflow-hidden rounded-card bg-surface shadow-card">
                <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
                  <ShieldCheck className="size-4 text-orange" /><span className="font-mono text-[12.5px] font-medium text-ink">{data.own.approval.op}</span>
                  <span className="ml-auto text-[18px] font-semibold tabular-nums tracking-tight text-ink">{data.own.approval.value}</span>
                </div>
                <div className="space-y-2.5 px-4 py-3">
                  <div className="text-[12.5px] text-ink-2">Acting as<EntityChip name={approver.name} monogram={initials(approver.name)} color="var(--primary)" />for<EntityChip name={customer.name} color="var(--palette-text)" /><ValuePill tone="green">{data.own.approval.pill}</ValuePill></div>
                  <div className="rounded-[10px] bg-inset p-3 font-mono text-[12px] leading-6 shadow-hairline">
                    {args.map(([k, v]) => <div key={k} className="flex"><span className="w-24 text-ink-3">{k}</span><span className={v.startsWith('"') ? 'text-green' : 'text-accent-ink'}>{v}</span></div>)}
                  </div>
                  <div className="text-[11.5px] text-ink-3">Nothing changes until you decide.</div>
                </div>
              </div>
            </div>
          )}
          {answer === 'approved' && <div className="flex items-center gap-2 rounded-xl bg-green-tint px-4 py-3 text-sm text-ink shadow-hairline tr-rise"><Check className="size-4 text-green" />{data.own.approval.done[0]}<span className="font-mono">{data.own.approval.done[1]}</span>{data.own.approval.done[2]}</div>}
          {answer === 'declined' && <div className="flex items-center gap-2 rounded-xl border border-dashed px-4 py-3 text-sm text-muted-foreground tr-rise"><CircleSlash className="size-4" />Declined. Nothing was refunded.</div>}
        </Said>
      )}
    </>
  )
}

// The record of the chat: who it acts as, the model calls and their cost, the operations, the turn it follows.
function Record({ chat, who, status }: { chat: ChatId; who: string; status: Status }) {
  const a = assistantOf(who)
  const cs = data.tray.calls[chat as 'setup' | 'acme'] ?? [{ n: 1, tokens: '2.4k → 0.3k', cost: 0.008 }]
  const ops = chat === 'setup' ? ['writeFiles', 'build', 'ask'] : chat === 'acme' ? data.own.ops : ['listRefunds']
  return (
    <aside className="w-80 shrink-0 space-y-6 overflow-auto border-l bg-muted/20 px-5 py-6">
      <div className={tiny}>On the record</div>
      <div className="rounded-xl border bg-card p-4">
        <div className={tiny}>Acting as</div>
        <div className="mt-2 flex items-center gap-3"><Me /><div><div className="text-sm font-medium">{data.people.approver.name}</div><div className="text-xs text-muted-foreground">Editor · {data.own.role}</div></div></div>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{a.name} can use only what {data.people.approver.name.split(' ')[0]} can, never more.</p>
      </div>
      <div className="rounded-xl border bg-card p-4">
        <div className="flex items-center justify-between"><div className={tiny}>Model calls</div><span className="text-xs text-muted-foreground">{a.model}</span></div>
        <div className="mt-3 space-y-2">
          {cs.map((c) => <div key={c.n} className="flex items-center gap-2 text-xs"><span className="flex size-5 items-center justify-center rounded bg-muted font-medium tabular-nums">{c.n}</span><span className="flex-1 font-mono text-muted-foreground">{c.tokens}</span><span className="tabular-nums">${c.cost.toFixed(3)}</span></div>)}
        </div>
        <div className="mt-3 flex items-baseline justify-between border-t pt-3"><span className="text-xs text-muted-foreground">This chat</span><span className="text-lg font-semibold tabular-nums">${cs.reduce((s, c) => s + c.cost, 0).toFixed(3)}</span></div>
      </div>
      <div className="rounded-xl border bg-card p-4">
        <div className={tiny}>Operations</div>
        <div className="mt-2 flex flex-wrap gap-1">{ops.map((o) => <ValuePill key={o} className="font-mono text-[11px]!">{o}</ValuePill>)}</div>
      </div>
      <div className="space-y-1.5 text-xs text-muted-foreground">
        <div className="flex justify-between"><span>Status</span><StatusPill s={status} /></div>
        <div className="flex justify-between"><span>Chat</span><span className="font-mono">ch_{initials(a.name).toLowerCase()}{chat.length}x9</span></div>
        <div className="flex justify-between"><span>Turn</span><span>2, follows turn 1</span></div>
      </div>
    </aside>
  )
}

