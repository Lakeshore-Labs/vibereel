// Stand-in: sign-in and keys (beat "Sign-in and keys"): single sign-on through the company's identity
// provider (OIDC), then the account's security: API keys (created, shown once, copied, revoked) and the AI
// clients holding a consent, each with its scopes and a one-click revoke.
// Capabilities, "Account and app shell": 1 API keys, 2 connected assistants and consent, 3 sign in with a
// provider or a password, sign up.
import { useEffect, useState, type ReactNode } from 'react'
import { AlertTriangle, ArrowRight, Check, CheckCircle2, Copy, KeyRound, Laptop, Lock, Mail, Plus, ShieldCheck, Trash2, X } from 'lucide-react'
import { brand, BrandMark, data } from '@/brand'
import { cn } from '@/lib/utils'
import { toast as sonner } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/reui/alert'
import { Logo } from '../../../logos'
import { signin } from '../../../data/library'

const Label = ({ children, className }: { children: ReactNode; className?: string }) => <div className={cn('font-mono text-[10.5px] font-medium uppercase tracking-[0.14em]', className)}>{children}</div>
const Microsoft = ({ size = 18 }: { size?: number }) => (
  <svg viewBox="0 0 22 22" width={size} height={size} aria-label="Microsoft"><path fill="#F25022" d="M0 0h10v10H0z" /><path fill="#7FBA00" d="M12 0h10v10H12z" /><path fill="#00A4EF" d="M0 12h10v10H0z" /><path fill="#FFB900" d="M12 12h10v10H12z" /></svg>
)
const Provider = ({ name, size = 22 }: { name: string; size?: number }) => (name === 'Microsoft' ? <span className="flex items-center justify-center rounded-[4px] bg-white ring-1 ring-(--palette-line)" style={{ width: size, height: size }}><Microsoft size={size * 0.6} /></span> : <Logo name={name} size={size} radius={0.18} />)

export function SigninPage() {
  const [stage, setStage] = useState<'signin' | 'redirect' | 'account'>('signin')
  const [hop, setHop] = useState(0)
  useEffect(() => {
    if (stage !== 'redirect') return
    if (hop >= 3) { const t = setTimeout(() => setStage('account'), 500); return () => clearTimeout(t) }
    const t = setTimeout(() => setHop(hop + 1), 520)
    return () => clearTimeout(t)
  }, [stage, hop])
  return (
    <div className="h-full bg-(--palette-background) text-(--palette-text)" style={{ backgroundImage: brand.wallpaper }}>
      {stage === 'account' ? <Account /> : <SignIn redirecting={stage === 'redirect'} hop={hop} onSSO={() => setStage('redirect')} />}
    </div>
  )
}

// 3: sign in with the company's identity provider, another provider, or a password; sign up
function SignIn({ redirecting, hop, onSSO }: { redirecting: boolean; hop: number; onSSO: () => void }) {
  // The organization's own identity provider and its approver; Meridian's are the library's.
  const sso = { ...signin.sso, name: `${brand.name} SSO`, issuer: `https://${data.org.slug}.okta.com/oauth2/default` }, user = data.people.approver
  const hops = [`Redirecting to ${new URL(sso.issuer).host}`, `${sso.protocol} · authorization code + PKCE`, `Verified ${user.email}`]
  return (
    <div className="grid h-full grid-cols-[1fr_620px]">
      <div className="flex flex-col justify-between px-20 py-16">
        <div className="flex items-center gap-3"><BrandMark size={40} /><span className="text-[22px] font-extrabold tracking-tight">{brand.name}</span></div>
        <div>
          <Label className="text-primary">Sign in · {brand.domain}</Label>
          <h1 className="mt-4 max-w-[760px] text-[64px] font-extrabold leading-[1.02] tracking-tight">One sign-in for every app {brand.name} runs.</h1>
          <p className="mt-5 max-w-[620px] text-[18px] text-(--palette-body)">Your company's identity provider decides who gets in. Machines get keys of their own. AI clients get only what you consent to, until you take it back.</p>
        </div>
        <div className="flex gap-10">
          {[['Single sign-on', `${sso.protocol} through ${sso.provider}`], ['API keys', 'Shown once, revoked any time'], ['AI clients', 'Consent per client, one-click revoke']].map(([a, b]) => (
            <div key={a} className="border-t-2 border-(--palette-text) pt-3"><div className="text-[15px] font-bold">{a}</div><div className="text-[13px] text-(--palette-muted)">{b}</div></div>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-center border-l border-(--palette-line) bg-white/80 px-16 backdrop-blur">
        <div className="w-full max-w-[440px]">
          <BrandMark size={48} />
          <h2 className="mt-6 text-[30px] font-extrabold tracking-tight">Sign in to {brand.name}</h2>
          <p className="mt-1 text-[14px] text-(--palette-muted)">Use your work account at {brand.domain}.</p>
          {redirecting ? (
            <div className="mt-8 space-y-3 rounded-[4px] border border-(--palette-line) bg-(--palette-background) p-5">
              <div className="flex items-center gap-3"><Logo name={sso.provider} size={32} radius={0.2} /><div><div className="text-[14px] font-bold">{sso.name}</div><div className="font-mono text-[11.5px] text-(--palette-muted)">{new URL(sso.issuer).host}</div></div></div>
              {hops.map((h, i) => (
                <div key={h} className={cn('flex items-center gap-2.5 font-mono text-[12.5px] transition-opacity duration-300', i > hop && 'opacity-25')}>
                  <span className={cn('flex size-5 items-center justify-center rounded-[3px] border', i < hop ? 'border-primary bg-primary text-white' : 'border-(--palette-line)')}>{i < hop ? <Check className="size-3" /> : i === hop ? <span className="size-2 animate-ping rounded-full bg-primary" /> : null}</span>{h}
                </div>
              ))}
            </div>
          ) : (
            <>
              <button onClick={onSSO} className="mt-8 flex h-14 w-full items-center gap-3 rounded-[4px] bg-primary px-5 text-[16px] font-bold text-white shadow-[0_8px_24px_-10px_var(--primary)] transition hover:brightness-105">
                <span className="flex size-8 items-center justify-center rounded-[3px] bg-white/15"><ShieldCheck className="size-[18px]" /></span>Sign in with {sso.name}<ArrowRight className="ml-auto size-5" />
              </button>
              <div className="mt-2 text-center font-mono text-[11px] uppercase tracking-[0.14em] text-(--palette-muted)">{sso.protocol} · {sso.provider} · required for @{brand.domain}</div>
              <div className="mt-6 grid grid-cols-3 gap-2">
                {signin.providers.map((p) => <button key={p} className="flex h-11 items-center justify-center gap-2 rounded-[4px] border border-(--palette-line) bg-white text-[13.5px] font-semibold transition hover:border-(--palette-text)"><Provider name={p} size={20} />{p}</button>)}
              </div>
              <div className="my-6 flex items-center gap-3"><span className="h-px flex-1 bg-(--palette-line)" /><Label className="text-(--palette-muted)">or with a password</Label><span className="h-px flex-1 bg-(--palette-line)" /></div>
              <div className="space-y-2.5">
                <div className="flex h-11 items-center gap-2 rounded-[4px] border border-(--palette-line) bg-white px-3 text-[14px] text-(--palette-muted)"><Mail className="size-4" />name@{brand.domain}</div>
                <div className="flex h-11 items-center gap-2 rounded-[4px] border border-(--palette-line) bg-white px-3 text-[14px] text-(--palette-muted)"><Lock className="size-4" />Password</div>
                <button className="h-11 w-full rounded-[4px] border border-(--palette-text) text-[14px] font-semibold">Continue</button>
              </div>
              <p className="mt-6 text-center text-[13px] text-(--palette-muted)">New to {brand.name}? <span className="font-semibold text-(--palette-text) underline decoration-primary underline-offset-4">Sign up</span></p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

type Key = (typeof signin.keys)[number] & { fresh?: boolean; gone?: boolean }
function Account() {
  const { sso, user, newKey } = signin
  const [keys, setKeys] = useState<Key[]>(signin.keys)
  const [creating, setCreating] = useState<null | 'name' | 'shown'>(null)
  const [copied, setCopied] = useState(false)
  const [confirm, setConfirm] = useState<string | null>(null)
  const [revoked, setRevoked] = useState<string[]>([])
  const [toast, setToast] = useState<string | null>(null)
  const [events, setEvents] = useState<[string, string, string][]>([
    ['now', `${user.name} signed in`, `${sso.name} · ${sso.protocol}`],
    ['4m', 'Stripe sync called listRefunds', 'API key · requester on Refunds'],
    ['9m', 'Claude refreshed its token', `consent · mcp.${brand.domain}`],
    ['1h', `${signin.clients[1].name} called getRefund`, `consent · as ${user.name}`],
    ['3h', 'Grace Kim signed in', `${sso.name} · ${sso.protocol}`],
  ])
  const log = (what: string, how: string) => setEvents((e) => [['now', what, how] as [string, string, string], ...e].slice(0, 7))
  // Each notice as a sonner toast.
  useEffect(() => { if (toast) { sonner(toast); setToast(null) } }, [toast])
  const revokeKey = (name: string) => { setConfirm(null); setKeys((ks) => ks.map((k) => (k.name === name ? { ...k, gone: true } : k))); setToast(`${name} revoked. Calls with it fail from now.`); log(`${name} revoked`, `API key · by ${user.name}`); setTimeout(() => setKeys((ks) => ks.filter((k) => k.name !== name)), 900) }
  return (
    <div className="flex h-full flex-col">
      <header className="flex h-16 shrink-0 items-center gap-4 border-b border-(--palette-line) bg-(--palette-background)/90 px-8">
        <BrandMark size={32} />
        <div><Label className="text-primary">{brand.name} · Account</Label><div className="text-[17px] font-extrabold tracking-tight">Sign-in and keys</div></div>
        <nav className="ml-10 flex gap-6 font-mono text-[11px] uppercase tracking-[0.14em]">
          {['Profile', 'Security', 'Sessions'].map((t) => <span key={t} className={cn('border-b-2 pb-1', t === 'Security' ? 'border-primary' : 'border-transparent text-(--palette-muted)')}>{t}</span>)}
        </nav>
        <span className="ml-auto flex items-center gap-2 rounded-[3px] border border-emerald-600/30 bg-emerald-50 px-3 py-1.5 text-[12.5px] text-emerald-800 animate-in fade-in slide-in-from-top-2 duration-500"><CheckCircle2 className="size-4" />Signed in through {sso.name}</span>
        <span className="flex size-8 items-center justify-center rounded-full bg-(--palette-text) font-mono text-[11px] font-semibold text-white">DO</span>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-[500px_minmax(0,1fr)_600px] gap-6 p-8">
        {/* single sign-on */}
        <section className="flex flex-col gap-4">
          <Label className="text-(--palette-muted)">Single sign-on</Label>
          <div className="rounded-[4px] border border-(--palette-line) bg-white p-6">
            <div className="flex items-center gap-4"><Logo name={sso.provider} size={48} radius={0.18} /><div><div className="text-[20px] font-extrabold tracking-tight">{sso.name}</div><div className="text-[13px] text-(--palette-muted)">{sso.protocol} through {sso.provider} · since {sso.since}</div></div></div>
            <div className="mt-5 divide-y divide-(--palette-line) border-y border-(--palette-line) font-mono text-[12px]">
              {[['Issuer', sso.issuer], ['Client', sso.client], ['Domain', `@${sso.domains[0]} · verified`], ['Members', `${sso.members} sign in this way`]].map(([a, b]) => <div key={a} className="grid grid-cols-[90px_1fr] gap-3 py-2.5"><span className="uppercase tracking-wider text-(--palette-muted)">{a}</span><span className="truncate">{b}</span></div>)}
            </div>
            <div className="mt-4 flex items-center gap-3 text-[13.5px]"><span className="relative h-5 w-9 rounded-full bg-primary"><span className="absolute left-[18px] top-0.5 size-4 rounded-full bg-white" /></span><span><b>Required</b> for everyone at @{brand.domain}</span></div>
          </div>
          <div className="rounded-[4px] border border-(--palette-line) bg-white p-5">
            <Label className="text-(--palette-muted)">Also offered</Label>
            <div className="mt-3 flex gap-2">{signin.providers.slice(1).map((p) => <span key={p} className="flex items-center gap-2 rounded-[3px] border border-(--palette-line) px-3 py-1.5 text-[13px] font-semibold"><Provider name={p} size={18} />{p}</span>)}<span className="flex items-center gap-2 rounded-[3px] border border-dashed border-(--palette-line) px-3 py-1.5 text-[13px] text-(--palette-muted)"><Lock className="size-3.5" />Password</span></div>
          </div>
          <div className="rounded-[4px] border border-(--palette-line) bg-white p-5">
            <Label className="text-(--palette-muted)">This session</Label>
            <div className="mt-3 flex items-center gap-3 text-[13.5px]"><Laptop className="size-5 text-(--palette-muted)" /><div><b>{user.name}</b> · Chrome on macOS<div className="font-mono text-[11.5px] text-(--palette-muted)">{user.email} · now</div></div></div>
          </div>
        </section>

        {/* 1: API keys: create, shown once, revoke */}
        <section className="flex min-w-0 flex-col gap-4">
          <div className="flex items-center"><Label className="text-(--palette-muted)">API keys · for machines</Label>
            <button onClick={() => { setCreating('name'); setCopied(false) }} className="ml-auto flex h-9 items-center gap-2 rounded-[3px] bg-(--palette-text) px-4 text-[13px] font-semibold text-white"><Plus className="size-4" />Create key</button>
          </div>
          {creating && (
            <div className="rounded-[4px] border-2 border-primary bg-white p-5 shadow-[0_12px_40px_-16px_var(--primary)] animate-in fade-in slide-in-from-top-2 duration-300">
              {creating === 'name' ? (
                <>
                  <div className="text-[16px] font-bold">New API key</div>
                  <div className="mt-3 grid grid-cols-[1fr_220px] gap-3">
                    <div><Label className="mb-1 text-(--palette-muted)">Name</Label><div className="flex h-10 items-center rounded-[3px] border border-(--palette-line) px-3 text-[14px]">{newKey.name}</div></div>
                    <div><Label className="mb-1 text-(--palette-muted)">Shared with it</Label><div className="flex h-10 items-center rounded-[3px] border border-(--palette-line) px-3 text-[13px]">requester on Refunds</div></div>
                  </div>
                  <div className="mt-4 flex justify-end gap-2"><button onClick={() => setCreating(null)} className="h-9 rounded-[3px] px-3 text-[13px]">Cancel</button><button onClick={() => setCreating('shown')} className="h-9 rounded-[3px] bg-primary px-4 text-[13px] font-semibold text-white">Create</button></div>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2 text-[16px] font-bold"><KeyRound className="size-4 text-primary" />{newKey.name}</div>
                  <Alert variant="warning" className="mt-2 rounded-[3px] border-primary/30 bg-primary/[.05] py-2 [&>svg]:text-primary"><AlertTriangle /><AlertTitle className="text-[13px] text-primary">Shown once</AlertTitle><AlertDescription className="text-[12.5px]">Copy it now: it is never shown again.</AlertDescription></Alert>
                  <div className="mt-3 flex items-center gap-2 rounded-[3px] bg-(--palette-text) py-2 pl-4 pr-2 font-mono text-[14px] text-[#f1ece0]">
                    <span className="flex-1 truncate">{newKey.secret}</span>
                    <button onClick={() => setCopied(true)} className={cn('flex h-8 items-center gap-1.5 rounded-[3px] px-3 text-[12.5px] font-semibold transition', copied ? 'bg-emerald-500 text-white' : 'bg-white text-(--palette-text)')}>{copied ? <><Check className="size-3.5" />Copied</> : <><Copy className="size-3.5" />Copy</>}</button>
                  </div>
                  <div className="mt-4 flex justify-end"><button disabled={!copied} onClick={() => { log(`${newKey.name} created`, 'API key · shown once, copied'); setKeys((ks) => [{ name: newKey.name, prefix: newKey.prefix, created: 'Just now', used: 'never', role: 'requester on Refunds', fresh: true }, ...ks]); setCreating(null) }} className="h-9 rounded-[3px] bg-(--palette-text) px-4 text-[13px] font-semibold text-white disabled:opacity-40">Done</button></div>
                </>
              )}
            </div>
          )}
          <div className="overflow-hidden rounded-[4px] border border-(--palette-line) bg-white">
            {keys.map((k) => (
              <div key={k.name} className={cn('border-b border-(--palette-line) px-5 py-4 transition-all duration-700 last:border-0', k.fresh && 'bg-primary/[0.05] animate-in fade-in slide-in-from-top-2', k.gone && 'bg-rose-50 opacity-40')}>
                <div className="flex items-center gap-4">
                  <span className="flex size-10 items-center justify-center rounded-[3px] bg-(--palette-background) ring-1 ring-(--palette-line)"><KeyRound className="size-4" /></span>
                  <div className="min-w-0 flex-1">
                    <div className={cn('flex items-center gap-2 text-[15px] font-bold', k.gone && 'line-through')}>{k.name}{k.fresh && <span className="rounded-[2px] bg-primary px-1.5 font-mono text-[9.5px] uppercase tracking-wider text-white">new</span>}</div>
                    <div className="font-mono text-[11.5px] text-(--palette-muted)">{k.prefix} · {k.role} · created {k.created} · used {k.used}</div>
                  </div>
                  {confirm === k.name ? (
                    <span className="flex items-center gap-2 animate-in fade-in duration-200"><span className="text-[12.5px] text-(--palette-muted)">Calls with it fail at once.</span><button onClick={() => revokeKey(k.name)} className="h-8 rounded-[3px] bg-rose-600 px-3 text-[12.5px] font-semibold text-white">Revoke key</button><button aria-label="Keep" onClick={() => setConfirm(null)} className="p-1 text-(--palette-muted)"><X className="size-4" /></button></span>
                  ) : <button aria-label={`Revoke ${k.name}`} onClick={() => setConfirm(k.name)} className="flex h-8 items-center gap-1.5 rounded-[3px] border border-(--palette-line) px-3 text-[12.5px] text-(--palette-body) hover:border-rose-400 hover:text-rose-600"><Trash2 className="size-3.5" />Revoke</button>}
                </div>
              </div>
            ))}
          </div>
          <div className="overflow-hidden rounded-[4px] border border-(--palette-line) bg-white">
            <div className="flex items-center border-b border-(--palette-line) px-5 py-3"><Label className="text-(--palette-muted)">Sign-in and key activity</Label><span className="ml-auto flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider text-emerald-700"><span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />live</span></div>
            {events.map(([at, what, how], i) => (
              <div key={what + i} className={cn('grid grid-cols-[48px_1fr_auto] items-center gap-3 border-b border-(--palette-line) px-5 py-2.5 text-[13px] last:border-0', i === 0 && at === 'now' && 'animate-in fade-in slide-in-from-top-1 duration-300')}>
                <span className="font-mono text-[11px] text-(--palette-muted)">{at}</span><span className="font-semibold">{what}</span><span className="font-mono text-[11px] text-(--palette-muted)">{how}</span>
              </div>
            ))}
          </div>
        </section>

        {/* 2: connected AI clients, their consent, one-click revoke */}
        <section className="flex flex-col gap-4">
          <Label className="text-(--palette-muted)">Connected AI clients · your consent</Label>
          {signin.clients.map((c) => {
            const off = revoked.includes(c.name)
            return (
              <div key={c.name} className={cn('rounded-[4px] border bg-white p-5 transition-all duration-500', off ? 'border-rose-300 bg-rose-50/60' : 'border-(--palette-line)')}>
                <div className="flex items-center gap-4">
                  <span className={cn('transition', off && 'grayscale opacity-50')}><Logo name={c.logo} size={44} radius={0.2} /></span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[17px] font-extrabold tracking-tight">{c.name}</div>
                    <div className="font-mono text-[11.5px] text-(--palette-muted)">{c.audience} · since {c.since} · used {c.used}</div>
                  </div>
                  {off ? <span className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-rose-600 animate-in fade-in"><X className="size-3.5" />Revoked</span>
                    : <button aria-label={`Revoke ${c.name}`} onClick={() => { setRevoked((r) => [...r, c.name]); setToast(`${c.name} disconnected. Its tokens stopped working.`); log(`${c.name} consent revoked`, `every token it held · by ${user.name}`) }} className="h-9 rounded-[3px] border border-rose-300 px-4 text-[13px] font-semibold text-rose-600 transition hover:bg-rose-600 hover:text-white">Revoke</button>}
                </div>
                <div className={cn('mt-4 flex flex-wrap gap-1.5 transition', off && 'opacity-40 line-through')}>
                  {c.scopes.map((s) => <span key={s} className="flex items-center gap-1.5 rounded-[3px] bg-(--palette-background) px-2 py-1 text-[12px] ring-1 ring-(--palette-line)"><Check className="size-3 text-primary" />{s}</span>)}
                </div>
                {off && <div className="mt-3 text-[12.5px] text-rose-700 animate-in fade-in">Consent revoked. Every token it held stopped working; it asks again to reconnect.</div>}
              </div>
            )
          })}
        </section>
      </div>

    </div>
  )
}
