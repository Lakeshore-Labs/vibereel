// vibereel board: the data the board page shows for one film, and the feedback.md entries its Send writes. Shared by
// the node server (src/node/board.ts) and the page (board/), so a snapshot shows exactly what the server would write.

// A still the page shows: its src (a URL or, in a snapshot, a data URL), its path in the project and its frame.
export type Still = { src: string; path: string; frame?: number }

export type BriefField = { label: string; text: string }
export type BriefTable = { label: string; header: string[]; rows: string[][] }

export type Beat = {
  id: string
  // Seconds in the cut, when the cut's timeline has the beat.
  start?: number
  end?: number
  vo?: string
  onScreen?: string
  // What the shot shows, in words (script.md's Screen line).
  shot?: string
  // Style frames, the filmed take's stills and the cut's stills for the beat, each in frame order.
  storyboard: Still[]
  take: Still[]
  cut: Still[]
  studio: string
}

export type Board = {
  video: string
  fps: number
  statement?: string
  fields: BriefField[]
  tables: BriefTable[]
  beats: Beat[]
  // The film in Remotion Studio; each beat has its own (Beat.studio).
  studio: string
  // Where the film stands, in one line from the handoff files ("Waiting on you: approve the storyboard."), with what is
  // approved so far; finished when every step is.
  standing: { line: string; detail?: string; finished: boolean }
  // On the live board, once the project's compositions are bundled: the page that plays one of them
  // (`${player}?composition=<id>`), rendered from the project's code as it is now. Absent in a snapshot, or when the
  // bundle fails: the MP4 plays instead.
  player?: string
  // The newest MP4 of the film in out/, and when it was written (ISO).
  film?: { src: string; path: string; at: string; final: boolean }
  // out/<video>.preview.mp4, the render the beats' times come from (its timeline): what a beat plays when it cannot
  // play live.
  preview?: string
  // Entries in feedback.md still open.
  open: number
  // The number the next feedback.md entry gets.
  next: number
  // Set in a snapshot: when it was taken (ISO). Sending is off.
  snapshot?: string
}

export type Part = 'vo' | 'on-screen' | 'shot' | 'storyboard' | 'take' | 'cut'

// What the page sends: an edit to a text (its whole text before and after) or a note.
export type Target =
  | { kind: 'brief'; label: string }
  | { kind: 'cell'; table: string; row: string; column: string }
  | { kind: 'beat'; beat: string; part: Part; still?: string; frame?: number }
export type Edit = { target: Target; before?: string; after?: string; note?: string }

const parts: Record<Part, [string, string]> = {
  vo: ['voice-over (narration.yaml)', 'script'],
  'on-screen': ['on-screen line (script.md)', 'script'],
  shot: ['shot (storyboard.md)', 'direct'],
  storyboard: ['style frame', 'direct'],
  take: ['take', 'footage'],
  cut: ['cut', 'build'],
}

// The role that owns each target, and how the entry names it: the owner applies the change, never the board.
function route(t: Target): { title: string; owner: string } {
  if (t.kind === 'brief') return { title: `brief.md, ${t.label}`, owner: 'research' }
  if (t.kind === 'cell') return { title: `brief.md, ${t.table}, row "${t.row}", ${t.column}`, owner: 'research' }
  const [what, owner] = parts[t.part]
  const frame = t.frame === undefined ? '' : `, frame ${t.frame}`
  return { title: `beat ${t.beat}, ${what}${frame}${t.still ? ` (${t.still})` : ''}`, owner }
}

const words = (s: string) => s.split(/(\s+)/u).filter((w) => w !== '')

// The words that changed between two texts, with a word of context on each side when one of them is empty, so
// "change X to Y" names a stretch the owner can find.
export function changeOf(before: string, after: string): { from: string; to: string } {
  const a = words(before)
  const b = words(after)
  let start = 0
  while (start < a.length && start < b.length && a[start] === b[start]) start++
  let end = 0
  while (end < a.length - start && end < b.length - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++
  const slice = (w: string[], s: number, e: number) => w.slice(s, w.length - e).join('').trim()
  let [s, e] = [start, end]
  const short = () => !slice(a, s, e) || !slice(b, s, e)
  const space = (w: string | undefined) => /^\s+$/u.test(w ?? '')
  while (short() && s > 0) if (!space(a[--s])) break
  while (short() && e > 0) if (!space(a[a.length - e--])) break
  return { from: slice(a, s, e), to: slice(b, s, e) }
}

export const feedbackHeader = (video: string) => `---\nstage: feedback\nstatus: open\n---\n\n# ${video}: feedback\n\nEdits and notes from \`vibereel board\`, each for the role that owns it. The owner applies an entry and sets it to \`Status: done\`.\n`

// The entries a Send appends to feedback.md, numbered from `next`.
export function feedbackEntries(edits: Edit[], next: number, at: string): string {
  return edits.map((edit, i) => {
    const { title, owner } = route(edit.target)
    const lines = [`## ${next + i}. ${title}`, '', `- Owner: ${owner}`]
    if (edit.before !== undefined && edit.after !== undefined) {
      const { from, to } = changeOf(edit.before, edit.after)
      lines.push(from ? `- Change: ${JSON.stringify(from)} to ${JSON.stringify(to)}` : `- Write: ${JSON.stringify(to)}`)
    }
    if (edit.note) lines.push(`- Note: ${edit.note.replace(/\s*\n\s*/gu, ' ')}`)
    lines.push('- Author: user', '- Status: open', `- At: ${at}`)
    return `\n${lines.join('\n')}\n`
  }).join('')
}
