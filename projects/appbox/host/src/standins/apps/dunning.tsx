// Stand-in: the Dunning app. Stripe's failed payments, what is at risk and what came back, each customer's
// card, decline code, retry schedule (day 1, 3, 5, 7) and the emails sent; Retry now recovers one in place.
import { useMemo, useState, type CSSProperties } from 'react'
import { useTable, type ColumnDef, type PaginationState } from '@tanstack/react-table'
import { DataGrid, DataGridContainer, dataGridFeatures, type DataGridFeatures } from '@/components/reui/data-grid/data-grid'
import { DataGridPagination } from '@/components/reui/data-grid/data-grid-pagination'
import { DataGridTable } from '@/components/reui/data-grid/data-grid-table'
import { Badge } from '@/components/reui/badge'
import { toast } from 'sonner'
import { Bars } from '../kit'
import { Button, Input } from '@appbox/platform-web'
import { ArrowDownRight, ArrowUpRight, CalendarClock, Check, CreditCard, Mail, RefreshCw, Search, Settings2 } from 'lucide-react'
import { brand, data } from '@/brand'
import type { Attempt, DunningState as State, FailedPayment as Row } from '../../../../data'
import { Logo } from '../../../../logos'
import { cn } from '@/lib/utils'

const usd = (n: number) => `$${n.toLocaleString('en-US')}`
const Label = ({ children, className }: { children: React.ReactNode; className?: string }) => <span className={cn('[font-family:var(--font-mono)] text-[10px] font-medium uppercase tracking-[0.12em] text-(--palette-muted)', className)}>{children}</span>
const marks = ['bg-(--palette-text)', 'bg-[#3a4a5c]', 'bg-[#5b4636]', 'bg-[#2f4f46]', 'bg-[#4a3a5c]', 'bg-[#5c3a3a]']
const Mark = ({ name }: { name: string }) => <span className={cn('inline-flex size-7 shrink-0 items-center justify-center rounded-sm text-[10px] font-bold text-white', marks[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % marks.length])}>{name.split(' ').map((p) => p[0]).join('').slice(0, 2)}</span>
const Card = ({ brand: b, last4 }: { brand: Row['card']; last4: string }) => (
  <span className="inline-flex items-center gap-1.5">
    <span className={cn('inline-flex h-[18px] w-7 items-center justify-center rounded-[3px] text-[7.5px] font-black italic tracking-tight text-white', b === 'VISA' ? 'bg-[#1a1f71]' : b === 'MC' ? 'bg-[#252525]' : 'bg-[#2e77bc]')}>
      {b === 'MC' ? <span className="flex"><span className="size-2.5 rounded-full bg-[#eb001b]" /><span className="-ml-1 size-2.5 rounded-full bg-[#f79e1b]/90" /></span> : b}
    </span>
    <span className="[font-family:var(--font-mono)] text-[11.5px] text-(--palette-text)/75">•• {last4}</span>
  </span>
)
function Dots({ a }: { a: Attempt[] }) {
  return (
    <span className="flex items-center">
      {a.map((s, i) => (
        <span key={i} className="flex items-center">
          {i > 0 && <span className={cn('h-px w-3', s === 'todo' ? 'bg-(--palette-line)' : 'bg-(--palette-text)/30')} />}
          <span title={`Day ${[1, 3, 5, 7][i]}`} className={cn('flex size-[18px] items-center justify-center rounded-[3px] [font-family:var(--font-mono)] text-[8.5px] font-semibold',
            s === 'fail' && 'bg-(--palette-text)/80 text-white', s === 'ok' && 'bg-emerald-600 text-white', s === 'next' && 'border-[1.5px] border-primary bg-primary/10 text-primary', s === 'todo' && 'border border-dashed border-(--palette-line) text-(--palette-muted)')}>
            {s === 'ok' ? <Check className="size-2.5" strokeWidth={3.5} /> : [1, 3, 5, 7][i]}
          </span>
        </span>
      ))}
    </span>
  )
}

export function DunningApp() {
  const { failures: seed, recovered, failed, codes } = data.apps.dunning
  const [rows, setRows] = useState(seed)
  const [tab, setTab] = useState<State>('retrying')
  const [query, setQuery] = useState('')
  const shown = rows.filter((r) => r.state === tab && (r.customer + r.code).toLowerCase().includes(query.toLowerCase()))
  const atRisk = rows.filter((r) => r.state === 'retrying').reduce((a, r) => a + r.amount, 0)
  const back = rows.filter((r) => r.state === 'recovered').reduce((a, r) => a + r.amount, 0)
  const retryNow = (c: string) => { setRows((rs) => rs.map((r) => (r.customer === c ? { ...r, state: 'recovered', next: '—', attempts: r.attempts.map((s) => (s === 'next' ? 'ok' : s)) } : r))); toast(`Recovered · ${c}`, { description: 'Stripe retried the card and it went through.' }) }
  const theme = { background: `linear-gradient(color-mix(in oklab, var(--palette-text) 4%, transparent) 1px, transparent 1px) 0 0/40px 40px, linear-gradient(90deg, color-mix(in oklab, var(--palette-text) 4%, transparent) 1px, transparent 1px) 0 0/40px 40px, var(--palette-background)` } as CSSProperties

  // the chart: recovered bars over failed bars, a month to date

  return (
    <div className="flex h-full flex-col overflow-hidden text-(--palette-text)" style={theme}>
      <header className="flex h-16 shrink-0 items-center gap-3 border-b border-(--palette-line) bg-white/70 px-6">
        <span className="flex size-9 items-center justify-center rounded-sm bg-(--palette-text) text-white"><CreditCard className="size-[18px]" /></span>
        <div className="leading-tight">
          <h1 className="text-[22px] font-black tracking-[-0.03em]">Dunning</h1>
          <Label className="text-[9px]">{brand.name} · Billing · failed payments</Label>
        </div>
        <span className="ml-4 flex items-center gap-1.5 rounded-sm border border-(--palette-line) bg-white px-2 py-1 text-[11.5px]"><Logo name="Stripe" size={16} radius={0.2} />Stripe Billing<span className="size-1.5 rounded-full bg-emerald-500" /></span>
        <div className="relative ml-auto w-64">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-(--palette-muted)" />
          <Input aria-label="Search customers" className="h-8 rounded-sm border-(--palette-line) bg-white pl-8 text-[13px]" placeholder="Customer or decline code" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <Button variant="outline" size="sm" className="rounded-sm border-(--palette-line)" aria-label="Retry settings"><Settings2 />Retry rules</Button>
        <Button size="sm" className="rounded-sm" aria-label="Email all customers"><Mail />Email all</Button>
      </header>

      <div className="grid shrink-0 grid-cols-4 border-b border-(--palette-line) bg-white/40">
        {[
          ['Amount at risk', usd(atRisk), `${rows.filter((r) => r.state === 'retrying').length} customers retrying`, 'text-primary', ArrowDownRight],
          ['Recovered this month', usd(126480 + back), '68.4% of failed · +6.1 pts', '', ArrowUpRight],
          ['Retries today', '14', `next 16:00 · ${seed[0].customer}`, '', CalendarClock],
          ['Lost to churn', usd(3210), '2 subscriptions cancelled', '', ArrowDownRight],
        ].map(([k, v, s, tone, I], i) => {
          const Icon = I as typeof CalendarClock
          return (
            <div key={k as string} className={cn('px-6 py-3.5', i && 'border-l border-(--palette-line)')}>
              <div className="flex items-center gap-1.5"><Label>{k as string}</Label><Icon className="size-3 text-(--palette-muted)" /></div>
              <div className={cn('mt-0.5 text-[30px] font-black leading-none tracking-[-0.035em] tabular-nums', tone as string)}>{v as string}</div>
              <div className="mt-1 text-[11.5px] text-(--palette-muted)">{s as string}</div>
            </div>
          )
        })}
      </div>

      <div className="flex min-h-0 flex-1">
        <section className="flex min-w-0 flex-1 flex-col">
          <div className="flex shrink-0 items-end gap-5 border-b border-(--palette-line) px-6">
            {([['retrying', 'Retrying'], ['recovered', 'Recovered'], ['exhausted', 'Retries exhausted']] as [State, string][]).map(([s, l]) => (
              <button key={s} aria-label={l} onClick={() => setTab(s)} className={cn('-mb-px flex items-center gap-2 border-b-2 py-2.5 text-[13px] font-semibold', tab === s ? 'border-primary' : 'border-transparent text-(--palette-muted) hover:text-(--palette-text)')}>
                {l}<span className={cn('rounded-sm px-1.5 [font-family:var(--font-mono)] text-[10.5px]', tab === s ? 'bg-primary text-white' : 'bg-black/[.05]')}>{rows.filter((r) => r.state === s).length}</span>
              </button>
            ))}
            <span className="ml-auto flex items-center gap-3 pb-2.5 text-[11px] text-(--palette-muted)">
              <span className="flex items-center gap-1"><span className="size-2.5 rounded-[2px] bg-(--palette-text)/80" />failed</span>
              <span className="flex items-center gap-1"><span className="size-2.5 rounded-[2px] border-[1.5px] border-primary" />next</span>
              <span className="flex items-center gap-1"><span className="size-2.5 rounded-[2px] bg-emerald-600" />paid</span>
            </span>
          </div>
          <div className="min-h-0 flex-1 overflow-auto">
            <div className="p-3"><Failures rows={shown} onRetry={retryNow} /></div>
          </div>
        </section>

        <aside className="flex w-[480px] shrink-0 flex-col gap-4 overflow-auto border-l border-(--palette-line) bg-white p-5">
          <div>
            <div className="flex items-baseline"><Label>Recovery · October</Label><span className="ml-auto text-[11px] text-(--palette-muted)">$k per day</span></div>
            <div className="mt-1 flex items-baseline gap-2"><span className="text-[28px] font-black tracking-[-0.03em] tabular-nums">{usd(126480 + back)}</span><span className="text-[12px] font-semibold text-emerald-700">▲ 12.4% on September</span></div>
            <Bars data={recovered.map((r, i) => ({ day: `OCT ${i + 1}`, Failed: failed[i], Recovered: r }))} x="day" striped="Failed" solid="Recovered" className="mt-2 h-[190px]" />
            <div className="mt-1 flex gap-4 text-[11px] text-(--palette-muted)">
              <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-[2px] bg-primary" />Recovered</span>
              <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-[2px] border border-(--palette-text) bg-[repeating-linear-gradient(45deg,var(--palette-text)_0_1.5px,transparent_1.5px_4px)]" />Failed</span>
            </div>
          </div>

          <div className="rounded-md border border-(--palette-line)">
            <div className="border-b border-(--palette-line) px-3.5 py-2"><Label>Retry schedule · what each attempt brings back</Label></div>
            <div className="grid grid-cols-4 divide-x divide-(--palette-line)">
              {[['Day 1', 38, 'Smart retry'], ['Day 3', 21, '+ email 1'], ['Day 5', 9, '+ email 2'], ['Day 7', 4, 'final notice']].map(([d, p, s]) => (
                <div key={d} className="px-3 py-2.5">
                  <div className="text-[12px] font-bold">{d}</div>
                  <div className="text-[22px] font-black leading-tight tracking-tight tabular-nums">{p}%</div>
                  <div className="mt-1.5 h-1 rounded-full bg-black/[.06]"><div className="h-1 rounded-full bg-primary" style={{ width: `${(p as number) / 0.38}%` }} /></div>
                  <div className="mt-1.5 text-[10.5px] text-(--palette-muted)">{s}</div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <Label>Decline codes · last 30 days</Label>
            <div className="mt-2 space-y-1.5">
              {codes.map(([c, p], i) => (
                <div key={c} className="flex items-center gap-3">
                  <span className="w-[168px] shrink-0 [font-family:var(--font-mono)] text-[11.5px]">{c}</span>
                  <div className="h-3 flex-1 rounded-[2px] bg-black/[.04]"><div className={cn('h-3 rounded-[2px]', i === 0 ? 'bg-primary' : 'bg-(--palette-text)/60')} style={{ width: `${(p / 44) * 100}%` }} /></div>
                  <span className="w-8 text-right [font-family:var(--font-mono)] text-[11px] text-(--palette-muted)">{p}%</span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

// The failed payments as a data grid, paged: customer, amount, card, decline code, retries, next retry, emails.
function Failures({ rows, onRetry }: { rows: Row[]; onRetry: (c: string) => void }) {
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 9 })
  const columns = useMemo<ColumnDef<DataGridFeatures, Row>[]>(() => [
    { accessorKey: 'customer', header: 'Customer', cell: ({ row: { original: r } }) => <span className="flex items-center gap-2.5"><Mark name={r.customer} /><span className="min-w-0"><span className="block font-semibold leading-tight">{r.customer}</span><span className="block text-[11px] text-(--palette-muted)">{r.plan}</span></span></span>, size: 200 },
    { accessorKey: 'amount', header: 'Amount', cell: ({ row: { original: r } }) => <span className="block text-right font-bold tabular-nums">{usd(r.amount)}</span>, size: 84 },
    { accessorKey: 'card', header: 'Card', cell: ({ row: { original: r } }) => <Card brand={r.card} last4={r.last4} />, size: 100 },
    { accessorKey: 'code', header: 'Decline code', cell: ({ row: { original: r } }) => <Badge variant="outline" className={cn('rounded-sm [font-family:var(--font-mono)] text-[11px]', (r.code === 'insufficient_funds' || r.code === 'do_not_honor') && 'border-primary/25 bg-primary/[.06] text-primary')}>{r.code}</Badge>, size: 150 },
    { id: 'retries', header: 'Retries · day 1 3 5 7', cell: ({ row: { original: r } }) => <Dots a={r.attempts} />, size: 150 },
    { accessorKey: 'next', header: 'Next retry', cell: ({ row: { original: r } }) => <span className={cn('[font-family:var(--font-mono)] text-[11.5px]', r.next.startsWith('Today') ? 'font-semibold text-primary' : 'text-(--palette-text)/70')}>{r.next}</span>, size: 110 },
    { id: 'act', header: '', cell: ({ row: { original: r } }) => r.state === 'retrying' ? <Button variant="outline" size="xs" className="rounded-sm border-(--palette-line)" aria-label={`Retry ${r.customer} now`} onClick={() => onRetry(r.customer)}><RefreshCw />Retry now</Button> : r.state === 'recovered' ? <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-emerald-700"><Check className="size-3.5" strokeWidth={3} />Paid</span> : null, size: 110 },
  ], [onRetry])
  const table = useTable({ features: dataGridFeatures, columns, data: rows, getRowId: (r: Row) => r.customer, state: { pagination }, onPaginationChange: setPagination })
  return (
    <DataGrid table={table} recordCount={rows.length} tableLayout={{ dense: true, headerBackground: true, width: 'auto' }} emptyMessage="Nothing here.">
      <div className="space-y-2">
        <DataGridContainer className="rounded-sm border-(--palette-line) bg-white"><DataGridTable /></DataGridContainer>
        <DataGridPagination sizes={[9, 20, 50]} />
      </div>
    </DataGrid>
  )
}
