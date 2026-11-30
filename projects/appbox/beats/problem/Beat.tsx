import { AbsoluteFill, Img } from 'remotion'
import { Logo } from '../../logos'
import { Count, EmailStack, Headline, Pop, Sheet, card, type BeatProps, type Part } from '../../src/parts'
import { PunchLines } from '@lakeshore-labs/video-vibe/components/punch-lines'
import { clear, color, font, hold, layout, titleHold, type } from '../../src/theme'
import { datasets } from '../../data'
import { problem as p } from '../../data/meridian'

const d = datasets.meridian

const copy = {
  eyebrow: 'Before',
  headline: ['Every company has one process', 'held together by *email*', 'and *spreadsheets.*'],
  // Closed in workflows, on "Refunds waiting: 0".
  counter: 'refunds waiting',
  title: { eyebrow: `${d.org.name} · Finance`, lines: [`At ${d.org.name},`, 'it was *refunds.*'] },
  // The voice-over (vo.txt), phrase by phrase, on the picture it names.
  say: { mess: 'Every company has one process held together by email and spreadsheets.', title: `At ${d.org.name}, it was refunds.` },
}

// No footage: the mess itself. Refund emails pile up, a spreadsheet half filled, Stripe's dashboard, the week's
// count climbing; then the one word.
export default function problem(_: BeatProps): Part[] {
  const mess = hold(6.4)
  return [
    {
      // Its headline says the line, so it is not captioned.
      len: mess, enter: 'fade', exit: 'cut', say: copy.say.mess,
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline} eyebrow={copy.eyebrow} x={layout.margin} y={80} w={1150} size={type.sizes.sideHeadline * 0.76} at={hold(0.2)} />
          <EmailStack emails={p.emails} x={layout.margin} y={430} at={hold(0.8)} />
          <Sheet {...p.sheet} x={700} y={470} widths={[100, 140, 130, 150, 110, 100]} at={hold(1.4)} rotate={-1} />
          <Pop at={hold(2.1)} x={1350} y={150} from={[1500, 500]} w={470}>
            <div style={{ ...card, padding: 0, transform: 'rotate(2deg)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 18px', borderBottom: `1px solid ${color.line}` }}>
                <Logo name="Stripe" size={32} img={Img} />
                <span style={{ ...type.label, fontSize: 22 }}>Stripe</span>
                <span style={{ ...type.mono, fontSize: 13 }}>{p.stripe.title}</span>
              </div>
              {p.stripe.rows.map((r) => (
                <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 18px', borderBottom: `1px solid ${color.line}`, fontFamily: font.mono, fontSize: 16, color: color.ink }}>
                  <span style={{ flex: 1 }}>{r.id}</span>
                  <span>{r.amount}</span>
                  <span style={{ ...type.mono, fontSize: 12, padding: '4px 8px', color: r.status === 'Succeeded' ? color.muted : color.accent, border: `1px solid ${r.status === 'Succeeded' ? color.line : color.accent}` }}>{r.status}</span>
                </div>
              ))}
            </div>
          </Pop>
          <Pop at={hold(2.6)} x={1440} y={530} from={[1600, 800]}>
            <div style={{ ...card, padding: '18px 26px', width: 380 }}>
              <div style={{ ...type.title, fontSize: 120, lineHeight: 1, color: color.accent }}><Count b={p.count} at={hold(2.8)} dur={hold(2.6)} /></div>
              <div style={{ ...type.mono, fontSize: 15, marginTop: 10 }}>{copy.counter}</div>
            </div>
          </Pop>
        </AbsoluteFill>
      ),
    },
    {
      // The title says the line's last words, so it is not captioned; a clean cut to it.
      // Two cards cut hard: the company as a statement, then the one word punched up in the accent.
      len: titleHold(...copy.title.lines) + hold(0.6), enter: 'cut', exit: 'zoom', say: copy.say.title,
      el: <PunchLines script={`${copy.title.lines[0]} | ${copy.title.lines[1].replace(/\*/g, '')}`} styles="slide,punch" sizes="0.8,0.95" holds={`${hold(1.7)},${titleHold(...copy.title.lines)}`} accentBeat={2} accentColor={color.accent} fontSize={type.sizes.title} fontWeight={900} fontFamily={font.display} theme={clear} />,
    },
  ]
}
