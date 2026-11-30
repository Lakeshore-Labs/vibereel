// Asking the fleet: Claude, with the fleet's tools over MCP, answers from one SQL query over the devices'
// twins; the query, its rows, then the answer.
import { useState } from 'react'
import { CornerDownLeft, Database } from 'lucide-react'
import { data } from '@/brand'
import { cn } from '@/lib/utils'
import { Logo } from '../../../../logos'
import { clamp, Label, mono } from './kit'

const keyword = /\b(SELECT|FROM|WHERE|AND|ORDER BY)\b/g

export function Ask({ t, onClose }: { t: number; onClose: () => void }) {
  const a = data.devices.ask
  const [q, setQ] = useState('')
  const [askedAt, setAskedAt] = useState<number | null>(null)
  const e = askedAt === null ? -1 : t - askedAt
  const sql = a.sql.slice(0, Math.floor(a.sql.length * clamp((e - 350) / 700)))
  const words = a.answer.split(' ')
  const said = words.slice(0, Math.floor(words.length * clamp((e - 1500) / 1000))).join(' ')
  return (
    <div className="absolute inset-0 z-20 flex items-start justify-center bg-[#14181b]/30 pt-[110px] backdrop-blur-[2px]" style={{ animation: 'dv-fade .3s both' }} onClick={(ev) => ev.target === ev.currentTarget && onClose()}>
      <div className="w-[1040px] border border-(--palette-text) bg-(--palette-surface) shadow-[0_50px_120px_-30px_rgba(0,0,0,.55)]" style={{ animation: 'dv-pop .35s cubic-bezier(.2,.8,.2,1) both' }}>
        <div className="flex items-center gap-3 border-b border-(--palette-line) px-6 py-4">
          <Logo name="Claude" size={30} radius={0.18} />
          <span className="flex-1 text-[17px] font-extrabold tracking-tight">Ask the fleet</span>
          <Label>Claude · fleet tools over MCP · read-only</Label>
        </div>
        <form className="flex items-center gap-3 px-6 py-5" onSubmit={(ev) => { ev.preventDefault(); if (q && askedAt === null) setAskedAt(t) }}>
          <input autoFocus aria-label="Ask the fleet" value={q} onChange={(ev) => setQ(ev.target.value)} placeholder="Ask about any device, site or peripheral…" className="flex-1 bg-transparent text-[26px] font-bold tracking-tight outline-none placeholder:font-normal placeholder:text-(--palette-muted)/60" />
          <span className={cn(mono, 'flex items-center gap-1 rounded-[2px] border border-(--palette-line) px-2 py-1 text-[11px] text-(--palette-muted)')}><CornerDownLeft className="size-3" />enter</span>
        </form>
        {e >= 0 && (
          <div className="border-t border-(--palette-line) px-6 pb-6 pt-5">
            <div className="flex items-center gap-2" style={{ animation: 'dv-rise .4s both' }}>
              <Database className="size-4 text-primary" />
              <span className={cn(mono, 'text-[12.5px] font-semibold')}>fleet.query</span>
              <span className={cn(mono, 'text-[11.5px] text-(--palette-muted)')}>over {data.devices.sites.reduce((n, s) => n + s.devices, 0)} device twins</span>
              <span className={cn(mono, 'ml-auto text-[11.5px]', e > 1150 ? 'text-emerald-700' : 'text-(--palette-muted)')}>{e > 1150 ? '2 rows · 14 ms' : 'running…'}</span>
            </div>
            <pre className={cn(mono, 'mt-3 min-h-[124px] rounded-[3px] bg-(--palette-text) px-5 py-4 text-[13.5px] leading-[1.55] text-white/90')}>
              {sql.split(keyword).map((s, i) => <span key={i} className={i % 2 ? 'font-semibold text-primary' : ''}>{s}</span>)}
              {e < 1100 && <span className="ml-0.5 inline-block h-[15px] w-[7px] translate-y-[2px] bg-primary" />}
            </pre>
            {e > 1150 && (
              <table className={cn(mono, 'mt-3 w-full text-left text-[13px]')}>
                <thead><tr className="border-b border-(--palette-line) text-[10.5px] uppercase tracking-[0.12em] text-(--palette-muted)">{a.columns.map((c) => <th key={c} className="py-2 pr-4 font-medium">{c}</th>)}</tr></thead>
                <tbody>{a.rows.map((r, i) => e > 1250 + i * 160 && (
                  <tr key={r[0]} className="border-b border-(--palette-line)" style={{ animation: 'dv-rise .4s both' }}>
                    {r.map((c, j) => <td key={j} className={cn('py-2.5 pr-4', j === 0 && 'font-semibold')}>{j === 0 && <span className="mr-2 inline-block size-2 rounded-full bg-(--palette-muted)/50" />}{c}</td>)}
                  </tr>
                ))}</tbody>
              </table>
            )}
            {said && <p className="mt-4 text-[18px] leading-relaxed">{said}</p>}
          </div>
        )}
      </div>
    </div>
  )
}
