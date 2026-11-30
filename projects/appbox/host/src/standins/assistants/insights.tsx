// Beautiful UI's InsightCards and RecommendationCard, filled with the organization's assistants: model spend, chat activity,
// and a model recommendation.
import { useMemo } from 'react'
import { Liveline, type LivelineSeries } from 'liveline'
import InsightCards, { type InsightPage } from '@/beautifui/primitives/InsightCards'
import RecommendationCard, { type RecommendationOption } from '@/beautifui/primitives/RecommendationCard'
import { EntityChip } from '@/beautifui/atoms/EntityChip'
import { ValuePill } from '@/beautifui/atoms/ValuePill'
import type { Assistant } from '../../../../data'

const total = (x: Assistant) => x.chats.reduce((s, n) => s + n, 0)
const cost = (x: Assistant) => total(x) * 0.0458
const money = (v: number) => `$${v.toFixed(2)}`

function SpendCard({ list }: { list: Assistant[] }) {
  const sum = list.reduce((s, x) => s + cost(x), 0)
  return (
    <div className="rounded-card bg-surface p-3 shadow-hairline">
      <div className="flex items-baseline justify-between"><span className="text-[20px] font-semibold tracking-[-0.01em] text-ink tabular-nums">{money(sum)}</span><span className="text-[11px] text-ink-3 tabular-nums">1,284 model calls</span></div>
      <div className="mt-2 flex h-3 gap-0.5 overflow-hidden rounded-full bg-field p-0.5">
        {list.map((x) => <span key={x.id} className="h-full rounded-full" style={{ width: `${(cost(x) / sum) * 100}%`, background: x.tint }} />)}
      </div>
      <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1">
        {list.map((x) => (
          <span key={x.id} className="flex items-center gap-1.5 text-[11.5px] text-ink-2">
            <span className="size-1.5 rounded-full" style={{ background: x.tint }} /><span className="min-w-0 flex-1 truncate">{x.name}</span><span className="tabular-nums text-ink">{money(cost(x))}</span>
          </span>
        ))}
      </div>
    </div>
  )
}

function ActivityCard({ list }: { list: Assistant[] }) {
  const series: LivelineSeries[] = useMemo(() => {
    const end = Math.floor(Date.now() / 1000)
    return list.map((x) => ({ id: x.id, label: x.name.split(' ')[0], color: x.tint, value: x.chats.at(-1) ?? 0, data: x.chats.map((value, i) => ({ time: end - (x.chats.length - 1 - i) * 4, value })) }))
  }, [list])
  return (
    <div className="rounded-card bg-surface p-3 shadow-hairline">
      <div className="flex items-baseline justify-between"><span className="text-[20px] font-semibold tracking-[-0.01em] text-ink tabular-nums">{list.reduce((s, x) => s + total(x), 0)} chats</span><span className="font-mono text-[11.5px] text-green">+58%</span></div>
      <div className="relative mt-1 h-[112px] overflow-hidden rounded-control bg-inset shadow-hairline">
        <Liveline data={[]} value={0} series={series} theme="light" grid={false} pulse={false} window={46} paused scrub={false} cursor="default" lineWidth={2} padding={{ top: 34, right: 58, bottom: 8, left: 0 }} formatValue={(v) => `${Math.round(v)}`} />
      </div>
    </div>
  )
}

export function Insights({ list }: { list: Assistant[] }) {
  const top = [...list].sort((a, b) => cost(b) - cost(a))[0]
  const sum = list.reduce((s, x) => s + cost(x), 0)
  const pages: InsightPage[] = [
    {
      key: 'spend',
      prose: <><EntityChip name={top?.name ?? ''} color={top?.tint} /> is <ValuePill tone="accent">{Math.round(((top ? cost(top) : 0) / (sum || 1)) * 100)}%</ValuePill> of this month's model spend.</>,
      Card: () => <SpendCard list={list} />,
      pill: 'Which assistant costs the most per chat?',
    },
    {
      key: 'activity',
      prose: <>Chats are up <ValuePill tone="green">+58%</ValuePill> since September, led by <EntityChip name="Refunds Desk" color="#5B8CFF" />.</>,
      Card: () => <ActivityCard list={list} />,
      pill: 'Show chats waiting on approval',
    },
  ]
  return <div className="[&>div]:min-h-0 [&>div]:max-w-none"><InsightCards pages={pages} labels={{ title: 'Insights' }} /></div>
}

const options: RecommendationOption[] = [
  {
    key: 'ops', short: 'Ops Copilot on Claude Sonnet 5.5 · −$2.40 a month', signal: 3, tone: 'var(--green)', label: 'High confidence', cta: 'Switch', ctaVariant: 'primary',
    body: <>Move <EntityChip name="Ops Copilot" color="#36D6B5" /> to <ValuePill>Claude Sonnet 5.5</ValuePill>: its turns are Sentry lookups, answered the same in 40 of 40 replays, <ValuePill tone="green">−$2.40 a month</ValuePill>.</>,
  },
  {
    key: 'builder', short: 'Cap Builder at 20 model calls a turn', signal: 2, tone: 'var(--orange)', label: 'Needs review', cta: 'Configure', ctaVariant: 'primary',
    body: <>Cap <EntityChip name="Builder" color="#A78BFA" /> at <ValuePill>20 model calls</ValuePill> a turn; two turns this month ran past 30.</>,
  },
  {
    key: 'keep', short: 'Keep every assistant on its model', signal: 0, tone: 'var(--ink-3)', label: 'No signal', cta: 'Keep as is', ctaVariant: 'primary',
    body: <>Keep every assistant on its current model.</>,
  },
]
export function Recommendation() {
  return <div className="[&>div]:max-w-none"><RecommendationCard options={options} labels={{ title: 'Spend less on models?' }} /></div>
}
