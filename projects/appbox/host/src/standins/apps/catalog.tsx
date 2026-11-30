// Stand-in: the Book Catalog app. Covers drawn in CSS, filtered by genre, format and stock; the selected
// book's ISBN, price, stock in each warehouse and sales, and a reorder that turns into a purchase order.
import { useMemo, useState, type CSSProperties } from 'react'
import { useTable, type ColumnDef } from '@tanstack/react-table'
import { DataGrid, DataGridContainer, dataGridFeatures, type DataGridFeatures } from '@/components/reui/data-grid/data-grid'
import { DataGridTable } from '@/components/reui/data-grid/data-grid-table'
import { Rating } from '@/components/reui/rating'
import { Checkbox } from '@/components/ui/checkbox'
import { Switch } from '@/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Phases } from '../kit'
import { Button, Input } from '@appbox/platform-web'
import { ArrowUpDown, BookOpen, Check, Grid3X3, List, PackagePlus, Search, Truck, Warehouse } from 'lucide-react'
import { brand, data } from '@/brand'
import type { Book, BookFormat as Format } from '../../../../data'
import { Logo } from '../../../../logos'
import { cn } from '@/lib/utils'

const digital = (b: Book) => b.format === 'Ebook' || b.format === 'Audio'
const total = (b: Book) => (digital(b) ? Infinity : b.stock.reduce((a, n) => a + n, 0))
const Label = ({ children, className }: { children: React.ReactNode; className?: string }) => <span className={cn('[font-family:var(--font-mono)] text-[10px] font-medium uppercase tracking-[0.12em] text-(--palette-muted)', className)}>{children}</span>

// A cover: the book's colours and one of six layouts, the title set large.
function Cover({ b, big }: { b: Book; big?: boolean }) {
  const s = big ? 1.75 : 1
  const title = { color: b.fg, fontSize: 17 * s * (b.title.length > 22 ? 0.66 : b.title.length > 14 ? 0.86 : 1), lineHeight: 1.02 } as CSSProperties
  return (
    <div className="relative aspect-[2/3] w-full overflow-hidden rounded-[3px] shadow-[0_1px_0_rgba(0,0,0,.08),0_10px_22px_-12px_rgba(20,24,27,.55)]" style={{ background: b.bg }}>
      <div className="absolute inset-y-0 left-0 w-[5%] bg-gradient-to-r from-black/25 via-white/10 to-transparent" />
      {b.style === 'circle' && <div className="absolute left-1/2 top-[38%] aspect-square w-[64%] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: b.accent }} />}
      {b.style === 'stripe' && <div className="absolute inset-x-0 top-[44%] space-y-[4%]">{[0, 1, 2, 3].map((i) => <div key={i} className="h-[6px]" style={{ background: b.accent, opacity: 1 - i * 0.22, height: 6 * s }} />)}</div>}
      {b.style === 'grid' && <div className="absolute inset-x-[10%] top-[34%] grid grid-cols-4 gap-[6%]">{Array.from({ length: 12 }, (_, i) => <div key={i} className="aspect-square" style={{ background: i % 5 === 0 ? b.accent : b.fg, opacity: i % 5 === 0 ? 1 : 0.14 }} />)}</div>}
      {b.style === 'arch' && <div className="absolute bottom-[20%] left-1/2 h-[38%] w-[58%] -translate-x-1/2 rounded-t-full" style={{ background: b.accent, opacity: 0.9 }} />}
      {b.style === 'block' && <div className="absolute bottom-[18%] left-[10%] h-[4px] w-[30%]" style={{ background: b.accent, height: 4 * s }} />}
      {b.style === 'serif'
        ? <div className="absolute inset-x-[10%] top-[16%] text-center" style={{ ...title, fontFamily: 'Georgia, "Times New Roman", serif', fontStyle: 'italic', fontWeight: 400, fontSize: (title.fontSize as number) * 1.08 }}>{b.title}<div className="mx-auto mt-[10%] h-px w-1/3" style={{ background: b.accent }} /></div>
        : <div className={cn('absolute left-[10%] right-[10%] font-black uppercase tracking-[-0.03em]', b.style === 'circle' || b.style === 'arch' ? 'bottom-[30%]' : 'top-[9%]', b.style === 'arch' && 'bottom-[auto] top-[9%]')} style={title}>{b.title}</div>}
      <div className="absolute bottom-[7%] left-[10%] right-[10%] text-[9px] font-semibold uppercase tracking-[0.14em]" style={{ color: b.fg, opacity: 0.85, fontSize: 8.5 * s, fontFamily: 'var(--font-mono)' }}>{b.author}</div>
    </div>
  )
}

export function CatalogApp() {
  const { books, genres, formats } = data.apps.catalog
  const [genre, setGenre] = useState<string[]>([])
  const [format, setFormat] = useState<Format | 'All'>('All')
  const [inStock, setInStock] = useState(false)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState('The Long Haul')
  const [ordered, setOrdered] = useState<string[]>([])
  const shown = books.filter((b) => (!genre.length || genre.includes(b.genre)) && (format === 'All' || b.format === format) && (!inStock || total(b) > 0) && (b.title + b.author + b.isbn).toLowerCase().includes(query.toLowerCase()))
  const sel = books.find((b) => b.title === selected)!
  const theme = { background: `linear-gradient(color-mix(in oklab, var(--palette-text) 4%, transparent) 1px, transparent 1px) 0 0/40px 40px, linear-gradient(90deg, color-mix(in oklab, var(--palette-text) 4%, transparent) 1px, transparent 1px) 0 0/40px 40px, var(--palette-background)` } as CSSProperties

  return (
    <div className="flex h-full overflow-hidden text-(--palette-text)" style={theme}>
      {/* filters */}
      <aside className="flex w-[232px] shrink-0 flex-col border-r border-(--palette-line) bg-white/60">
        <div className="flex items-center gap-2.5 border-b border-(--palette-line) px-4 py-4">
          <span className="flex size-8 items-center justify-center rounded-sm bg-(--palette-text) text-white"><BookOpen className="size-4" /></span>
          <div className="leading-tight"><div className="text-[15px] font-extrabold tracking-tight">Book Catalog</div><Label className="text-[9px]">{brand.name} · Publishing</Label></div>
        </div>
        <div className="min-h-0 flex-1 space-y-6 overflow-auto px-4 py-4">
          <div>
            <div className="flex items-center"><Label>Genre</Label>{genre.length > 0 && <button aria-label="Clear genres" onClick={() => setGenre([])} className="ml-auto text-[11px] text-primary">Clear</button>}</div>
            <div className="mt-2 space-y-0.5">
              {genres.map((g) => {
                const on = genre.includes(g)
                return (
                  <label key={g} className="flex w-full cursor-pointer items-center gap-2.5 rounded-sm px-1 py-1 text-[13px] hover:bg-black/[.03]">
                    <Checkbox aria-label={`Genre ${g}`} checked={on} onCheckedChange={() => setGenre((gs) => (on ? gs.filter((x) => x !== g) : [...gs, g]))} className="size-3.5 rounded-[3px] data-[state=checked]:border-primary data-[state=checked]:bg-primary" />
                    {g}<span className="ml-auto [font-family:var(--font-mono)] text-[10.5px] text-(--palette-muted)">{books.filter((b) => b.genre === g).length * 23 + 4}</span>
                  </label>
                )
              })}
            </div>
          </div>
          <div>
            <Label>Format</Label>
            <ToggleGroup type="single" value={format} onValueChange={(v) => v && setFormat(v as Format | 'All')} variant="outline" size="sm" className="mt-2 grid w-full grid-cols-2 gap-1">
              {(['All', ...formats] as const).map((f) => <ToggleGroupItem key={f} value={f} aria-label={`Format ${f}`} className="rounded-sm border-(--palette-line) text-[12px] data-[state=on]:border-(--palette-text) data-[state=on]:bg-(--palette-text) data-[state=on]:text-white">{f}</ToggleGroupItem>)}
            </ToggleGroup>
          </div>
          <div>
            <Label>Availability</Label>
            <label className="mt-2 flex w-full items-center gap-2.5 text-[13px]"><Switch aria-label="In stock only" checked={inStock} onCheckedChange={setInStock} />In stock only</label>
          </div>
          <div>
            <Label>Price</Label>
            <div className="relative mt-3 h-1 rounded-full bg-(--palette-text)/15"><div className="absolute inset-y-0 left-[8%] right-[30%] rounded-full bg-(--palette-text)" /><span className="absolute -top-1.5 left-[8%] size-4 -translate-x-1/2 rounded-full border-2 border-(--palette-text) bg-white" /><span className="absolute -top-1.5 left-[70%] size-4 -translate-x-1/2 rounded-full border-2 border-(--palette-text) bg-white" /></div>
            <div className="mt-2 flex justify-between [font-family:var(--font-mono)] text-[10.5px] text-(--palette-muted)"><span>$10</span><span>$30</span></div>
          </div>
        </div>
        <div className="m-3 flex items-center gap-2 rounded-md border border-(--palette-line) bg-white p-2.5 text-[11px] text-(--palette-muted)"><Logo name="Shopify" size={18} radius={0.2} />Listed on the shop · synced 4m ago</div>
      </aside>

      {/* grid */}
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-(--palette-line) bg-white/70 px-6">
          <div><h1 className="text-[24px] font-black leading-none tracking-[-0.035em]">Catalog</h1><Label className="mt-1 block">{shown.length} of 1,284 titles</Label></div>
          <div className="relative ml-auto w-72">
            <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-(--palette-muted)" />
            <Input aria-label="Search titles" className="h-8 rounded-sm border-(--palette-line) bg-white pl-8 text-[13px]" placeholder="Title, author or ISBN" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <Button variant="outline" size="sm" className="rounded-sm border-(--palette-line)" aria-label="Sort"><ArrowUpDown />Bestselling</Button>
          <div className="flex rounded-sm border border-(--palette-line) bg-white p-0.5">
            <button aria-label="Grid view" className="flex size-7 items-center justify-center rounded-[2px] bg-(--palette-text) text-white"><Grid3X3 className="size-3.5" /></button>
            <button aria-label="List view" className="flex size-7 items-center justify-center text-(--palette-muted)"><List className="size-3.5" /></button>
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-auto px-6 py-5">
          <div className="grid grid-cols-6 gap-x-5 gap-y-6">
            {shown.map((b) => {
              const t = total(b)
              return (
                <button key={b.title} aria-label={`Open ${b.title}`} onClick={() => setSelected(b.title)} className="group text-left">
                  <div className={cn('rounded-[5px] p-[3px] transition-all', selected === b.title ? 'ring-2 ring-primary' : 'group-hover:-translate-y-0.5')}><Cover b={b} /></div>
                  <div className="mt-2 truncate text-[13px] font-bold leading-tight">{b.title}</div>
                  <div className="truncate text-[11.5px] text-(--palette-muted)">{b.author}</div>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="text-[12.5px] font-semibold tabular-nums">${b.price.toFixed(2)}</span>
                    <span className={cn('ml-auto flex items-center gap-1 [font-family:var(--font-mono)] text-[10px]', t === 0 ? 'text-red-700' : t < 20 ? 'text-primary' : 'text-(--palette-muted)')}>
                      <span className={cn('size-1.5 rounded-full', t === 0 ? 'bg-red-600' : t < 20 ? 'bg-primary' : 'bg-emerald-500')} />{t === Infinity ? b.format.toUpperCase() : t === 0 ? 'OUT' : t < 20 ? `${t} LEFT` : t}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      <Detail b={sel} ordered={ordered.includes(sel.title)} onReorder={() => setOrdered((o) => [...o, sel.title])} />
    </div>
  )
}

function Detail({ b, ordered, onReorder }: { b: Book; ordered: boolean; onReorder: () => void }) {
  const { warehouses } = data.apps.catalog
  const t = total(b)
  const max = Math.max(...b.sold)
  const low = !digital(b) && t < 60
  return (
    <aside className="flex w-[420px] shrink-0 flex-col border-l border-(--palette-line) bg-white">
      <div className="min-h-0 flex-1 overflow-auto">
        <div className="flex gap-5 border-b border-(--palette-line) bg-[color-mix(in_oklab,var(--palette-line)_18%,white)] p-5">
          <div className="w-[132px] shrink-0"><Cover b={b} /></div>
          <div className="min-w-0">
            <Label>{b.genre} · {b.format}</Label>
            <h2 className="mt-1 text-[24px] font-black leading-[1.02] tracking-[-0.03em]">{b.title}</h2>
            <div className="mt-1 text-[13px] text-(--palette-text)/75">{b.author}</div>
            <Rating rating={3.6 + (b.title.length % 14) / 10} size="sm" showValue className="mt-1.5 text-[11.5px] font-semibold" />
            <div className="mt-3 text-[28px] font-black tracking-[-0.03em] tabular-nums">${b.price.toFixed(2)}</div>
            <div className="text-[11.5px] text-(--palette-muted)">RRP · margin 41%</div>
          </div>
        </div>
        <div className="space-y-4 p-5">
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-(--palette-line) bg-(--palette-line)">
            {[['ISBN', b.isbn], ['Publisher', b.publisher], ['Pages', String(b.pages)], ['Published', String(b.year)]].map(([k, v]) => <div key={k} className="bg-white px-3 py-2"><Label>{k}</Label><div className={cn('text-[13px] font-semibold', k === 'ISBN' && '[font-family:var(--font-mono)] text-[12px]')}>{v}</div></div>)}
          </div>

          <div>
            <div className="flex items-center"><Warehouse className="mr-1.5 size-3.5 text-(--palette-muted)" /><Label>Stock by warehouse</Label><span className="ml-auto text-[12px] font-bold tabular-nums">{digital(b) ? 'Digital' : `${t} units`}</span></div>
            <Stock b={b} />
          </div>

          <div>
            <div className="flex items-baseline"><Label>Sold · last 12 weeks</Label><span className="ml-auto text-[12px] font-bold tabular-nums">{b.sold.reduce((a, n) => a + n, 0)}</span></div>
            <div className="mt-2 flex h-14 items-end gap-1">{b.sold.map((n, i) => <div key={i} className={cn('flex-1 rounded-t-[2px]', i === b.sold.length - 1 ? 'bg-primary' : 'bg-(--palette-text)/20')} style={{ height: `${(n / max) * 100}%` }} />)}</div>
            <div className="mt-1 text-[11px] text-(--palette-muted)">≈ {Math.round(b.sold.slice(-4).reduce((a, n) => a + n, 0) / 4)} a week · {digital(b) || t === 0 ? 'no cover' : `${Math.round(t / (b.sold.slice(-4).reduce((a, n) => a + n, 0) / 4))} weeks of cover`}</div>
          </div>

          {!digital(b) && (
            <div className={cn('rounded-md border p-3.5', ordered ? 'border-emerald-600/25 bg-emerald-500/[.05]' : low ? 'border-primary/30 bg-primary/[.05]' : 'border-(--palette-line)')}>
              {ordered ? (
                <><div className="flex items-start gap-2.5"><Truck className="mt-0.5 size-4 shrink-0 text-emerald-700" /><div className="min-w-0 flex-1"><div className="text-[13.5px] font-bold">PO-20{b.pages} placed · 500 units</div><div className="text-[11.5px] text-(--palette-muted)">{b.publisher} · arrives Rotterdam Oct 24</div></div></div>
                  <Phases steps={['Ordered', 'Received', 'Invoice', 'Matched']} at={2} loading className="mt-3" /></>
              ) : (
                <>
                  <div className="text-[13.5px] font-bold">{t === 0 ? 'Out of stock everywhere' : low ? 'Below reorder point (60)' : 'Stock healthy'}</div>
                  <div className="mt-0.5 text-[11.5px] text-(--palette-muted)">Suggested: 500 units from {b.publisher}, ${(b.price * 0.42).toFixed(2)} each, 9 days lead time</div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2 border-t border-(--palette-line) bg-[color-mix(in_oklab,var(--palette-line)_15%,white)] px-5 py-3">
        <Button variant="outline" className="h-9 rounded-sm border-(--palette-line)" aria-label="Edit listing">Edit listing</Button>
        {!digital(b) && (ordered
          ? <span className="ml-auto flex h-9 items-center gap-1.5 text-[13px] font-semibold text-emerald-700"><Check className="size-4" strokeWidth={3} />Reorder placed</span>
          : <Button className="ml-auto h-9 rounded-sm px-4 font-semibold" aria-label={`Reorder ${b.title}`} onClick={onReorder}><PackagePlus />Reorder 500</Button>)}
      </div>
    </aside>
  )
}

// Stock in each warehouse as a dense data grid: on hand, reorder point, inbound.
function Stock({ b }: { b: Book }) {
  const { warehouses } = data.apps.catalog
  type Row = { w: string; n: number }
  const rows: Row[] = warehouses.map((w, i) => ({ w, n: b.stock[i] }))
  const columns = useMemo<ColumnDef<DataGridFeatures, Row>[]>(() => [
    { accessorKey: 'w', header: 'Warehouse', cell: ({ row }) => <span className="font-medium">{row.original.w}</span>, size: 110 },
    { accessorKey: 'n', header: 'On hand', cell: ({ row }) => <span className={cn('block text-right font-semibold tabular-nums', row.original.n === 0 && 'text-red-700', row.original.n > 0 && row.original.n < 20 && 'text-primary')}>{digital(b) ? '∞' : row.original.n}</span>, size: 80 },
    { id: 'bar', header: '', cell: ({ row }) => <div className="h-2 rounded-[2px] bg-black/[.05]"><div className={cn('h-2 rounded-[2px]', row.original.n < 20 ? 'bg-primary' : 'bg-(--palette-text)/75')} style={{ width: `${digital(b) ? 100 : Math.min(100, row.original.n / 3)}%` }} /></div>, size: 110 },
    { id: 'in', header: 'Inbound', cell: ({ row }) => <span className="block text-right [font-family:var(--font-mono)] text-[11.5px] text-(--palette-muted)">{row.original.n < 20 && !digital(b) ? '+500' : '—'}</span>, size: 70 },
  ], [b])
  const table = useTable({ features: dataGridFeatures, columns, data: rows, getRowId: (r: Row) => r.w })
  return (
    <DataGrid table={table} recordCount={rows.length} tableLayout={{ dense: true, headerBackground: true, cellBorder: true }}>
      <DataGridContainer className="mt-2.5 rounded-sm border-(--palette-line)"><DataGridTable /></DataGridContainer>
    </DataGrid>
  )
}
