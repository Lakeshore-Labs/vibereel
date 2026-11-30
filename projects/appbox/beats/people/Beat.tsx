import { AbsoluteFill } from 'remotion'
import { ShieldCheck, UserPlus } from 'lucide-react'
import { Chip, Headline, Inset, Pop, Shot, atRec, shotLen, type BeatProps, type Part } from '../../src/parts'
import { RosterGrant, type RosterEntry } from '@lakeshore-labs/video-vibe/components/roster-grant'
import { clear, color, font, hold, layout, sec, type } from '../../src/theme'
import { datasets } from '../../data'

const d = datasets.meridian
const o = d.organization
// Meridian's people, teams, a key and two invitations, each with what it may do on Refunds.
const roleOf = (teams: string[], role: string) => (role === 'guest' ? 'Guest' : teams.includes('Finance') ? 'Finance · Approver' : teams.includes('Support') ? 'Support · Requester' : 'Viewer')
const entries: RosterEntry[] = [
  ...o.members.map((m) => ({ name: m.name, role: roleOf(m.teams, m.role) })),
  ...o.teams.map((t) => ({ name: `${t.name} team`, role: roleOf([t.name], '') })),
  { name: o.holders[2].name, role: 'API key · Viewer', initials: 'SS' },
  ...o.invitations.map((i) => ({ name: i.email.split('@')[0].replace(/\./g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()), role: 'Invited · Viewer' })),
]
const roster = [entries.slice(0, 4), entries.slice(4, 8), entries.slice(8, 12)]

const copy = {
  eyebrow: '08 · Your people',
  headline: ['Built fast.', 'Run *carefully.*'],
  url: `${d.org.domain}/organization`,
  finance: 'Finance approves',
  grant: 'Grant roles on Refunds',
  support: { label: 'Support requests', sub: 'files refunds · approves none' },
  roles: { label: 'Every operation, role by role', sub: 'Approver · Requester · Viewer' },
  // The voice-over (vo.txt), phrase by phrase, on the picture it names.
  say: { built: 'Built fast. Run carefully.', teams: 'Finance approves, Support requests,', roles: 'and each role does only its part.' },
}

// The Organization page: an invite; the teams (Finance lifted out, Support beside it); then Roles, landing on the matrix of
// Refunds' operations by role.
export default function people({ recorded }: BeatProps): Part[] {
  const i = { from: 0.9, to: 4.6 }
  const a = { from: 5.8, to: 7.5 }
  const b = { from: 8.9, to: 10.9 }
  const at = atRec(a.from)
  const left = layout.margin
  return [
    {
      // Built fast: an invite, sent (its headline says the phrase, so it is not captioned). Holds until it is sent.
      len: shotLen(i.from, i.to), enter: 'zoom', exit: 'fade', caption: true, say: [{ at: 0, say: copy.say.built, caption: false }], keep: sec(i.to - i.from),
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline} eyebrow={copy.eyebrow} x={left} y={90} w={540} size={type.sizes.sideHeadline * 0.75} at={hold(0.2)} />
          <Shot id="people" rec={recorded} {...i} box={{ x: 700, y: 200, w: 1124 }} tilt={[3, -5]} tiltTo={[1, -2]} url={copy.url} />
        </AbsoluteFill>
      ),
    },
    {
      // Holds until the grant has gone round the roster.
      len: shotLen(a.from, a.to), enter: 'fade', exit: 'fade', caption: true, say: [{ at: at(6.4), say: copy.say.teams }], keep: sec(3.2),
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline} eyebrow={copy.eyebrow} x={left} y={90} w={540} size={type.sizes.sideHeadline * 0.75} at={-hold(2)} />
          <Pop at={at(6.4)} x={left} y={400} from={[900, 500]}><Chip icon={<ShieldCheck size={24} />} accent label={copy.finance} sub="approves refunds over $250" size={22} /></Pop>
          <Pop at={at(6.4) + hold(0.5)} x={left} y={520} from={[900, 600]}><Chip icon={<UserPlus size={24} />} label={copy.support.label} sub={copy.support.sub} size={22} /></Pop>
          {/* Everyone gets their part: the roster streams past, the grant is clicked, each monogram turns over. */}
          <div style={{ position: 'absolute', left: 640, top: 140, width: 1200, height: 675, overflow: 'hidden', maskImage: 'linear-gradient(90deg, transparent, #000 9%, #000 91%, transparent)', WebkitMaskImage: 'linear-gradient(90deg, transparent, #000 9%, #000 91%, transparent)' }}>
            <Inset x={0} y={0} scale={1200 / layout.W}><RosterGrant rows={roster} label={copy.grant} accentColor={color.accent} fontFamily={font.display} theme={clear} /></Inset>
          </div>
        </AbsoluteFill>
      ),
    },
    {
      // Holds on the Roles on Refunds matrix once the camera has landed on it.
      len: shotLen(b.from, b.to), enter: 'fade', exit: 'whip', caption: true, say: copy.say.roles, keep: sec(b.to - b.from + 0.6),
      el: (
        <AbsoluteFill>
          <Headline lines={copy.headline} eyebrow={copy.eyebrow} x={left} y={90} w={540} size={type.sizes.sideHeadline * 0.75} at={-hold(2)} />
          <Shot id="people" rec={recorded} {...b} box={{ x: 640, y: 170, w: 1184 }} tilt={[3, -5]} tiltTo={[1, -2]} url={copy.url}
            cam={[{ t: 9.0, zoom: 1.65, x: 0.3, y: 0.37 }]} />
          <Pop at={hold(0.6)} x={left} y={400} from={[900, 500]}><Chip icon={<ShieldCheck size={24} />} accent label={copy.roles.label} sub={copy.roles.sub} size={22} /></Pop>
        </AbsoluteFill>
      ),
    },
  ]
}
