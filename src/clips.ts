// Stretches of one recording played back to back in a shot, skipping the dead time between them. A clip is
// [from, to] in recording seconds; the last one holds its last frame. Frames are shot-relative.
import type { Recorded } from './artifacts'

export type Clip = [number, number]

// The clips a shot plays: `clips` as given, or one clip from `from` (default the first mark) to `to` (default the end).
export const clipsOf = (rec: Recorded | undefined, clips?: Clip[], from?: number, to?: number): Clip[] => {
  const list = clips ?? [[from ?? rec?.cutIn ?? 0, to ?? rec?.duration ?? from ?? 0]]
  for (const [a, b] of list) if (!(Number.isFinite(a) && Number.isFinite(b) && b >= a)) throw new Error(`A clip runs forward in recording seconds; got [${a}, ${b}]`)
  return list
}

// Each clip's first shot frame and its length in frames (at least one).
export const clipFrames = (clips: Clip[], fps: number) => {
  let at = 0
  return clips.map(([a, b]) => {
    const start = at
    const frames = Math.max(1, Math.round((b - a) * fps))
    at += frames
    return { a, b, start, frames }
  })
}

// Frames the clips run before the last one holds.
export const clipsLength = (clips: Clip[], fps: number) => clipFrames(clips, fps).reduce((n, c) => n + c.frames, 0)

// The recording second on screen at shot frame `frame` (held on the last clip's end).
export const recordingTime = (clips: Clip[], fps: number, frame: number) => {
  const spans = clipFrames(clips, fps)
  const c = spans.find((s) => frame < s.start + s.frames) ?? spans.at(-1)
  return c ? Math.min(c.b, c.a + Math.max(0, frame - c.start) / fps) : 0
}

// The shot frame where recording second `t` plays, or undefined when it falls between clips.
export const shotFrame = (clips: Clip[], fps: number, t: number) => {
  const c = clipFrames(clips, fps).find((s) => t >= s.a && t <= s.b)
  return c && c.start + Math.round((t - c.a) * fps)
}
