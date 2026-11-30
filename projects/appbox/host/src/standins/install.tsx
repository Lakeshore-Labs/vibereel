// Stand-in: install anywhere (beat "Install"). Meridian exports Refunds v15: a package of its source,
// no data. It travels to Northwind Freight (the brand switches), lands on the Meridian Apps shelf of
// Northwind's App Store, and installs: schema migrated, operations generated, access applied, Stripe bound,
// published; then Refunds lands on Northwind's desktop. Covers capabilities.md's Builder "Export" and
// "Install, bind a connection" lines and Applications' App Store line (6).
// The phase lives outside the component: setBrand re-mounts every window, and the flow carries on.
import { useEffect, useState, type ReactNode } from 'react'
import { ArrowRight, Briefcase, Check, CreditCard, Database, Download, Link2, Loader2, Package, PackageCheck, Search, Siren, Store, Undo2 } from 'lucide-react'
import { brand, brands, BrandMark, setBrand } from '@/brand'
import { cn } from '@/lib/utils'
import { FileType, getFileType } from '@/components/reui/file-type'
import { Stepper, StepperDescription, StepperIndicator, StepperItem, StepperNav, StepperSeparator, StepperTitle, StepperTrigger } from '@/components/reui/stepper'
import { Logo } from '../../../logos'
import { install as pkg } from '../../../data/meridian'

type Phase = 'export' | 'sealed' | 'travel' | 'shelf' | 'installing' | 'done'
const saved: { phase: Phase; step: number } = { phase: 'export', step: 0 }

const css = `
@keyframes in-rise { from { opacity: 0; transform: translateY(10px) } to { opacity: 1; transform: none } }
@keyframes in-stamp { 0% { opacity: 0; transform: rotate(-8deg) scale(1.8) } 60% { opacity: 1; transform: rotate(-8deg) scale(.95) } 100% { opacity: 1; transform: rotate(-8deg) scale(1) } }
@keyframes in-fly { 0% { left: 25%; transform: translate(-50%, -50%) rotate(-2deg) } 50% { transform: translate(-50%, -150%) rotate(3deg) scale(.94) } 100% { left: 75%; transform: translate(-50%, -50%) rotate(0) } }
@keyframes in-dash { to { stroke-dashoffset: -40 } }
@keyframes in-drop { 0% { opacity: 0; transform: translateY(-40px) scale(.9) } 70% { opacity: 1; transform: translateY(4px) } 100% { transform: none } }
@keyframes in-glow { 0%, 100% { box-shadow: 0 0 0 0 color-mix(in oklab, var(--primary) 0%, transparent) } 50% { box-shadow: 0 0 0 6px color-mix(in oklab, var(--primary) 25%, transparent) } }
@keyframes in-slide { from { transform: translateX(100%) } to { transform: none } }
@keyframes in-fill { from { transform: scaleY(0) } to { transform: scaleY(1) } }
.in-rise { animation: in-rise .5s cubic-bezier(.2,.8,.2,1) both }
`
const Label = ({ children, className }: { children: ReactNode; className?: string }) => <span className={cn('[font-family:var(--font-mono)] text-[10.5px] font-medium uppercase tracking-[0.12em] text-(--palette-muted)', className)}>{children}</span>
const box = 'rounded-[3px] border border-(--palette-line) bg-(--palette-surface)'
const tiles: Record<string, [typeof Undo2, string]> = { refunds: [Undo2, '#5B8CFF'], incidents: [Siren, '#F0616D'], dunning: [CreditCard, '#F5A524'], hiring: [Briefcase, '#10B981'] }
const Tile = ({ name, size = 44 }: { name: string; size?: number }) => {
  const [I, c] = tiles[name]
  return <span className="flex shrink-0 items-center justify-center rounded-[4px] text-white" style={{ width: size, height: size, background: 'var(--palette-text)' }}><I style={{ width: size * 0.48, height: size * 0.48 }} /></span>
}
function Count({ to, ms = 900, delay = 0 }: { to: number; ms?: number; delay?: number }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    let raf = 0
    const start = performance.now() + delay
    const tick = (t: number) => { const p = Math.min(1, Math.max(0, (t - start) / ms)); setN(Math.round(to * (1 - (1 - p) ** 3))); if (p < 1) raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [to, ms, delay])
  return <>{n}</>
}

export function Install() {
  const [phase, setPhaseState] = useState<Phase>(saved.phase)
  const [step, setStepState] = useState(saved.step)
  const setPhase = (p: Phase) => { saved.phase = p; setPhaseState(p) }
  const setStep = (s: number) => { saved.step = s; setStepState(s) }
  const bind = 3 // the step that waits on Connect

  useEffect(() => {
    if (phase === 'sealed') { const t = setTimeout(() => setPhase('travel'), 1200); return () => clearTimeout(t) }
    if (phase === 'travel') { const t = setTimeout(() => { saved.phase = 'shelf'; setBrand('northwind') }, 1900); return () => clearTimeout(t) }
    if (phase === 'installing' && step !== bind && step < pkg.steps.length) { const t = setTimeout(() => setStep(step + 1), 520); return () => clearTimeout(t) }
    if (phase === 'installing' && step === pkg.steps.length) { const t = setTimeout(() => setPhase('done'), 350); return () => clearTimeout(t) }
  }, [phase, step])

  return (
    <div className="relative h-full overflow-hidden bg-(--palette-background) text-(--palette-text)">
      <style>{css}</style>
      {(phase === 'export' || phase === 'sealed') && <Export sealed={phase === 'sealed'} onExport={() => setPhase('sealed')} />}
      {phase === 'travel' && <Travel />}
      {(phase === 'shelf' || phase === 'installing' || phase === 'done') && <Shelf installing={phase !== 'shelf'} onInstall={() => { setStep(0); setPhase('installing') }} />}
      {(phase === 'installing' || phase === 'done') && <Installer step={step} bind={bind} done={phase === 'done'} onConnect={() => setStep(bind + 1)} />}
    </div>
  )
}

// Meridian: the package, what it carries and what it leaves behind; Export.
function Export({ sealed, onExport }: { sealed: boolean; onExport: () => void }) {
  return (
    <div className="grid h-full grid-cols-[minmax(0,1fr)_480px]" style={{ background: brand.wallpaper }}>
      <div className="flex flex-col justify-center px-16">
        <Label>Builder · Export</Label>
        <h1 className="mt-2 text-[40px] font-extrabold leading-none tracking-[-0.03em]">Refunds, as a package</h1>
        <p className="mt-3 max-w-xl text-[15px] text-(--palette-muted)">Its source and its migrations: everything an install needs, in any organization. None of {brand.name}’s data.</p>
        <div className={cn(box, 'relative mt-8 max-w-[860px] shadow-[0_24px_60px_-30px_rgba(0,0,0,.35)] transition-transform duration-500', sealed && 'scale-[.98]')}>
          <div className="flex items-center gap-4 border-b border-(--palette-line) px-6 py-5">
            <Tile name="refunds" size={52} />
            <div className="flex-1"><div className="text-[24px] font-extrabold tracking-tight">{pkg.title}</div><div className="[font-family:var(--font-mono)] text-[12px] text-(--palette-muted)">{pkg.app} · v{pkg.version} · published build {pkg.hash}</div></div>
            <span className="rounded-[3px] bg-(--palette-text) px-2.5 py-1 [font-family:var(--font-mono)] text-[12px] font-semibold text-white">v{pkg.version}</span>
          </div>
          <div className="grid grid-cols-3">
            {pkg.contents.map(([k, n, d], i) => (
              <div key={k} className="in-rise border-b border-r border-(--palette-line) px-6 py-4 [&:nth-child(3n)]:border-r-0" style={{ animationDelay: `${150 + i * 90}ms` }}>
                <Label>{k}</Label>
                <div className="mt-1 text-[34px] font-extrabold leading-none tabular-nums tracking-tight"><Count to={n} delay={200 + i * 90} /></div>
                <div className="mt-1 truncate text-[12.5px] text-(--palette-muted)">{d}</div>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-4 px-6 py-4">
            <Database className="size-5 text-(--palette-muted)" />
            <div className="flex-1"><div className="text-[15px] font-bold">0 rows of data</div><div className="text-[12.5px] text-(--palette-muted)">Refunds, customers and runs stay in {brand.name}</div></div>
            <div className="flex flex-wrap justify-end gap-1.5 [font-family:var(--font-mono)] text-[11px] text-(--palette-muted)">{pkg.files.slice(0, 4).map((f) => <span key={f} className="flex items-center gap-1 rounded-[2px] bg-black/[.05] px-1.5 py-0.5"><FileType type={getFileType(f)} variant="light" className="size-3.5" aria-hidden="true" />{f}</span>)}<span className="px-1 py-0.5">+{pkg.files.length - 4}</span></div>
          </div>
          {sealed && (
            <div className="pointer-events-none absolute right-10 top-24 rounded-[4px] border-[3px] border-primary px-4 py-2 text-primary" style={{ animation: 'in-stamp .5s cubic-bezier(.3,1.4,.5,1) both' }}>
              <div className="text-[22px] font-extrabold uppercase tracking-[0.08em]">Exported</div>
              <div className="[font-family:var(--font-mono)] text-[11px]">{pkg.file} · sha {pkg.hash}</div>
            </div>
          )}
        </div>
      </div>
      <aside className="flex flex-col justify-center gap-3 border-l border-(--palette-line) bg-(--palette-surface)/70 px-10">
        <Label>Where it goes</Label>
        {[
          [<BrandMark id="northwind" size={36} />, 'Install in another organization', brands.northwind.name, true],
          [<span className="flex size-9 items-center justify-center rounded-[3px] bg-primary/10 text-primary"><Store className="size-5" /></span>, `Offer it on ${pkg.store}`, `${brand.name}’s own app store`, true],
          [<span className="flex size-9 items-center justify-center rounded-[3px] bg-black/[.05]"><Download className="size-5" /></span>, 'Download', pkg.file, false],
        ].map(([icon, t, d, on], i) => (
          <div key={i} className={cn('flex items-center gap-4 rounded-[3px] border p-4 transition-all', on ? 'border-(--palette-text) bg-(--palette-surface)' : 'border-(--palette-line)')}>
            {icon}<div className="flex-1"><div className="text-[15px] font-bold">{t}</div><div className="text-[12.5px] text-(--palette-muted)">{d}</div></div>
            <span className={cn('flex size-5 items-center justify-center rounded-[2px] border', on ? 'border-primary bg-primary text-white' : 'border-(--palette-line)')}>{on && <Check className="size-3.5" />}</span>
          </div>
        ))}
        <button onClick={onExport} disabled={sealed} className="mt-4 flex h-12 items-center justify-center gap-2 rounded-[3px] bg-primary text-[15px] font-semibold text-white shadow-sm">
          {sealed ? <><Check className="size-4" />Exported</> : <><Package className="size-4" />Export v{pkg.version}</>}
        </button>
      </aside>
    </div>
  )
}

// The package travels from Meridian to Northwind Freight.
function Travel() {
  const sides = [['meridian', 'From'], ['northwind', 'To']] as const
  return (
    <div className="relative grid h-full grid-cols-2">
      {sides.map(([id, l]) => {
        const b = brands[id]
        return (
          <div key={id} className="flex flex-col items-center justify-center gap-4" style={{ background: b.wallpaper, color: b.onWallpaper, fontFamily: `'${b.font}'` }}>
            <span className="[font-family:var(--font-mono)] text-[11px] uppercase tracking-[0.14em] opacity-60">{l}</span>
            <BrandMark id={id} size={88} />
            <div className="text-[34px] font-extrabold tracking-tight">{b.name}</div>
            <div className="text-sm opacity-60">{b.domain}</div>
          </div>
        )
      })}
      <svg className="pointer-events-none absolute inset-0 size-full" preserveAspectRatio="none" viewBox="0 0 100 100">
        <path d="M 25 80 Q 50 56 75 80" fill="none" stroke="#e84e1b" strokeWidth="0.25" strokeDasharray="1 1" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 2, strokeDasharray: '8 8', animation: 'in-dash .6s linear infinite' }} />
      </svg>
      <div className="absolute top-[80%] w-[300px] rounded-[3px] border border-[#d8d3c8] bg-white p-4 text-[#14181b] shadow-[0_30px_60px_-20px_rgba(0,0,0,.5)]" style={{ animation: 'in-fly 1.7s cubic-bezier(.6,0,.3,1) .15s both' }}>
        <div className="flex items-center gap-3"><Tile name="refunds" size={40} /><div><div className="text-[17px] font-extrabold">{pkg.title} v{pkg.version}</div><div className="[font-family:var(--font-mono)] text-[11px] text-[#70767b]">{pkg.file}</div></div></div>
        <div className="mt-3 flex justify-between [font-family:var(--font-mono)] text-[10.5px] uppercase tracking-[0.1em] text-[#70767b]"><span>2 kinds</span><span>14 ops</span><span>3 pages</span><span>0 rows</span></div>
      </div>
    </div>
  )
}

// Northwind's App Store: the Meridian Apps shelf, Refunds just arrived, each with Install.
function Shelf({ installing, onInstall }: { installing: boolean; onInstall: () => void }) {
  const m = brands.meridian
  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-4 border-b border-(--palette-line) bg-(--palette-surface) px-10 py-5">
        <BrandMark size={44} />
        <div className="flex-1"><h1 className="text-[24px] font-extrabold tracking-tight">App Store</h1><div className="text-[13px] text-(--palette-muted)">Apps {brand.name} can install, from the stores it follows</div></div>
        <nav className="flex gap-1 rounded-[3px] bg-black/[.05] p-1 text-sm font-medium">{['Discover', 'Installed', 'Install by URL'].map((t, i) => <span key={t} className={cn('rounded-[2px] px-3.5 py-1.5', i === 0 ? 'bg-(--palette-surface) shadow-sm' : 'text-(--palette-muted)')}>{t}</span>)}</nav>
        <div className={cn(box, 'flex h-10 w-72 items-center gap-2 px-3 text-sm text-(--palette-muted)')}><Search className="size-4" />Search apps</div>
      </header>
      <div className="flex-1 px-10 py-8">
        <div className="flex items-center gap-3">
          <BrandMark id="meridian" size={30} />
          <h2 className="text-[22px] font-extrabold tracking-tight">{pkg.store}</h2>
          <Label>A store by {m.name} · {m.domain}</Label>
        </div>
        <div className="mt-5 grid grid-cols-4 gap-5">
          {pkg.shelf.map((a) => {
            const fresh = a.name === 'refunds'
            return (
              <div key={a.name} className={cn(box, 'relative flex flex-col p-5', fresh && 'border-primary')}
                style={fresh ? { animation: 'in-drop .7s cubic-bezier(.3,1.3,.5,1) .35s both, in-glow 1.6s ease-in-out 1.05s 2' } : undefined}>
                {fresh && <span className="absolute right-4 top-4 rounded-[2px] bg-primary px-2 py-0.5 [font-family:var(--font-mono)] text-[10px] font-semibold uppercase tracking-[0.1em] text-white">Just arrived</span>}
                <Tile name={a.name} size={52} />
                <div className="mt-4 text-[19px] font-extrabold tracking-tight">{a.title}</div>
                <div className="[font-family:var(--font-mono)] text-[11.5px] text-(--palette-muted)">v{a.version} · by {m.name}</div>
                <div className="mt-3 text-[12.5px] text-(--palette-muted)">{a.size}</div>
                <div className="mt-1 text-[12.5px] text-(--palette-muted)">{fresh ? 'New on the store' : `Installed in ${a.installs}`}</div>
                <button aria-label={`Install ${a.title}`} onClick={fresh && !installing ? onInstall : undefined} className={cn('mt-5 h-10 rounded-[3px] text-sm font-semibold', fresh ? 'bg-primary text-white' : 'border border-(--palette-line)')}>
                  {fresh && installing ? 'Installing…' : 'Install'}
                </button>
              </div>
            )
          })}
        </div>
        <div className="mt-10 flex items-center gap-3"><Label>Also on stores you follow</Label><span className="h-px flex-1 bg-(--palette-line)" /></div>
        <div className="mt-4 grid grid-cols-6 gap-3 opacity-60">{['Inventory', 'Field Service', 'Expense Reports', 'Onboarding', 'Knowledge Base', 'Status Page'].map((t) => <div key={t} className={cn(box, 'px-4 py-3 text-sm font-semibold')}>{t}</div>)}</div>
      </div>
    </div>
  )
}

// Install, step by step; it stops for the one connection Refunds binds.
function Installer({ step, bind, done, onConnect }: { step: number; bind: number; done: boolean; onConnect: () => void }) {
  return (
    <aside className="absolute inset-y-0 right-0 flex w-[560px] flex-col border-l border-(--palette-line) bg-(--palette-surface) shadow-[-30px_0_60px_-30px_rgba(0,0,0,.35)]" style={{ animation: 'in-slide .5s cubic-bezier(.2,.8,.2,1) both' }}>
      <div className="flex items-center gap-4 border-b border-(--palette-line) px-8 py-6">
        <Tile name="refunds" size={48} />
        <div className="flex-1"><Label>Install · from {brands.meridian.name}</Label><div className="text-[22px] font-extrabold tracking-tight">{pkg.title} v{pkg.version}</div></div>
        <BrandMark size={36} />
      </div>
      {/* the install, step by step (ReUI stepper, vertical with descriptions): Stripe bound on its step */}
      <Stepper value={done ? pkg.steps.length + 1 : step + 1} orientation="vertical" indicators={{ completed: <Check className="size-4" />, loading: <Loader2 className="size-4 animate-spin" /> }} className="flex-1 px-8 py-6">
        <StepperNav className="gap-0">
          {pkg.steps.map(([t, d], i) => {
            const state = i < step ? 'done' : i === step && !done ? 'now' : 'next'
            return (
              <StepperItem key={t} step={i + 1} loading={state === 'now' && i !== bind} className="relative items-start pb-6 last:pb-0">
                <StepperTrigger className="items-start gap-4 text-left" tabIndex={-1}>
                  <StepperIndicator className="size-7 rounded-[3px] border-2 data-[state=active]:border-primary data-[state=active]:bg-(--palette-surface) data-[state=active]:text-primary data-[state=completed]:border-primary data-[state=completed]:bg-primary data-[state=completed]:text-white data-[state=inactive]:border-(--palette-line) data-[state=inactive]:bg-transparent data-[state=inactive]:text-(--palette-muted)">{i === bind && state !== 'done' ? <Link2 className="size-3.5" /> : <span className="text-[11px] font-bold">{i + 1}</span>}</StepperIndicator>
                  <div className={cn('min-w-0 flex-1 transition-opacity duration-300', state === 'next' && 'opacity-45')}>
                    <StepperTitle className="text-[16px] font-bold">{t}</StepperTitle>
                    <StepperDescription className="[font-family:var(--font-mono)] text-[12px] text-(--palette-muted)">{d}</StepperDescription>
                  </div>
                </StepperTrigger>
                {i < pkg.steps.length - 1 && <StepperSeparator className="absolute left-[13px] top-8 m-0 h-[calc(100%-28px)] w-0.5 bg-(--palette-line) group-data-[state=completed]/step:bg-primary" />}
                {i === bind && step >= bind && (
                  <div className={cn(box, 'in-rise ml-11 mt-3 flex items-center gap-3 p-3')}>
                    <Logo name="Stripe" size={34} radius={0.15} />
                    <div className="flex-1"><div className="text-sm font-bold">Stripe</div><div className="text-[12px] text-(--palette-muted)">{step > bind ? `Connected · ${brand.name}’s account` : 'list_charges, retrieve_customer, list_refunds, create_refund'}</div></div>
                    {step > bind ? <span className="in-rise flex items-center gap-1 text-sm font-semibold text-emerald-700"><Check className="size-4" />Bound</span>
                      : <button onClick={onConnect} className="h-9 rounded-[3px] bg-primary px-4 text-sm font-semibold text-white" style={{ animation: 'in-glow 1.4s ease-in-out infinite' }}>Connect</button>}
                  </div>
                )}
              </StepperItem>
            )
          })}
        </StepperNav>
      </Stepper>
      <div className="border-t border-(--palette-line) px-8 py-5">
        {done ? (
          <div className="in-rise flex items-center gap-4">
            <PackageCheck className="size-8 text-primary" />
            <div className="flex-1"><div className="text-[17px] font-extrabold">Refunds is live</div><div className="text-[12.5px] text-(--palette-muted)">In {brand.name}, under its brand, with its own Stripe</div></div>
            <button onClick={() => window.dispatchEvent(new Event('appbox:installed'))} className="flex h-11 items-center gap-2 rounded-[3px] bg-primary px-5 text-sm font-semibold text-white">Open Refunds<ArrowRight className="size-4" /></button>
          </div>
        ) : <div className="flex items-center gap-3 text-[18px] font-bold"><Database className="size-6 text-primary" />Arrives empty: no rows from {brands.meridian.name}</div>}
      </div>
    </aside>
  )
}
