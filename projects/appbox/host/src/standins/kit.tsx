// The kits as the stand-ins use them, in the brand: ReUI's chart patterns (recharts through shadcn's chart) with one
// series in ink and the highlighted one in the primary, and its stepper as a run of phases.
import { useId, type ReactNode } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Label as PieLabel, Pie, PieChart, ReferenceLine, XAxis } from 'recharts'
import { Check, Folder, FolderOpen, Loader2 } from 'lucide-react'
import { hotkeysCoreFeature, selectionFeature, syncDataLoaderFeature } from '@headless-tree/core'
import { useTree } from '@headless-tree/react'
import { Tree, TreeItem, TreeItemLabel } from '@/components/reui/tree'
import { FileType, getFileType } from '@/components/reui/file-type'
import { Checkbox } from '@/components/ui/checkbox'
import { ChartContainer, type ChartConfig } from '@/components/ui/chart'
import { Stepper, StepperIndicator, StepperItem, StepperNav, StepperSeparator, StepperTitle, StepperTrigger } from '@/components/reui/stepper'
import { cn } from '@/lib/utils'

// An area with a glowing live dot on its last point (ReUI c-chart-16): `tone` 'primary' for the series that matters.
export function AreaTrend({ data, x, y, tone = 'primary', className, limit, ticks = true }: { data: Record<string, number | string>[]; x: string; y: string; tone?: 'primary' | 'ink'; className?: string; limit?: number; ticks?: boolean }) {
  const id = useId().replace(/:/g, '')
  const color = tone === 'primary' ? 'var(--primary)' : 'var(--chart-1)'
  const config = { [y]: { label: y, color } } satisfies ChartConfig
  const last = data.length - 1
  return (
    <ChartContainer config={config} className={cn('aspect-auto w-full', className)}>
      <AreaChart data={data} margin={{ top: 10, right: 8, bottom: 0, left: 8 }}>
        <defs>
          <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor={color} stopOpacity={0.3} /><stop offset="95%" stopColor={color} stopOpacity={0} /></linearGradient>
          <filter id={`${id}-glow`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="blur" /><feComposite in="SourceGraphic" in2="blur" operator="over" /></filter>
        </defs>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        {ticks && <XAxis dataKey={x} tickLine={false} axisLine={false} tickMargin={6} minTickGap={24} />}
        {limit !== undefined && <ReferenceLine y={limit} stroke="var(--destructive)" strokeDasharray="6 4" strokeOpacity={0.6} />}
        <Area dataKey={y} type="monotone" fill={`url(#${id}-fill)`} stroke={color} strokeWidth={2} isAnimationActive={false}
          dot={(p: { cx?: number; cy?: number; index?: number }) => (p.index === last ? <circle key="live" cx={p.cx} cy={p.cy} r={4.5} fill={color} stroke="var(--background)" strokeWidth={2} filter={`url(#${id}-glow)`} /> : <g key={p.index} />)} />
      </AreaChart>
    </ChartContainer>
  )
}

// A donut with its total in the middle (ReUI c-chart-19 / -22): the first slice in the primary, the rest ink to grey.
export function Donut({ slices, total, label, className, active = 0 }: { slices: { name: string; value: number; fill?: string }[]; total: string; label: string; className?: string; active?: number }) {
  const fills = ['var(--primary)', 'var(--chart-1)', 'var(--chart-5)', 'var(--chart-3)', 'var(--chart-4)']
  const fill = (s: { fill?: string }, i: number) => s.fill ?? fills[i % fills.length]
  const config = Object.fromEntries(slices.map((s, i) => [s.name, { label: s.name, color: fill(s, i) }])) satisfies ChartConfig
  return (
    <ChartContainer config={config} className={cn('aspect-square', className)}>
      <PieChart>
        <Pie data={slices} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="92%" strokeWidth={2} stroke="var(--background)" isAnimationActive={false}>
          {slices.map((s, i) => <Cell key={s.name} fill={fill(s, i)} opacity={i === active ? 1 : 0.85} />)}
          <PieLabel content={({ viewBox }) => {
            const v = viewBox as { cx?: number; cy?: number }
            return v?.cx ? (
              <text x={v.cx} y={v.cy} textAnchor="middle" dominantBaseline="middle">
                <tspan x={v.cx} y={(v.cy ?? 0) - 4} className="fill-foreground text-[15px] font-black tracking-tight">{total}</tspan>
                <tspan x={v.cx} y={(v.cy ?? 0) + 14} className="fill-muted-foreground font-mono text-[7.5px] uppercase tracking-wider">{label}</tspan>
              </text>
            ) : null
          }} />
        </Pie>
      </PieChart>
    </ChartContainer>
  )
}

// Bars, striped for one series and solid for the other (ReUI c-chart-5): `striped` in ink hatching, `solid` in the primary.
export function Bars({ data, x, striped, solid, className }: { data: Record<string, number | string>[]; x: string; striped: string; solid: string; className?: string }) {
  const id = useId().replace(/:/g, '')
  const config = { [striped]: { label: striped, color: 'var(--chart-1)' }, [solid]: { label: solid, color: 'var(--primary)' } } satisfies ChartConfig
  return (
    <ChartContainer config={config} className={cn('aspect-auto w-full', className)}>
      <BarChart data={data} margin={{ top: 6, right: 4, bottom: 0, left: 4 }} barGap={2}>
        <defs><pattern id={`${id}-hatch`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="var(--background)" /><line x1="0" y1="0" x2="0" y2="5" stroke="var(--chart-1)" strokeWidth="2.2" /></pattern></defs>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey={x} tickLine={false} axisLine={false} tickMargin={6} />
        <Bar dataKey={striped} fill={`url(#${id}-hatch)`} stroke="var(--chart-1)" strokeWidth={1} radius={1} isAnimationActive={false} />
        <Bar dataKey={solid} fill="var(--primary)" radius={1} isAnimationActive={false} />
      </BarChart>
    </ChartContainer>
  )
}

// A run of phases (ReUI stepper): done ones in ink with a check, the current one in the primary (spinning while
// `loading`), the rest outlined. `at` is the current phase, from 1; past the last, all are done.
export function Phases({ steps, at, loading, className, children }: { steps: string[]; at: number; loading?: boolean; className?: string; children?: ReactNode }) {
  return (
    <Stepper value={at} indicators={{ completed: <Check className="size-3" strokeWidth={3} />, loading: <Loader2 className="size-3 animate-spin" /> }} className={className}>
      <StepperNav>
        {steps.map((s, i) => (
          <StepperItem key={s} step={i + 1} loading={loading && i + 1 === at} className="relative flex-1 items-start">
            <StepperTrigger className="w-full flex-col items-start gap-1.5" tabIndex={-1}>
              <StepperIndicator className="size-5 rounded-[3px] text-[10px] data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=completed]:bg-(--palette-text) data-[state=completed]:text-white data-[state=inactive]:border data-[state=inactive]:border-(--palette-line) data-[state=inactive]:bg-transparent data-[state=inactive]:text-(--palette-muted)">{i + 1}</StepperIndicator>
              <StepperTitle className="text-[12px] font-semibold leading-tight group-data-[state=active]/step:text-primary group-data-[state=inactive]/step:text-(--palette-muted)">{s}</StepperTitle>
            </StepperTrigger>
            {i < steps.length - 1 && <StepperSeparator className="absolute left-7 right-2 top-2.5 m-0 h-px w-auto bg-(--palette-line) group-data-[state=completed]/step:bg-(--palette-text)" />}
          </StepperItem>
        ))}
      </StepperNav>
      {children}
    </Stepper>
  )
}

// A file explorer over a list of paths (ReUI tree, its c-tree-5 pattern), each file with its type's icon (ReUI
// file-type); `selected` lit, `onSelect` on a click. Folders open by default.
export function FileTree({ paths, selected, onSelect, root = 'root', className }: { paths: string[]; selected?: string; onSelect?: (path: string) => void; root?: string; className?: string }) {
  type Node = { name: string; path: string; children?: string[] }
  const nodes: Record<string, Node> = { [root]: { name: root, path: '', children: [] } }
  for (const p of paths) {
    const parts = p.split('/')
    parts.forEach((name, i) => {
      const id = parts.slice(0, i + 1).join('/')
      const parent = i ? parts.slice(0, i).join('/') : root
      if (!nodes[id]) nodes[id] = { name, path: id, children: i < parts.length - 1 ? [] : undefined }
      if (!nodes[parent].children!.includes(id)) nodes[parent].children!.push(id)
    })
  }
  const folders = Object.keys(nodes).filter((k) => nodes[k].children && k !== root)
  const tree = useTree<Node>({
    initialState: { expandedItems: folders, selectedItems: selected ? [selected] : [] },
    state: { selectedItems: selected ? [selected] : [] },
    indent: 14,
    rootItemId: root,
    getItemName: (item) => item.getItemData().name,
    isItemFolder: (item) => !!item.getItemData()?.children,
    dataLoader: { getItem: (id) => nodes[id], getChildren: (id) => nodes[id].children ?? [] },
    features: [syncDataLoaderFeature, selectionFeature, hotkeysCoreFeature],
  })
  return (
    <Tree indent={14} tree={tree} className={className}>
      {tree.getItems().map((item) => {
        const d = item.getItemData()
        return (
          <TreeItem key={item.getId()} item={item} onClick={() => !d.children && onSelect?.(d.path)} aria-label={d.name}>
            <TreeItemLabel className={cn('rounded-sm text-[12.5px]', d.path === selected && 'bg-primary/10 font-medium text-primary')}>
              <span className="flex items-center gap-1.5 font-mono">
                {d.children ? (item.isExpanded() ? <FolderOpen className="size-3.5 text-(--palette-muted)" /> : <Folder className="size-3.5 text-(--palette-muted)" />) : <FileType type={getFileType(d.name)} variant="light" className="size-3.5" aria-hidden="true" />}
                {d.name}
              </span>
            </TreeItemLabel>
          </TreeItem>
        )
      })}
    </Tree>
  )
}

// Permissions as a tree with checkboxes (ReUI tree, its c-tree-7 pattern): a group a branch, each leaf ticked when
// it is granted. `onToggle` makes the ticks live; `aside` adds a note at a leaf's end (a role, an implementation).
export type Grant = { id: string; label: string; on: boolean; aside?: ReactNode }
export function PermissionTree({ groups, onToggle, className }: { groups: { id: string; label: ReactNode; items: Grant[] }[]; onToggle?: (id: string) => void; className?: string }) {
  type Node = { label: ReactNode; children?: string[]; grant?: Grant }
  const nodes: Record<string, Node> = { root: { label: '', children: groups.map((g) => g.id) } }
  for (const g of groups) {
    nodes[g.id] = { label: g.label, children: g.items.map((i) => i.id) }
    for (const i of g.items) nodes[i.id] = { label: i.label, grant: i }
  }
  const tree = useTree<Node>({
    initialState: { expandedItems: groups.map((g) => g.id) },
    indent: 16,
    rootItemId: 'root',
    getItemName: (item) => String(item.getItemData().label),
    isItemFolder: (item) => !!item.getItemData()?.children,
    dataLoader: { getItem: (id) => nodes[id], getChildren: (id) => nodes[id].children ?? [] },
    features: [syncDataLoaderFeature, hotkeysCoreFeature],
  })
  return (
    <Tree indent={16} tree={tree} toggleIconType="plus-minus" className={className}>
      {tree.getItems().map((item) => {
        const d = item.getItemData()
        return (
          <TreeItem key={item.getId()} item={item} asChild>
            <div>
              <TreeItemLabel className="not-in-data-[folder=true]:ps-5">
                <span className="flex w-full items-center gap-2 text-[12.5px]">
                  {d.grant && <Checkbox checked={d.grant.on} onCheckedChange={() => onToggle?.(d.grant!.id)} onClick={(e) => e.stopPropagation()} aria-label={d.grant.label} className="size-3.5 shrink-0 rounded-[3px] data-[state=checked]:border-primary data-[state=checked]:bg-primary" />}
                  <span className={cn(d.grant ? 'font-mono text-[12px]' : 'font-semibold')}>{d.label}</span>
                  {d.grant?.aside && <span className="ml-auto">{d.grant.aside}</span>}
                </span>
              </TreeItemLabel>
            </div>
          </TreeItem>
        )
      })}
    </Tree>
  )
}

// The organization as a tree (ReUI tree, its c-tree-6 org-chart pattern): a team a branch, a team inside it a branch
// under it, its people leaves with their monograms.
export function OrgTree({ teams, className }: { teams: { name: string; people: string[]; inner?: { name: string; people: string[] } }[]; className?: string }) {
  type Node = { label: string; person?: boolean; children?: string[] }
  const nodes: Record<string, Node> = { root: { label: '', children: [] } }
  const add = (parent: string, t: { name: string; people: string[]; inner?: { name: string; people: string[] } }) => {
    const id = `${parent}/${t.name}`
    nodes[parent].children!.push(id)
    nodes[id] = { label: t.name, children: [] }
    if (t.inner) add(id, t.inner)
    for (const p of t.people) { nodes[`${id}/${p}`] = { label: p, person: true }; nodes[id].children!.push(`${id}/${p}`) }
  }
  teams.forEach((t) => add('root', t))
  const tree = useTree<Node>({
    initialState: { expandedItems: Object.keys(nodes).filter((k) => nodes[k].children && k !== 'root') },
    indent: 18,
    rootItemId: 'root',
    getItemName: (item) => item.getItemData().label,
    isItemFolder: (item) => !!item.getItemData()?.children,
    dataLoader: { getItem: (id) => nodes[id], getChildren: (id) => nodes[id].children ?? [] },
    features: [syncDataLoaderFeature, hotkeysCoreFeature],
  })
  return (
    <Tree indent={18} tree={tree} className={className}>
      {tree.getItems().map((item) => {
        const d = item.getItemData()
        return (
          <TreeItem key={item.getId()} item={item}>
            <TreeItemLabel className="text-[13px]">
              <span className="flex items-center gap-2">
                {d.person
                  ? <span className="flex size-5 items-center justify-center rounded-full bg-(--palette-text) text-[8px] font-semibold text-white">{d.label.split(' ').map((w) => w[0]).join('')}</span>
                  : <span className="flex size-5 items-center justify-center rounded-[3px] bg-primary text-[10px] font-bold text-primary-foreground">{d.label[0]}</span>}
                <span className={cn(!d.person && 'font-semibold')}>{d.label}</span>
              </span>
            </TreeItemLabel>
          </TreeItem>
        )
      })}
    </Tree>
  )
}

// The stand-ins' page: paper and its faint ink grid, as the brand's.
export const paper = { background: 'linear-gradient(color-mix(in oklab, var(--palette-text) 4%, transparent) 1px, transparent 1px) 0 0/40px 40px, linear-gradient(90deg, color-mix(in oklab, var(--palette-text) 4%, transparent) 1px, transparent 1px) 0 0/40px 40px, var(--palette-background)' } as const
