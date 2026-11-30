import { AbsoluteFill } from 'remotion'
import { Share2 } from 'lucide-react'
import { Chip, Headline, OV, Panel, Pop, Shot, atRec, shotLen, type BeatProps, type Part } from '../../src/parts'
import { TextBuild } from '@lakeshore-labs/video-vibe/components/text-build'
import { clear, color, font, hold, layout, sec, type } from '../../src/theme'
import { datasets } from '../../data'

const d = datasets.meridian

// Recording seconds (public/access/events.json): roles 0.4, the share 3.1 (Grace shared at 6.0), teams 8.4, guest 10.8.
const copy = {
  eyebrow: 'Access',
  headline: ['Access,', '*precisely.*'],
  headline2: ['Only what', 'is *shared.*'],
  // The four, stacked as they are said.
  kinds: 'Roles · shares · teams · guests',
  url: `${d.org.domain}/organization`,
  roles: { title: 'Roles on Refunds', t: 0.9 },
  share: { label: 'One refund, shared alone', sub: 'RF-1042 · Grace Kim as viewer', t: 6.1 },
  team: { title: 'A team inside a team', t: 8.9 },
  // The voice-over (vo.txt), phrase by phrase, on the picture it names.
  say: { precise: 'Access is precise:', roles: 'roles on every kind,', share: 'shares on one record,', teams: 'teams inside teams,', guests: "and guests who see only what's shared." },
}

// Roles per kind with their operations; refund RF-1042 shared on its own with Grace as viewer; Approvers, a team
// inside Finance; then Meridian as Leo, a guest, sees only RF-1042 and Support.
export default function access({ recorded }: BeatProps): Part[] {
  const a = { from: 0.1, to: 8.2 }
  const b = { from: 8.2, to: 14.3 }
  const at = atRec(a.from), bt = atRec(b.from)
  const shot = { x: 640, y: 150, w: 1184 }
  return [
    {
      len: sec(a.to - a.from) + OV, enter: 'fade', exit: 'whip', caption: true, keep: true,
      say: [{ at: 0, say: copy.say.precise }, { at: at(0.4), say: copy.say.roles }, { at: at(3.1), say: copy.say.share }],
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline} eyebrow={copy.eyebrow} x={layout.margin} y={110} w={500} size={type.sizes.sideHeadline * 0.8} at={hold(0.2)} />
          <Shot id="access" rec={recorded} {...a} box={shot} tilt={[2, -4]} tiltTo={[1, -2]} url={copy.url}
            cam={[{ t: 1.0, zoom: 1.4, x: 0.3, y: 0.28 }, { t: 3.6, zoom: 1.45, x: 0.62, y: 0.42 }]} />
          {/* The Roles on Refunds matrix, its header row to its last operation: Approver, Requester, Viewer. */}
          <Panel src="access" {...a} to={3.0} view={{ x: 40, y: 262, w: 1090 }} box={{ x: layout.margin, y: 430, w: 760, h: 260 }} title={copy.roles.title} at={at(copy.roles.t)} out={at(3.2)} rise={[600, 300]} ring />
          <Pop at={at(copy.share.t)} x={layout.margin} y={460} from={[1200, 500]}><Chip icon={<Share2 size={24} />} accent label={copy.share.label} sub={copy.share.sub} size={22} /></Pop>
        </AbsoluteFill>
      ),
    },
    {
      len: shotLen(b.from, b.to), enter: 'whip', exit: 'zoom', caption: true,
      say: [{ at: bt(8.4), say: copy.say.teams }, { at: bt(10.8), say: copy.say.guests }],
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline2} x={layout.margin} y={110} w={500} size={type.sizes.sideHeadline * 0.8} at={hold(0.2)} />
          <Shot id="access" rec={recorded} {...b} box={shot} tilt={[2, -4]} tiltTo={[1, -2]} url={copy.url}
            cam={[{ t: b.from, zoom: 1.4, x: 0.25, y: 0.42 }, { t: 11.2, zoom: 1.75, x: 0.45, y: 0.32 }]} />
          <div style={{ position: 'absolute', left: layout.margin, top: 268, width: 520, height: 60 }}>
            <TextBuild text={copy.kinds} fontSize={32} fontWeight={800} color={color.ink} fontFamily={font.display} theme={clear} />
          </div>
          {/* Approvers inside Finance: that box alone, lifted out. */}
          <Panel src="access" {...b} to={10.7} view={{ x: 56, y: 272, w: 270 }} box={{ x: layout.margin, y: 380, w: 540, h: 208 }} title={copy.team.title} at={bt(copy.team.t)} out={bt(10.9)} rise={[600, 0]} ring />
        </AbsoluteFill>
      ),
    },
  ]
}
