// Stand-in: Social (beat "Social"). Meridian's channels in one place: Inbox, every review, comment and
// message pre-triaged with a drafted reply, the 1★ duplicate-charge review held for a person and approved
// by Dana, routine thanks sent within autonomy; Calendar, a week of posts across channels, Approve week;
// Studio, a one-line brief → three grounded concepts → a LinkedIn and an Instagram post from Meridian's photos.
// ?view=calendar|studio opens on that view.
import { useEffect, useState, type ReactNode } from 'react'
import { ArrowRight, AudioLines, CalendarDays, Check, CircleCheck, CornerDownLeft, Heart, Images, Inbox as InboxIcon, Loader2, Lock, MessageCircle, MessagesSquare, MoreHorizontal, Pause, PenLine, RefreshCw, Repeat2, Send, ShieldCheck, SkipForward, Sparkles, ThumbsUp, Users, Wand2, Bookmark } from 'lucide-react'
import { brand, BrandMark } from '@/brand'
import { cn } from '@/lib/utils'
import { Logo } from '../../../logos'
import { social as d } from '../../../data/meridian'
import type { Channel, InboxItem } from '../../../data/types'
import { Photo } from './social/photo'
import { box, css, Label, mono, Stars, startView, useAfter, useTyped } from './social/ui'

const views = ['inbox', 'calendar', 'studio'] as const
type View = (typeof views)[number]
const channels: Channel[] = ['Facebook', 'Instagram', 'LinkedIn', 'Google', 'Messenger']

export function Social() {
  const [view, setView] = useState<View>(() => startView(views))
  return (
    <div className="grid h-full grid-cols-[264px_minmax(0,1fr)] overflow-hidden text-(--palette-text)" style={{ background: brand.wallpaper }}>
      <style>{css}</style>
      <Rail view={view} onView={setView} />
      <main key={view} className="min-w-0 overflow-hidden">
        {view === 'inbox' && <Inbox />}
        {view === 'calendar' && <Calendar />}
        {view === 'studio' && <Studio />}
      </main>
    </div>
  )
}

function Rail({ view, onView }: { view: View; onView: (v: View) => void }) {
  const groups: [string, [string, typeof InboxIcon, View | null, string?][]][] = [
    ['Engage', [['Inbox', InboxIcon, 'inbox', String(d.inbox.length)], ['Chats', MessagesSquare, null, '2']]],
    ['Create', [['Calendar', CalendarDays, 'calendar', String(d.posts.length)], ['Studio', Wand2, 'studio'], ['Library', Images, null, '214']]],
    ['Understand', [['Voice', AudioLines, null], ['Customers', Users, null]]],
  ]
  return (
    <aside className="flex flex-col border-r border-(--palette-line) bg-(--palette-surface)/85 backdrop-blur">
      <div className="flex items-center gap-3 border-b border-(--palette-line) px-5 py-5">
        <BrandMark size={36} />
        <div><div className="text-[17px] font-extrabold leading-tight tracking-tight">{brand.name}</div><Label>Social</Label></div>
      </div>
      <nav className="flex-1 px-3 py-4">
        {groups.map(([g, items]) => (
          <div key={g} className="mb-5">
            <Label className="px-3">{g}</Label>
            <div className="mt-1.5 space-y-0.5">
              {items.map(([t, I, v, n]) => (
                <button key={t} onClick={v ? () => onView(v) : undefined} aria-label={t}
                  className={cn('flex w-full items-center gap-3 rounded-[3px] px-3 py-2 text-left text-[14.5px] font-semibold transition-colors', v === view ? 'bg-(--palette-text) text-white' : 'text-(--palette-body) hover:bg-black/[.04]')}>
                  <I className={cn('size-4', v === view ? 'text-primary' : 'text-(--palette-muted)')} />
                  <span className="flex-1">{t}</span>
                  {n && <span className={cn(mono, 'text-[11px]', v === view ? 'text-white/70' : 'text-(--palette-muted)')}>{n}</span>}
                </button>
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="border-t border-(--palette-line) px-5 py-4">
        <Label>Channels</Label>
        <div className="mt-3 space-y-2.5">
          {channels.map((c) => (
            <div key={c} className="flex items-center gap-2.5 text-[13px] font-medium">
              <Logo name={c} size={22} radius={0.18} />
              <span className="flex-1">{c === 'Google' ? 'Google reviews' : c}</span>
              <span className="relative flex size-2"><span className="absolute inset-0 rounded-full bg-emerald-500" style={{ animation: 'so-pulse 2s ease-out infinite' }} /><span className="relative size-2 rounded-full bg-emerald-500" /></span>
            </div>
          ))}
        </div>
      </div>
    </aside>
  )
}

const Header = ({ label, title, sub, children }: { label: string; title: string; sub: string; children?: ReactNode }) => (
  <header className="flex items-end gap-6 border-b border-(--palette-line) bg-(--palette-surface)/70 px-10 pb-5 pt-7 backdrop-blur">
    <div className="flex-1"><Label>{label}</Label><h1 className="mt-1 text-[34px] font-extrabold leading-none tracking-[-0.03em]">{title}</h1><p className="mt-2 text-[14.5px] text-(--palette-muted)">{sub}</p></div>
    {children}
  </header>
)

// ---------------------------------------------------------------- Inbox

const toneLabel = { urgent: 'Urgent', question: 'Question', praise: 'Praise' }

function Inbox() {
  const [sent, setSent] = useState(false)
  const held = d.inbox[0]
  return (
    <div className="flex h-full flex-col">
      <Header label="Engage · Inbox" title="One inbox, every channel" sub="Reviews, comments and messages, triaged as they arrive, each with a reply drafted in Meridian’s voice.">
        <div className="flex items-center gap-2">
          {channels.map((c, i) => <span key={c} className="so-pop" style={{ animationDelay: `${i * 70}ms` }}><Logo name={c} size={34} radius={0.2} /></span>)}
        </div>
        <div className={cn(mono, 'flex items-center gap-1.5 text-[11px] text-(--palette-muted)')}>
          {['j', 'k', 'a', 's', 'e', 'r'].map((k) => <kbd key={k} className="flex size-6 items-center justify-center rounded-[2px] border border-(--palette-line) bg-(--palette-surface) text-[11px] font-semibold text-(--palette-text)">{k}</kbd>)}
        </div>
      </Header>
      <div className="grid min-h-0 flex-1 grid-cols-[600px_minmax(0,1fr)]">
        <ol className="overflow-hidden border-r border-(--palette-line) bg-(--palette-surface)/60">
          {d.inbox.map((it, i) => <Row key={it.id} it={it} i={i} selected={i === 0} sent={i === 0 && sent} />)}
        </ol>
        <Detail it={held} sent={sent} onApprove={() => setSent(true)} />
      </div>
    </div>
  )
}

function Row({ it, i, selected, sent }: { it: InboxItem; i: number; selected: boolean; sent: boolean }) {
  const arrive = 150 + i * 230
  const autoSent = useAfter(arrive + 1500 + i * 250, it.state === 'auto')
  return (
    <li className={cn('so-in relative flex gap-4 border-b border-(--palette-line) px-6 py-4', selected && 'bg-(--palette-surface)')} style={{ animationDelay: `${arrive}ms` }}>
      {selected && <span className="absolute inset-y-0 left-0 w-1 bg-primary" />}
      <Logo name={it.channel} size={38} radius={0.2} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-[15px] font-bold">{it.who}</span>
          {it.stars && <Stars n={it.stars} size={12} />}
          <span className="flex-1" />
          <span className={cn(mono, 'text-[11px] text-(--palette-muted)')}>{it.kind} · {it.ago}</span>
        </div>
        <p className="mt-1 line-clamp-2 text-[13.5px] leading-snug text-(--palette-body)">{it.text}</p>
        <div className="mt-2 flex items-center gap-2">
          <span className={cn(mono, 'rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]', it.tone === 'urgent' ? 'bg-primary/12 text-primary' : 'bg-black/[.05] text-(--palette-muted)')}>{toneLabel[it.tone]}</span>
          <Status it={it} autoSent={autoSent} sent={sent} />
        </div>
      </div>
    </li>
  )
}

function Status({ it, autoSent, sent }: { it: InboxItem; autoSent: boolean; sent: boolean }) {
  const chip = cn(mono, 'flex items-center gap-1 rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]')
  if (it.state === 'held') return sent
    ? <span key="s" className={cn(chip, 'so-pop bg-(--palette-text) text-white')}><Check className="size-3" />Approved by Dana · sent</span>
    : <span className={cn(chip, 'border border-primary text-primary')}><Lock className="size-3" />Held · needs a person</span>
  if (it.state === 'auto') return autoSent
    ? <span key="a" className={cn(chip, 'so-pop bg-(--palette-text) text-white')}><Check className="size-3" />Auto-approved · sent</span>
    : <span className={cn(chip, 'text-(--palette-muted)')}><Loader2 className="size-3 animate-spin" />Within autonomy</span>
  return <span className={cn(chip, 'text-(--palette-muted)')}><PenLine className="size-3" />Draft ready</span>
}

function Detail({ it, sent, onApprove }: { it: InboxItem; sent: boolean; onApprove: () => void }) {
  const [draft, typed] = useTyped(it.draft, 1500, 80)
  const checks = useAfter(1500 + (it.draft.length / 80) * 1000 + 200)
  return (
    <section className="so-rise flex min-w-0 flex-col gap-5 overflow-hidden px-10 py-7" style={{ animationDelay: '250ms' }}>
      <div className={cn(box, 'p-6 shadow-[0_24px_60px_-34px_rgba(0,0,0,.35)]')}>
        <div className="flex items-center gap-4">
          <Logo name={it.channel} size={44} radius={0.2} />
          <div className="flex-1">
            <div className="flex items-center gap-3"><span className="text-[19px] font-extrabold">{it.who}</span><Stars n={it.stars ?? 0} size={17} /></div>
            <div className={cn(mono, 'text-[11.5px] text-(--palette-muted)')}>Google review · Riverside depot · {it.ago} ago</div>
          </div>
          {sent ? <span className="so-pop flex items-center gap-2 rounded-[3px] bg-(--palette-text) px-3 py-1.5 text-[13px] font-bold text-white"><Check className="size-3.5" />Approved by Dana</span> : <span className="flex items-center gap-2 rounded-[3px] bg-primary px-3 py-1.5 text-[13px] font-bold text-white so-glow"><Lock className="size-3.5" />Held · needs a person</span>}
        </div>
        <p className="mt-5 text-[22px] font-semibold leading-snug tracking-[-0.01em]">“{it.text}”</p>
        <div className="mt-4 flex items-center gap-2">
          {['Billing', 'Refund', 'Order 8KQ2', 'Negative'].map((t) => <span key={t} className={cn(mono, 'rounded-[2px] border border-(--palette-line) px-2 py-0.5 text-[11px] text-(--palette-body)')}>{t}</span>)}
          <span className="flex-1" />
          <span className="text-[12.5px] text-(--palette-muted)">{d.held}</span>
        </div>
      </div>

      <div className={cn(box, 'relative p-6')}>
        <div className="flex items-center gap-2"><Sparkles className="size-4 text-primary" /><Label className="text-(--palette-text)">Drafted reply</Label><span className="flex-1" /><Label>In Meridian’s voice</Label></div>
        <p className={cn('mt-3 min-h-[96px] text-[17.5px] leading-relaxed text-(--palette-body)', !typed && 'so-caret')}>{draft}</p>
        <div className={cn('mt-4 flex items-start gap-2 border-l-2 border-primary/60 pl-3 text-[13px] text-(--palette-muted) transition-opacity duration-500', typed ? 'opacity-100' : 'opacity-0')}><span className="font-semibold text-(--palette-text)">Why:</span>{it.why}</div>
        <div className="mt-5 grid grid-cols-3 gap-3">
          {d.rules.map((r, i) => (
            <div key={r} className={cn('flex items-center gap-2 rounded-[3px] bg-black/[.035] px-3 py-2 text-[12.5px] transition-all duration-500', checks ? 'opacity-100' : 'translate-y-1 opacity-0')} style={{ transitionDelay: `${i * 120}ms` }}>
              <ShieldCheck className="size-4 shrink-0 text-emerald-600" /><span className="leading-tight">{r}</span>
            </div>
          ))}
        </div>
        <div className="mt-6 flex items-center gap-3">
          {sent ? (
            <div className="so-pop flex h-12 flex-1 items-center gap-3 rounded-[3px] bg-(--palette-text) px-5 text-white">
              <CircleCheck className="size-5 text-primary" /><span className="text-[15px] font-bold">Sent on Google</span><span className="text-[13px] text-white/60">approved by Dana Okafor · just now</span>
            </div>
          ) : (
            <button onClick={onApprove} aria-label="Approve & send" className={cn('flex h-12 items-center gap-2 rounded-[3px] bg-primary px-6 text-[15px] font-bold text-white transition-opacity', typed ? 'so-glow' : 'opacity-60')}>
              <Send className="size-4" />Approve & send<kbd className={cn(mono, 'ml-2 rounded-[2px] bg-white/20 px-1.5 text-[11px]')}>a</kbd>
            </button>
          )}
          {!sent && [['Edit', PenLine, 'e'], ['Regenerate', RefreshCw, 'r'], ['Skip', SkipForward, 's']].map(([t, I, k]) => {
            const Icon = I as typeof PenLine
            return <span key={t as string} className="flex h-12 items-center gap-2 rounded-[3px] border border-(--palette-line) px-4 text-[14px] font-semibold text-(--palette-body)"><Icon className="size-4" />{t as string}<kbd className={cn(mono, 'text-[11px] text-(--palette-muted)')}>{k as string}</kbd></span>
          })}
        </div>
      </div>

      <div className={cn(box, 'grid grid-cols-3 divide-x divide-(--palette-line)')}>
        {d.context.map(([k, v], i) => (
          <div key={k} className="so-rise px-5 py-4" style={{ animationDelay: `${700 + i * 120}ms` }}><Label>{k}</Label><div className="mt-1 text-[15px] font-bold">{v}</div></div>
        ))}
      </div>
      <div className="mt-auto grid grid-cols-3 gap-3">
        {[['Routine thanks', 'Auto', false], ['Questions', 'Draft for you', false], ['Negative reviews', 'Always a person', true]].map(([t, v, locked]) => (
          <div key={t as string} className={cn(box, 'flex items-center gap-3 px-4 py-3')}>
            <div className="flex-1"><Label>Autonomy · {t as string}</Label><div className="mt-0.5 text-[14.5px] font-bold">{v as string}</div></div>
            {locked ? <Lock className="size-4 text-primary" /> : <span className="flex gap-0.5">{[0, 1, 2].map((n) => <span key={n} className={cn('h-4 w-1.5 rounded-[1px]', n < (v === 'Auto' ? 3 : 2) ? 'bg-(--palette-text)' : 'bg-black/10')} />)}</span>}
          </div>
        ))}
      </div>
    </section>
  )
}

// ---------------------------------------------------------------- Calendar

function Calendar() {
  const [approved, setApproved] = useState(false)
  const [done, setDone] = useState(false)
  const live = d.posts.filter((p) => !p.paused).length
  useEffect(() => { if (!approved) return; const t = setTimeout(() => setDone(true), 260 + live * 110); return () => clearTimeout(t) }, [approved, live])
  let order = 0
  return (
    <div className="relative flex h-full flex-col">
      <Header label="Create · Calendar" title={d.week} sub="Proposed by the assistant from your plan, your stock and what worked last week. Nothing goes out until you approve it.">
        <div className={cn(mono, 'flex items-center gap-4 text-[11px] uppercase tracking-[0.1em] text-(--palette-muted)')}>
          {[['Proposed', 'border border-(--palette-muted)'], ['Approved', 'bg-(--palette-text)'], ['Paused', 'bg-[repeating-linear-gradient(45deg,#70767b_0_2px,transparent_2px_4px)]']].map(([t, c]) => <span key={t} className="flex items-center gap-1.5"><span className={cn('size-2.5 rounded-[1px]', c)} />{t}</span>)}
        </div>
        <button onClick={() => setApproved(true)} disabled={approved} aria-label="Approve week" className={cn('flex h-12 items-center gap-2 rounded-[3px] px-6 text-[15px] font-bold text-white transition-colors', approved ? 'bg-(--palette-text)' : 'so-glow bg-primary')}>
          {done ? <><Check className="size-4" />{live} approved</> : approved ? <><Loader2 className="size-4 animate-spin" />Approving…</> : <><CalendarDays className="size-4" />Approve week</>}
        </button>
      </Header>
      <div className="grid min-h-0 flex-1 grid-cols-7 gap-px bg-(--palette-line)">
        {d.days.map((day, di) => (
          <div key={day} className="flex min-w-0 flex-col bg-(--palette-background)/90 px-3 py-4">
            <div className="mb-3 flex items-baseline gap-2 px-1"><span className="text-[15px] font-extrabold">{day}</span><span className={cn(mono, 'text-[11px] text-(--palette-muted)')}>{19 + di} Oct</span></div>
            <div className="space-y-3">
              {d.posts.filter((p) => p.day === di).map((p) => {
                const k = p.paused ? -1 : order++
                const on = approved && !p.paused
                return (
                  <div key={p.title} className={cn(box, 'so-rise relative overflow-hidden transition-all duration-500', on && 'border-(--palette-text) shadow-[0_14px_30px_-20px_rgba(0,0,0,.5)]')} style={{ animationDelay: `${100 + d.posts.indexOf(p) * 80}ms`, transitionDelay: on ? `${k * 110}ms` : undefined }}>
                    <div className="relative h-[150px] overflow-hidden">
                      <Photo kind={p.photo} className={cn('size-full', p.paused && 'grayscale')} />
                      <span className={cn(mono, 'absolute left-2 top-2 rounded-[2px] bg-black/70 px-1.5 py-0.5 text-[10.5px] font-semibold text-white')}>{p.time}</span>
                      <span className="absolute right-2 top-2 flex gap-1">{p.channels.map((c) => <Logo key={c} name={c} size={20} radius={0.2} />)}</span>
                      {p.paused && <div className="absolute inset-0 flex items-center justify-center bg-[repeating-linear-gradient(45deg,rgba(247,245,240,.55)_0_6px,rgba(247,245,240,.2)_6px_12px)]"><span className="flex items-center gap-1.5 rounded-[2px] bg-(--palette-text) px-2 py-1 text-[11.5px] font-bold text-white"><Pause className="size-3" />Paused · {p.paused}</span></div>}
                    </div>
                    <div className="px-3 py-2.5">
                      <div className="text-[13.5px] font-bold leading-tight">{p.title}</div>
                      <div className="mt-2 flex items-center justify-between">
                        <span className={cn(mono, 'flex items-center gap-1 rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] transition-colors duration-300', p.paused ? 'text-(--palette-muted)' : on ? 'bg-(--palette-text) text-white' : 'border border-(--palette-line) text-(--palette-muted)')} style={{ transitionDelay: on ? `${k * 110}ms` : undefined }}>
                          {p.paused ? 'Resumes on restock' : on ? <><Check className="size-3" />Approved</> : 'Proposed'}
                        </span>
                        <MoreHorizontal className="size-4 text-(--palette-muted)" />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ))}
      </div>
      {done && (
        <div className="so-rise absolute bottom-8 left-1/2 flex -translate-x-1/2 items-center gap-4 rounded-[3px] bg-(--palette-text) px-6 py-4 text-white shadow-[0_24px_60px_-20px_rgba(0,0,0,.6)]">
          <CircleCheck className="size-5 text-primary" />
          <span className="text-[15px] font-bold">{live} posts approved and scheduled</span>
          <span className="flex gap-1">{(['Instagram', 'Facebook', 'LinkedIn'] as Channel[]).map((c) => <Logo key={c} name={c} size={22} radius={0.2} />)}</span>
          <span className="text-[13px] text-white/60">1 paused until copper fittings are back</span>
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- Studio

function Studio() {
  const [brief, setBrief] = useState('')
  const [asked, setAsked] = useState(false)
  const [picked, setPicked] = useState<number | null>(null)
  const ready = useAfter(900, asked)
  return (
    <div className="flex h-full flex-col">
      <Header label="Create · Studio" title="From a line to a post" sub="Brief the assistant in one line. It proposes three concepts grounded in your data, then builds each channel’s post from your own photos." />
      <div className="grid min-h-0 flex-1 grid-cols-[520px_minmax(0,1fr)]">
        <div className="flex flex-col gap-4 border-r border-(--palette-line) bg-(--palette-surface)/60 px-8 py-7">
          <Label>Brief</Label>
          <form onSubmit={(e) => { e.preventDefault(); setAsked(true) }} className={cn(box, 'flex items-center gap-3 border-2 p-2.5 pl-5 shadow-[0_12px_32px_-18px_rgba(0,0,0,.35)] focus-within:border-primary')}>
            <Sparkles className="size-5 text-primary" />
            <input aria-label="Brief" value={brief} onChange={(e) => setBrief(e.target.value)} placeholder="What should we post about?" className="h-14 min-w-0 flex-1 bg-transparent text-[22px] font-bold tracking-tight outline-none placeholder:font-normal placeholder:text-(--palette-muted)" />
            <button type="submit" aria-label="Generate" className={cn('flex h-12 items-center gap-1.5 rounded-[3px] px-5 text-[15px] font-bold text-white', brief ? 'bg-primary' : 'bg-black/25')}>Generate<CornerDownLeft className="size-3.5" /></button>
          </form>
          {!asked && <div className="flex flex-wrap gap-2">{['New stock in', 'Meet the crew', 'Customer story', 'Holiday hours'].map((q) => <span key={q} className="rounded-[2px] border border-(--palette-line) px-2.5 py-1 text-[12.5px] text-(--palette-muted)">{q}</span>)}</div>}
          {asked && <Label className="mt-2">Three concepts · grounded in your data</Label>}
          {asked && d.concepts.map((c, i) => ready ? (
            <button key={c.title} onClick={() => setPicked(i)} aria-label={`Concept ${c.title}`} className={cn(box, 'so-rise flex gap-4 p-3 text-left transition-all', picked === i ? 'border-primary shadow-[0_0_0_3px_color-mix(in_oklab,var(--primary)_20%,transparent)]' : picked !== null && 'opacity-50')} style={{ animationDelay: `${i * 140}ms` }}>
              <Photo kind={c.photo} className="h-[92px] w-[120px] shrink-0 rounded-[2px]" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2"><span className={cn(mono, 'text-[11px] text-primary')}>0{i + 1}</span><span className="text-[16px] font-extrabold tracking-tight">{c.title}</span></div>
                <div className="mt-1 text-[13px] leading-snug text-(--palette-body)">{c.angle}</div>
                <div className={cn(mono, 'mt-2 flex items-center gap-1 text-[10.5px] text-(--palette-muted)')}><Check className="size-3 text-emerald-600" />{c.grounded}</div>
              </div>
            </button>
          ) : <div key={c.title} className="so-shimmer h-[118px] rounded-[3px]" />)}
        </div>
        <div className="relative flex min-w-0 items-center justify-center gap-10 px-10">
          {picked === null ? (
            <div className="flex flex-col items-center gap-3 text-(--palette-muted)"><Wand2 className="size-10 opacity-40" /><span className="text-[15px]">{asked ? 'Pick a concept to build its posts' : 'Your posts appear here'}</span></div>
          ) : <Previews />}
        </div>
      </div>
    </div>
  )
}

function Previews() {
  const c = d.concepts[0]
  const scheduled = useAfter(1900)
  const [body] = useTyped(d.linkedin.body, 350, 150)
  return (
    <>
      <div className="so-rise w-[520px] shrink-0" style={{ animationDelay: '0ms' }}>
        <div className="mb-2 flex items-center gap-2"><Logo name="LinkedIn" size={20} radius={0.15} /><Label>LinkedIn · Mon 08:00</Label></div>
        <div className="rounded-[8px] border border-black/10 bg-white text-[#191919] shadow-[0_30px_70px_-30px_rgba(0,0,0,.45)]">
          <div className="flex items-center gap-3 px-4 pt-4"><BrandMark size={48} /><div className="flex-1 leading-tight"><div className="text-[14.5px] font-semibold">{brand.name}</div><div className="text-[12px] text-black/55">12,480 followers</div><div className="text-[12px] text-black/55">Now · 🌐</div></div><MoreHorizontal className="size-5 text-black/50" /></div>
          <p className="min-h-[84px] px-4 pt-3 text-[14px] leading-[1.45]">{body}</p>
          <div className="relative mt-3 h-[250px] overflow-hidden">
            <Photo kind={c.photo} top className="size-full" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 text-white">
              <div className="mb-2 h-1 w-10 bg-primary" />
              <div className="text-[34px] font-extrabold leading-none tracking-[-0.03em]" style={{ fontFamily: `'${brand.font}'` }}>{d.linkedin.headline}</div>
              <div className={cn(mono, 'mt-2 text-[11px] uppercase tracking-[0.14em] text-white/80')}>{brand.domain}</div>
            </div>
          </div>
          <div className="flex items-center justify-around border-t border-black/10 px-2 py-2 text-[13px] font-semibold text-black/60">
            {[[ThumbsUp, 'Like'], [MessageCircle, 'Comment'], [Repeat2, 'Repost'], [Send, 'Send']].map(([I, t]) => { const Icon = I as typeof Send; return <span key={t as string} className="flex items-center gap-1.5"><Icon className="size-4" />{t as string}</span> })}
          </div>
        </div>
      </div>
      <div className="so-rise w-[400px] shrink-0" style={{ animationDelay: '350ms' }}>
        <div className="mb-2 flex items-center gap-2"><Logo name="Instagram" size={20} radius={0.25} /><Label>Instagram · Mon 12:30</Label></div>
        <div className="overflow-hidden rounded-[8px] border border-black/10 bg-white text-[#111] shadow-[0_30px_70px_-30px_rgba(0,0,0,.45)]">
          <div className="flex items-center gap-2.5 px-3 py-2.5"><span className="rounded-full bg-[conic-gradient(#feda75,#fa7e1e,#d62976,#962fbf,#4f5bd5,#feda75)] p-[2px]"><span className="block rounded-full bg-white p-[2px]"><BrandMark size={28} className="!rounded-full" /></span></span><span className="flex-1 text-[13.5px] font-semibold">meridianhq</span><MoreHorizontal className="size-5" /></div>
          <div className="relative aspect-square overflow-hidden">
            <Photo kind="crew" className="size-full" />
            <div className="absolute inset-x-0 bottom-0 bg-primary px-5 py-4 text-white" style={{ animation: 'so-rise .6s cubic-bezier(.2,.8,.2,1) .9s both' }}>
              <div className="text-[30px] font-extrabold leading-none tracking-[-0.03em]" style={{ fontFamily: `'${brand.font}'` }}>{d.instagram.overlay}</div>
              <div className={cn(mono, 'mt-1 text-[10.5px] uppercase tracking-[0.14em] text-white/85')}>{brand.tagline}</div>
            </div>
          </div>
          <div className="flex items-center gap-4 px-3 pt-2.5"><Heart className="size-6" /><MessageCircle className="size-6" /><Send className="size-6" /><span className="flex-1" /><Bookmark className="size-6" /></div>
          <p className="px-3 pb-3 pt-1.5 text-[13px] leading-snug"><b>meridianhq</b> {d.instagram.caption} <span className="text-[#00376b]">{d.instagram.tags}</span></p>
        </div>
      </div>
      <div className={cn('absolute bottom-7 left-10 right-10 flex items-center gap-4 transition-all duration-500', scheduled ? 'opacity-100' : 'translate-y-3 opacity-0')}>
        <div className={cn(mono, 'flex flex-1 items-center gap-4 text-[11px] text-(--palette-muted)')}>
          <span className="flex items-center gap-1.5"><Images className="size-3.5" />From Library: desk-02.jpg, crew-riverside.jpg</span>
          <span className="flex items-center gap-1.5"><ShieldCheck className="size-3.5 text-emerald-600" />Voice and hard rules checked</span>
        </div>
        <span className="flex h-12 items-center gap-2 rounded-[3px] bg-primary px-6 text-[15px] font-bold text-white so-glow">Add both to the calendar<ArrowRight className="size-4" /></span>
      </div>
    </>
  )
}
