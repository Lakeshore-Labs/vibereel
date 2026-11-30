// Stand-ins: live cards on the organization's desktop, each a page of an app with its data moving.
import { useEffect, useState } from 'react'
import { AlertTriangle, ArrowUpRight, Clock, Undo2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/reui/badge'
import { AreaTrend, Donut } from './kit'
import { Logo } from '../../../logos'
import { data } from '@/brand'
import { icons } from '@/icons'

const useTick = (ms: number) => {
  const [n, setN] = useState(0)
  useEffect(() => { const t = setInterval(() => setN((x) => x + 1), ms); return () => clearInterval(t) }, [ms])
  return n
}

const Shell = ({ app, color, icon: Icon, logo, children }: { app: string; color: string; icon: typeof Undo2; logo?: string; children: React.ReactNode }) => (
  <div className="flex h-full flex-col gap-3 bg-card p-4 text-card-foreground">
    <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
      {logo ? <Logo name={logo} size={20} radius={0.28} /> : <span className="flex size-5 items-center justify-center rounded-md text-white" style={{ background: color }}><Icon className="size-3" /></span>}{app}
      <span className="ml-auto flex items-center gap-1"><span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />Live</span>
    </div>
    {children}
  </div>
)

// Refunds waiting on Finance: the week's 43 the story starts from, the newest cycling to the top.
export function RefundsCard() {
  const n = useTick(2600)
  const all = data.refunds
  const queue = [0, 1, 2].map((i) => all[(n + i) % all.length]).map((r) => [r.customer, r.amount, r.risk])
  return (
    <Shell app={data.own.app} color={data.own.color} icon={icons[data.own.icon] ?? Undo2}>
      <div className="flex items-baseline gap-2"><span className="text-3xl font-semibold tabular-nums tracking-tight">{data.own.card.count}</span><span className="text-sm text-muted-foreground">{data.own.card.label}</span></div>
      <div className="space-y-1.5">
        {queue.map(([who, amount, risk]) => (
          <div key={who} className="flex items-center gap-2 rounded-lg bg-muted/60 px-2.5 py-1.5 text-sm animate-in fade-in slide-in-from-bottom-1">
            <span className="flex-1 truncate font-medium">{who}</span>
            <Badge variant={risk === 'high' ? 'destructive-light' : risk === 'medium' ? 'warning-light' : 'success-light'} size="sm" className="rounded-sm">{risk}</Badge>
            <span className="tabular-nums text-muted-foreground">{amount}</span>
          </div>
        ))}
      </div>
    </Shell>
  )
}

// Stripe volume today, its line growing.
export function RevenueCard() {
  const n = useTick(900)
  const points = Array.from({ length: 24 }, (_, i) => 40 + Math.sin(i / 2.4) * 12 + i * 2.2 + (i <= n % 24 ? 0 : 0))
  const shown = points.slice(0, 8 + (n % 17))
  const total = 48210 + shown.length * 431
  return (
    <Shell app="Stripe" logo="Stripe" color="#635BFF" icon={ArrowUpRight}>
      <div className="flex items-baseline gap-2"><span className="text-3xl font-semibold tabular-nums tracking-tight">${total.toLocaleString()}</span><span className="text-sm text-emerald-600">+12.4%</span></div>
      <AreaTrend data={shown.map((v, i) => ({ h: i, v }))} x="h" y="v" ticks={false} className="min-h-0 flex-1" />
      <div className="text-xs text-muted-foreground">Volume today · 214 payments</div>
    </Shell>
  )
}

// Sentry issues, the newest on top.
export function IncidentsCard() {
  const n = useTick(3400)
  const issues = data.issues
  const shown = [...issues.slice(n % 2), ...issues.slice(0, n % 2)].slice(0, 3)
  return (
    <Shell app="Incidents" color="#362D59" icon={AlertTriangle}>
      <div className="flex min-h-0 flex-1 items-center gap-3">
        <Donut slices={[{ name: 'Errors', value: issues.length + 2 }, { name: 'Warnings', value: 3 }, { name: 'Resolved', value: 5 }]} total={String(issues.length)} label="new" className="h-[84px] w-[84px] shrink-0" />
        <div className="min-w-0 flex-1 space-y-2">
          {shown.map(([title, events, at]) => (
            <div key={title} className="flex items-start gap-2 text-sm">
              <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />
              <div className="min-w-0 flex-1"><div className="truncate font-medium">{title}</div><div className="flex items-center gap-1 text-xs text-muted-foreground">{events} · <Clock className="size-3" />{at}</div></div>
            </div>
          ))}
        </div>
      </div>
    </Shell>
  )
}

// Incidents' open incidents, as a card placed on a workspace: the count by severity, then each one, its stage
// and how long it has been open; the newest stage change pulses.
const sevTone = { 1: 'bg-red-600 text-white', 2: 'bg-primary text-white', 3: 'bg-black/[.07] text-foreground' } as const
export function OpenIncidentsCard() {
  const n = useTick(2400)
  const open = data.apps.incidents.list.filter((i) => i.stage !== 'Resolved')
  return (
    <Shell app="Open incidents" color="#362D59" icon={AlertTriangle}>
      <div className="flex items-center gap-3"><Donut slices={[1, 2, 3].map((v) => ({ name: `SEV${v}`, value: open.filter((i) => i.sev === v).length }))} total={String(open.length)} label="open" className="h-[64px] w-[64px] shrink-0" /><span className="text-sm text-muted-foreground">{open.filter((i) => i.sev === 1).length} SEV1 · {open.filter((i) => i.sev === 2).length} SEV2 · {open.filter((i) => i.sev === 3).length} SEV3</span></div>
      <div className="min-h-0 flex-1 space-y-1.5 overflow-hidden">
        {open.map((i, k) => (
          <div key={i.id} className={cn('flex items-center gap-2 rounded-lg bg-muted/60 px-2.5 py-1.5 text-sm', k === n % open.length && 'ring-1 ring-primary/40')}>
            <Badge size="sm" className={cn('rounded-sm border-0 font-mono text-[10px] font-semibold', sevTone[i.sev as 1 | 2 | 3])}>SEV{i.sev}</Badge>
            <span className="min-w-0 flex-1 truncate font-medium">{i.title}</span>
            <span className="shrink-0 text-xs text-muted-foreground">{i.stage} · {i.age}</span>
          </div>
        ))}
      </div>
    </Shell>
  )
}
