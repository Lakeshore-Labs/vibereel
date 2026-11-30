import { AbsoluteFill } from 'remotion'
import { Code2, GitBranch, Upload } from 'lucide-react'
import { Chip, Eyebrow, Gallery, Headline, Panel, Pop, Shot, Terminal, atRec, shotLen, type BeatProps, type Part } from '../../src/parts'
import { BlockWordmark } from '@lakeshore-labs/video-vibe/components/block-wordmark'
import { clear, color, font, hold, layout, sec, titleHold, type } from '../../src/theme'
import { datasets } from '../../data'

const d = datasets.meridian
const title = (name: string) => d.applications.apps.find((a) => a.name === name)?.title ?? name

const copy = {
  url: `${d.org.domain}/builder`,
  repo: `git.${d.org.domain}/${d.org.slug}/refunds`,
  code: { label: 'Real Go + React', sub: 'the published build, as plain code', t: 2.0 },
  yours: { label: 'Your repo', sub: `git.${d.org.domain}`, t: 5.8 },
  push: { label: 'git push', sub: 'and it ships, as a new build', t: 13.4 },
  // Its terminal: the push, and the build it starts.
  terminal: [
    { text: 'git push origin main', type: 'command', delay: 6 },
    { text: `To git.${d.org.domain}:${d.org.slug}/refunds.git`, type: 'log', delay: 6 },
    { text: '   a41c9e2..7f3d1b8  main -> main', type: 'log', delay: 2 },
    { text: 'Building Refunds...', type: 'log', delay: 4, pause: 10 },
    { text: '✓ Built v15 · 0 diagnostics · published', type: 'success', delay: 2 },
  ] as const,
  rail: ['Refunds took one request.', 'What will your company *ask for next?*'],
  // The teaser's line (vo.teaser.txt): the question alone, then the end card.
  teaser: { rail: ['What will your company', '*ask for next?*'], say: 'What will your company ask for next?' },
  apps: [
    { src: 'apps/refunds-app.png', label: title('refunds') },
    { src: 'apps/incidents.png', label: title('incidents') },
    { src: 'apps/dunning.png', label: title('dunning') },
    { src: 'apps/hiring.png', label: title('hiring') },
    { src: 'apps/catalog.png', label: title('book-catalog') },
    { src: 'apps/expenses.png', label: 'Expenses' },
  ],
  // The maker, at the end of the film.
  wordmark: 'appbox',
  eyebrow: 'Lakeshore Labs · appbox',
  from: 'Batteries included.',
  to: 'Fully yours.',
  // The voice-over (vo.txt), phrase by phrase, on the picture it names.
  // The end card is not spoken: it shows the maker and the promise.
  say: { code: "It's real code,", repo: 'in your repo.', apps: 'Refunds took one request. What will your company ask for next?' },
}


// Builder exports Refunds; its repository and the code in an editor; its terminal, pushed (the editor's
// wandering between them cut); every app built; the maker's mark and the promise.
export default function close({ beat, recorded }: BeatProps): Part[] {
  const teaser = beat.variant === 'teaser'
  // The line, piece by piece, each on the screen it names; appbox is never said over the repository.
  const [code] = beat.line.split(/(?<=\.)\s+/)
  const [real, repoLine] = code.split(/(?<=,)\s+/)
  const a = { from: 0, to: 5.0 }
  const b = { from: 5.0, to: 7.8 }
  const c = { from: 12.3, to: 14.9 }
  const at = atRec(a.from)
  const bt = atRec(b.from)
  const ct = atRec(c.from)
  const endAt = hold(2.2)
  // The repository and the editor open as one card over Builder; its region, then its terminal, both kept above
  // the card's bottom edge (938) so none of Builder shows.
  const repo = { x: 211, y: 129, w: 1498 }
  const term = { x: 524, y: 336, w: 1102 } // short of the minimap, the prompt's last line whole
  const card = { x: 260, y: 150, w: 1400, h: 752 }
  const parts: Part[] = [
    {
      len: shotLen(a.from, a.to) - hold(1.5), enter: 'collapse', exit: 'fade', caption: real, say: copy.say.code, keep: sec(4.6),
      el: (
        <AbsoluteFill>
          <Shot id="close" rec={recorded} {...a} box={{ x: 330, y: 150, w: 1264 }} tilt={[4, 0]} tiltTo={[2, 0]} url={copy.url}
            cam={[{ t: 2.2, zoom: 1.35, x: 0.5, y: 0.5 }]} />
          <Pop at={at(copy.code.t)} x={layout.margin} y={880} from={[900, 600]}><Chip icon={<Code2 size={26} />} accent label={copy.code.label} sub={copy.code.sub} /></Pop>
        </AbsoluteFill>
      ),
    },
    {
      // The repository, briefly; the editor's menu after it is cut.
      len: shotLen(b.from, b.to), enter: 'fade', exit: 'fade', caption: repoLine, say: [{ at: bt(copy.yours.t), say: copy.say.repo }], keep: sec(b.to - b.from),
      el: (
        <AbsoluteFill>
          <Panel src="close" {...b} title={copy.repo} box={card} view={repo} />
          <Pop at={bt(copy.yours.t)} x={layout.margin} y={930} from={[900, 600]}><Chip icon={<GitBranch size={26} />} accent label={copy.yours.label} sub={copy.yours.sub} /></Pop>
        </AbsoluteFill>
      ),
    },
    {
      len: sec(c.to - c.from) + hold(0.4), enter: 'fade', exit: 'collapse', caption: repoLine,
      el: (
        <AbsoluteFill>
          <Terminal lines={[...copy.terminal]} x={260} y={300} w={1400} h={420} scale={0.78} />
          <Pop at={ct(copy.push.t)} x={layout.margin} y={930} from={[900, 600]}><Chip icon={<Upload size={26} />} accent label={copy.push.label} sub={copy.push.sub} /></Pop>
        </AbsoluteFill>
      ),
    },
    {
      // The headline says the line, so it is not captioned.
      len: hold(5.5), enter: teaser ? 'cut' : 'collapse', exit: 'zoom', say: teaser ? copy.teaser.say : copy.say.apps,
      el: (
        <AbsoluteFill>
          <Headline lines={teaser ? copy.teaser.rail : copy.rail} x={layout.margin} y={50} w={layout.W - layout.margin * 2} align="center" size={type.sizes.sideHeadline * 0.68} at={0} />
          <Gallery items={copy.apps} x={(layout.W - 1500) / 2} y={250} w={1500} cols={3} gap={40} at={hold(0.3)} view={{ x: 110, y: 60, w: 1700 }} />
        </AbsoluteFill>
      ),
    },
    {
      // The end card: the mark, then the promise, both lines held together to the end.
      len: endAt + titleHold(copy.from, copy.to) + hold(1.6), enter: 'fade', exit: 'none', keep: true,
      el: (
        <AbsoluteFill>
          <AbsoluteFill style={{ transform: 'translateY(-90px)' }}>
            {/* The maker's mark: blocks fan, collapse into one per letter, and each becomes its letterform. */}
            <BlockWordmark text={copy.wordmark} fontSize={220} fontFamily={font.display} fontWeight={900} color={color.ink} colors={[color.ink, color.accent]} background="transparent" cornerRadius={0} theme={clear} speed={1.4} />
          </AbsoluteFill>
          <Headline lines={[copy.from, `*${copy.to.replace(/ /g, '* *')}*`]} x={layout.margin} y={650} w={layout.W - layout.margin * 2} align="center" size={60} at={endAt} />
          <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: layout.margin * 0.8 }}>
            <Eyebrow text={copy.eyebrow} at={endAt} size={type.sizes.eyebrow * 1.3} style={{ color: color.ink }} />
          </AbsoluteFill>
        </AbsoluteFill>
      ),
    },
  ]
  // The teaser plays the question and the end card only.
  return teaser ? parts.slice(-2) : parts
}
