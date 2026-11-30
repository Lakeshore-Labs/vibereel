// Meridian's photos, drawn: Library's pictures that Studio and the calendar build from. Lit like
// photographs: a warm key light, a vignette and film grain over flat scenes.
import { useId, type CSSProperties, type ReactNode } from 'react'
import type { Photo as Kind } from '../../../../data/types'

const O = '#e84e1b'
const INK = '#14181b'

const person = (x: number, y: number, s: number, vest = O, skin = '#c98f6b') => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-34 120 C-34 60 -24 40 0 40 C24 40 34 60 34 120 Z" fill={vest} />
    <path d="M-10 42 L0 70 L10 42" fill="none" stroke="#f3e9d8" strokeWidth="5" />
    <path d="M-30 80 H30" stroke="#f3e9d8" strokeWidth="5" opacity=".9" />
    <rect x="-8" y="26" width="16" height="18" fill={skin} />
    <ellipse cx="0" cy="12" rx="17" ry="20" fill={skin} />
    <path d="M-17 8 C-16 -12 16 -12 17 8 C10 0 -10 0 -17 8 Z" fill="#2b2420" />
  </g>
)

const scenes: Record<Kind, (id: string) => ReactNode> = {
  parcel: () => (
    <>
      <rect width="400" height="300" fill="#e9e1d3" />
      <rect y="190" width="400" height="110" fill="#d6c9b2" />
      <ellipse cx="200" cy="250" rx="150" ry="18" fill="#000" opacity=".18" />
      <path d="M90 130 L200 100 L310 130 L200 160 Z" fill="#d3a46f" />
      <path d="M90 130 L200 160 V250 L90 220 Z" fill="#b9864f" />
      <path d="M310 130 L200 160 V250 L310 220 Z" fill="#a4733f" />
      <path d="M145 115 L255 145 V175 L145 145 Z" fill={O} opacity=".95" />
      <path d="M145 145 L145 115 L120 122 L120 152 Z" fill={O} opacity=".8" />
      <path d="M200 160 V250" stroke="#8a5f33" strokeWidth="2" />
      <rect x="225" y="185" width="56" height="34" fill="#f7f5f0" transform="skewY(-15) translate(0 60)" />
      <path d="M232 238 h40 M232 246 h28" stroke={INK} strokeWidth="3" transform="skewY(-15) translate(0 60)" opacity=".7" />
      <path d="M300 90 L345 78 L390 90 L345 102 Z" fill="#d3a46f" />
      <path d="M300 90 L345 102 V140 L300 128 Z" fill="#b9864f" />
      <path d="M390 90 L345 102 V140 L390 128 Z" fill="#a4733f" />
    </>
  ),
  depot: () => (
    <>
      <rect width="400" height="300" fill="#2a2e31" />
      {[0, 1, 2, 3].map((i) => <rect key={i} x={40 + i * 90} y="0" width="50" height="40" fill="#f5e7c8" opacity=".85" />)}
      <path d="M0 40 H400" stroke="#1b1e20" strokeWidth="8" />
      <path d="M0 300 L170 150 H230 L400 300 Z" fill="#4a4f53" />
      <path d="M200 150 V300" stroke="#e8c547" strokeWidth="3" strokeDasharray="14 12" />
      {[[10, 60], [74, 48], [124, 38], [164, 30], [196, 24]].map(([xl, w], i) => {
        const s = w / 60, h = 150 * s, y = 165 - h / 2
        return (
          <g key={i}>
            {[xl, 400 - xl - w].map((x, side) => (
              <g key={side}>
                <rect x={x} y={y} width={w} height={h} fill="#1f2224" />
                {[0.08, 0.4, 0.72].map((f) => <rect key={f} x={x + 3 * s} y={y + h * f} width={w - 6 * s} height={h * 0.24} fill={side ? '#b5895a' : '#c49a62'} />)}
                <rect x={x} y={y} width={3 * s} height={h} fill={O} /><rect x={x + w - 3 * s} y={y} width={3 * s} height={h} fill={O} />
              </g>
            ))}
          </g>
        )
      })}
      <path d="M0 0 L120 0 L240 300 L80 300 Z" fill="#fff4dc" opacity=".08" />
    </>
  ),
  van: () => (
    <>
      <rect width="400" height="300" fill="#f2d9b8" />
      <rect width="400" height="160" fill="url(#sky)" />
      <circle cx="320" cy="70" r="34" fill="#fff3d6" opacity=".9" />
      <path d="M0 150 L60 130 L120 145 L200 120 L280 140 L400 125 V170 H0 Z" fill="#c8b59a" />
      <rect y="210" width="400" height="90" fill="#5a5d5f" />
      <path d="M0 252 H400" stroke="#f7f5f0" strokeWidth="3" strokeDasharray="30 20" />
      <ellipse cx="200" cy="228" rx="160" ry="10" fill="#000" opacity=".3" />
      <path d="M60 110 H260 L330 150 L345 200 V218 H60 Z" fill="#f7f5f0" />
      <path d="M262 116 L318 150 H262 Z" fill="#3c4a55" />
      <rect x="60" y="168" width="285" height="14" fill={O} />
      <g transform="translate(92 128)"><rect width="26" height="26" fill={INK} /><circle cx="13" cy="13" r="8" fill="none" stroke="#fff" strokeWidth="2" /><ellipse cx="13" cy="13" rx="3.4" ry="8" fill="none" stroke={O} strokeWidth="2" /></g>
      <text x="126" y="148" fontFamily="Archivo" fontWeight="800" fontSize="20" fill={INK}>MERIDIAN</text>
      {[110, 290].map((x) => <g key={x}><circle cx={x} cy="218" r="22" fill="#1d2022" /><circle cx={x} cy="218" r="9" fill="#9aa0a4" /></g>)}
    </>
  ),
  desk: () => (
    <>
      <rect width="400" height="300" fill="#e7e2d8" />
      <rect x="0" y="0" width="400" height="60" fill="#d9d2c4" />
      <rect x="120" y="30" width="160" height="40" fill={O} />
      <text x="200" y="58" textAnchor="middle" fontFamily="Archivo" fontWeight="800" fontSize="22" fill="#fff" letterSpacing="2">RETURNS</text>
      {person(200, 110, 1, INK, '#8d5a3b')}
      <rect x="40" y="200" width="320" height="100" fill="#f7f5f0" />
      <rect x="40" y="200" width="320" height="10" fill={INK} />
      <g transform="translate(250 140)"><rect width="80" height="56" fill={INK} /><rect x="5" y="5" width="70" height="40" fill="#fbf3ea" /><rect x="10" y="12" width="36" height="5" fill={O} /><rect x="10" y="22" width="56" height="3" fill="#9aa0a4" /><rect x="10" y="29" width="44" height="3" fill="#9aa0a4" /><rect x="34" y="56" width="12" height="8" fill={INK} /></g>
      <path d="M70 200 L90 170 H150 L170 200" fill="#c49a62" />
    </>
  ),
  shelves: () => (
    <>
      <rect width="400" height="300" fill="#ece6da" />
      {[30, 110, 190].map((y) => (
        <g key={y}>
          <rect x="20" y={y + 62} width="360" height="8" fill={O} />
          {[0, 1, 2, 3, 4, 5].map((i) => <g key={i}><rect x={30 + i * 58} y={y + 18} width="50" height="44" fill={i % 2 ? '#3d4246' : '#2b2f32'} /><circle cx={55 + i * 58} cy={y + 40} r="9" fill="#c47a45" /><circle cx={55 + i * 58} cy={y + 40} r="4" fill="#2b2f32" /></g>)}
        </g>
      ))}
    </>
  ),
  crew: () => (
    <>
      <rect width="400" height="300" fill="#3a3f43" />
      <rect y="0" width="400" height="300" fill="url(#warm)" />
      <rect x="20" y="40" width="360" height="150" fill="#2a2e31" />
      {[0, 1, 2, 3].map((i) => <rect key={i} x={40 + i * 85} y="60" width="60" height="110" fill="#c49a62" opacity=".5" />)}
      {person(110, 150, 1.05, O, '#e0b48f')}
      {person(290, 150, 1.05, O, '#7a4b2f')}
      {person(200, 130, 1.25, O, '#b07a55')}
    </>
  ),
}

/** One of Meridian's photos, filling its box. */
export function Photo({ kind, className, style, top }: { kind: Kind; className?: string; style?: CSSProperties; top?: boolean }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio={top ? 'xMidYMin slice' : 'xMidYMid slice'} className={className} style={{ display: 'block', ...style }} role="img" aria-label={`Photo: ${kind}`}>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f6c48f" /><stop offset="1" stopColor="#f7e6cc" /></linearGradient>
        <radialGradient id="warm" cx=".5" cy=".3" r=".8"><stop offset="0" stopColor="#ffdcae" stopOpacity=".35" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
        <radialGradient id={`v${id}`} cx=".5" cy=".45" r=".75"><stop offset=".55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".38" /></radialGradient>
        <linearGradient id={`k${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff2d8" stopOpacity=".28" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <filter id={`g${id}`}><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch" /><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .22 0" /></filter>
      </defs>
      {scenes[kind](id)}
      <rect width="400" height="300" fill={`url(#k${id})`} />
      <rect width="400" height="300" fill={`url(#v${id})`} />
      <rect width="400" height="300" filter={`url(#g${id})`} />
    </svg>
  )
}
