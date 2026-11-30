// Stand-in: the Hiring app. Open roles down the side, the selected role's pipeline as a board
// (Applied, Screen, Interview, Offer, Hired) and the selected candidate's scorecard; Advance moves them on.
import { useState, type CSSProperties } from 'react'
import { Kanban, KanbanBoard, KanbanColumn, KanbanColumnContent, KanbanItem, KanbanOverlay } from '@/components/reui/kanban'
import { Frame, FrameHeader, FramePanel, FrameTitle } from '@/components/reui/frame'
import { Badge } from '@/components/reui/badge'
import { Rating } from '@/components/reui/rating'
import { Phases } from '../kit'
import { Button, Input } from '@appbox/platform-web'
import { ArrowRight, Briefcase, CalendarDays, Clock, FileText, MapPin, Plus, Search, Star, UserPlus, X } from 'lucide-react'
import { brand, data } from '@/brand'
import { hiringStages as stages, type Candidate, type HiringStage as Stage } from '../../../../data'
import { Logo } from '../../../../logos'
import { cn } from '@/lib/utils'

const tones = ['bg-teal-700', 'bg-violet-600', 'bg-sky-700', 'bg-amber-700', 'bg-emerald-700', 'bg-indigo-700', 'bg-rose-700', 'bg-(--palette-text)']
const tone = (s: string) => tones[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % tones.length]
const initials = (n: string) => n.split(' ').map((p) => p[0]).join('')
const Label = ({ children, className }: { children: React.ReactNode; className?: string }) => <span className={cn('[font-family:var(--font-mono)] text-[10px] font-medium uppercase tracking-[0.12em] text-(--palette-muted)', className)}>{children}</span>
const Face = ({ name, className }: { name: string; className?: string }) => <span className={cn('inline-flex size-8 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white', tone(name), className)}>{initials(name)}</span>
const Source = ({ s }: { s: string }) => (
  <span className={cn('inline-flex items-center gap-1 rounded-sm px-1.5 py-px text-[10.5px] font-medium', s === 'Referral' ? 'bg-primary/10 text-primary' : 'bg-black/[.05] text-(--palette-text)/70')}>
    {s}
  </span>
)

export function HiringApp() {
  const { roles, candidates: seed } = data.apps.hiring
  const [people, setPeople] = useState(seed)
  const [role, setRole] = useState('be')
  const [selected, setSelected] = useState('Amara Nwosu')
  const [query, setQuery] = useState('')
  const r = roles.find((x) => x.id === role)!
  const inRole = people.filter((c) => c.role === role && c.name.toLowerCase().includes(query.toLowerCase()))
  const sel = people.find((c) => c.name === selected)
  const board = Object.fromEntries(stages.map((st) => [st, inRole.filter((c) => c.stage === st)])) as Record<Stage, Candidate[]>
  const move = (name: string, d: 1 | -1) => setPeople((ps) => ps.map((c) => (c.name === name ? { ...c, stage: stages[Math.max(0, Math.min(4, stages.indexOf(c.stage) + d))], days: 0 } : c)))
  const theme = { background: `linear-gradient(color-mix(in oklab, var(--palette-text) 4%, transparent) 1px, transparent 1px) 0 0/40px 40px, linear-gradient(90deg, color-mix(in oklab, var(--palette-text) 4%, transparent) 1px, transparent 1px) 0 0/40px 40px, var(--palette-background)` } as CSSProperties

  return (
    <div className="@container flex h-full overflow-hidden text-(--palette-text)" style={theme}>
      {/* roles */}
      <aside className="flex w-[264px] shrink-0 flex-col @max-7xl:hidden border-r border-(--palette-line) bg-white/60">
        <div className="flex items-center gap-2.5 border-b border-(--palette-line) px-4 py-4">
          <span className="flex size-8 items-center justify-center rounded-sm bg-(--palette-text) text-white"><UserPlus className="size-4" /></span>
          <div className="leading-tight"><div className="text-[15px] font-extrabold tracking-tight">Hiring</div><Label className="text-[9px]">{brand.name} · People</Label></div>
          <Button size="icon-sm" variant="outline" className="ml-auto rounded-sm border-(--palette-line)" aria-label="New role"><Plus /></Button>
        </div>
        <div className="flex items-center px-4 pb-2 pt-4"><Label>Open roles</Label><span className="ml-auto [font-family:var(--font-mono)] text-[10.5px] text-(--palette-muted)">{roles.reduce((a, x) => a + x.open, 0)} seats</span></div>
        <div className="min-h-0 flex-1 space-y-1 overflow-auto px-2.5">
          {roles.map((x) => {
            const n = people.filter((c) => c.role === x.id).length || [9, 14, 22, 31, 7][roles.indexOf(x) - 1]
            return (
              <button key={x.id} aria-label={`Show ${x.title}`} onClick={() => setRole(x.id)} className={cn('block w-full rounded-sm border px-3 py-2.5 text-left', role === x.id ? 'border-(--palette-text) bg-(--palette-text) text-white' : 'border-transparent hover:bg-black/[.04]')}>
                <div className="flex items-start gap-2"><span className="text-[13px] font-bold leading-snug">{x.title}</span><span className={cn('ml-auto mt-0.5 [font-family:var(--font-mono)] text-[10.5px]', role === x.id ? 'text-white/60' : 'text-(--palette-muted)')}>{n}</span></div>
                <div className={cn('mt-1 flex items-center gap-1 text-[11px]', role === x.id ? 'text-white/60' : 'text-(--palette-muted)')}><MapPin className="size-3" />{x.where} · {x.team}</div>
              </button>
            )
          })}
        </div>
        <div className="m-3 rounded-md border border-(--palette-line) bg-white p-3">
          <Label>This quarter</Label>
          <div className="mt-1.5 flex items-baseline gap-1.5"><span className="text-[24px] font-black tracking-tight">11</span><span className="text-[12px] text-(--palette-muted)">of 16 hires</span></div>
          <div className="mt-2 h-1.5 rounded-full bg-black/[.06]"><div className="h-1.5 w-[69%] rounded-full bg-primary" /></div>
          <div className="mt-2 text-[11px] text-(--palette-muted)">Median time to hire 31 days</div>
        </div>
      </aside>

      {/* board */}
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="border-b border-(--palette-line) bg-white/70 px-6 pb-3 pt-4">
          <div className="flex items-center gap-3">
            <div>
              <Label>{r.team} · {r.where} · hiring manager {r.lead}</Label>
              <h1 className="mt-0.5 whitespace-nowrap! text-[26px] font-black leading-none tracking-[-0.035em]">{r.title}</h1>
            </div>
            <div className="relative ml-auto w-56 @max-7xl:w-40">
              <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-(--palette-muted)" />
              <Input aria-label="Search candidates" className="h-8 rounded-sm border-(--palette-line) bg-white pl-8 text-[13px]" placeholder="Search candidates" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <Button variant="outline" size="sm" className="rounded-sm border-(--palette-line)" aria-label="Job description"><FileText />Job post</Button>
            <Button size="sm" className="rounded-sm" aria-label="Add candidate"><Plus />Candidate</Button>
          </div>
          <div className="mt-3 flex gap-6 text-[12px]">
            {[['Applicants', '214'], ['In process', '15'], ['Screen to onsite', '41%'], ['Offer accept', '83%'], ['Days open', '23']].map(([k, v]) => <span key={k}><span className="text-(--palette-muted)">{k} </span><span className="font-bold tabular-nums">{v}</span></span>)}
          </div>
        </header>
        {/* the pipeline as a kanban board: a column a stage, a card a candidate, dragged on to advance */}
        <Kanban value={board} onValueChange={(v) => setPeople((ps) => ps.map((c) => { const s = stages.find((st) => v[st]?.some((x) => x.name === c.name)); return s && s !== c.stage ? { ...c, stage: s, days: 0 } : c }))} getItemValue={(c) => c.name}>
          <KanbanBoard className="min-h-0 flex-1 auto-rows-fr gap-2.5 p-3 sm:grid-cols-5">
            {stages.map((s) => (
              <KanbanColumn key={s} value={s} className="min-h-0">
                <Frame spacing="sm" className="h-full rounded-md border-(--palette-line) bg-white/50">
                  <FrameHeader className="flex flex-row items-center gap-2">
                    <span className={cn('size-2 rounded-[2px]', s === 'Hired' ? 'bg-emerald-600' : s === 'Offer' ? 'bg-primary' : 'bg-(--palette-text)/40')} />
                    <FrameTitle className="text-[12.5px] font-bold">{s}</FrameTitle>
                    <Badge variant="outline" size="sm" className="ml-auto rounded-sm [font-family:var(--font-mono)]">{board[s].length}</Badge>
                  </FrameHeader>
                  <KanbanColumnContent value={s} className="flex min-h-0 flex-col gap-2 overflow-auto p-0.5">
                    {board[s].map((c) => (
                      <KanbanItem key={c.name} value={c.name} asChild={false}>
                        <FramePanel role="button" aria-label={`Open ${c.name}`} onClick={() => setSelected(c.name)} className={cn('cursor-pointer rounded-md border bg-white p-2.5 shadow-[0_1px_0_rgba(20,24,27,.04)]', c.name === selected ? 'border-primary ring-2 ring-primary/15' : 'border-(--palette-line)')}>
                          <div className="flex items-center gap-2">
                            <Face name={c.name} className="size-7 text-[10px]" />
                            <div className="min-w-0"><div className="truncate text-[13px] font-bold leading-tight">{c.name}</div><div className="truncate text-[11px] text-(--palette-muted)">{c.now}</div></div>
                          </div>
                          <div className="mt-2 flex items-center gap-1.5">
                            <Source s={c.source} />
                            {c.tags?.slice(0, 1).map((t) => <Badge key={t} variant="outline" size="sm" className="rounded-sm">{t}</Badge>)}
                          </div>
                          <div className="mt-2 flex items-center border-t border-(--palette-line)/70 pt-1.5 [font-family:var(--font-mono)] text-[10.5px] text-(--palette-muted)">
                            {c.score ? <Rating rating={c.score} size="sm" showValue className="gap-0.5 text-[10.5px] font-semibold text-(--palette-text)" /> : <span>not scored</span>}
                            <span className={cn('ml-auto flex items-center gap-1', c.days >= 5 && 'text-primary')}><Clock className="size-3" />{c.days}d</span>
                          </div>
                        </FramePanel>
                      </KanbanItem>
                    ))}
                    {!board[s].length && <div className="rounded-md border border-dashed border-(--palette-line) py-6 text-center text-[11.5px] text-(--palette-muted)">Empty</div>}
                  </KanbanColumnContent>
                </Frame>
              </KanbanColumn>
            ))}
          </KanbanBoard>
          <KanbanOverlay className="rounded-md border-2 border-dashed border-primary/40 bg-primary/5" />
        </Kanban>
      </section>

      {/* candidate */}
      {sel && <Panel c={sel} onMove={(d) => move(sel.name, d)} />}
    </div>
  )
}

function Panel({ c, onMove }: { c: Candidate; onMove: (d: 1 | -1) => void }) {
  const at = stages.indexOf(c.stage)
  const scores: [string, number][] = c.score ? [['Technical depth', Math.min(5, Math.round(c.score + 0.4))], ['System design', Math.round(c.score - 0.3)], ['Collaboration', Math.round(c.score)], ['Communication', Math.min(5, Math.round(c.score + 0.2))]] : []
  return (
    <aside className="flex w-[372px] shrink-0 flex-col @max-5xl:hidden border-l border-(--palette-line) bg-white">
      <div className="border-b border-(--palette-line) px-5 pb-4 pt-5">
        <div className="flex items-center gap-3">
          <Face name={c.name} className="size-12 text-[15px]" />
          <div className="min-w-0">
            <h2 className="truncate text-[21px] font-black leading-tight tracking-[-0.03em]">{c.name}</h2>
            <div className="flex items-center gap-1 text-[12px] text-(--palette-muted)"><Briefcase className="size-3" />{c.now}</div>
          </div>
        </div>
        <Phases steps={[...stages]} at={c.stage === 'Hired' ? stages.length + 1 : at + 1} className="mt-3.5" />
      </div>
      <div className="min-h-0 flex-1 space-y-4 overflow-auto px-5 py-4">
        <div className="grid grid-cols-3 divide-x divide-(--palette-line) rounded-md border border-(--palette-line)">
          {[['Score', c.score ? c.score.toFixed(1) : '—'], ['In stage', `${c.days}d`], ['Source', c.source.split(' ')[0]]].map(([k, v]) => <div key={k} className="px-3 py-2"><Label>{k}</Label><div className="text-[16px] font-extrabold">{v}</div></div>)}
        </div>
        {c.stage === 'Interview' && (
          <div className="flex items-center gap-3 rounded-md border border-primary/30 bg-primary/[.05] p-3">
            <Logo name="Google Calendar" size={28} radius={0.2} />
            <div><div className="text-[13px] font-bold">Onsite loop · Thu 14:00</div><div className="text-[11.5px] text-(--palette-muted)">4 interviews · {[data.people.engineer, { name: "Jonas Berg" }, data.people.agent, data.people.analyst].map((p) => p.name.split(" ")[0]).join(", ")}</div></div>
            <CalendarDays className="ml-auto size-4 text-primary" />
          </div>
        )}
        <div>
          <Label>Scorecard</Label>
          {scores.length ? (
            <div className="mt-2 space-y-2">
              {scores.map(([k, v]) => (
                <div key={k} className="flex items-center gap-3">
                  <span className="w-[120px] text-[12.5px]">{k}</span>
                  <Rating rating={v} size="sm" className="flex-1" starClassName={v >= 4 ? undefined : 'fill-(--palette-text)/60 text-(--palette-text)/60'} />
                  <span className="w-4 text-right [font-family:var(--font-mono)] text-[11px]">{v}</span>
                </div>
              ))}
            </div>
          ) : <div className="mt-2 rounded-md border border-dashed border-(--palette-line) py-4 text-center text-[12px] text-(--palette-muted)">No interviews yet</div>}
        </div>
        <div>
          <Label>Feedback</Label>
          <div className="mt-2 space-y-2.5">
            {[[data.people.engineer.name, 'Strong on Postgres internals and queueing. Asked the right questions about our dispatch load.', 'Strong yes'], ['Jonas Berg', 'Good incident instincts; design round was a little shallow on failure modes.', 'Yes']].slice(0, c.score ? 2 : 0).map(([n, t, v]) => (
              <div key={n} className="rounded-md border border-(--palette-line) p-2.5">
                <div className="flex items-center gap-2"><Face name={n} className="size-5 text-[8px]" /><span className="text-[12px] font-semibold">{n}</span><span className={cn('ml-auto rounded-sm px-1.5 text-[10.5px] font-semibold', v === 'Strong yes' ? 'bg-emerald-500/15 text-emerald-800' : 'bg-black/[.05]')}>{v}</span></div>
                <p className="mt-1.5 text-[12px] leading-snug text-(--palette-text)/80">{t}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['CV.pdf', 'Portfolio', 'Take-home'].map((f) => <span key={f} className="inline-flex items-center gap-1 rounded-sm border border-(--palette-line) px-2 py-1 text-[11.5px]"><FileText className="size-3 text-(--palette-muted)" />{f}</span>)}
          <span className="inline-flex items-center gap-1 rounded-sm border border-(--palette-line) px-2 py-1 text-[11.5px]"><Logo name="Gmail" size={12} radius={0.2} />3 emails</span>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2 border-t border-(--palette-line) bg-[color-mix(in_oklab,var(--palette-line)_15%,white)] px-5 py-3">
        <Button variant="outline" className="h-9 rounded-sm border-(--palette-line)" aria-label={`Reject ${c.name}`} onClick={() => onMove(-1)}><X />Reject</Button>
        {c.stage !== 'Hired' && <Button className="ml-auto h-9 rounded-sm px-4 font-semibold" aria-label={`Advance ${c.name}`} onClick={() => onMove(1)}>Move to {stages[stages.indexOf(c.stage) + 1]}<ArrowRight /></Button>}
      </div>
    </aside>
  )
}
