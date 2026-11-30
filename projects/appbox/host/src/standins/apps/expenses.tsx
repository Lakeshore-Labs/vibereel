// Stand-in: the Expenses app. Reports to approve and the member's own, and the selected report's receipts
// (drawn in CSS), policy flags and totals by category; Approve and Reject change it in place.
import { useMemo, useState, type CSSProperties } from 'react'
import { useTable, type ColumnDef } from '@tanstack/react-table'
import { DataGrid, DataGridContainer, dataGridFeatures, type DataGridFeatures } from '@/components/reui/data-grid/data-grid'
import { DataGridTable, DataGridTableFootRow, DataGridTableFootRowCell } from '@/components/reui/data-grid/data-grid-table'
import { Alert, AlertDescription, AlertTitle } from '@/components/reui/alert'
import { Badge } from '@/components/reui/badge'
import { FileType } from '@/components/reui/file-type'
import { Donut } from '../kit'
import { Button, Input } from '@appbox/platform-web'
import { AlertTriangle, Check, CreditCard, FileWarning, Inbox, Paperclip, Plus, ReceiptText, Search, Settings2, ShieldCheck, X } from 'lucide-react'
import { brand, data } from '@/brand'
import type { ExpenseCat as Cat, ExpenseLine as Line, Report, ReportStatus as Status } from '../../../../data'
import { cn } from '@/lib/utils'

const catTone: Record<Cat, string> = { Flights: 'bg-primary', Lodging: 'bg-(--palette-text)', Meals: 'bg-(--palette-body)', Ground: 'bg-(--palette-muted)', Software: 'bg-(--palette-line)', Other: 'bg-(--palette-line)' }
const statusChip: Record<Status, [string, string]> = {
  pending: ['Awaiting you', 'border-amber-500/30 bg-amber-500/10 text-amber-800'],
  approved: ['Approved', 'border-emerald-600/25 bg-emerald-500/10 text-emerald-800'],
  rejected: ['Returned', 'border-red-600/25 bg-red-500/10 text-red-800'],
  draft: ['Draft', 'border-(--palette-line) bg-black/[.04] text-(--palette-muted)'],
  paid: ['Reimbursed', 'border-emerald-600/25 bg-emerald-500/10 text-emerald-800'],
}
const catFill: Record<Cat, string> = { Flights: 'var(--primary)', Lodging: 'var(--chart-1)', Meals: 'var(--chart-5)', Ground: 'var(--chart-3)', Software: 'var(--chart-4)', Other: 'var(--chart-4)' }
const usd = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const sum = (r: Report) => r.lines.reduce((a, l) => a + l.amount, 0)
const tones = ['bg-teal-700', 'bg-violet-600', 'bg-sky-700', 'bg-amber-700', 'bg-emerald-700', 'bg-indigo-700', 'bg-rose-700']
const Face = ({ name, className }: { name: string; className?: string }) => <span className={cn('inline-flex size-7 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white', name === data.people.approver.name ? 'bg-primary' : tones[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % tones.length], className)}>{name.split(' ').map((p) => p[0]).join('')}</span>
const Label = ({ children, className }: { children: React.ReactNode; className?: string }) => <span className={cn('[font-family:var(--font-mono)] text-[10px] font-medium uppercase tracking-[0.12em] text-(--palette-muted)', className)}>{children}</span>

// A receipt thumbnail: paper, a torn bottom edge, the merchant and a few printed lines.
function Receipt({ l, big }: { l: Line; big?: boolean }) {
  if (l.noReceipt) return <span className={cn('flex shrink-0 items-center justify-center rounded-[2px] border border-dashed border-red-400/70 bg-red-500/[.04] text-red-500', big ? 'h-24 w-[72px]' : 'h-11 w-[34px]')}><FileWarning className="size-3.5" /></span>
  const n = l.merchant.length % 3
  return (
    <span className={cn('relative block shrink-0 bg-white px-[4px] pt-[4px] shadow-[0_1px_2px_rgba(20,24,27,.18),0_0_0_1px_rgba(20,24,27,.06)]', big ? 'h-24 w-[72px]' : 'h-11 w-[34px]', n === 1 ? '-rotate-2' : n === 2 ? 'rotate-1' : '')}
      style={{ clipPath: 'polygon(0 0,100% 0,100% 94%,90% 100%,80% 94%,70% 100%,60% 94%,50% 100%,40% 94%,30% 100%,20% 94%,10% 100%,0 94%)' }}>
      <span className="mx-auto block h-[3px] w-2/3 rounded-full bg-(--palette-text)/70" />
      {[0.9, 0.7, 0.8, 0.6].map((w, i) => <span key={i} className="mt-[3px] block h-px bg-(--palette-text)/25" style={{ width: `${w * 100}%` }} />)}
      <span className="mt-[4px] block h-[2px] w-full bg-(--palette-text)/60" />
      <span className="mt-[3px] ml-auto block h-[3px] w-1/2 bg-(--palette-text)/80" />
    </span>
  )
}

export function ExpensesApp() {
  const { reports } = data.apps.expenses
  const [rows, setRows] = useState(reports)
  const [tab, setTab] = useState<'approve' | 'mine'>('approve')
  const [selected, setSelected] = useState('EXP-3318')
  const [query, setQuery] = useState('')
  const shown = rows.filter((r) => (tab === 'mine' ? r.mine : !r.mine) && (r.title + r.who + r.id).toLowerCase().includes(query.toLowerCase()))
  const sel = rows.find((r) => r.id === selected)!
  const set = (status: Status) => setRows((rs) => rs.map((r) => (r.id === sel.id ? { ...r, status } : r)))
  const pending = rows.filter((r) => r.status === 'pending')
  const theme = { background: `linear-gradient(color-mix(in oklab, var(--palette-text) 4%, transparent) 1px, transparent 1px) 0 0/40px 40px, linear-gradient(90deg, color-mix(in oklab, var(--palette-text) 4%, transparent) 1px, transparent 1px) 0 0/40px 40px, var(--palette-background)` } as CSSProperties

  return (
    <div className="flex h-full overflow-hidden text-(--palette-text)" style={theme}>
      <nav className="flex w-[200px] shrink-0 flex-col border-r border-(--palette-line) bg-white/60 px-3 py-4">
        <div className="flex items-center gap-2.5 px-2">
          <span className="flex size-8 items-center justify-center rounded-sm bg-(--palette-text) text-white"><ReceiptText className="size-4" /></span>
          <div className="leading-tight"><div className="text-[15px] font-extrabold tracking-tight">Expenses</div><Label className="text-[9px]">{brand.name} · Finance</Label></div>
        </div>
        <Button className="mt-5 h-8 w-full rounded-sm" aria-label="New report"><Plus />New report</Button>
        <div className="mt-4 space-y-0.5">
          {([[Inbox, 'To approve', 'approve', pending.length], [ReceiptText, 'My reports', 'mine', rows.filter((r) => r.mine).length], [CreditCard, 'Cards'], [ShieldCheck, 'Policy'], [Settings2, 'Settings']] as [typeof Inbox, string, string?, number?][]).map(([I, l, t, n]) => (
            <button key={l} aria-label={l} onClick={() => t && setTab(t as 'approve' | 'mine')} className={cn('flex w-full items-center gap-2.5 rounded-sm px-2 py-1.5 text-[13px] font-medium', t === tab ? 'bg-(--palette-text) text-white' : 'text-(--palette-text)/75 hover:bg-black/[.04]')}>
              <I className="size-4" strokeWidth={1.9} />{l}{n !== undefined && <span className={cn('ml-auto [font-family:var(--font-mono)] text-[11px]', t === tab ? 'text-white/70' : 'text-(--palette-muted)')}>{n}</span>}
            </button>
          ))}
        </div>
        <div className="mt-auto rounded-md border border-(--palette-line) bg-white p-3">
          <Label>October spend</Label>
          <div className="mt-1 text-[22px] font-black tracking-tight tabular-nums">$48,210</div>
          <div className="mt-2 h-1.5 rounded-full bg-black/[.06]"><div className="h-1.5 w-[62%] rounded-full bg-primary" /></div>
          <div className="mt-1.5 text-[11px] text-(--palette-muted)">62% of $78k budget</div>
        </div>
      </nav>

      <section className="flex w-[380px] shrink-0 flex-col border-r border-(--palette-line)">
        <header className="border-b border-(--palette-line) bg-white/70 px-4 pb-3 pt-4">
          <h1 className="text-[22px] font-black tracking-[-0.03em]">{tab === 'approve' ? 'To approve' : 'My reports'}</h1>
          <div className="text-[12px] text-(--palette-muted)">{tab === 'approve' ? `${pending.length} reports · ${usd(pending.reduce((a, r) => a + sum(r), 0))} waiting on you` : `${data.people.approver.name} · reimbursed to ••7721`}</div>
          <div className="relative mt-3">
            <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-(--palette-muted)" />
            <Input aria-label="Search reports" className="h-8 rounded-sm border-(--palette-line) bg-white pl-8 text-[13px]" placeholder="Search reports" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-auto">
          {shown.map((r) => {
            const flags = r.lines.filter((l) => l.flag).length
            const [chip, chipTone] = statusChip[r.status]
            return (
              <button key={r.id} aria-label={`Open ${r.title}`} onClick={() => setSelected(r.id)} className={cn('block w-full border-b border-(--palette-line) px-4 py-3 text-left', r.id === selected ? 'bg-white shadow-[inset_3px_0_0_var(--color-primary)]' : 'hover:bg-white/60')}>
                <div className="flex items-center gap-2.5">
                  <Face name={r.who} />
                  <div className="min-w-0 flex-1"><div className="truncate text-[13.5px] font-bold leading-tight">{r.title}</div><div className="text-[11.5px] text-(--palette-muted)">{r.who} · {r.dates}</div></div>
                  <div className="text-right"><div className="text-[14px] font-extrabold tabular-nums">{usd(sum(r))}</div><div className="[font-family:var(--font-mono)] text-[10px] text-(--palette-muted)">{r.lines.length} ITEMS</div></div>
                </div>
                <div className="mt-2 flex items-center gap-2 pl-[38px]">
                  <span className={cn('rounded-sm border px-1.5 py-px text-[10.5px] font-semibold', chipTone)}>{chip}</span>
                  {flags > 0 && <span className="flex items-center gap-1 text-[11px] font-medium text-primary"><AlertTriangle className="size-3" />{flags} flag{flags > 1 && 's'}</span>}
                  <span className="ml-auto [font-family:var(--font-mono)] text-[10.5px] text-(--palette-muted)">{r.id}</span>
                </div>
              </button>
            )
          })}
        </div>
      </section>

      <Detail r={sel} onSet={set} />
    </div>
  )
}

function Detail({ r, onSet }: { r: Report; onSet: (s: Status) => void }) {
  const total = sum(r)
  const flags = r.lines.filter((l) => l.flag)
  const cats = (Object.keys(catTone) as Cat[]).map((c) => [c, r.lines.filter((l) => l.cat === c).reduce((a, l) => a + l.amount, 0)] as const).filter(([, v]) => v > 0)
  const [chip, chipTone] = statusChip[r.status]
  return (
    <main className="flex min-w-0 flex-1 flex-col bg-white">
      <div className="border-b border-(--palette-line) px-7 pb-4 pt-5">
        <div className="flex items-center gap-2"><Label>{r.id} · {r.team} · {r.dates}</Label><span className={cn('ml-auto rounded-sm border px-2 py-0.5 text-[11.5px] font-semibold', chipTone)}>{chip}</span></div>
        <div className="mt-2 flex items-end gap-4">
          <div className="flex items-center gap-3">
            <Face name={r.who} className="size-11 text-[14px]" />
            <div><h2 className="text-[28px] font-black leading-none tracking-[-0.035em]">{r.title}</h2><div className="mt-1.5 text-[12.5px] text-(--palette-muted)">Submitted by {r.who} · {r.who.split(' ')[0].toLowerCase()}@{brand.domain}</div></div>
          </div>
          <div className="ml-auto text-right"><div className="text-[32px] font-black leading-none tracking-[-0.035em] tabular-nums">{usd(total)}</div><Label className="mt-1 block">Total · {r.lines.length} receipts</Label></div>
        </div>
        {/* by category: a donut and its legend */}
        <div className="mt-4 flex items-center gap-5">
          <Donut slices={cats.map(([c, v]) => ({ name: c, value: v, fill: catFill[c] }))} total={`$${Math.round(total).toLocaleString('en-US')}`} label="by category" className="h-[124px] w-[124px] shrink-0" />
          <div className="grid max-w-[520px] flex-1 grid-cols-2 gap-x-8 gap-y-1.5">{cats.map(([c, v], k) => <span key={c} className="flex items-center gap-1.5 text-[12.5px]"><span className={cn('size-2.5 rounded-[2px]', catTone[c])} />{c}<span className="ml-auto font-semibold tabular-nums">{usd(v)}</span></span>)}</div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        {flags.length > 0 && (
          <Alert variant="warning" className="mx-7 mt-4 w-auto rounded-md border-primary/30 bg-primary/[.05] [&>svg]:text-primary">
            <AlertTriangle />
            <AlertTitle className="text-[13px] font-bold">{flags.length} policy flag{flags.length > 1 && 's'} on this report</AlertTitle>
            <AlertDescription className="truncate text-[12.5px]">{flags.map((l) => l.flag).join(' · ')}</AlertDescription>
          </Alert>
        )}
        <div className="px-7 py-3"><Lines r={r} /></div>
      </div>

      <div className="flex shrink-0 items-center gap-2 border-t border-(--palette-line) bg-[color-mix(in_oklab,var(--palette-line)_15%,white)] px-7 py-3">
        {r.status === 'pending' ? (
          <>
            <span className="mr-auto flex items-center gap-2 text-[12px] text-(--palette-muted)"><Face name={data.people.approver.name} className="size-5 text-[8px]" />Approving as {data.people.approver.name} · paid in Friday's run</span>
            <Button variant="outline" className="h-9 rounded-sm border-(--palette-line) px-4" aria-label={`Reject ${r.title}`} onClick={() => onSet('rejected')}><X />Return</Button>
            <Button className="h-9 rounded-sm px-4 font-semibold" aria-label={`Approve ${r.title}`} onClick={() => onSet('approved')}><Check />Approve {usd(total)}</Button>
          </>
        ) : (
          <span className="flex items-center gap-2 text-[12.5px] font-medium">
            {r.status === 'rejected' ? <><X className="size-4 text-red-600" />Returned to {r.who} with notes</> : r.status === 'draft' ? <>Draft · not submitted</> : <><Check className="size-4 text-emerald-600" />{r.status === 'paid' ? 'Reimbursed' : `Approved by Dana Okafor · paid in Friday's run`}</>}
          </span>
        )}
      </div>
    </main>
  )
}

// The report's lines as a data grid: receipt, merchant with its file, date, category, amount, flag; a summary footer.
function Lines({ r }: { r: Report }) {
  const columns = useMemo<ColumnDef<DataGridFeatures, Line>[]>(() => [
    { id: 'receipt', header: 'Receipt', cell: ({ row }) => <Receipt l={row.original} />, size: 64 },
    { accessorKey: 'merchant', header: 'Merchant', cell: ({ row }) => <div><div className="font-semibold">{row.original.merchant}</div><div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-(--palette-muted)">{row.original.noReceipt ? 'No receipt attached' : <><FileType type={row.original.amount > 200 ? 'pdf' : 'jpg'} variant="light" className="size-4" aria-hidden="true" />{row.original.merchant.toLowerCase().replace(/[^a-z]+/g, '-')}.{row.original.amount > 200 ? 'pdf' : 'jpg'}</>}</div></div>, size: 230 },
    { accessorKey: 'date', header: 'Date', cell: ({ row }) => <span className="[font-family:var(--font-mono)] text-[11.5px] text-(--palette-text)/70">{row.original.date}</span>, size: 90 },
    { accessorKey: 'cat', header: 'Category', cell: ({ row }) => <Badge variant="outline" className="rounded-sm"><span className={cn('size-2 rounded-[2px]', catTone[row.original.cat])} />{row.original.cat}</Badge>, size: 110 },
    { accessorKey: 'amount', header: () => <span className="block text-right">Amount</span>, cell: ({ row }) => <span className="block text-right font-semibold tabular-nums">{usd(row.original.amount)}</span>, size: 100 },
    { id: 'flag', header: '', cell: ({ row }) => row.original.flag ? <span className="flex items-center gap-1 text-[11.5px] font-medium text-primary"><AlertTriangle className="size-3 shrink-0" /><span className="truncate">{row.original.flag}</span></span> : null, size: 170 },
  ], [])
  const table = useTable({ features: dataGridFeatures, columns, data: r.lines, getRowId: (l: Line) => l.merchant + l.date })
  return (
    <DataGrid table={table} recordCount={r.lines.length} tableLayout={{ dense: true, headerBackground: true, width: 'auto' }}>
      <DataGridContainer className="rounded-sm border-(--palette-line)">
        <DataGridTable footerContent={
          <DataGridTableFootRow>
            <DataGridTableFootRowCell colSpan={4}><span className="block text-right text-[12px] text-(--palette-muted)">Reimbursable to {r.who.split(' ')[0]}</span></DataGridTableFootRowCell>
            <DataGridTableFootRowCell><span className="block text-right text-[15px] font-black tabular-nums">{usd(sum(r))}</span></DataGridTableFootRowCell>
            <DataGridTableFootRowCell />
          </DataGridTableFootRow>
        } />
      </DataGridContainer>
    </DataGrid>
  )
}
