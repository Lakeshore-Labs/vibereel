// Stand-in: the Refunds app, Finance's queue. A list of refund requests by state, and the selected one's
// customer, order, risk, Stripe Radar score and history; Approve and Decline change it in place.
import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { useTable, type ColumnDef, type RowSelectionState } from '@tanstack/react-table'
import { toast } from 'sonner'
import { DataGrid, DataGridContainer, dataGridFeatures, type DataGridFeatures } from '@/components/reui/data-grid/data-grid'
import { DataGridScrollArea } from '@/components/reui/data-grid/data-grid-scroll-area'
import { DataGridTable, DataGridTableFootRow, DataGridTableFootRowCell, DataGridTableRowSelect, DataGridTableRowSelectAll } from '@/components/reui/data-grid/data-grid-table'
import { Filters } from '@/components/reui/filters/filters'
import { createFilterQuery, createFilterRule } from '@/components/reui/filters/filters-query'
import type { FilterField, FilterQuery, FilterRule } from '@/components/reui/filters/filters-types'
import { Badge } from '@/components/reui/badge'
import { IconStack } from '@/components/reui/icon-stack'
import { Stepper, StepperContent, StepperIndicator, StepperItem, StepperNav, StepperPanel, StepperSeparator, StepperTitle, StepperTrigger } from '@/components/reui/stepper'
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { Button, Input } from '@appbox/platform-web'
import { AlertTriangle, ArrowUpRight, BadgeDollarSign, BarChart3, Check, ChevronRight, CircleDot, Clock, FileText, Filter, Gauge, Inbox, Loader2, Mail, Package, Search, Settings2, ShieldCheck, Undo2, Users, X } from 'lucide-react'
import { brand, data } from '@/brand'
import type { QueueStatus as Status, QueuedRefund as Refund, Risk } from '../../../../data'
import { Logo } from '../../../../logos'
import { cn } from '@/lib/utils'

// ?story=install: Refunds was just installed, so its queue arrives empty.
const fresh = new URLSearchParams(location.search).get('story') === 'install'
const tabs: [Status, string][] = [['needs', 'Needs approval'], ['approved', 'Approved'], ['issued', 'Issued'], ['declined', 'Declined']]
const riskTone: Record<Risk, string> = { low: 'bg-emerald-500', medium: 'bg-amber-500', high: 'bg-red-500' }
const riskText: Record<Risk, string> = { low: 'text-emerald-700', medium: 'text-amber-700', high: 'text-red-700' }
const statusChip: Record<Status, [string, string]> = {
  needs: ['Needs approval', 'border-amber-500/30 bg-amber-500/10 text-amber-800'],
  approved: ['Approved', 'border-primary/30 bg-primary/10 text-primary'],
  issued: ['Issued', 'border-emerald-600/25 bg-emerald-500/10 text-emerald-800'],
  declined: ['Declined', 'border-(--palette-line) bg-black/[.04] text-(--palette-muted)'],
}
const usd = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const usd0 = (n: number) => `$${n.toLocaleString('en-US')}`
const marks = ['bg-(--palette-text)', 'bg-[#3a4a5c]', 'bg-[#5b4636]', 'bg-[#2f4f46]', 'bg-[#4a3a5c]', 'bg-[#5c3a3a]']
const mark = (s: string) => marks[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % marks.length]
const initials = (n: string) => n.split(' ').map((p) => p[0]).join('').slice(0, 2)

const Label = ({ children, className }: { children: React.ReactNode; className?: string }) => <span className={cn('[font-family:var(--font-mono)] text-[10px] font-medium uppercase tracking-[0.12em] text-(--palette-muted)', className)}>{children}</span>
const Face = ({ name, className }: { name: string; className?: string }) => <span className={cn('inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[8.5px] font-semibold text-white', data.apps.refunds.faces[name] ?? 'bg-zinc-600', className)}>{initials(name)}</span>
const Mark = ({ name, className }: { name: string; className?: string }) => <span className={cn('inline-flex size-6 shrink-0 items-center justify-center rounded-sm text-[10px] font-bold text-white', mark(name), className)}>{initials(name)}</span>

// The queue's filter chips: each status and risk in its own tone, with how many are in it.
const tones: Record<string, [string, string]> = {
  needs: ['bg-amber-500', 'border-amber-500/25 bg-amber-500/10 text-amber-800'], approved: ['bg-primary', 'border-primary/25 bg-primary/10 text-primary'],
  issued: ['bg-emerald-500', 'border-emerald-600/25 bg-emerald-500/10 text-emerald-800'], declined: ['bg-zinc-400', 'border-zinc-500/20 bg-zinc-500/10 text-zinc-700'],
  low: ['bg-emerald-500', 'border-emerald-600/25 bg-emerald-500/10 text-emerald-800'], medium: ['bg-amber-500', 'border-amber-500/25 bg-amber-500/10 text-amber-800'], high: ['bg-red-500', 'border-red-500/25 bg-red-500/10 text-red-800'],
}
const chips = (options: { value: string; label: string }[], fallback: string) => options.length
  ? <span className="flex items-center gap-1.5">{options.map((o) => <Badge key={o.value} variant="outline" className={cn('rounded-sm px-1.5 py-0', tones[o.value]?.[1])}>{o.label}</Badge>)}</span>
  : <>{fallback}</>
const fields = (rows: Refund[]): FilterField[] => [
  { id: 'status', label: 'Status', type: 'select', defaultOperator: 'is_any_of', searchable: false, icon: <CircleDot />,
    options: tabs.map(([v, l]) => ({ value: v, label: `${l} · ${rows.filter((r) => r.status === v).length}`, icon: <span className={cn('size-2.5 rounded-[2px]', tones[v][0])} /> })),
    renderValue: ({ options }) => chips(options, 'any status') },
  { id: 'risk', label: 'Risk', type: 'multiselect', searchable: false, icon: <Gauge />,
    options: (['low', 'medium', 'high'] as Risk[]).map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1), icon: <span className={cn('size-2.5 rounded-[2px]', tones[v][0])} /> })),
    renderValue: ({ options }) => chips(options, 'any risk') },
]

// The queue: a data grid, rows selectable, the selected one open beside it; its footer the total in view.
function Queue({ rows, selected, onSelect }: { rows: Refund[]; selected: string; onSelect: (id: string) => void }) {
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})
  const columns = useMemo<ColumnDef<DataGridFeatures, Refund>[]>(() => [
    { id: 'select', header: () => <DataGridTableRowSelectAll />, cell: ({ row }) => <DataGridTableRowSelect row={row} />, enableSorting: false, size: 34 },
    { accessorKey: 'id', header: 'Order', cell: ({ row }) => <span className="[font-family:var(--font-mono)] text-[12px] text-(--palette-muted)">#{row.original.id}</span>, size: 84 },
    { accessorKey: 'customer', header: 'Customer', cell: ({ row }) => <span className="flex items-center gap-2.5"><Mark name={row.original.customer} /><span className="font-semibold">{row.original.customer}</span></span>, size: 190 },
    { accessorKey: 'reason', header: 'Reason', cell: ({ row }) => <span className="text-(--palette-text)/80">{row.original.reason}</span>, size: 190 },
    { accessorKey: 'amount', header: 'Amount', cell: ({ row }) => <span className="block text-right font-semibold tabular-nums">{usd(row.original.amount)}</span>, size: 104 },
    { accessorKey: 'risk', header: 'Risk', cell: ({ row }) => <Badge variant="outline" className={cn('rounded-sm capitalize', tones[row.original.risk][1])}>{row.original.risk}</Badge>, size: 88 },
    { accessorKey: 'by', header: 'Requested by', cell: ({ row }) => <span className="flex items-center gap-2 text-(--palette-text)/80"><Face name={row.original.by} />{row.original.by}</span>, size: 150 },
    { accessorKey: 'age', header: 'Age', cell: ({ row }) => <span className="[font-family:var(--font-mono)] text-[12px] text-(--palette-muted)">{row.original.age}</span>, size: 64 },
  ], [])
  const table = useTable({ features: dataGridFeatures, columns, data: rows, getRowId: (r: Refund) => r.id, state: { rowSelection: { ...rowSelection, [selected]: true } }, enableRowSelection: true, onRowSelectionChange: setRowSelection })
  const total = rows.reduce((a, r) => a + r.amount, 0)
  return (
    <DataGrid table={table} recordCount={rows.length} onRowClick={(r: Refund) => onSelect(r.id)} tableLayout={{ dense: true, headerBackground: true, headerSticky: true, width: 'auto' }} emptyMessage="Nothing here.">
      <DataGridContainer className="max-h-full rounded-sm border-(--palette-line) bg-white">
        <DataGridScrollArea>
          <DataGridTable footerContent={
            <DataGridTableFootRow>
              <DataGridTableFootRowCell colSpan={4}><span className="text-(--palette-muted)">{rows.length} in view</span></DataGridTableFootRowCell>
              <DataGridTableFootRowCell><span className="block text-right font-bold tabular-nums">{usd(total)}</span></DataGridTableFootRowCell>
              <DataGridTableFootRowCell colSpan={3} />
            </DataGridTableFootRow>
          } />
        </DataGridScrollArea>
      </DataGridContainer>
    </DataGrid>
  )
}

export function RefundsApp() {
  const seed = fresh ? [] : data.apps.refunds.queue
  const [rows, setRows] = useState(seed)
  const [query, setQuery] = useState<FilterQuery>(() => createFilterQuery([createFilterRule({ id: 'status', path: ['status'], operator: 'is_any_of', value: ['needs'] })]))
  const want = (field: string) => (query.rules.find((r) => r.type === 'rule' && r.path[0] === field) as FilterRule<string[]> | undefined)?.value ?? []
  const [selected, setSelected] = useState('48213')
  const [search, setSearch] = useState('')
  const sel = rows.find((r) => r.id === selected)!
  const shown = rows.filter((r) => (!want('status').length || want('status').includes(r.status)) && (!want('risk').length || want('risk').includes(r.risk)) && (r.customer + r.id + r.reason).toLowerCase().includes(search.toLowerCase()))
  const count = (s: Status) => rows.filter((r) => r.status === s)
  const sum = (s: Status) => count(s).reduce((a, r) => a + r.amount, 0)
  const set = (id: string, status: Status) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, status } : r)))
  // An approval goes out through Stripe a moment later, as the workflow does.
  useEffect(() => {
    const pending = rows.filter((r) => r.status === 'approved' && r.id === selected && !seed.some((s) => s.id === r.id && s.status === 'approved'))
    if (!pending.length) return
    const t = setTimeout(() => set(pending[0].id, 'issued'), 1600)
    return () => clearTimeout(t)
  }, [rows, selected])

  const theme = { background: `linear-gradient(color-mix(in oklab, var(--palette-text) 4%, transparent) 1px, transparent 1px) 0 0/40px 40px, linear-gradient(90deg, color-mix(in oklab, var(--palette-text) 4%, transparent) 1px, transparent 1px) 0 0/40px 40px, var(--palette-background)` } as CSSProperties

  return (
    <div className="@container flex h-full overflow-hidden text-(--palette-text)" style={theme}>
      {/* nav */}
      <nav className="flex w-[196px] shrink-0 max-md:hidden @max-7xl:hidden flex-col border-r border-(--palette-line) bg-white/60 px-3 py-4">
        <div className="flex items-center gap-2.5 px-2">
          <span className="flex size-8 items-center justify-center rounded-sm bg-(--palette-text) text-white"><Undo2 className="size-4" strokeWidth={2.4} /></span>
          <div className="leading-tight"><div className="text-[15px] font-extrabold tracking-tight">Refunds</div><Label className="text-[9px]">{brand.name} · Finance</Label></div>
        </div>
        <div className="mt-6 space-y-0.5">
          {([[Inbox, 'Queue', count('needs').length], [Users, 'Customers'], [ShieldCheck, 'Policies'], [BarChart3, 'Reports'], [FileText, 'Audit log']] as [typeof Inbox, string, number?][]).map(([I, l, n], i) => (
            <button key={l} aria-label={l} className={cn('flex w-full items-center gap-2.5 rounded-sm px-2 py-1.5 text-[13px] font-medium', i === 0 ? 'bg-(--palette-text) text-white' : 'text-(--palette-text)/75 hover:bg-black/[.04]')}>
              <I className="size-4" strokeWidth={1.9} />{l}{n !== undefined && <span className={cn('ml-auto [font-family:var(--font-mono)] text-[11px]', i === 0 ? 'text-white/70' : 'text-(--palette-muted)')}>{n}</span>}
            </button>
          ))}
        </div>
        <Label className="mt-7 px-2">Rules</Label>
        <div className="mt-2 space-y-2 px-2 text-[12px] text-(--palette-text)/80">
          <div className="flex items-start gap-2"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-emerald-500" />Under $50, low risk: refunded at once</div>
          <div className="flex items-start gap-2"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-amber-500" />Otherwise: fraud check, then Finance approves</div>
          <div className="flex items-start gap-2"><span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-red-500" />Radar over 65: declined unless overridden</div>
        </div>
        <div className="mt-auto rounded-md border border-(--palette-line) bg-white p-3">
          <div className="flex items-center gap-2"><Logo name="Stripe" size={20} radius={0.2} /><span className="text-[12px] font-semibold">Stripe</span><span className="ml-auto size-1.5 rounded-full bg-emerald-500" /></div>
          <div className="mt-1.5 text-[11px] leading-snug text-(--palette-muted)">Refunds and Radar scores from acct_1N…{brand.name.slice(0, 3).toUpperCase()}</div>
        </div>
      </nav>

      {/* queue */}
      <section className="flex min-w-0 flex-1 flex-col max-md:hidden">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-(--palette-line) bg-white/70 px-5">
          <h1 className="shrink-0 whitespace-nowrap! text-[22px] font-black tracking-[-0.03em]">Refund queue</h1>
          <Label className="mt-1 whitespace-nowrap">Oct 13 · 14:12</Label>
          <div className="relative ml-auto w-64 @max-7xl:w-44">
            <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-(--palette-muted)" />
            <Input aria-label="Search refunds" className="h-8 rounded-sm border-(--palette-line) bg-white pl-8 text-[13px]" placeholder="Search customer, order, reason" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Button variant="outline" size="sm" className="rounded-sm border-(--palette-line)" aria-label="Filter"><Filter />Filter</Button>
          <Button size="sm" className="rounded-sm" aria-label="New refund"><Undo2 />New refund</Button>
        </header>

        {fresh ? (
          <Empty className="flex-1">
            <EmptyHeader>
              <EmptyMedia><IconStack aria-hidden="true" className="h-24 w-22 text-primary"><Inbox className="size-5 text-primary" /></IconStack></EmptyMedia>
              <EmptyTitle className="text-[28px] font-black tracking-[-0.03em]">0 refunds yet</EmptyTitle>
              <EmptyDescription>Requests made in {brand.name} land here.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : <>
        {/* totals */}
        <div className="grid shrink-0 grid-cols-4 border-b border-(--palette-line) bg-white/40">
          {[
            ['Waiting on Finance', usd0(sum('needs')), `${count('needs').length} requests`, 'text-primary'],
            ['Approved, sending', usd0(sum('approved')), `${count('approved').length} in Stripe`, ''],
            ['Issued this month', usd0(18240 + sum('issued')), '+12% on September', ''],
            ['Median to approve', '3h 41m', 'target under 4h', ''],
          ].map(([k, v, s, tone], i) => (
            <div key={k} className={cn('min-w-0 px-5 py-3 @max-7xl:px-4', i && 'border-l border-(--palette-line)')}>
              <Label className="block truncate">{k}</Label>
              <div className={cn('mt-0.5 whitespace-nowrap text-[26px] @max-7xl:text-[22px] font-black leading-none tracking-[-0.03em] tabular-nums', tone)}>{v}</div>
              <div className="mt-1 truncate text-[11.5px] text-(--palette-muted)">{s}</div>
            </div>
          ))}
        </div>

        {/* the state chips: the queue filtered by its status, colour-coded */}
        <div className="flex shrink-0 items-center gap-3 border-b border-(--palette-line) bg-white/40 px-5 py-2">
          <Filters fields={fields(rows)} query={query} onQueryChange={setQuery} />
          <span className="ml-auto whitespace-nowrap [font-family:var(--font-mono)] text-[11px] text-(--palette-muted) @max-7xl:hidden">{usd(shown.reduce((a, r) => a + r.amount, 0))} in view</span>
        </div>

        {/* list */}
        <div className="min-h-0 flex-1 overflow-hidden p-3">
          <Queue rows={shown} selected={selected} onSelect={setSelected} />
        </div>
        </>}
        <footer className="flex h-9 shrink-0 items-center gap-4 overflow-hidden whitespace-nowrap border-t border-(--palette-line) bg-white/60 px-5 text-[11.5px] text-(--palette-muted)">
          {!fresh && <span className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-emerald-500" />14 refunded automatically today · $412.40</span>}
          <span>Workflow <span className="[font-family:var(--font-mono)]">refund.yaml</span> · published</span>
          <span className="ml-auto @max-7xl:hidden">Finance: {data.people.approver.name}, {data.people.analyst.name}</span>
        </footer>
      </section>

      {sel && <Detail r={sel} onApprove={() => { set(sel.id, 'approved'); toast(`Refund sent via Stripe · ${usd(sel.amount)}`, { description: `${sel.customer} · order #${sel.id}`, action: { label: 'Undo', onClick: () => set(sel.id, 'needs') } }) }} onDecline={() => set(sel.id, 'declined')} />}
    </div>
  )
}

function Detail({ r, onApprove, onDecline }: { r: Refund; onApprove: () => void; onDecline: () => void }) {
  const dana = data.people.approver.name
  const [chip, chipTone] = statusChip[r.status]
  const subtotal = r.lines.reduce((a, [, q, p]) => a + q * p, 0)
  const events: { t: string; who: string; what: string; tone: string; logo?: string; quote?: string; phase?: number }[] = [
    { t: `${r.age} ago`, who: r.by, what: `Requested ${usd(r.amount)} · ${r.reason.toLowerCase()}`, tone: 'bg-(--palette-text)', quote: r.note },
    { t: `${r.age} ago`, who: 'customers.getRisk', what: `Risk ${r.risk} · ${r.signal}`, tone: riskTone[r.risk] },
    { t: `${r.age} ago`, who: 'Stripe Radar', what: `Fraud score ${r.radar}`, tone: 'bg-indigo-500', logo: 'Stripe' },
  ]
  if (r.status === 'needs') events.push({ t: 'now', who: 'Finance', what: `Waiting for approval · asked ${dana}`, tone: 'bg-amber-500' })
  if (r.status !== 'needs' && r.status !== 'declined') events.push({ t: 'just now', who: dana, what: 'Approved', tone: 'bg-primary', quote: r.id === '48213' ? 'Long-time customer, approve.' : undefined })
  if (r.status === 'approved') events.push({ t: 'now', who: 'stripe.refunds.create', what: 'Sending to Stripe…', tone: 'bg-primary/40', logo: 'Stripe' })
  if (r.status === 'issued') events.push({ t: 'just now', who: 'stripe.refunds.create', what: `Refund issued · re_3PqL${r.id.slice(2)}x · customer notified`, tone: 'bg-emerald-500', logo: 'Stripe' })
  if (r.status === 'declined') events.push({ t: 'just now', who: dana, what: 'Declined · customer told why', tone: 'bg-zinc-500' })
  events.forEach((e, i) => { e.phase = i === 0 ? 1 : i < 3 ? 2 : e.who === 'Finance' || e.what === 'Approved' ? 3 : 4 })
  const phases = ['Requested', 'Risk checked', 'Awaiting approval', r.status === 'declined' ? 'Declined' : 'Refunded']
  // The phase it is in: waiting is the third; sending is the fourth, running; issued or declined, all done.
  const current = r.status === 'needs' ? 3 : r.status === 'approved' ? 4 : 5
  const radarTone = r.radar > 65 ? 'bg-red-500' : r.radar > 30 ? 'bg-amber-500' : 'bg-emerald-500'

  return (
    <aside className="flex w-[560px] @max-7xl:w-[460px] shrink-0 flex-col max-md:w-full max-md:border-l-0 border-l border-(--palette-line) bg-white">
      <div className="border-b border-(--palette-line) px-6 pb-4 pt-5">
        <div className="flex items-center gap-2">
          <Label>Refund · order #{r.id}</Label>
          <span className={cn('ml-auto inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-[11.5px] font-semibold', chipTone)}>
            {r.status === 'issued' ? <Check className="size-3" strokeWidth={3} /> : r.status === 'needs' ? <Clock className="size-3" /> : r.status === 'declined' ? <X className="size-3" /> : <ArrowUpRight className="size-3" />}{chip}
          </span>
        </div>
        <div className="mt-2 flex items-end justify-between gap-4">
          <div className="flex items-center gap-3">
            <Mark name={r.customer} className="size-11 rounded-md text-[15px]" />
            <div>
              <h2 className="text-[26px] font-black leading-none tracking-[-0.03em]">{r.customer}</h2>
              <div className="mt-1.5 flex items-center gap-1.5 text-[12px] text-(--palette-muted)"><Mail className="size-3" />billing@{r.customer.toLowerCase().split(' ')[0]}.com · customer since {r.since}</div>
            </div>
          </div>
          <div className="text-right"><div className="text-[30px] font-black leading-none tracking-[-0.03em] tabular-nums">{usd(r.amount)}</div><Label className="mt-1 block">{r.reason}</Label></div>
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-auto px-6 py-4">
        {/* risk and fraud */}
        <div className="grid grid-cols-2 gap-3">
          <div className={cn('rounded-md border p-3', r.risk === 'high' ? 'border-red-500/30 bg-red-500/[.04]' : r.risk === 'medium' ? 'border-amber-500/35 bg-amber-500/[.05]' : 'border-emerald-600/25 bg-emerald-500/[.04]')}>
            <div className="flex items-center gap-1.5"><AlertTriangle className={cn('size-3.5', riskText[r.risk])} /><Label className={riskText[r.risk]}>Risk · {r.risk}</Label></div>
            <div className="mt-1.5 text-[15px] font-bold leading-tight tracking-tight">{r.signal}</div>
            <div className="mt-2.5 flex gap-[3px]" aria-label="Refunds in the last 90 days">
              {Array.from({ length: 13 }, (_, i) => <span key={i} className={cn('h-3 flex-1 rounded-[1px]', [2, 7, 11, 12].slice(0, r.refunds90).includes(i) ? riskTone[r.risk] : 'bg-black/[.07]')} />)}
            </div>
            <div className="mt-1 flex justify-between [font-family:var(--font-mono)] text-[9.5px] text-(--palette-muted)"><span>90 DAYS AGO</span><span>{r.refunds90} REFUNDS</span><span>TODAY</span></div>
          </div>
          <div className="rounded-md border border-(--palette-line) p-3">
            <div className="flex items-center gap-1.5"><Logo name="Stripe" size={16} radius={0.2} /><Label>Stripe Radar</Label></div>
            <div className="mt-1 flex items-baseline gap-1.5"><span className="text-[28px] font-black leading-none tracking-[-0.03em] tabular-nums">{r.radar}</span><span className="text-[12px] text-(--palette-muted)">/ 100 · {r.radar > 65 ? 'elevated' : r.radar > 30 ? 'review' : 'normal'}</span></div>
            <div className="relative mt-2.5 h-2 rounded-[2px] bg-gradient-to-r from-emerald-500/25 via-amber-500/25 to-red-500/30">
              <span className={cn('absolute -top-1 h-4 w-[3px] rounded-[1px]', radarTone)} style={{ left: `${r.radar}%` }} />
            </div>
            <div className="mt-1.5 text-[11.5px] text-(--palette-muted)">{r.radar > 65 ? 'Card and device seen on disputed charges' : 'No signals on card, device or IP'}</div>
          </div>
        </div>

        {/* order */}
        <div className="rounded-md border border-(--palette-line)">
          <div className="flex items-center gap-2 border-b border-(--palette-line) px-3 py-2"><Package className="size-3.5 text-(--palette-muted)" /><Label>Order #{r.id}</Label><span className="ml-auto [font-family:var(--font-mono)] text-[10.5px] text-(--palette-muted)">ch_3Pq{r.id}Lk · Visa ••4242</span></div>
          {r.lines.map(([name, q, p]) => (
            <div key={name} className="flex items-center gap-3 border-b border-(--palette-line)/60 px-3 py-2 text-[13px] last:border-0">
              <span className="flex-1">{name}</span><span className="[font-family:var(--font-mono)] text-[11.5px] text-(--palette-muted)">{q} × {usd(p)}</span><span className="w-20 text-right font-semibold tabular-nums">{usd(q * p)}</span>
            </div>
          ))}
          <div className="flex items-center justify-between bg-black/[.025] px-3 py-2 text-[13px]"><span className="text-(--palette-muted)">Refunding {subtotal === r.amount ? 'the whole order' : 'part of the order'}</span><span className="font-bold tabular-nums">{usd(r.amount)}</span></div>
        </div>

        {/* customer */}
        <div className="grid grid-cols-3 divide-x divide-(--palette-line) rounded-md border border-(--palette-line)">
          {[['Lifetime value', r.ltv], ['Refunds, 90d', String(r.refunds90)], ['Plan', r.ltv.length > 7 ? 'Enterprise' : 'Business']].map(([k, v]) => <div key={k} className="px-3 py-2"><Label>{k}</Label><div className="text-[15px] font-bold tabular-nums">{v}</div></div>)}
        </div>

        {/* the case, in its four phases; each phase's events under it */}
        <Stepper value={current} indicators={{ completed: <Check className="size-3" strokeWidth={3} />, loading: <Loader2 className="size-3 animate-spin" /> }} aria-label="Refund phases">
          <Label>Case</Label>
          <StepperNav className="mt-2.5">
            {phases.map((ph, i) => (
              <StepperItem key={ph} step={i + 1} loading={i + 1 === current && r.status === 'approved'} className="relative flex-1 items-start">
                <StepperTrigger className="w-full flex-col items-start gap-1.5">
                  <StepperIndicator className="size-5 rounded-[3px] data-[state=active]:bg-primary data-[state=completed]:bg-(--palette-text) data-[state=inactive]:bg-black/[.08] data-[state=inactive]:text-(--palette-muted)">{i + 1}</StepperIndicator>
                  <StepperTitle className="text-[12px] font-semibold leading-tight">{ph}</StepperTitle>
                </StepperTrigger>
                {i < phases.length - 1 && <StepperSeparator className="absolute left-7 right-2 top-2.5 m-0 h-px w-auto bg-(--palette-line) group-data-[state=completed]/step:bg-(--palette-text)" />}
              </StepperItem>
            ))}
          </StepperNav>
          <StepperPanel className="mt-3">
            {phases.map((ph, i) => (
              <StepperContent key={ph} value={i + 1} forceMount className={cn('space-y-2.5', i + 1 !== Math.min(current, 4) && 'hidden')}>
                {events.filter((e) => e.phase === Math.min(i + 1, 4)).map((e, j) => (
                  <div key={j} className="rounded-sm border border-(--palette-line) px-3 py-2">
                    <div className="flex items-baseline gap-2"><span className="text-[13px] font-semibold">{e.what}</span><span className="ml-auto shrink-0 [font-family:var(--font-mono)] text-[10.5px] text-(--palette-muted)">{e.t}</span></div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-(--palette-muted)">
                      {e.logo ? <Logo name={e.logo} size={14} radius={0.2} /> : data.apps.refunds.faces[e.who] ? <Face name={e.who} className="size-4 text-[7px]" /> : <span className="flex size-4 items-center justify-center rounded-[3px] bg-black/[.06]"><ChevronRight className="size-2.5" /></span>}
                      <span className={cn(!data.apps.refunds.faces[e.who] && '[font-family:var(--font-mono)]')}>{e.who}</span>
                    </div>
                    {e.quote && <div className="mt-1.5 border-l-2 border-(--palette-line) pl-2.5 text-[12.5px] italic text-(--palette-text)/75">“{e.quote}”</div>}
                  </div>
                ))}
              </StepperContent>
            ))}
          </StepperPanel>
        </Stepper>
      </div>

      <div className="flex shrink-0 items-center gap-2 border-t border-(--palette-line) bg-[color-mix(in_oklab,var(--palette-line)_15%,white)] px-6 py-3">
        {r.status === 'needs' ? (
          <>
            <div className="mr-auto flex min-w-0 items-center gap-2 whitespace-nowrap text-[12px] text-(--palette-muted)"><Face name={dana} /><span className="truncate">Approving as {dana}</span></div>
            <Button variant="outline" className="h-9 rounded-sm border-(--palette-line) px-4" aria-label={`Decline refund ${r.id}`} onClick={onDecline}><X />Decline</Button>
            <Button className="h-9 rounded-sm px-4 font-semibold" aria-label={`Approve refund ${r.id}`} onClick={onApprove}><Check />Approve {usd(r.amount)}</Button>
          </>
        ) : (
          <div className="flex w-full items-center gap-2 text-[12.5px]">
            {r.status === 'declined' ? <X className="size-4 text-(--palette-muted)" /> : r.status === 'approved' ? <BadgeDollarSign className="size-4 text-primary" /> : <Check className="size-4 text-emerald-600" />}
            <span className="font-medium">{r.status === 'declined' ? `Declined by ${dana}` : r.status === 'approved' ? 'Approved · sending to Stripe' : `${usd(r.amount)} refunded to Visa ••4242`}</span>
            <Button variant="ghost" size="sm" className="ml-auto rounded-sm" aria-label="Refund settings"><Settings2 />Details</Button>
          </div>
        )}
      </div>
    </aside>
  )
}
