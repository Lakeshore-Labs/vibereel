// The fleet: its numbers, its sites as one square per device, live device cards; and the staged rollout
// of the returns desk's screen to the kiosk group, health-gated, with its rollback one click away.
import { ArrowRight, Check, Cpu, Rocket, ShieldCheck, Undo2 } from 'lucide-react'
import { data } from '@/brand'
import { cn } from '@/lib/utils'
import { Logo } from '../../../../logos'
import { clamp, Dot, ease, Label, mono, panel, reading, Spark } from './kit'

// When each kiosk starts updating (ms after Deploy), by its place in the group: the canary, the rest of
// 25%, then everyone; each takes `took`. A stage's health gate closes once its last kiosk runs.
const took = 750
const startOf = (i: number) => (i === 0 ? 150 : i < 3 ? 1100 : 2050 + (i - 3) * 60)
const gates = [150 + took + 100, 1100 + took + 100, 2050 + 8 * 60 + took + 100]
const states = ['queued', 'downloading', 'installing', 'starting', 'running'] as const
export function kiosk(i: number, e: number) {
  const p = clamp((e - startOf(i)) / took)
  const s = e < startOf(i) ? 0 : p >= 1 ? 4 : 1 + Math.min(2, Math.floor(p * 3))
  return { state: states[s], p, done: s === 4 }
}
// Which squares of each site are returns kiosks, by their place in the rollout.
const kioskAt = [[0, 1, 3, 4, 5, 6], [2, 7, 8, 9], [10, 11]]

export function Fleet({ t, deployAt, onDeploy, onOpen }: { t: number; deployAt: number | null; onDeploy: () => void; onOpen: () => void }) {
  const d = data.devices, e = deployAt === null ? -1 : t - deployAt
  const total = d.sites.reduce((n, s) => n + s.devices, 0), online = d.sites.reduce((n, s) => n + s.online, 0)
  const count = (to: number, delay: number) => Math.round(to * ease(t, delay, 900))
  const events = Math.round(1284 + Math.sin(t / 700) * 40 + t / 50)
  return (
    <div className="relative flex h-full flex-col gap-5 px-8 pb-8 pt-6">
      <div className={cn(panel, 'grid shrink-0 grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,1.6fr)] divide-x divide-(--palette-line) dv-rise')}>
        {[
          ['Devices', count(total, 100), `${d.sites.length} sites`],
          ['Online', count(online, 180), `${total - online} offline · Dock 3`],
          ['Runtime', '1.14.2', `${total}/${total} current · OTA`],
          ['Events / min', events.toLocaleString('en-US'), 'telemetry · presence · logs'],
        ].map(([k, v, s]) => (
          <div key={String(k)} className="px-6 py-4">
            <Label>{k}</Label>
            <div className="mt-1 text-[38px] font-extrabold leading-none tracking-[-0.03em] tabular-nums">{v}</div>
            <div className={cn(mono, 'mt-1.5 text-[11.5px] text-(--palette-muted)', k === 'Online' && 'text-primary')}>{s}</div>
          </div>
        ))}
        <div className="flex items-center gap-4 bg-(--palette-background)/60 px-6">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-[3px] bg-(--palette-text) text-white"><Rocket className="size-6" /></span>
          <div className="min-w-0 flex-1">
            <Label>Release ready</Label>
            <div className="truncate text-[19px] font-extrabold tracking-tight">{d.rollout.release}</div>
            <div className={cn(mono, 'text-[11.5px] text-(--palette-muted)')}>group:{d.rollout.group} · {d.rollout.size} kiosks</div>
          </div>
          <button onClick={deployAt === null ? onDeploy : undefined} className={cn('flex h-11 shrink-0 items-center gap-2 rounded-[3px] px-5 text-[14px] font-semibold text-white transition-colors', deployAt === null ? 'bg-primary' : 'bg-(--palette-text)')}>
            {deployAt === null ? <>Deploy to {d.rollout.size}<ArrowRight className="size-4" /></> : <>Rolling out<span className="size-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" /></>}
          </button>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-[520px_minmax(0,1fr)] gap-5">
        <div className={cn(panel, 'flex flex-col dv-rise')} style={{ animationDelay: '120ms' }}>
          <div className="flex items-center justify-between border-b border-(--palette-line) px-6 py-4"><span className="text-[17px] font-extrabold tracking-tight">Sites</span><Label>one square per device</Label></div>
          {d.sites.map((s, si) => (
            <div key={s.name} className="flex-1 border-b border-(--palette-line) px-6 py-5 last:border-b-0">
              <div className="flex items-baseline justify-between"><span className="text-[16px] font-bold">{s.name}</span><span className={cn(mono, 'text-[12px] text-(--palette-muted)')}>{s.online}/{s.devices} online</span></div>
              <div className="mt-3 flex flex-wrap gap-[8px]">
                {Array.from({ length: s.devices }, (_, i) => {
                  const r = kioskAt[si].indexOf(i), off = i >= s.online
                  const k = r >= 0 && e >= 0 ? kiosk(r, e) : null
                  const busy = k && k.state !== 'queued' && !k.done
                  return (
                    <span key={i} className={cn('relative size-[40px] rounded-[2px] border transition-colors duration-300', off ? 'border-dashed border-(--palette-muted)/60 bg-transparent' : r >= 0 ? 'border-(--palette-text)/80 bg-(--palette-text)/80' : 'border-(--palette-text)/15 bg-(--palette-text)/10', k?.done && 'border-primary bg-primary', busy && 'border-primary bg-primary/30')}
                      style={{ animation: `dv-pop .4s ${200 + si * 120 + i * 18}ms both` }}>
                      {busy && <span className="absolute inset-x-0 bottom-0 bg-primary" style={{ height: `${k.p * 100}%` }} />}
                      {!off && r < 0 && <span className="absolute left-1/2 top-1/2 size-[5px] -translate-1/2 rounded-full bg-emerald-500" style={{ opacity: 0.5 + 0.5 * Math.sin(t / 400 + i * 1.7 + si) }} />}
                    </span>
                  )
                })}
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">{s.groups.map((g) => <span key={g} className={cn(mono, 'rounded-[2px] px-1.5 py-0.5 text-[10.5px]', g === d.rollout.group ? 'bg-(--palette-text) text-white' : 'bg-black/[.05] text-(--palette-muted)')}>{g}</span>)}</div>
            </div>
          ))}
          <div className={cn(mono, 'flex gap-5 border-t border-(--palette-line) px-6 py-3.5 text-[10.5px] uppercase tracking-[0.1em] text-(--palette-muted)')}>
            {[['bg-(--palette-text)/80', 'returns kiosk'], ['bg-(--palette-text)/10', 'device'], ['bg-primary', 'on v3'], ['border border-dashed border-(--palette-muted)', 'offline']].map(([c, l]) => <span key={l} className="flex items-center gap-1.5"><span className={cn('size-3 rounded-[1px]', c)} />{l}</span>)}
          </div>
        </div>

        <div className="grid min-h-0 grid-cols-4 grid-rows-2 gap-4">
          {d.fleet.map((v, i) => {
            const on = v.presence === 'online', seed = i + 1
            const r = d.rollout.devices.indexOf(v.name), k = r >= 0 && e >= 0 ? kiosk(r, e) : null
            return (
              <button key={v.name} onClick={i === 0 ? onOpen : undefined} aria-label={`Open ${v.name}`} className={cn(panel, 'flex flex-col p-4 text-left dv-rise', !on && 'bg-(--palette-surface)/60')} style={{ animationDelay: `${220 + i * 60}ms` }}>
                <div className="flex items-center gap-2.5">
                  <Logo name="Raspberry Pi" size={30} radius={0.14} />
                  <div className="min-w-0 flex-1"><div className={cn(mono, 'truncate text-[13.5px] font-semibold')}>{v.name}</div><div className="truncate text-[11.5px] text-(--palette-muted)">{v.model} · {v.site}</div></div>
                  <Dot on={on} />
                </div>
                <div className="mt-3 flex items-end justify-between">
                  <div><Label>CPU temp</Label><div className="text-[26px] font-extrabold leading-none tracking-tight tabular-nums">{on ? `${reading(t, seed, v.temp, 2.6).toFixed(1)}°` : '—'}</div></div>
                  <div className={cn(mono, 'text-right text-[11px] text-(--palette-muted)')}>{on ? <>up {v.uptime}</> : <span className="text-primary">offline since {v.seen}</span>}</div>
                </div>
                <div className="mt-3"><Spark t={t} seed={seed} base={v.temp} amp={2.6} w={268} h={120} live={on} /></div>
                <div className={cn(mono, 'mt-3 grid grid-cols-3 gap-2 border-t border-(--palette-line) pt-3 text-[11px] text-(--palette-muted)')}>
                  {[['load', on ? (0.3 + 0.25 * Math.abs(Math.sin(t / 1300 + seed))).toFixed(2) : '—'], ['mem', on ? `${30 + ((seed * 7) % 25)}%` : '—'], ['apps', on ? String(1 + (seed % 3)) : '0']].map(([k, x]) => <div key={k}><div className="uppercase tracking-[0.1em]">{k}</div><div className="text-[14px] font-semibold text-(--palette-text) tabular-nums">{x}</div></div>)}
                </div>
                <div className="mt-auto flex items-center justify-between pt-2">
                  <span className={cn(mono, 'rounded-[2px] px-1.5 py-0.5 text-[10.5px]', k?.done ? 'bg-primary text-white' : 'bg-black/[.05] text-(--palette-muted)')}>{k?.done ? 'returns-desk v3' : v.release}</span>
                  <span className={cn(mono, 'flex items-center gap-1 text-[10.5px] text-(--palette-muted)')}><Cpu className="size-3" />{v.group}</span>
                </div>
              </button>
            )
          })}
        </div>
      </div>
      {deployAt !== null && <Rollout e={e} onOpen={onOpen} />}
    </div>
  )
}

// The rollout's log, as each kiosk passes each state and each gate closes.
function log(e: number) {
  const r = data.devices.rollout, lines: [number, string][] = [[0, `deploy returns-desk v3 --to group:${r.group} --stages 1,25%,100%`]]
  r.devices.forEach((n, i) => {
    const s = startOf(i)
    lines.push([s, `${n}  downloading  sha256 9e1c4a…  4.1 MB`], [s + took / 3, `${n}  installing   slot b`], [s + took, `${n}  running      healthz 200`])
  })
  gates.forEach((g, i) => lines.push([g, `gate ${r.stages[i][0]}: ${r.stages[i][1]}/${r.stages[i][1]} healthy · promoting`]))
  return lines.filter(([at]) => at <= e).sort((a, b) => a[0] - b[0]).map(([, l]) => l)
}

function Rollout({ e, onOpen }: { e: number; onOpen: () => void }) {
  const r = data.devices.rollout
  const running = r.devices.filter((_, i) => kiosk(i, e).done).length
  const stage = gates.findIndex((g) => e < g)
  return (
    <div className="absolute bottom-8 right-8 top-6 flex w-[860px] flex-col border border-(--palette-text) bg-(--palette-surface) shadow-[0_40px_90px_-30px_rgba(0,0,0,.45)]" style={{ animation: 'dv-in-right .6s cubic-bezier(.2,.8,.2,1) both' }}>
      <div className="flex items-start gap-4 border-b border-(--palette-line) px-7 py-5">
        <div className="flex-1">
          <Label>Deployment · desired state</Label>
          <div className="mt-1 text-[28px] font-extrabold leading-tight tracking-[-0.02em]">{r.release}</div>
          <div className={cn(mono, 'mt-1 text-[12.5px] text-(--palette-muted)')}>{r.from} → v3 · to group:{r.group} · {r.size} devices · health-gated</div>
        </div>
        <div className="text-right"><div className="text-[44px] font-extrabold leading-none tracking-tight tabular-nums">{running}<span className="text-(--palette-muted)">/{r.size}</span></div><Label>running v3</Label></div>
      </div>

      <div className="grid grid-cols-3 gap-px border-b border-(--palette-line) bg-(--palette-line)">
        {r.stages.map(([label, n], si) => {
          const from = si === 0 ? 0 : r.stages[si - 1][1]
          const done = r.devices.slice(0, n).filter((_, i) => kiosk(i, e).done).length - from
          const passed = e >= gates[si], active = stage === si
          return (
            <div key={label} className={cn('relative bg-(--palette-surface) px-6 py-4', active && 'shadow-[inset_0_3px_0_var(--primary)]')}>
              <div className="flex items-center justify-between"><span className="text-[16px] font-extrabold">{label}</span><span className={cn(mono, 'text-[11.5px] text-(--palette-muted)')}>{n} {n === 1 ? 'device' : 'devices'}</span></div>
              <div className="mt-3 h-[6px] overflow-hidden rounded-[1px] bg-black/[.06]"><div className="h-full bg-primary transition-[width] duration-200" style={{ width: `${(Math.max(0, done) / (n - from)) * 100}%` }} /></div>
              <div className={cn(mono, 'mt-2.5 flex items-center gap-1.5 text-[11px]', passed ? 'text-(--palette-text)' : 'text-(--palette-muted)')}>
                {passed ? <><ShieldCheck className="size-3.5" />gate passed · {r.gate}</> : active ? <><span className="size-3 animate-spin rounded-full border-[1.5px] border-primary border-t-transparent" />waiting on health</> : 'held until the gate'}
              </div>
            </div>
          )
        })}
      </div>

      <div className="grid grid-cols-3 gap-3 px-7 py-6">
        {r.devices.map((name, i) => {
          const k = kiosk(i, e)
          return (
            <button key={name} onClick={i === 0 ? onOpen : undefined} aria-label={i === 0 ? `Open ${name}` : name} className={cn('relative overflow-hidden rounded-[3px] border px-3.5 py-2.5 text-left transition-colors duration-300', k.done ? 'border-(--palette-text)/20 bg-(--palette-surface)' : k.state === 'queued' ? 'border-dashed border-(--palette-line) bg-transparent' : 'border-primary bg-primary/[.05]')}>
              <div className="flex items-center gap-2">
                <span className={cn(mono, 'flex-1 truncate text-[12.5px] font-semibold', k.state === 'queued' && 'text-(--palette-muted)')}>{name}</span>
                {i === 0 && <span className={cn(mono, 'rounded-[2px] bg-(--palette-text) px-1 text-[9.5px] uppercase tracking-wider text-white')}>canary</span>}
                {k.done ? <Check className="size-4 text-(--palette-text)" /> : <Dot on={k.state !== 'queued'} size={7} />}
              </div>
              <div className={cn(mono, 'mt-1 text-[11px]', k.done ? 'text-(--palette-text)' : k.state === 'queued' ? 'text-(--palette-muted)' : 'text-primary')}>{k.done ? 'running · healthy' : k.state}</div>
              {!k.done && k.state !== 'queued' && <span className="absolute inset-x-0 bottom-0 h-[3px] bg-primary" style={{ width: `${k.p * 100}%` }} />}
            </button>
          )
        })}
      </div>

      <div className={cn(mono, 'mx-7 mb-5 flex min-h-0 flex-1 flex-col justify-end gap-1 overflow-hidden whitespace-pre rounded-[3px] bg-(--palette-text) px-4 py-3 text-[11.5px] text-white/70')}>
        {log(e).slice(-11).map((l) => <div key={l} className="overflow-hidden whitespace-pre" style={{ animation: 'dv-rise .3s both' }}>{l}</div>)}
      </div>
      <div className="flex items-center gap-4 border-t border-(--palette-line) bg-(--palette-background)/60 px-7 py-4">
        <button className="flex h-10 items-center gap-2 rounded-[3px] border border-(--palette-text) px-4 text-[13.5px] font-semibold"><Undo2 className="size-4" />Roll back to {r.from}</button>
        <code className={cn(mono, 'flex-1 truncate text-[11.5px] text-(--palette-muted)')}>rollback returns-desk --to group:{r.group}</code>
        <span className={cn(mono, 'text-[11.5px]', running === r.size ? 'text-(--palette-text)' : 'text-(--palette-muted)')}>{running === r.size ? 'complete · 0 reverted' : 'unhealthy in 30s → reverted'}</span>
      </div>
    </div>
  )
}
