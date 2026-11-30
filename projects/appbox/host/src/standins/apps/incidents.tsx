// Stand-in: the Incidents app, the on-call board. Who is on call and the rotation, the open incidents by
// severity, and the selected one's error rate, responders and timeline from PagerDuty, Sentry and Grafana.
import { useMemo, useState, type CSSProperties } from 'react'
import { addDays, startOfDay } from 'date-fns'
import { Gantt } from '@/components/reui/gantt/gantt'
import { GanttView } from '@/components/reui/gantt/gantt-view'
import type { GanttEvent, GanttResource } from '@/components/reui/gantt/gantt-types'
import { Timeline, TimelineContent, TimelineDate, TimelineHeader, TimelineIndicator, TimelineItem, TimelineSeparator, TimelineTitle } from '@/components/reui/timeline'
import { Badge } from '@/components/reui/badge'
import { AreaTrend, Phases } from '../kit'
import { Button } from '@appbox/platform-web'
import { Activity, AlertOctagon, ArrowUpRight, BellRing, Check, CheckCircle2, Clock, Hash, MessageSquare, Phone, Plus, Radio, Siren, Users } from 'lucide-react'
import { brand, data } from '@/brand'
import { incidentStages as stages, type Incident, type IncidentEvent as Event, type IncidentStage as Stage } from '../../../../data'
import { Logo } from '../../../../logos'
import { cn } from '@/lib/utils'

type Sev = 1 | 2 | 3
// Events for the incidents without their own: the same shape any page goes through.
const generic = (i: Incident): Event[] => [
  { t: '−' + i.age, src: 'Grafana', text: `Alert firing on ${i.service}: error rate over threshold` },
  { t: '+1m', src: 'PagerDuty', text: `Paged ${i.lead}` },
  { t: '+2m', src: 'Sentry', text: `Issue regressed in ${i.service} · ${120 + i.customers} events` },
  { t: '+4m', src: 'PagerDuty', text: `Acknowledged by ${i.lead}`, who: i.lead },
  { t: '+9m', src: 'Slack', text: `Channel #inc-${i.id.slice(4)} opened` },
  ...(i.stage === 'Identified' || i.stage === 'Monitoring' || i.stage === 'Resolved' ? [{ t: '+22m', src: 'note', text: 'Cause found, fix shipping behind a flag.', who: i.lead }] : []),
  ...(i.stage === 'Monitoring' || i.stage === 'Resolved' ? [{ t: '+40m', src: 'Grafana', text: 'Error rate back under threshold' }] : []),
  ...(i.stage === 'Resolved' ? [{ t: '+58m', src: 'PagerDuty', text: `Resolved by ${i.lead}`, who: i.lead }] : []),
]
const sevTone: Record<Sev, string> = { 1: 'bg-red-600 text-white', 2: 'bg-primary text-white', 3: 'bg-(--palette-text)/10 text-(--palette-text)' }
const initials = (n: string) => n.split(' ').map((p) => p[0]).join('')
const Label = ({ children, className }: { children: React.ReactNode; className?: string }) => <span className={cn('[font-family:var(--font-mono)] text-[10px] font-medium uppercase tracking-[0.12em] text-(--palette-muted)', className)}>{children}</span>
const Face = ({ name, className }: { name: string; className?: string }) => <span title={name} className={cn('inline-flex size-6 shrink-0 items-center justify-center rounded-full text-[9px] font-semibold text-white ring-2 ring-white', data.apps.incidents.faces[name] ?? 'bg-zinc-600', className)}>{initials(name)}</span>
const Sev = ({ s, className }: { s: Sev; className?: string }) => <Badge className={cn('h-5 rounded-sm border-0 px-1.5 [font-family:var(--font-mono)] text-[10px] font-semibold tracking-wider', sevTone[s], className)}>SEV{s}</Badge>
const Src = ({ src }: { src: string }) => src === 'note' ? <span className="flex size-5 items-center justify-center rounded-sm bg-(--palette-text) text-white"><MessageSquare className="size-3" /></span> : <Logo name={src} size={20} radius={0.2} />

export function IncidentsApp() {
  const { list: seed, rotation, services, onCall } = data.apps.incidents
  const [rows, setRows] = useState(seed)
  const [selected, setSelected] = useState('INC-2291')
  const [sevFilter, setSevFilter] = useState<Sev | 0>(0)
  const sel = rows.find((r) => r.id === selected)!
  const open = rows.filter((r) => r.stage !== 'Resolved')
  const shown = rows.filter((r) => !sevFilter || r.sev === sevFilter)
  const advance = () => setRows((rs) => rs.map((r) => (r.id === sel.id ? { ...r, stage: stages[Math.min(stages.length - 1, stages.indexOf(r.stage) + 1)] } : r)))
  const theme = { background: `linear-gradient(color-mix(in oklab, var(--palette-text) 4%, transparent) 1px, transparent 1px) 0 0/40px 40px, linear-gradient(90deg, color-mix(in oklab, var(--palette-text) 4%, transparent) 1px, transparent 1px) 0 0/40px 40px, var(--palette-background)` } as CSSProperties

  return (
    <div className="@container flex h-full overflow-hidden text-(--palette-text)" style={theme}>
      {/* on call */}
      <aside className="flex w-[340px] shrink-0 flex-col @max-7xl:hidden border-r border-(--palette-line) bg-white/60">
        <div className="flex items-center gap-2.5 border-b border-(--palette-line) px-5 py-4">
          <span className="flex size-8 items-center justify-center rounded-sm bg-(--palette-text) text-white"><Siren className="size-4" /></span>
          <div className="leading-tight"><div className="text-[15px] font-extrabold tracking-tight">Incidents</div><Label className="text-[9px]">{brand.name} · Platform</Label></div>
        </div>
        <div className="min-h-0 flex-1 space-y-5 overflow-auto p-5">
          <div>
            <div className="flex items-center"><Label>On call now</Label><span className="ml-auto flex items-center gap-1 text-[10.5px] text-(--palette-muted)"><Logo name="PagerDuty" size={14} radius={0.2} />Platform rota</span></div>
            <div className="mt-2 rounded-md border border-(--palette-text) bg-(--palette-text) p-3.5 text-white">
              <div className="flex items-center gap-3">
                <Face name={onCall} className="size-10 text-[13px] ring-white/20" />
                <div className="min-w-0"><div className="text-[16px] font-extrabold leading-tight tracking-tight">{onCall}</div><div className="text-[11.5px] text-white/60">Primary · until Wed 09:00</div></div>
                <button aria-label={`Call ${onCall}`} className="ml-auto flex size-8 items-center justify-center rounded-sm bg-white/10 hover:bg-white/20"><Phone className="size-3.5" /></button>
              </div>
              <div className="mt-3 flex items-center gap-2 border-t border-white/10 pt-2.5 text-[11.5px] text-white/70"><span className="relative flex size-2"><span className="absolute inset-0 animate-ping rounded-full bg-red-500 opacity-70" /><span className="relative size-2 rounded-full bg-red-500" /></span>On INC-2291 · acked in 2m</div>
            </div>
            <div className="mt-2 flex items-center gap-3 rounded-md border border-(--palette-line) bg-white p-3">
              <Face name="Jonas Berg" className="size-8 text-[11px]" />
              <div><div className="text-[13px] font-bold">Jonas Berg</div><div className="text-[11px] text-(--palette-muted)">Secondary · escalates after 10m</div></div>
            </div>
          </div>
          <div>
            <Label>This week · rotation</Label>
            <Rotation rotation={rotation} />
            <div className="mt-2 text-[11px] text-(--palette-muted)">Handover Wed 09:00 · escalation: Engineering lead after 30m</div>
          </div>
          <div>
            <Label>Services</Label>
            <div className="mt-2 divide-y divide-(--palette-line) rounded-md border border-(--palette-line) bg-white">
              {services.map(([s, st, bars]) => (
                <div key={s} className="flex items-center gap-2.5 px-3 py-2">
                  <span className={cn('size-2 rounded-[2px]', st === 'down' ? 'bg-red-600' : st === 'degraded' ? 'bg-primary' : 'bg-emerald-500')} />
                  <span className="[font-family:var(--font-mono)] text-[11.5px]">{s}</span>
                  <span className="ml-auto flex h-4 items-end gap-[2px]">{bars.map((b, i) => <span key={i} className={cn('w-[3px] rounded-[1px]', st === 'down' && b > 5 ? 'bg-red-500' : st === 'degraded' && b > 3 ? 'bg-primary/70' : 'bg-(--palette-text)/20')} style={{ height: `${b * 10}%` }} />)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </aside>

      {/* incidents */}
      <section className="flex w-[500px] shrink-0 flex-col border-r border-(--palette-line) @max-2xl:w-full @max-2xl:border-r-0">
        <header className="border-b border-(--palette-line) bg-white/70 px-5 pb-3 pt-4">
          <div className="flex items-center gap-3">
            <h1 className="text-[22px] font-black tracking-[-0.03em]">Open incidents</h1>
            <span className="rounded-sm bg-(--palette-text) px-1.5 [font-family:var(--font-mono)] text-[11px] text-white">{open.length}</span>
            <Button size="sm" className="ml-auto rounded-sm" aria-label="Declare incident"><Plus />Declare</Button>
          </div>
          {/* a narrow window, a phone: who is on call, over the list, for the rota beside it */}
          <div className="mt-3 hidden items-center gap-2.5 rounded-md bg-(--palette-text) px-3 py-2 text-white @max-7xl:flex">
            <Face name={onCall} className="size-7 text-[10px] ring-white/20" />
            <div className="min-w-0 flex-1 leading-tight"><div className="text-[13px] font-bold">{onCall}</div><div className="text-[11px] text-white/60">On call · on INC-2291, acked in 2m</div></div>
            <span className="relative flex size-2"><span className="absolute inset-0 animate-ping rounded-full bg-red-500 opacity-70" /><span className="relative size-2 rounded-full bg-red-500" /></span>
          </div>
          <div className="mt-3 grid grid-cols-4 gap-1.5">
            {([0, 1, 2, 3] as const).map((s) => (
              <button key={s} aria-label={s ? `Show SEV${s}` : 'Show all severities'} onClick={() => setSevFilter(s)} className={cn('rounded-sm border px-2.5 py-1.5 text-left', sevFilter === s ? 'border-(--palette-text) bg-(--palette-text) text-white' : 'border-(--palette-line) bg-white hover:border-(--palette-text)/40')}>
                <div className={cn('[font-family:var(--font-mono)] text-[9.5px] uppercase tracking-wider', sevFilter === s ? 'text-white/60' : 'text-(--palette-muted)')}>{s ? `SEV${s}` : 'All'}</div>
                <div className="text-[20px] font-black leading-tight tabular-nums">{s ? open.filter((r) => r.sev === s).length : open.length}</div>
              </button>
            ))}
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-auto">
          {shown.map((r) => (
            <button key={r.id} aria-label={`Open ${r.id}`} onClick={() => setSelected(r.id)} className={cn('block w-full border-b border-(--palette-line) px-5 py-3 text-left transition-colors', r.id === selected ? 'bg-white shadow-[inset_3px_0_0_var(--color-primary)]' : 'hover:bg-white/60', r.stage === 'Resolved' && 'opacity-55')}>
              <div className="flex items-center gap-2">
                <Sev s={r.sev} /><span className="[font-family:var(--font-mono)] text-[11px] text-(--palette-muted)">{r.id}</span>
                <span className="[font-family:var(--font-mono)] text-[11px] text-(--palette-muted)">· {r.service}</span>
                <span className="ml-auto flex items-center gap-1 [font-family:var(--font-mono)] text-[11px] text-(--palette-muted)"><Clock className="size-3" />{r.age}</span>
              </div>
              <div className="mt-1.5 text-[14.5px] font-bold leading-snug tracking-tight">{r.title}</div>
              <div className="mt-2 flex items-center gap-2">
                <StageChip stage={r.stage} />
                <span className="ml-auto flex -space-x-1.5">{r.responders.map((n) => <Face key={n} name={n} className="size-5 text-[7.5px]" />)}</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      <Detail i={sel} onAdvance={advance} />
    </div>
  )
}

function StageChip({ stage }: { stage: Stage }) {
  const tone = stage === 'Resolved' ? 'border-emerald-600/25 bg-emerald-500/10 text-emerald-800' : stage === 'Monitoring' ? 'border-sky-600/25 bg-sky-500/10 text-sky-800' : stage === 'Identified' ? 'border-(--palette-text)/20 bg-(--palette-text)/[.06] text-(--palette-text)' : 'border-primary/30 bg-primary/10 text-primary'
  return <span className={cn('inline-flex items-center gap-1.5 rounded-sm border px-1.5 py-0.5 text-[11px] font-semibold', tone)}>{stage === 'Resolved' ? <Check className="size-3" strokeWidth={3} /> : <span className="size-1.5 rounded-full bg-current" />}{stage}</span>
}

function Detail({ i, onAdvance }: { i: Incident; onAdvance: () => void }) {
  const events = i.events.length ? i.events : generic(i)
  const at = stages.indexOf(i.stage)
  const next = stages[Math.min(stages.length - 1, at + 1)]

  return (
    <main className="flex min-w-0 flex-1 flex-col bg-white @max-2xl:hidden">
      <div className="border-b border-(--palette-line) px-7 pb-4 pt-5">
        <div className="flex items-center gap-2"><Sev s={i.sev} /><Label>{i.id} · {i.service} · opened {i.age} ago</Label>
          <a aria-label="Open Slack channel" className="ml-auto flex items-center gap-1.5 rounded-sm border border-(--palette-line) px-2 py-1 text-[11.5px] font-medium hover:bg-black/[.03]"><Logo name="Slack" size={14} radius={0.2} /><Hash className="size-3 -mr-1" />inc-{i.id.slice(4)}<ArrowUpRight className="size-3 text-(--palette-muted)" /></a>
        </div>
        <h2 className="mt-2 text-[30px] font-black leading-[1.05] tracking-[-0.035em]">{i.title}</h2>
        {/* stage stepper */}
        <Phases steps={[...stages]} at={i.stage === 'Resolved' ? stages.length + 1 : at + 1} className="mt-4" />
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        <div className="grid grid-cols-[1fr_300px] border-b border-(--palette-line)">
          {/* error rate */}
          <div className="border-r border-(--palette-line) px-7 py-4">
            <div className="flex items-center gap-2"><Logo name="Grafana" size={16} radius={0.2} /><Label>5xx rate · {i.service} · last 4h</Label><span className="ml-auto text-[22px] font-black tabular-nums tracking-tight">{i.errors[i.errors.length - 1].toFixed(1)}%</span></div>
            <AreaTrend data={i.errors.map((v, k) => ({ t: k, rate: v }))} x="t" y="rate" limit={2} ticks={false} className="mt-2 h-[150px]" />
            <div className="mt-1 flex justify-between [font-family:var(--font-mono)] text-[10px] text-(--palette-muted)"><span>10:30</span><span>11:30</span><span>12:30</span><span>13:30</span><span>NOW</span></div>
          </div>
          <div className="grid grid-rows-3 divide-y divide-(--palette-line)">
            {[['Customers affected', i.customers.toLocaleString('en-US'), Users], ['Time to acknowledge', '2m 04s', BellRing], ['Lead', i.lead, Radio]].map(([k, v, I]) => {
              const Icon = I as typeof Users
              return <div key={k as string} className="flex items-center gap-3 px-5"><Icon className="size-4 text-(--palette-muted)" /><div><Label>{k as string}</Label><div className="text-[18px] font-extrabold tracking-tight tabular-nums">{v as string}</div></div></div>
            })}
          </div>
        </div>

        <div className="grid grid-cols-[1fr_300px]">
          {/* timeline */}
          <div className="border-r border-(--palette-line) px-7 py-5">
            <Label>Timeline</Label>
            <Timeline defaultValue={events.length} className="mt-3">
              {events.map((e, k) => (
                <TimelineItem key={k} step={k + 1} className="ms-9 pb-4 group-data-[orientation=vertical]/timeline:ms-9">
                  <TimelineHeader>
                    <TimelineSeparator className="bg-(--palette-line) group-data-[orientation=vertical]/timeline:-left-6.5 group-data-[orientation=vertical]/timeline:h-[calc(100%-1.25rem)] group-data-[orientation=vertical]/timeline:translate-y-5.5" />
                    <div className="flex items-baseline gap-3"><TimelineTitle className="text-[13.5px] font-semibold leading-snug">{e.text}</TimelineTitle><TimelineDate className="ml-auto mb-0 shrink-0 [font-family:var(--font-mono)] text-[11px] text-(--palette-muted)">{e.t}</TimelineDate></div>
                    <TimelineIndicator className="flex size-5 items-center justify-center border-none bg-transparent group-data-[orientation=vertical]/timeline:-left-9"><Src src={e.src} /></TimelineIndicator>
                  </TimelineHeader>
                  <TimelineContent>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-(--palette-muted)">{e.who && <Face name={e.who} className="size-4 text-[6.5px] ring-0" />}{e.src === 'note' ? 'Note' : e.src}</div>
                    {e.quote && <div className="mt-1.5 rounded-sm border border-(--palette-line) bg-black/[.025] px-2.5 py-1.5 [font-family:var(--font-mono)] text-[11.5px] text-(--palette-text)/80">{e.quote}</div>}
                  </TimelineContent>
                </TimelineItem>
              ))}
            </Timeline>
          </div>
          {/* responders */}
          <div className="px-5 py-5">
            <Label>Responders</Label>
            <div className="mt-3 space-y-2.5">
              {i.responders.map((n, k) => (
                <div key={n} className="flex items-center gap-2.5">
                  <Face name={n} className="size-7 text-[10px] ring-0" />
                  <div className="min-w-0"><div className="text-[13px] font-semibold">{n}</div><div className="text-[11px] text-(--palette-muted)">{k === 0 ? 'Incident lead' : ['Payments', 'Infrastructure', 'Comms', 'Support'][k - 1]}</div></div>
                  <span className="ml-auto size-1.5 rounded-full bg-emerald-500" />
                </div>
              ))}
            </div>
            <Label className="mt-6 block">Linked</Label>
            <div className="mt-2 space-y-1.5">
              {[['Sentry', `${i.service.toUpperCase().slice(0, 4)}-1F3`], ['GitHub', `${i.service} #3381`], ['Grafana', 'Checkout SLOs'], ['Linear', 'PLAT-918 Postmortem']].map(([l, t]) => (
                <div key={l} className="flex items-center gap-2 rounded-sm border border-(--palette-line) px-2.5 py-1.5 text-[12px]"><Logo name={l} size={16} radius={0.2} /><span className="truncate">{t}</span><ArrowUpRight className="ml-auto size-3 text-(--palette-muted)" /></div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 border-t border-(--palette-line) bg-[color-mix(in_oklab,var(--palette-line)_15%,white)] px-7 py-3">
        <span className="mr-auto flex items-center gap-2 text-[12px] text-(--palette-muted)"><Activity className="size-3.5" />Status page: {i.sev === 1 ? 'Major outage posted 14:06' : 'No public notice'}</span>
        <Button variant="outline" className="h-9 rounded-sm border-(--palette-line)" aria-label="Escalate incident"><AlertOctagon />Escalate</Button>
        {i.stage === 'Resolved'
          ? <span className="flex h-9 items-center gap-1.5 px-3 text-[13px] font-semibold text-emerald-700"><CheckCircle2 className="size-4" />Resolved</span>
          : <Button className="h-9 rounded-sm px-4 font-semibold" aria-label={`Move to ${next}`} onClick={onAdvance}><Check />Mark {next.toLowerCase()}</Button>}
      </div>
    </main>
  )
}

// Who is on call this week, as a Gantt: a row a person, a bar a shift (ReUI gantt, its capacity board).
function Rotation({ rotation }: { rotation: [string, string][] }) {
  const week = useMemo(() => startOfDay(new Date()), [])
  const days = rotation.slice(0, 3) // today and the three after, so every day reads
  const people = [...new Set(days.map(([, n]) => n))]
  const resources: GanttResource[] = people.map((n) => ({ id: n, title: n }))
  const events: GanttEvent[] = days.map(([d, n], k) => ({ id: d, title: '', start: addDays(week, k), end: addDays(week, k + 1), allDay: true, resourceId: n, color: k === 0 ? 'var(--primary)' : 'var(--palette-text)', readOnly: true }))
  return (
    <div className="mt-2 overflow-hidden rounded-md border border-(--palette-line) bg-white">
      <Gantt defaultEvents={events} resources={resources} defaultScale="week" defaultDate={week} treePanel={{ width: 92 }} metrics={{ unitWidths: { week: 4.2 } }} zoomControl={false} wheelZoom={false} infiniteScroll={false} className="h-[180px] w-full text-[11px]">
        <GanttView />
      </Gantt>
    </div>
  )
}
