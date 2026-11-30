// Stand-in: Devices (Act 4). appbox reaches the physical world: a Raspberry Pi fleet across the
// organization's sites, live; the returns desk's screen rolled out to the kiosk group in health-gated
// stages; one desk's peripherals by role, each event sent on to the Refunds workflow; a dock's relay opening
// the loading bay door; and Claude asked which scanners went offline, answered from SQL over the fleet.
// Driven by clicks (beats/devices/record.mjs): Deploy, the desk, the door, Ask the fleet.
import { useState } from 'react'
import { Search } from 'lucide-react'
import { brand, BrandMark, data } from '@/brand'
import { cn } from '@/lib/utils'
import { Logo } from '../../../logos'
import { Ask } from './devices/ask'
import { Desk } from './devices/desk'
import { Fleet } from './devices/fleet'
import { css, Dot, mono, useClock } from './devices/kit'

export function Devices() {
  const t = useClock()
  const [deployAt, setDeployAt] = useState<number | null>(null)
  const [deskAt, setDeskAt] = useState<number | null>(null)
  const [relayAt, setRelayAt] = useState<number | null>(null)
  const [asking, setAsking] = useState(false)
  const d = data.devices
  const tab = deskAt !== null ? 'Peripherals' : deployAt !== null ? 'Deployments' : 'Fleet'
  return (
    <div className="relative flex h-full flex-col overflow-hidden text-(--palette-text)" style={{ background: brand.wallpaper }}>
      <style>{css}</style>
      <header className="flex h-[76px] shrink-0 items-center gap-5 border-b border-(--palette-line) bg-(--palette-surface)/85 px-8 backdrop-blur">
        <BrandMark size={36} />
        <div className="leading-tight"><div className="text-[20px] font-extrabold tracking-tight">Devices</div><div className={cn(mono, 'text-[11px] text-(--palette-muted)')}>{brand.name} · {d.sites.length} sites</div></div>
        <nav className="ml-6 flex gap-1 text-[14px] font-semibold">
          {['Fleet', 'Deployments', 'Peripherals', 'Displays', 'Data'].map((n) => (
            <span key={n} className={cn('relative px-3.5 py-2 transition-colors', n === tab ? 'text-(--palette-text)' : 'text-(--palette-muted)')}>
              {n}{n === tab && <span className="absolute inset-x-3 -bottom-[19px] h-[3px] bg-primary" />}
            </span>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-5">
          <span className={cn(mono, 'flex items-center gap-2 text-[12px] text-(--palette-muted)')}><Dot on />{d.sites.reduce((n, s) => n + s.online, 0)}/{d.sites.reduce((n, s) => n + s.devices, 0)} online</span>
          <button onClick={() => setAsking(true)} className="flex h-10 w-[300px] items-center gap-2.5 rounded-[3px] border border-(--palette-line) bg-(--palette-surface) px-3 text-[14px] text-(--palette-muted)">
            <Logo name="Claude" size={22} radius={0.2} />Ask the fleet<Search className="ml-auto size-4" /><span className={cn(mono, 'rounded-[2px] bg-black/[.05] px-1.5 text-[10.5px]')}>⌘K</span>
          </button>
        </div>
      </header>
      <main className="relative min-h-0 flex-1">
        {deskAt === null
          ? <Fleet t={t} deployAt={deployAt} onDeploy={() => setDeployAt(t)} onOpen={() => setDeskAt(t)} />
          : <Desk e={t - deskAt} relayAt={relayAt === null ? null : relayAt - deskAt} onRelay={() => setRelayAt(t)} />}
        {asking && <Ask t={t} onClose={() => setAsking(false)} />}
      </main>
    </div>
  )
}
