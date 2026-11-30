// Auto-zoom from clicks: a camera track for Bleed, planned from a recording's events.json.
//
// Ported from OpenScreen's click-driven zoom planner, src/lib/ai-edition/timeline/zoom-suggestions.ts, with the
// transition length from src/lib/zoomMath/constants.ts and the depth table from
// src/lib/ai-edition/timeline/zoom-scale.ts (https://github.com/getopenscreen/openscreen, commit c2471fd).
// Changes: input is events.json (click x/y in recording px, t in seconds) on a Bleed's clips instead of cursor
// telemetry on an editor timeline; output is Bleed camera moves; no stop-click guard (Playwright has no HUD) and no
// reserved zooms.
//
// MIT License
//
// Copyright (c) 2025 Siddharth Vaddem
// Copyright (c) 2025-2026 OpenScreen contributors
//
// Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
// documentation files (the "Software"), to deal in the Software without restriction, including without limitation
// the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to
// permit persons to whom the Software is furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all copies or substantial portions of
// the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO
// THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT,
// TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
// SOFTWARE.
//
// The plan thinks in shots the way an editor would. The video opens on the whole screen. Clicks close in time and in
// space share one zoom, which holds at least MIN_SHOT_HOLD_MS. A zoom never comes straight back after leaving. The
// video ends on the whole screen. A take without clicks gets no zoom.

import { clipFrames, clipsLength, clipsOf, type Clip } from './clips'
import type { Recorded } from './film'
import type { BleedMove, Rect } from './parts/Bleed'

/** The video opens on the whole screen: no zoom starts moving in before this. */
export const OPENING_WIDE_MS = 2500
/** And it ends on it: the last zoom is fully back out this long before the end. */
export const CLOSING_WIDE_MS = 1000
/** Clicks closer than this in time share one zoom, when they fit in it together. */
export const SHOT_MERGE_GAP_MS = 3000
/** A zoom is fully in this long before its first click... */
export const SHOT_LEAD_MS = 500
/** ...and holds this long after its last one, to show what the click did. */
export const SHOT_TAIL_MS = 1500
/** The shortest time a zoom holds, fully in. */
export const MIN_SHOT_HOLD_MS = 1800
/** The shortest wide shot between two zooms, ramps excluded. Less reads as a yo-yo. */
export const MIN_WIDE_BETWEEN_MS = 1500
/** The margin kept around the clicks a zoom frames, as a fraction of the frame. */
export const SHOT_FIT_MARGIN = 0.12
/** The zooms a shot may take, shallowest first (OpenScreen's depths 1–3). */
export const SHOT_SCALES = [1.25, 1.5, 1.8] as const

// A zoom transition lasts BASE + PER_LN · ln(scale): ~0.7 s at 1.25×, ~0.9 s at 1.8×.
const ZOOM_TRANSITION_BASE_MS = 600
const ZOOM_TRANSITION_PER_LN_MS = 550
export const zoomTransitionMs = (scale: number) => ZOOM_TRANSITION_BASE_MS + ZOOM_TRANSITION_PER_LN_MS * Math.log(Math.max(1, scale))

type Focus = { cx: number; cy: number } // 0–1 of the frame
type Click = { timeMs: number; focus: Focus }
type Box = { minX: number; maxX: number; minY: number; maxY: number }
type Shot = { start: number; end: number; scale: number; box: Box; clicks: number; clip?: number }

const boxAround = (f: Focus): Box => ({ minX: f.cx, maxX: f.cx, minY: f.cy, maxY: f.cy })
const union = (a: Box, b: Box): Box => ({
  minX: Math.min(a.minX, b.minX), maxX: Math.max(a.maxX, b.maxX), minY: Math.min(a.minY, b.minY), maxY: Math.max(a.maxY, b.maxY),
})

/** The deepest scale that shows the whole box with its margin, or null. */
function fitScale(box: Box, scales: readonly number[]): number | null {
  const size = Math.max(box.maxX - box.minX, box.maxY - box.minY) + 2 * SHOT_FIT_MARGIN
  let fit: number | null = null
  for (const scale of scales) if (scale * size <= 1) fit = scale
  return fit
}

/**
 * One clip's clicks as timed shots. `wideUntilMs` and `wideFromMs` keep the ends of the video on the whole screen: a
 * zoom starts moving in no earlier than the first and is back out by the second, ramps included. A shot the bounds
 * leave too short a hold, or none of its clicks, is dropped: a zoom arriving after the fact shows nothing.
 */
function planShots(clicks: Click[], totalMs: number, wideUntilMs: number, wideFromMs: number, scales: readonly number[]): Shot[] {
  const groups: { times: number[]; box: Box }[] = []
  for (const click of clicks) {
    const group = groups[groups.length - 1]
    if (group && click.timeMs - group.times[group.times.length - 1] <= SHOT_MERGE_GAP_MS) {
      const box = union(group.box, boxAround(click.focus))
      if (fitScale(box, scales) !== null) {
        group.times.push(click.timeMs)
        group.box = box
        continue
      }
    }
    groups.push({ times: [click.timeMs], box: boxAround(click.focus) })
  }

  const shots: Shot[] = []
  for (const { times, box } of groups) {
    // A group only grows while it fits, so it always has a scale.
    const scale = fitScale(box, scales) ?? scales[0]
    const ramp = zoomTransitionMs(scale)
    const earliest = Math.max(0, Math.ceil(wideUntilMs + ramp))
    const latest = Math.min(totalMs, Math.floor(wideFromMs - ramp))
    const first = times[0]
    const last = times[times.length - 1]
    // Near the end, the zoom arrives earlier rather than holding too briefly.
    const start = Math.max(Math.min(Math.round(first - SHOT_LEAD_MS), latest - MIN_SHOT_HOLD_MS), earliest)
    const end = Math.min(Math.max(Math.round(last + SHOT_TAIL_MS), start + MIN_SHOT_HOLD_MS), latest)
    if (end - start < MIN_SHOT_HOLD_MS) continue
    if (!times.some((time) => time >= start && time <= end)) continue
    shots.push({ start, end, scale, box, clicks: times.length })
  }
  return shots
}

/**
 * No yo-yo: between two zooms, a real wide shot or none at all. Two shots too close merge when they share a clip and
 * fit in one zoom together; otherwise the one with fewer clicks goes, the later one on a tie.
 */
function resolveShots(shots: Shot[], scales: readonly number[]): Shot[] {
  const plan = [...shots]
  for (;;) {
    const spans = [...plan].sort((a, b) => a.start - b.start)
    // Each span against the one before it that ends latest, ramp included.
    const outOf = (s: Shot) => s.end + zoomTransitionMs(s.scale)
    let reach: Shot | undefined
    let clash: [Shot, Shot] | undefined
    for (const span of spans) {
      if (reach && span.start - outOf(reach) - zoomTransitionMs(span.scale) < MIN_WIDE_BETWEEN_MS) {
        clash = [reach, span]
        break
      }
      if (!reach || outOf(span) > outOf(reach)) reach = span
    }
    if (!clash) return plan
    const [a, b] = clash
    const box = union(a.box, b.box)
    const scale = a.clip === b.clip ? fitScale(box, scales) : null
    if (scale !== null) {
      plan.splice(plan.indexOf(a), 1, { start: a.start, end: Math.max(a.end, b.end), scale, box, clicks: a.clicks + b.clicks, clip: a.clip })
      plan.splice(plan.indexOf(b), 1)
    } else {
      plan.splice(plan.indexOf(a.clicks >= b.clicks ? b : a), 1)
    }
  }
}

export type AutoCameraOptions = {
  fps: number
  clips?: Clip[] // as given to Bleed (default: the recording's first mark to its end)
  page?: Rect; scale?: number // as given to Bleed
  size?: { width: number; height: number } // events.json size, when `events` is a bare list
  layout?: { W: number; H: number } // the frame (default 1920x1080)
  length?: number // the part's frames (default: the clips' length)
  openWide?: number; closeWide?: number // ms on the whole screen at the start and the end
  scales?: readonly number[] // zooms a shot may take, shallowest first
}

/**
 * A Bleed camera track from the clicks in events.json (any event with x and y, so a hand-added mark with a point
 * counts too): wide at the start, nearby clicks grouped into one zoom that holds, wide again at the end. Moves are in
 * part frames and recording coordinates, ready for `<Bleed camera={…} />`.
 */
export function autoCamera(events: Recorded | Recorded['events'], opts: AutoCameraOptions): BleedMove[] {
  const rec = Array.isArray(events) ? undefined : events
  const list = Array.isArray(events) ? events : events.events
  const { fps, scale: s = 1, layout = { W: 1920, H: 1080 }, openWide = OPENING_WIDE_MS, closeWide = CLOSING_WIDE_MS, scales = SHOT_SCALES } = opts
  const size = opts.size ?? rec?.size ?? { width: layout.W, height: layout.H }
  const page = opts.page ?? { x: 0, y: 0, w: size.width / s, h: size.height / s }
  const clips = clipsOf(rec, opts.clips)
  const k = layout.W / page.w
  const viewH = layout.H / k // recording px the frame shows below the page's top
  const totalMs = ((opts.length ?? clipsLength(clips, fps)) / fps) * 1000
  const shots: Shot[] = []
  clipFrames(clips, fps).forEach((c, i) => {
    const offsetMs = (c.start / fps) * 1000
    const windowMs = (c.frames / fps) * 1000
    const clicks: Click[] = list.flatMap((e) => {
      if (e.x === undefined || e.y === undefined || e.t < c.a || e.t > c.b) return []
      const cx = (e.x / s - page.x) / page.w, cy = (e.y / s - page.y) / viewH
      return cx < 0 || cx > 1 || cy < 0 || cy > 1 ? [] : [{ timeMs: (e.t - c.a) * 1000, focus: { cx, cy } }]
    }).sort((x, y) => x.timeMs - y.timeMs)
    for (const shot of planShots(clicks, windowMs, openWide - offsetMs, totalMs - closeWide - offsetMs, scales)) {
      shots.push({ ...shot, start: shot.start + offsetMs, end: shot.end + offsetMs, clip: i })
    }
  })
  const frame = (ms: number) => Math.round((ms / 1000) * fps)
  return resolveShots(shots, scales).sort((a, b) => a.start - b.start).flatMap((shot) => {
    const ramp = zoomTransitionMs(shot.scale)
    const x = page.x + ((shot.box.minX + shot.box.maxX) / 2) * page.w
    const y = page.y + ((shot.box.minY + shot.box.maxY) / 2) * viewH
    return [
      { at: frame(shot.start - ramp), duration: frame(ramp), zoom: shot.scale, x, y },
      { at: frame(shot.end), duration: frame(ramp), zoom: 1 },
    ]
  })
}
