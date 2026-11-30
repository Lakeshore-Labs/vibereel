// One returns desk: its screen as a remote screenshot, its peripherals by role, each event sent on to the
// Refunds workflow as it happens; and Dock 3's relay, which opens the loading bay door.
import type { ReactNode } from 'react'
import { ArrowRight, Camera, Check, ChevronRight, Monitor, Nfc, Printer, Scale, ScanBarcode, Undo2 } from 'lucide-react'
import { brand, BrandMark, data } from '@/brand'
import { cn } from '@/lib/utils'
import { Logo } from '../../../../logos'
import { clamp, Dot, ease, Label, mono, panel, reading, Spark } from './kit'

// When each event arrives, ms after the desk opens: the tap, the label scan, the weight, the snapshot, the slip.
const at = [600, 1200, 1800, 2500, 3200]
const icons: Record<string, typeof Nfc> = { 'nfc.reader': Nfc, 'scanner.hid': ScanBarcode, 'scale.hid': Scale, camera: Camera, 'printer.escpos': Printer }

export function Desk({ e, relayAt, onRelay }: { e: number; relayAt: number | null; onRelay: () => void }) {
  const d = data.devices.desk
  const seen = at.filter((a) => e >= a).length
  return (
    <div className="flex h-full flex-col px-8 pb-8 pt-6" style={{ animation: 'dv-fade .4s both' }}>
      <div className="flex items-center gap-4 dv-rise">
        <Logo name="Raspberry Pi" size={48} radius={0.12} />
        <div className="flex-1">
          <div className={cn(mono, 'flex items-center gap-1 text-[11.5px] text-(--palette-muted)')}>Fleet<ChevronRight className="size-3" />{d.site}</div>
          <div className="flex items-center gap-3"><span className={cn(mono, 'text-[28px] font-semibold tracking-tight')}>{d.name}</span><Dot on size={10} /><span className="text-[13px] font-semibold text-(--palette-text)">online</span></div>
        </div>
        {['Raspberry Pi 5 · arm64', 'runtime 1.14.2', d.address].map((c) => <span key={c} className={cn(mono, 'rounded-[2px] bg-black/[.05] px-2 py-1 text-[11.5px] text-(--palette-muted)')}>{c}</span>)}
        <span className={cn(mono, 'rounded-[2px] bg-primary px-2 py-1 text-[11.5px] font-semibold text-white')}>returns-desk v3</span>
      </div>

      <div className="mt-5 grid min-h-0 flex-1 grid-cols-[640px_440px_minmax(0,1fr)] gap-5">
        {/* Displays: one per output, each with its own page */}
        <div className={cn(panel, 'flex flex-col dv-rise')} style={{ animationDelay: '80ms' }}>
          <Head icon={<Monitor className="size-4" />} title="Displays" note="one page per output" />
          <div className="flex flex-col gap-4 p-5">
            <div className="flex items-center justify-between"><span className={cn(mono, 'text-[12px] font-semibold')}>{d.outputs[0][0]} · {d.outputs[0][1]}</span><Label className="flex items-center gap-1.5"><span className="size-1.5 rounded-full bg-primary" style={{ opacity: 0.4 + 0.6 * Math.abs(Math.sin(e / 300)) }} />remote screenshot · live</Label></div>
            <Kiosk seen={seen} e={e} />
            <div className="flex items-center gap-4">
              <div className="flex h-[104px] w-[156px] shrink-0 flex-col items-center justify-center rounded-[3px] border-[5px] border-[#1b1f22] bg-(--palette-text) text-white">
                <span className={cn(mono, 'text-[9px] uppercase tracking-[0.14em] opacity-60')}>Now serving</span>
                <span className="text-[34px] font-extrabold leading-none tabular-nums">R-{118 + (seen >= 1 ? 1 : 0)}</span>
              </div>
              <div><div className={cn(mono, 'text-[12px] font-semibold')}>{d.outputs[1][0]} · {d.outputs[1][1]}</div><div className="mt-1 text-[13px] text-(--palette-muted)">{d.outputs[1][2]}: the queue, on the desk’s second panel</div></div>
            </div>
          </div>
          <div className="mt-auto grid grid-cols-[auto_minmax(0,1fr)] items-end gap-5 border-t border-(--palette-line) px-5 py-4">
            <div><Label>CPU temp</Label><div className="text-[30px] font-extrabold leading-none tracking-tight tabular-nums">{reading(e, 1, 52.4, 2.6).toFixed(1)}°</div><div className={cn(mono, 'mt-1 text-[11px] text-(--palette-muted)')}>up 18d 4h · load 0.41</div></div>
            <Spark t={e} seed={1} base={52.4} amp={2.6} w={420} h={64} />
          </div>
        </div>

        {/* Peripherals, by the role the app binds */}
        <div className={cn(panel, 'flex min-h-0 flex-col dv-rise')} style={{ animationDelay: '160ms' }}>
          <Head icon={<Nfc className="size-4" />} title="Peripherals" note="by role" />
          <div className="flex min-h-0 flex-1 flex-col">
            {d.peripherals.map((p, i) => {
              const I = icons[p.role], hot = e >= at[i] && e < at[i] + 900, fired = e >= at[i]
              return (
                <div key={p.role} className={cn('relative border-b border-(--palette-line) px-5 py-3 transition-colors duration-300 last:flex-1 last:border-b-0', hot && 'bg-primary/[.06]')}>
                  {hot && <span className="absolute inset-y-0 left-0 w-[3px] bg-primary" />}
                  <div className="flex items-center gap-3">
                    <span className={cn('flex size-9 items-center justify-center rounded-[3px] transition-colors', fired ? 'bg-(--palette-text) text-white' : 'bg-black/[.05]')}><I className="size-[18px]" /></span>
                    <div className="min-w-0 flex-1"><div className="text-[14.5px] font-bold">{p.label}</div><div className="truncate text-[11.5px] text-(--palette-muted)">{p.model}</div></div>
                    <div className="text-right"><div className={cn(mono, 'text-[11.5px] font-semibold text-primary')}>{p.role}</div><div className={cn(mono, 'text-[10.5px] text-(--palette-muted)')}>{p.node}</div></div>
                  </div>
                  <Live role={p.role} e={e - at[i]} />
                </div>
              )
            })}
          </div>
        </div>

        {/* Events, each sent on to the workflow; and the dock's relay */}
        <div className="flex min-h-0 flex-col gap-5">
          <div className={cn(panel, 'flex min-h-0 flex-1 flex-col dv-rise')} style={{ animationDelay: '240ms' }}>
            <Head icon={<ArrowRight className="size-4" />} title="Events" note={`${seen} · this visit`} />
            <div className="flex flex-col gap-2.5 p-4">
              {d.events.slice(0, seen).reverse().map((v) => {
                const I = icons[v.role]
                return (
                  <div key={v.role} className="flex items-center gap-3 rounded-[3px] border border-(--palette-line) bg-(--palette-background)/50 px-3.5 py-3" style={{ animation: 'dv-rise .5s cubic-bezier(.2,.8,.2,1) both' }}>
                    <I className="size-4 shrink-0 text-(--palette-muted)" />
                    <div className="min-w-0 flex-1"><div className="flex items-baseline gap-2"><span className="text-[14px] font-bold">{v.title}</span><span className={cn(mono, 'text-[10.5px] text-(--palette-muted)')}>{v.role}</span></div><div className="truncate text-[12.5px] text-(--palette-muted)">{v.detail}</div></div>
                    <span className="flex shrink-0 items-center gap-1.5 rounded-[2px] bg-primary px-2 py-1 text-[11.5px] font-semibold text-white"><ArrowRight className="size-3.5" />{v.to}</span>
                  </div>
                )
              })}
              {seen === 0 && <div className="py-6 text-center text-[13px] text-(--palette-muted)">Waiting for the desk…</div>}
            </div>
            <Workflow e={e} />
          </div>
          <Relay relayAt={relayAt} e={e} onRelay={onRelay} />
        </div>
      </div>
    </div>
  )
}

// The Refunds workflow's run for this visit, each step done as its event lands.
function Workflow({ e }: { e: number }) {
  const d = data.devices.desk
  const steps: [string, string, number][] = [
    ['Customer', d.badge.split(' · ')[0], at[0]], ['Order', d.order, at[1]], ['Weight', `${d.weight} kg`, at[2]], ['Evidence', 'parcel-0912.jpg', at[3]],
    ['Refunded', `Stripe · ${d.order}`, at[4] - 400], ['Slip printed', 'rf_2291', at[4]],
  ]
  return (
    <div className="mt-auto border-t border-(--palette-line) px-5 py-4">
      <div className="mb-3 flex items-center gap-2"><Undo2 className="size-4 text-primary" /><span className="text-[14px] font-bold">Refunds workflow</span><span className={cn(mono, 'text-[11px] text-(--palette-muted)')}>run 1043 · started by returns-desk-1</span></div>
      <div className="grid grid-cols-6 gap-2">
        {steps.map(([title, note, when]) => {
          const done = e >= when + 250
          return (
            <div key={title} className={cn('rounded-[3px] border px-2.5 py-2 transition-colors duration-300', done ? 'border-(--palette-text)/25 bg-(--palette-surface)' : 'border-dashed border-(--palette-line)')}>
              <div className="flex items-center gap-1.5">{done ? <Check className="size-3.5 text-(--palette-text)" /> : <span className="size-3.5 rounded-full border border-(--palette-line)" />}<span className={cn('truncate text-[12px] font-bold', !done && 'text-(--palette-muted)')}>{title}</span></div>
              <div className={cn(mono, 'mt-0.5 truncate text-[10px] text-(--palette-muted)')}>{done ? note : 'waiting'}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

const Head = ({ icon, title, note }: { icon: ReactNode; title: string; note: string }) => (
  <div className="flex items-center gap-2 border-b border-(--palette-line) px-5 py-3.5">{icon}<span className="flex-1 text-[16px] font-extrabold tracking-tight">{title}</span><Label>{note}</Label></div>
)

// What each peripheral shows as its event happens; e: ms since its event.
function Live({ role, e }: { role: string; e: number }) {
  const d = data.devices.desk
  if (role === 'nfc.reader') return (
    <div className="mt-3 flex h-10 items-center gap-3">
      <span className="relative flex size-10 items-center justify-center">
        {e >= 0 && e < 1400 && [0, 250, 500].map((x) => <span key={x} className="absolute inset-0 rounded-full border-2 border-primary" style={{ animation: `dv-ripple 1s ${x}ms ease-out both` }} />)}
        <span className={cn('size-3 rounded-full', e >= 0 ? 'bg-primary' : 'bg-black/10')} />
      </span>
      <span className={cn(mono, 'text-[12.5px]', e >= 0 ? 'text-(--palette-text)' : 'text-(--palette-muted)')}>{e >= 0 ? `uid 04:A2:19:7C · ${d.badge}` : 'listening'}</span>
    </div>
  )
  if (role === 'scanner.hid') return (
    <div className="mt-2.5 flex h-8 items-center gap-3">
      <span className="relative h-7 w-[120px] overflow-hidden" style={{ background: 'repeating-linear-gradient(90deg,var(--palette-text) 0 2px,transparent 2px 4px,var(--palette-text) 4px 5px,transparent 5px 8px,var(--palette-text) 8px 11px,transparent 11px 12px)', opacity: e >= 0 ? 1 : 0.25 }}>
        {e >= -200 && e < 500 && <span className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-red-500 shadow-[0_0_8px_2px_rgba(239,68,68,.7)]" />}
      </span>
      <span className={cn(mono, 'text-[12.5px]', e >= 0 ? 'text-(--palette-text)' : 'text-(--palette-muted)')}>{e >= 0 ? `${d.order} · return label` : 'ready'}</span>
    </div>
  )
  if (role === 'scale.hid') {
    const w = Number(d.weight), p = ease(e, -400, 600), jitter = e < 300 ? Math.sin(e / 18) * 0.04 * (1 - p) : 0
    return <div className="mt-2 flex items-baseline gap-2"><span className="text-[34px] font-extrabold leading-none tabular-nums tracking-tight">{Math.max(0, w * p + jitter).toFixed(2)}</span><span className={cn(mono, 'text-[13px] text-(--palette-muted)')}>kg</span>{e >= 200 && <span className={cn(mono, 'ml-auto text-[11px] text-(--palette-text)')}>stable</span>}</div>
  }
  if (role === 'camera') return (
    <div className="mt-3 flex items-center gap-3">
      <div className="relative h-[78px] w-[124px] overflow-hidden rounded-[2px] bg-[#2a2f33]">
        {e >= 0 && <Parcel />}
        {e >= -100 && e < 250 && <span className="absolute inset-0 bg-white" style={{ opacity: 1 - clamp((e + 100) / 350) }} />}
      </div>
      <span className={cn(mono, 'text-[11.5px] text-(--palette-muted)')}>{e >= 0 ? <>parcel-0912.jpg<br />1280×800 · label read</> : 'idle'}</span>
    </div>
  )
  // The printer: the slip feeds out of the slot, line by line.
  const feed = ease(e, 0, 1000)
  return (
    <div className="mt-3 flex flex-col items-center">
      <div className="h-[10px] w-[300px] rounded-[2px] bg-[#1b1f22] shadow-[inset_0_-3px_0_#000]" />
      <div className="h-[262px] w-[260px] overflow-hidden">
        <div className="bg-white px-5 pb-4 pt-3 text-[#14181b] shadow-[0_10px_24px_-12px_rgba(0,0,0,.35)]" style={{ transform: `translateY(${(feed - 1) * 100}%)`, clipPath: 'polygon(0 0,100% 0,100% calc(100% - 6px),95% 100%,90% calc(100% - 6px),85% 100%,80% calc(100% - 6px),75% 100%,70% calc(100% - 6px),65% 100%,60% calc(100% - 6px),55% 100%,50% calc(100% - 6px),45% 100%,40% calc(100% - 6px),35% 100%,30% calc(100% - 6px),25% 100%,20% calc(100% - 6px),15% 100%,10% calc(100% - 6px),5% 100%,0 calc(100% - 6px))' }}>
          <div className={cn(mono, 'text-center text-[12px] font-semibold uppercase tracking-[0.14em]')}>{brand.name} returns</div>
          <div className={cn(mono, 'text-center text-[10px] text-[#70767b]')}>{d.site}</div>
          <div className="my-2 border-t border-dashed border-[#14181b]/40" />
          {d.slip.map(([k, v]) => <div key={k} className={cn(mono, 'flex justify-between text-[11px] leading-[1.6]')}><span>{k}</span><span>{v}</span></div>)}
          <div className="my-2 border-t border-dashed border-[#14181b]/40" />
          <div className={cn(mono, 'flex justify-between text-[15px] font-semibold')}><span>REFUND</span><span>$480.00</span></div>
          <div className="mx-auto mt-2 h-7 w-[180px]" style={{ background: 'repeating-linear-gradient(90deg,#14181b 0 2px,transparent 2px 4px,#14181b 4px 5px,transparent 5px 8px,#14181b 8px 11px,transparent 11px 12px)' }} />
          <div className={cn(mono, 'text-center text-[9px] text-[#70767b]')}>rf_2291 · keep for your records</div>
        </div>
      </div>
    </div>
  )
}

// The camera's snapshot: a parcel on the desk, its label, seen from above.
const Parcel = () => (
  <svg viewBox="0 0 124 78" className="absolute inset-0 size-full" style={{ animation: 'dv-fade .3s both' }}>
    <rect width="124" height="78" fill="#3a4045" />
    <rect x="0" y="60" width="124" height="18" fill="#30363a" />
    <polygon points="30,22 82,14 100,28 48,37" fill="#d9b58a" />
    <polygon points="30,22 48,37 48,66 30,52" fill="#b98f62" />
    <polygon points="48,37 100,28 100,56 48,66" fill="#c9a274" />
    <rect x="60" y="38" width="26" height="14" fill="#fff" transform="skewY(-10)" />
    <path d="M63 46h8M63 49h14" stroke="#14181b" strokeWidth="1" transform="skewY(-10)" />
    <rect x="2" y="2" width="120" height="74" fill="none" stroke="var(--primary)" strokeWidth="1.5" strokeDasharray="6 4" />
  </svg>
)

// The desk's own screen, as the screenshot shows it: the Returns desk app, following the visit.
function Kiosk({ seen, e }: { seen: number; e: number }) {
  const d = data.devices.desk
  const steps = [
    ['Start a return', 'Tap your member card on the reader'],
    [`Welcome back, ${d.badge.split(' · ')[0]}`, 'Scan the return label on your parcel'],
    [`Order ${d.order} · label read`, 'Place the parcel on the scale'],
    [`${d.weight} kg · matches the shipment`, 'Hold still: taking a photo of the parcel'],
    ['Photo taken · label read', 'Approving your refund…'],
    ['Refund approved · $480.00', 'Take your slip. It’s on its way back to your card.'],
  ]
  const [title, sub] = steps[seen]
  return (
    <div className="rounded-[4px] border-[7px] border-[#1b1f22] bg-[#1b1f22] shadow-[0_20px_40px_-24px_rgba(0,0,0,.6)]">
      <div className="relative aspect-video overflow-hidden" style={{ background: brand.wallpaper }}>
        <div className="flex items-center gap-2 px-5 pt-4"><BrandMark size={22} /><span className="text-[13px] font-extrabold">{brand.name} Returns</span><span className={cn(mono, 'ml-auto text-[10px] text-(--palette-muted)')}>desk 1 · v3</span></div>
        <div key={seen} className="absolute inset-x-0 top-[52px] pl-8 pr-[170px]" style={{ animation: 'dv-rise .45s cubic-bezier(.2,.8,.2,1) both' }}>
          <div className={cn(mono, 'text-[10px] uppercase tracking-[0.14em] text-primary')}>Step {Math.min(seen + 1, 5)} of 5</div>
          <div className="mt-1 text-[30px] font-extrabold leading-[1.05] tracking-[-0.02em]">{title}</div>
          <div className="mt-1.5 text-[14px] text-(--palette-muted)">{sub}</div>
        </div>
        <div className="absolute inset-x-8 bottom-6 flex gap-1.5">{[0, 1, 2, 3, 4].map((i) => <span key={i} className="h-[4px] flex-1 overflow-hidden rounded-[1px] bg-black/10"><span className="block h-full bg-primary transition-[width] duration-500" style={{ width: seen > i ? '100%' : '0%' }} /></span>)}</div>
        {(() => {
          const I = [Nfc, ScanBarcode, Scale, Camera, Undo2, Check][seen]
          return (
            <span key={`icon${seen}`} className="absolute bottom-[54px] right-10 flex size-[104px] items-center justify-center rounded-full bg-primary/10" style={{ animation: 'dv-pop .45s cubic-bezier(.2,.8,.2,1) both' }}>
              <span className="absolute inset-0 rounded-full border-2 border-primary/40" style={{ transform: `scale(${1 + 0.08 * Math.sin(e / 260)})` }} />
              <I className="size-11 text-primary" />
            </span>
          )
        })()}
      </div>
    </div>
  )
}

function Relay({ relayAt, e, onRelay }: { relayAt: number | null; e: number; onRelay: () => void }) {
  const r = data.devices.relay, open = relayAt !== null
  const lift = open ? ease(e, relayAt, 1300) : 0
  return (
    <div className={cn(panel, 'flex items-center gap-5 p-5 transition-colors dv-rise', open && 'border-primary')} style={{ animationDelay: '320ms' }}>
      <svg viewBox="0 0 120 92" className="h-[92px] w-[120px] shrink-0">
        <rect x="4" y="4" width="112" height="86" fill="#2a2f33" />
        <rect x="14" y="14" width="92" height="76" fill="#f3efe4" />
        <rect x="30" y="34" width="60" height="56" fill="#d8d3c8" /><rect x="30" y="34" width="60" height="6" fill="var(--primary)" /><line x1="60" x2="60" y1="40" y2="90" stroke="#b9b3a6" />
        <g transform={`translate(0 ${-lift * 66})`}>
          <rect x="14" y="14" width="92" height="76" fill="#c9cdd0" />
          {Array.from({ length: 9 }, (_, i) => <line key={i} x1="14" x2="106" y1={22 + i * 8} y2={22 + i * 8} stroke="#9aa0a5" strokeWidth="1.2" />)}
        </g>
        <rect x="4" y="4" width="112" height="10" fill="#1b1f22" />
        <rect x="4" y="10" width="112" height="4" fill="var(--primary)" opacity={open ? 0.6 + 0.4 * Math.sin(e / 140) : 0.25} />
      </svg>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2"><span className={cn(mono, 'text-[13px] font-semibold')}>{r.device}</span><Dot on size={7} /></div>
        <div className="text-[12px] text-(--palette-muted)">{r.site} · {r.line}</div>
        <div className="mt-2 text-[20px] font-extrabold tracking-tight">{r.label}: <span className={open ? 'text-primary' : ''}>{open ? (lift < 1 ? 'opening' : 'open') : 'closed'}</span></div>
      </div>
      <button role="switch" aria-checked={open} aria-label={r.label} onClick={open ? undefined : onRelay} className={cn('relative h-9 w-[68px] shrink-0 rounded-[3px] transition-colors duration-300', open ? 'bg-primary' : 'bg-black/15')}>
        <span className="absolute top-1 size-7 rounded-[2px] bg-white shadow transition-[left] duration-300" style={{ left: open ? 36 : 4 }} />
      </button>
    </div>
  )
}
