import { AbsoluteFill, Img, Sequence } from 'remotion'
import { CountGrid } from '@lakeshore-labs/video-vibe/components/count-grid'
import { DoorOpen, Printer, Rocket, Undo2 } from 'lucide-react'
import { Logo, logoSrc } from '../../logos'
import { Chip, CountBand, Headline, Inset, Panel, Pop, Shot, atRec, card, shotLen, type BeatProps, type Part } from '../../src/parts'
import { color, font, hold, layout, sec, type } from '../../src/theme'
import { datasets } from '../../data'

const d = datasets.meridian

const copy = {
  eyebrow: 'Beyond software · Devices',
  headline: ['Your apps,', 'on *real devices.*'],
  desk: ['Every peripheral,', 'in the *workflow.*'],
  door: ['Open the', '*loading bay.*'],
  ask: ['Ask the', '*fleet.*'],
  url: `${d.org.domain}/devices`,
  fleet: { label: 'Raspberry Pi fleet', sub: '42 devices · 3 sites · 40 online', from: '1', to: '42', noun: 'devices', t: 0.5 },
  rollout: { label: 'Health-gated rollout', sub: 'canary 1 → 25% → 100%', t: 2.5 },
  rollback: { label: 'Roll back to v2', sub: 'unhealthy in 30s → reverted', t: 4.6 },
  peripherals: { label: 'Printers · scanners · cameras · NFC', sub: 'each event → Refunds workflow', t: 7.0 },
  screen: { title: 'The kiosk screen · remote screenshot', t: 8.9 },
  relay: { label: 'Loading-bay door', sub: 'a relay, opened from the page', t: 10.95 },
  claude: { label: 'Ask the fleet', sub: 'Claude · fleet tools · read-only', t: 12.6 },
  // The voice-over (vo.txt), phrase by phrase, on the picture it names.
  say: { world: 'It reaches the physical world too:', pis: 'Raspberry Pis, screens,', kit: 'printers, scanners and cameras,', rules: 'running your apps under the same rules.' },
}

// Meridian's Oakland DC: the fleet's live telemetry, Returns desk v3 rolled out canary-first; returns-desk-1's
// kiosk screen and peripherals each landing in the Refunds workflow; the loading-bay relay; Claude asking the fleet.
export default function devices({ recorded }: BeatProps): Part[] {
  const a = { from: 0, to: 6.0 }
  const b = { from: 6.0, to: 10.6 }
  const c = { from: 10.6, to: 12.3 }
  const e = { from: 12.4, to: 18.9 }
  const at = atRec(a.from), bt = atRec(b.from), ct = atRec(c.from), et = atRec(e.from)
  const right = { x: 600, y: 130, w: 1224 }
  const side = { x: layout.margin, w: 480, size: type.sizes.sideHeadline * 0.8 }
  return [
    {
      // Holds until the rollout has reached 10 of 12.
      len: shotLen(a.from, a.to), enter: 'zoom', exit: 'whip', caption: true, keep: sec(a.to - a.from),
      say: [{ at: 0, say: copy.say.world }, { at: at(copy.rollout.t), say: copy.say.pis }],
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline} eyebrow={copy.eyebrow} x={side.x} y={110} w={side.w} size={side.size} at={hold(0.2)} />
          {/* The cursor parks off the rollout's "Running v3" once it has clicked. */}
          <Shot id="devices" rec={recorded} {...a} box={right} tilt={[3, -5]} tiltTo={[1, -2]} url={copy.url}
            park={{ t: 2.7, x: 0.45, y: 0.95 }} cam={[{ t: 2.5, zoom: 1.5, x: 0.76, y: 0.42 }]} />
          {/* One Pi, then the fleet: the cells fill and the count jumps to 42. */}
          <Sequence from={at(copy.fleet.t) + hold(0.8)} layout="none">
            <Pop at={0} x={side.x} y={380} from={[900, 500]}>
              <div style={{ ...card, padding: 0, width: 460, height: 259, overflow: 'hidden', position: 'relative' }}>
                <Inset x={0} y={0} scale={460 / layout.W}><CountGrid from={copy.fleet.from} to={copy.fleet.to} noun={copy.fleet.noun} cards={[logoSrc('Raspberry Pi', color.ink)]} inkFrom={color.ink} inkTo={color.accent} fontFamily={font.display} /></Inset>
                <CountBand at={sec(0.85)} label={`${copy.fleet.to} ${copy.fleet.noun}`} />
              </div>
            </Pop>
          </Sequence>
          <Pop at={at(copy.rollout.t)} x={side.x} y={670} from={[1300, 300]}><Chip icon={<Rocket size={24} />} accent label={copy.rollout.label} sub={copy.rollout.sub} size={22} /></Pop>
          <Pop at={at(copy.rollback.t)} x={side.x} y={790} from={[1300, 850]}><Chip icon={<Undo2 size={24} />} label={copy.rollback.label} sub={copy.rollback.sub} size={22} /></Pop>
        </AbsoluteFill>
      ),
    },
    {
      // Holds while the desk's peripherals land in the workflow, the label scanned last.
      len: shotLen(b.from, b.to), enter: 'whip', exit: 'collapse', caption: true, keep: sec(b.to - b.from), say: [{ at: bt(copy.peripherals.t), say: copy.say.kit }],
      el: (
        <AbsoluteFill>
          <Shot id="devices" rec={recorded} {...b} box={{ x: layout.margin, y: 180, w: 1150 }} tilt={[3, 5]} tiltTo={[1, 2]} url={`${copy.url}/returns-desk-1`}
            cam={[{ t: 7.6, zoom: 1.55, x: 0.69, y: 0.47 }]} />
          <Headline lines={copy.desk} x={1310} y={150} w={540} size={type.sizes.sideHeadline * 0.7} at={hold(0.3)} />
          <Pop at={bt(copy.peripherals.t)} x={1310} y={370} from={[1000, 500]}><Chip icon={<Printer size={24} />} accent label={copy.peripherals.label} sub={copy.peripherals.sub} size={21} /></Pop>
          {/* The kiosk's own screen, as the page's remote screenshot shows it: refund approved. */}
          <Panel src="devices" {...b} view={{ x: 53, y: 288, w: 598 }} box={{ x: 1310, y: 540, w: 520, h: 297 }} title={copy.screen.title} at={bt(copy.screen.t)} rise={[-500, 0]} ring />
        </AbsoluteFill>
      ),
    },
    {
      len: sec(c.to - c.from) + hold(0.5), enter: 'collapse', exit: 'zoom', caption: true,
      el: (
        <AbsoluteFill>
          <Headline lines={copy.door} x={side.x} y={130} w={side.w} size={side.size} at={hold(0.1)} />
          <Shot id="devices" rec={recorded} {...c} box={right} tilt={[3, -5]} tiltTo={[1, -2]} url={`${copy.url}/returns-desk-1`}
            cam={[{ t: c.from, zoom: 1.7, x: 0.8, y: 0.9 }]} />
          <Pop at={ct(copy.relay.t)} x={side.x} y={420} from={[1500, 900]}><Chip icon={<DoorOpen size={24} />} label={copy.relay.label} sub={copy.relay.sub} size={22} /></Pop>
        </AbsoluteFill>
      ),
    },
    {
      // Holds about 2s past Claude's answer (17s).
      len: shotLen(e.from, e.to), enter: 'zoom', exit: 'zoom', caption: true, keep: sec(e.to - e.from), say: copy.say.rules,
      el: (
        <AbsoluteFill>
          <Headline lines={copy.ask} x={side.x} y={130} w={side.w} size={side.size} at={hold(0.1)} />
          <Shot id="devices" rec={recorded} {...e} box={right} tilt={[3, -5]} tiltTo={[1, -2]} url={`${copy.url}/returns-desk-1`}
            park={{ t: 13.5, x: 0.95, y: 0.95 }} cam={[{ t: 13.2, zoom: 1.6, x: 0.5, y: 0.34 }]} />
          <Pop at={et(copy.claude.t)} x={side.x} y={420} from={[1100, 300]}><Chip icon={<Logo name="Claude" size={44} radius={0} img={Img} />} accent label={copy.claude.label} sub={copy.claude.sub} size={22} /></Pop>
        </AbsoluteFill>
      ),
    },
  ]
}
