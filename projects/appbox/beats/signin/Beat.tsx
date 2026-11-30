import { AbsoluteFill, Img } from 'remotion'
import { Logo } from '../../logos'
import { Headline, Inset, OV, Panel, Pop, Shot, Terminal, atRec, card, shotLen, type BeatProps, type Part } from '../../src/parts'
import { color, hold, layout, sec, type } from '../../src/theme'
import { datasets } from '../../data'

const d = datasets.meridian

// Recording seconds (public/signin/events.json): SSO 1.3, its redirect cut; the account from 4.3: a key created 5.0
// and shown once 6.9–7.7, an old CI token revoked 8.7, ChatGPT's consent revoked 10.8.
const copy = {
  eyebrow: 'Sign-in',
  headline: ['Your identity', '*provider.*'],
  headline2: ['Keys for machines.', '*Consent* for AI.'],
  url: `${d.org.domain}/signin`,
  url2: `${d.org.domain}/account/security`,
  sso: { title: 'Single sign-on, via Okta', t: 0.7 },
  key: { title: 'A key for machines', t: 7.0 },
  clients: { label: 'ChatGPT · consent revoked', t: 10.9 },
  // A machine using its key.
  curl: [
    { text: `curl refunds.${d.org.domain}/api/refunds \\`, type: 'command', delay: 2 },
    { text: '  -H "Authorization: Bearer ab_live_7Qm…"', type: 'command', delay: 2 },
    { text: 'HTTP/2 200 · 43 refunds', type: 'success', delay: 6 },
  ] as const,
  // The voice-over (vo.txt), phrase by phrase, on the picture it names.
  say: { sso: "Sign in with your company's identity provider,", keys: 'give machines their own keys,', revoke: 'and revoke any AI client in one click.' },
}

// Single sign-on through Okta; then the account: an API key created, shown once and copied; an old CI token
// revoked; ChatGPT's consent revoked in one click.
export default function signin({ recorded }: BeatProps): Part[] {
  const a = { from: 0.2, to: 2.4 }
  const b = { from: 4.3, to: 13.9 }
  const at = atRec(a.from), bt = atRec(b.from)
  const shot = { x: 640, y: 150, w: 1184 }
  return [
    {
      len: sec(a.to - a.from) + OV, enter: 'fade', exit: 'collapse', caption: true, keep: true,
      say: [{ at: 0, say: copy.say.sso }],
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline} eyebrow={copy.eyebrow} x={layout.margin} y={110} w={520} size={type.sizes.sideHeadline * 0.8} at={hold(0.2)} />
          <Shot id="signin" rec={recorded} {...a} box={shot} tilt={[2, -4]} tiltTo={[1, -2]} url={copy.url}
            cam={[{ t: 0.9, zoom: 2, x: 0.8, y: 0.5 }]} />
          {/* The SSO button and the providers under it, lifted out 1.5x. */}
          <Panel src="signin" {...a} to={1.2} view={{ x: 1380, y: 414, w: 460 }} box={{ x: layout.margin, y: 400, w: 500, h: 180 }} title={copy.sso.title} at={at(copy.sso.t)} rise={[900, 0]} ring />
        </AbsoluteFill>
      ),
    },
    {
      len: shotLen(b.from, b.to), enter: 'collapse', exit: 'zoom', caption: true,
      say: [{ at: bt(5.0), say: copy.say.keys }, { at: bt(copy.clients.t - 0.4), say: copy.say.revoke }],
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline2} x={layout.margin} y={110} w={540} size={type.sizes.sideHeadline * 0.7} at={hold(0.2)} />
          <Shot id="signin" rec={recorded} {...b} box={shot} tilt={[2, -4]} tiltTo={[1, -2]} url={copy.url2}
            cam={[{ t: 4.9, zoom: 1.4, x: 0.47, y: 0.25 }, { t: 8.6, zoom: 1.4, x: 0.47, y: 0.4 }, { t: 10.6, zoom: 1.5, x: 0.8, y: 0.27 }]} />
          {/* The new key, shown once: its name, the warning and the key, lifted out 1.5x. */}
          <Panel src="signin" {...b} to={7.6} view={{ x: 570, y: 165, w: 680 }} box={{ x: layout.margin, y: 380, w: 640, h: 152 }} title={copy.key.title} at={bt(copy.key.t)} out={bt(8.6)} rise={[900, 0]} ring />
          <Pop at={bt(8.7)} out={bt(10.6)} x={layout.margin} y={380} from={[900, 400]}>
            <Terminal lines={[...copy.curl]} x={0} y={0} w={520} h={170} scale={0.4} at={bt(8.7)} />
          </Pop>
          <Pop at={bt(copy.clients.t)} x={layout.margin} y={420} from={[1700, 400]}>
            <div style={{ ...card, display: 'flex', gap: 16, alignItems: 'center', padding: '14px 22px 14px 14px' }}>
              {/* OpenAI's mark, dimmed and struck through: its consent is gone. */}
              <span style={{ position: 'relative', display: 'inline-flex' }}>
                <Logo name="OpenAI" size={48} img={Img} style={{ opacity: 0.4 }} />
                <span style={{ position: 'absolute', left: -4, right: -4, top: '50%', height: 4, background: color.accent, transform: 'rotate(-35deg)' }} />
              </span>
              <div>
                <div style={{ ...type.label, fontSize: 22 }}>{copy.clients.label}</div>
              </div>
            </div>
          </Pop>
        </AbsoluteFill>
      ),
    },
  ]
}
