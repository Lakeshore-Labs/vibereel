// Stand-in: Organization > Branding, white labelling as a feature: the organization's name, logo, domain,
// colours, fonts, wallpaper, sign-in page, email sender and app icons, with a live preview of the desktop,
// the sign-in page and the email. Applying another brand kit re-skins the whole OS (setBrand).
import { useState, type ReactNode } from 'react'
import { Button, Input } from '@appbox/platform-web'
import { AppWindow, BookOpen, Check, CheckCircle2, Code2, CreditCard, Globe, ImageIcon, KeyRound, Mail, Palette, RefreshCw, ShieldCheck, Siren, Type, Undo2, Upload, UserPlus, Users, Wallpaper, type LucideIcon } from 'lucide-react'
import { brand, brands, BrandMark, data, setBrand, useBrand, type Brand, type BrandId } from '@/brand'
import { cn } from '@/lib/utils'
import { ColorPicker, ColorPickerChannelInput, ColorPickerSlider } from '@/components/reui/color-picker'
import { InputGroup } from '@/components/ui/input-group'
import { Logo } from '../../../logos'

type Section = 'Identity' | 'Domain' | 'Colours' | 'Typography' | 'Wallpaper' | 'Sign-in page' | 'Email' | 'App icons'
const sections: [Section, LucideIcon][] = [['Identity', ImageIcon], ['Domain', Globe], ['Colours', Palette], ['Typography', Type], ['Wallpaper', Wallpaper], ['Sign-in page', KeyRound], ['Email', Mail], ['App icons', AppWindow]]
type Preview = 'Desktop' | 'Sign-in' | 'Email'
// The kits the branding story switches between; the hero's brands are not offered here.
const kits: BrandId[] = ['meridian', 'northwind']
const previewFor: Partial<Record<Section, Preview>> = { 'Sign-in page': 'Sign-in', Email: 'Email' }
// Kept across a brand switch, which re-mounts every window.
let kept: { section: Section; preview: Preview } = { section: 'Identity', preview: 'Desktop' }

const Label = ({ children }: { children: ReactNode }) => <div className="font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{children}</div>
const Field = ({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) => (
  <label className="block space-y-1.5"><Label>{label}</Label>{children}{hint && <div className="text-xs text-muted-foreground">{hint}</div>}</label>
)
const Card = ({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) => (
  <section className="rounded-md border bg-background p-5 shadow-xs">
    <div className="mb-4 flex items-center justify-between"><h3 className="text-[15px] font-semibold tracking-tight">{title}</h3>{action}</div>
    <div className="space-y-4">{children}</div>
  </section>
)
const Ok = ({ children }: { children: ReactNode }) => <span className="inline-flex items-center gap-1 rounded-sm bg-emerald-500/10 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-500/20"><CheckCircle2 className="size-3" />{children}</span>

export function BrandingPanel() {
  const id = useBrand()
  const [section, setSection] = useState(kept.section)
  const [preview, setPreview] = useState(kept.preview)
  const pick = (s: Section) => { const p = previewFor[s] ?? (previewFor[section] ? 'Desktop' : preview); kept = { section: s, preview: p }; setSection(s); setPreview(p) }
  const show = (p: Preview) => { kept = { ...kept, preview: p }; setPreview(p) }
  const slug = brand.domain.split('.')[0]

  return (
    <div className="grid h-full grid-cols-[190px_minmax(0,1fr)_minmax(0,1.15fr)] gap-6">
      {/* sections */}
      <nav className="space-y-0.5" aria-label="Branding sections">
        {sections.map(([s, Icon]) => (
          <button key={s} onClick={() => pick(s)} className={cn('flex w-full items-center gap-2.5 rounded-sm px-2.5 py-2 text-left text-sm transition', section === s ? 'bg-background font-medium text-foreground shadow-xs ring-1 ring-border' : 'text-muted-foreground hover:bg-background/60 hover:text-foreground')}>
            <Icon className={cn('size-4', section === s && 'text-primary')} />{s}
          </button>
        ))}
        <div className="mt-6 rounded-sm border border-dashed p-3 text-xs leading-relaxed text-muted-foreground">Everyone in {brand.name} sees this brand: the desktop, every app, sign-in, emails and each app's own address.</div>
      </nav>

      {/* the section's settings */}
      <div key={section + id} className="min-h-0 space-y-5 overflow-auto pb-6 pr-1 animate-in fade-in slide-in-from-bottom-1 duration-300">
        {section === 'Identity' && <>
          <Card title="Brand kits" action={<span className="text-xs text-muted-foreground">{kits.length} kits</span>}>
            <div className="grid grid-cols-2 gap-3">
              {kits.map((k) => <Kit key={k} id={k} on={k === id} />)}
            </div>
          </Card>
          <Card title="Name and logo">
            <Field label="Organization name"><Input defaultValue={brand.name} className="h-10 rounded-sm text-base font-medium" /></Field>
            <Field label="Tagline"><Input defaultValue={brand.tagline} className="h-10 rounded-sm" /></Field>
            <div className="grid grid-cols-[auto_1fr] items-center gap-4">
              <BrandMark size={72} />
              <div className="flex h-[72px] cursor-pointer flex-col items-center justify-center gap-1 rounded-sm border-2 border-dashed text-sm text-muted-foreground transition hover:border-primary/50 hover:bg-primary/5">
                <span className="flex items-center gap-2 font-medium text-foreground"><Upload className="size-4 text-primary" /> Upload logo</span><span className="text-xs">SVG or PNG, square, at least 512 px</span>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-sm bg-muted/50 px-3 py-2 text-xs text-muted-foreground"><BrandMark size={16} /> Favicon and app icon made from the logo</div>
          </Card>
        </>}

        {section === 'Domain' && <>
          <Card title="Custom domain" action={<Ok>Verified</Ok>}>
            <Field label="Desktop address" hint="Where your people sign in. Each app gets its own address under it.">
              <div className="flex items-center rounded-sm border bg-background"><span className="border-r px-3 py-2 font-mono text-sm text-muted-foreground">https://</span><span className="flex-1 px-3 font-mono text-sm font-medium">os.{brand.domain}</span><ShieldCheck className="mr-3 size-4 text-emerald-600" /></div>
            </Field>
            <div className="overflow-hidden rounded-sm border">
              <div className="grid grid-cols-[70px_1.1fr_1.5fr_90px] bg-muted/50 px-3 py-2 font-mono text-[10.5px] uppercase tracking-wider text-muted-foreground"><span>Type</span><span>Name</span><span>Value</span><span className="text-right">Status</span></div>
              {[['CNAME', 'os', 'edge.custom-hosting.net'], ['CNAME', '*.apps', 'edge.custom-hosting.net'], ['TXT', '_verify.os', `os-verify=${slug}-7f3a91c2`], ['MX', 'mail', 'feedback-smtp.mail-relay.net']].map(([t, n, v]) => (
                <div key={n} className="grid grid-cols-[70px_1.1fr_1.5fr_90px] items-center border-t px-3 py-2.5 font-mono text-[12px]"><span className="font-semibold">{t}</span><span>{n}</span><span className="truncate text-muted-foreground">{v}</span><span className="text-right"><Ok>Live</Ok></span></div>
              ))}
            </div>
            <div className="flex items-center justify-between text-xs text-muted-foreground"><span className="flex items-center gap-1.5"><ShieldCheck className="size-3.5 text-emerald-600" /> TLS certificate issued · renews in 61 days</span><Button size="sm" variant="outline" className="rounded-sm"><RefreshCw className="size-3.5" /> Check DNS</Button></div>
          </Card>
          <Card title="App addresses">
            {['refunds', 'incidents', 'hiring'].map((a) => <div key={a} className="flex items-center justify-between font-mono text-sm"><span>{a}.{brand.domain}</span><Ok>Live</Ok></div>)}
          </Card>
        </>}

        {section === 'Colours' && <Card title="Palette" action={<span className="font-mono text-xs text-muted-foreground">checked for contrast · AA</span>}>
          <div className="grid grid-cols-4 gap-3">
            {(Object.entries(brand.palette) as [string, string][]).map(([n, c]) => (
              <div key={n} className="overflow-hidden rounded-sm border">
                <div className="h-16" style={{ background: c }} />
                <div className="px-2.5 py-2"><div className="text-xs font-medium capitalize">{n}</div><div className="font-mono text-[11px] text-muted-foreground">{c}</div></div>
              </div>
            ))}
          </div>
          {/* the primary, tuned in OKLCH (ReUI color-picker) */}
          <ColorPicker value={brand.palette.primary} format="hex" aria-label="Primary colour">
            <div className="grid gap-2 rounded-sm border p-3">
              {([['lightness', 'L'], ['chroma', 'C'], ['hue', 'H']] as const).map(([channel, short]) => (
                <div key={channel} className="grid grid-cols-[1rem_1fr_4.5rem] items-center gap-3"><span className="text-xs font-medium text-muted-foreground">{short}</span><ColorPickerSlider channel={channel} colorSpace="oklch" /><InputGroup className="h-7 rounded-sm"><ColorPickerChannelInput channel={channel} colorSpace="oklch" /></InputGroup></div>
              ))}
            </div>
          </ColorPicker>
          <div className="flex items-center gap-3 rounded-sm bg-muted/50 p-3 text-sm"><span className="rounded-sm px-3 py-1.5 text-sm font-medium text-white" style={{ background: brand.palette.primary }}>Primary button</span><span className="rounded-sm border px-3 py-1.5 text-sm font-medium" style={{ color: brand.palette.primary, borderColor: brand.palette.primary }}>Outline</span><span className="ml-auto font-mono text-xs text-muted-foreground">4.8 : 1</span></div>
        </Card>}

        {section === 'Typography' && <Card title="Fonts">
          {[['Headings and text', brand.font, 'Every screen your team works in.'], ['Code and labels', brand.mono, 'REFUND #48213 · $480.00']].map(([l, f, s]) => (
            <div key={l} className="rounded-sm border p-4">
              <div className="flex items-center justify-between"><Label>{l}</Label><span className="rounded-sm border px-2 py-0.5 text-xs font-medium">{f}</span></div>
              <div className="mt-3 text-[34px] font-bold leading-tight tracking-tight" style={{ fontFamily: `'${f}'` }}>Aa Bb 123</div>
              <div className="mt-1 text-sm text-muted-foreground" style={{ fontFamily: `'${f}'` }}>{s}</div>
            </div>
          ))}
          <div className="grid grid-cols-3 gap-2 text-center text-xs">{['Square corners', 'Comfortable', 'Bold headings'].map((x) => <span key={x} className="rounded-sm border px-2 py-2">{x}</span>)}</div>
        </Card>}

        {section === 'Wallpaper' && <Card title="Wallpaper" action={<Button size="sm" variant="outline" className="rounded-sm"><Upload className="size-3.5" /> Upload</Button>}>
          <div className="grid grid-cols-3 gap-3">
            {[[`${brand.name}`, brand.wallpaper], ['Plain', brand.palette.background], ['Ink', `linear-gradient(160deg, ${brand.palette.text}, #000)`], ['Glow', `radial-gradient(circle at 30% 20%, ${brand.palette.primary}55, transparent 60%), ${brand.palette.background}`], ['Dusk', `linear-gradient(180deg, ${brand.palette.primary}, ${brand.palette.text})`], ['Paper', `${brand.palette.surface}`]].map(([n, w], i) => (
              <div key={n} className="space-y-1.5">
                <div className={cn('aspect-video rounded-sm border', i === 0 && 'ring-2 ring-primary ring-offset-2')} style={{ background: w }} />
                <div className="flex items-center gap-1 text-xs font-medium">{i === 0 && <Check className="size-3 text-primary" />}{n}</div>
              </div>
            ))}
          </div>
          <div className="text-xs text-muted-foreground">People may pick their own wallpaper; this is the one they start with.</div>
        </Card>}

        {section === 'Sign-in page' && <Card title="Sign-in page">
          <Field label="Headline"><Input defaultValue={`Sign in to ${brand.name}`} className="h-10 rounded-sm" /></Field>
          <Field label="Message"><Input defaultValue={brand.tagline} className="h-10 rounded-sm" /></Field>
          {[['Single sign-on (SAML)', true], ['Sign in with Google', true], ['Email and password', false], ['Show the tagline beside the form', true]].map(([l, on]) => (
            <div key={l as string} className="flex items-center justify-between border-t pt-3 text-sm"><span>{l}</span><span className={cn('flex h-5 w-9 items-center rounded-full p-0.5 transition', on ? 'justify-end bg-primary' : 'bg-muted')}><span className="size-4 rounded-full bg-white shadow" /></span></div>
          ))}
        </Card>}

        {section === 'Email' && <Card title="Email sender" action={<Ok>DKIM · SPF · DMARC</Ok>}>
          <Field label="From name"><Input defaultValue={brand.name} className="h-10 rounded-sm" /></Field>
          <Field label="From address"><Input defaultValue={`no-reply@${brand.domain}`} className="h-10 rounded-sm font-mono" /></Field>
          <Field label="Reply-to"><Input defaultValue={`ops@${brand.domain}`} className="h-10 rounded-sm font-mono" /></Field>
          <div className="text-xs text-muted-foreground">Invitations, approvals and workflow notifications come from this address.</div>
        </Card>}

        {section === 'App icons' && <Card title="App icons">
          <div className="grid grid-cols-3 gap-2">{['Filled', 'Tinted', 'Mono'].map((s, i) => <span key={s} className={cn('rounded-sm border px-3 py-2 text-center text-sm', i === 0 && 'border-primary bg-primary/5 font-medium text-primary')}>{s}</span>)}</div>
          <div className="grid grid-cols-6 gap-3">{icons.map(([n, I]) => <div key={n} className="flex flex-col items-center gap-1.5"><span className="flex size-12 items-center justify-center rounded-md text-white shadow-sm" style={{ background: `linear-gradient(150deg, ${brand.palette.primary}, ${brand.palette.text})` }}><I className="size-5" strokeWidth={1.7} /></span><span className="text-[11px] text-muted-foreground">{n}</span></div>)}</div>
        </Card>}
      </div>

      {/* live preview */}
      <div className="flex min-h-0 flex-col gap-3">
        <div className="flex items-center gap-3">
          <Label>Live preview</Label>
          <div className="ml-auto flex rounded-sm border bg-muted/60 p-0.5 text-xs font-medium" role="tablist" aria-label="Preview">
            {(['Desktop', 'Sign-in', 'Email'] as const).map((p) => <button key={p} role="tab" aria-selected={preview === p} onClick={() => show(p)} className={cn('rounded-[3px] px-3 py-1 transition', preview === p ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground')}>{p}</button>)}
          </div>
        </div>
        <div key={preview + id} className="min-h-0 flex-1 overflow-hidden rounded-md border bg-background shadow-lg animate-in fade-in zoom-in-[0.98] duration-500">
          <Browser url={preview === 'Email' ? `Inbox · ${data.organization.invitations[0].email}` : `https://os.${brand.domain}${preview === 'Sign-in' ? '/sign-in' : ''}`}>
            {preview === 'Desktop' ? <MiniDesktop b={brand} /> : preview === 'Sign-in' ? <MiniSignIn b={brand} /> : <MiniEmail b={brand} />}
          </Browser>
        </div>
      </div>
    </div>
  )
}

function Kit({ id, on }: { id: BrandId; on: boolean }) {
  const b = brands[id]
  return (
    <div className={cn('overflow-hidden rounded-sm border transition', on ? 'border-primary ring-1 ring-primary' : 'hover:border-foreground/30')}>
      <div className="relative h-20" style={{ background: b.wallpaper }}>
        <div className="absolute bottom-2 left-2 flex gap-1">{[b.palette.primary, b.palette.accent, b.palette.text, b.palette.background].map((c, i) => <span key={i} className="size-3.5 rounded-[2px] ring-1 ring-black/10" style={{ background: c }} />)}</div>
      </div>
      <div className="flex items-center gap-2.5 p-3">
        <BrandMark id={id} size={30} />
        <div className="min-w-0 flex-1"><div className="truncate text-sm font-semibold" style={{ fontFamily: `'${b.font}'` }}>{b.name}</div><div className="truncate font-mono text-[11px] text-muted-foreground">{b.domain}</div></div>
        {on ? <span className="rounded-sm bg-primary/10 px-2 py-1 text-[11px] font-semibold text-primary">Live</span>
          : <Button size="sm" className="rounded-sm" aria-label={`Apply ${b.name}`} onClick={() => setBrand(id)}>Apply</Button>}
      </div>
    </div>
  )
}

const icons: [string, LucideIcon][] = [['Refunds', Undo2], ['Incidents', Siren], ['Dunning', CreditCard], ['Hiring', UserPlus], ['Catalog', BookOpen], ['Builder', Code2]]

function Browser({ url, children }: { url: string; children: ReactNode }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b bg-muted/50 px-3 py-2">
        <span className="flex gap-1.5"><i className="size-2.5 rounded-full bg-foreground/15" /><i className="size-2.5 rounded-full bg-foreground/15" /><i className="size-2.5 rounded-full bg-foreground/15" /></span>
        <span className="flex flex-1 items-center justify-center gap-1.5 rounded-sm bg-background px-3 py-1 font-mono text-[11px] text-muted-foreground ring-1 ring-border"><ShieldCheck className="size-3 text-emerald-600" />{url}</span>
      </div>
      <div className="relative min-h-0 flex-1">{children}</div>
    </div>
  )
}

function MiniDesktop({ b }: { b: Brand }) {
  const p = b.palette
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: b.wallpaper, fontFamily: `'${b.font}'` }}>
      <div className="flex h-7 items-center gap-2 px-3 text-[11px] font-semibold backdrop-blur" style={{ background: `${p.surface}cc`, color: p.text }}>
        <BrandMark size={16} /> {b.name}<span className="ml-auto font-normal opacity-70">Tue 9:41</span>
      </div>
      <div className="absolute right-4 top-12 grid grid-cols-2 gap-x-4 gap-y-3">
        {icons.slice(0, 6).map(([n, I]) => <div key={n} className="flex w-14 flex-col items-center gap-1"><span className="flex size-11 items-center justify-center rounded-[9px] text-white shadow" style={{ background: `linear-gradient(150deg, ${p.primary}, ${p.text})` }}><I className="size-5" strokeWidth={1.7} /></span><span className="text-[10px] font-medium" style={{ color: b.onWallpaper }}>{n}</span></div>)}
      </div>
      <div className="absolute left-6 top-12 w-[62%] overflow-hidden rounded-md shadow-2xl ring-1 ring-black/10" style={{ background: p.surface, color: p.text }}>
        <div className="flex items-center gap-2 border-b px-3 py-2 text-[11px] font-semibold" style={{ borderColor: p.line }}><span className="size-2 rounded-full" style={{ background: p.line }} /><span className="size-2 rounded-full" style={{ background: p.line }} /><span className="ml-2">Refunds</span></div>
        <div className="space-y-2 p-3">
          <div className="flex items-baseline gap-2"><span className="text-2xl font-bold tracking-tight">3</span><span className="text-[11px]" style={{ color: p.muted }}>waiting for Finance</span><span className="ml-auto rounded-[3px] px-2 py-1 text-[10px] font-semibold text-white" style={{ background: p.primary }}>Approve</span></div>
          {data.refunds.slice(0, 4).map(({ customer: c, amount: a, risk: r }, i) => (
            <div key={c} className="flex items-center gap-2 rounded-[3px] px-2 py-1.5 text-[11px]" style={{ background: i === 0 ? `${p.primary}14` : p.background, boxShadow: i === 0 ? `inset 2px 0 0 ${p.primary}` : undefined }}><span className="font-medium">{c}</span><span className="ml-auto font-mono text-[10px]" style={{ color: p.muted }}>{r}</span><span className="w-16 text-right font-mono">{a}</span></div>
          ))}
        </div>
      </div>
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-lg p-1.5 shadow-lg backdrop-blur" style={{ background: `${p.surface}b3` }}>
        {icons.map(([n, I]) => <span key={n} className="flex size-8 items-center justify-center rounded-[7px] text-white" style={{ background: `linear-gradient(150deg, ${p.primary}, ${p.text})` }}><I className="size-4" strokeWidth={1.7} /></span>)}
        <span className="flex size-8 items-center justify-center rounded-[7px] text-white" style={{ background: p.text }}><Users className="size-4" /></span>
      </div>
    </div>
  )
}

function MiniSignIn({ b }: { b: Brand }) {
  const p = b.palette
  return (
    <div className="absolute inset-0 grid grid-cols-[1fr_1.1fr]" style={{ fontFamily: `'${b.font}'`, color: p.text }}>
      <div className="relative flex flex-col justify-between p-7" style={{ background: b.wallpaper, color: b.onWallpaper }}>
        <div className="flex items-center gap-2 text-sm font-bold"><BrandMark size={26} />{b.name}</div>
        <div><div className="text-[30px] font-extrabold leading-[1.05] tracking-tight">{b.tagline}.</div><div className="mt-2 text-xs opacity-70">os.{b.domain}</div></div>
      </div>
      <div className="flex flex-col justify-center gap-3 px-9" style={{ background: p.surface }}>
        <div className="text-xl font-bold tracking-tight">Sign in to {b.name}</div>
        <div className="text-xs" style={{ color: p.muted }}>Use your work email.</div>
        <div className="rounded-[4px] border px-3 py-2 text-xs" style={{ borderColor: p.line, color: p.body }}>{data.people.approver.email}</div>
        <div className="rounded-[4px] py-2 text-center text-xs font-semibold text-white" style={{ background: p.primary }}>Continue</div>
        <div className="flex items-center gap-2 text-[10px]" style={{ color: p.muted }}><span className="h-px flex-1" style={{ background: p.line }} />or<span className="h-px flex-1" style={{ background: p.line }} /></div>
        <div className="flex items-center justify-center gap-2 rounded-[4px] border py-2 text-xs font-medium" style={{ borderColor: p.line }}><Logo name="Google Workspace" size={14} radius={0.2} /> Continue with Google</div>
        <div className="flex items-center justify-center gap-2 rounded-[4px] border py-2 text-xs font-medium" style={{ borderColor: p.line }}><KeyRound className="size-3.5" /> Single sign-on (SAML)</div>
      </div>
    </div>
  )
}

function MiniEmail({ b }: { b: Brand }) {
  const p = b.palette
  return (
    <div className="absolute inset-0 overflow-auto p-6" style={{ background: p.background, fontFamily: `'${b.font}'`, color: p.text }}>
      <div className="mb-4 space-y-1 text-xs" style={{ color: p.body }}>
        <div><b>From</b> {b.name} &lt;no-reply@{b.domain}&gt;</div>
        <div><b>Subject</b> {data.people.me.name} invited you to {b.name}</div>
      </div>
      <div className="mx-auto max-w-md overflow-hidden rounded-md border" style={{ background: p.surface, borderColor: p.line }}>
        <div className="flex items-center gap-2 px-6 py-4 text-sm font-bold" style={{ background: b.mark, color: '#fff' }}><BrandMark size={22} />{b.name}</div>
        <div className="space-y-3 px-6 py-6 text-sm">
          <div className="text-lg font-bold tracking-tight">You're invited</div>
          <p style={{ color: p.body }}>{data.people.me.name} invited you to {b.name} as an editor. Your apps, your team and your assistants are waiting.</p>
          <div className="inline-block rounded-[4px] px-4 py-2 text-xs font-semibold text-white" style={{ background: p.primary }}>Accept invitation</div>
          <p className="font-mono text-[10px]" style={{ color: p.muted }}>{b.domain}/join/{btoa(data.organization.invitations[0].email).slice(0, 16)}</p>
        </div>
        <div className="border-t px-6 py-3 text-[10px]" style={{ borderColor: p.line, color: p.muted }}>{b.name} · {b.tagline}</div>
      </div>
    </div>
  )
}
