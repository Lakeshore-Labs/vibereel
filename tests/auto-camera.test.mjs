import assert from 'node:assert/strict'
import { test } from 'node:test'
import { autoCamera, zoomTransitionMs } from '@lakeshore-labs/video-vibe/parts'

const fps = 30
const size = { width: 1920, height: 1080 }
const click = (t, x, y) => ({ t, name: 'click', x, y })
const rec = (events, duration = 20) => ({ duration, cutIn: 0, size, events })

test('no clicks, no zoom', () => {
  assert.deepEqual(autoCamera(rec([{ t: 1, name: 'ready', type: 'mark' }]), { fps }), [])
})

test('opens wide, pushes in ahead of a click, holds, and comes back out before the end', () => {
  const moves = autoCamera(rec([click(6, 480, 270)]), { fps })
  assert.equal(moves.length, 2)
  const [push, pull] = moves
  const ramp = Math.round(zoomTransitionMs(1.8) / 1000 * fps)
  // Fully in SHOT_LEAD (0.5 s) before the click, at the deepest zoom that frames it with its margin.
  assert.deepEqual(push, { at: Math.round(5.5 * fps) - ramp, duration: ramp, zoom: 1.8, x: 480, y: 270 })
  // Holds SHOT_TAIL (1.5 s) after the click, then back to the whole screen.
  assert.deepEqual(pull, { at: Math.round(7.5 * fps), duration: ramp, zoom: 1 })
})

test('the first seconds and the last second stay wide', () => {
  // A zoom that could only arrive after its click shows nothing: dropped.
  assert.deepEqual(autoCamera(rec([click(0.5, 960, 540)]), { fps }), [])
  const early = autoCamera(rec([click(3.5, 960, 540)]), { fps })
  assert.equal(early[0].at, Math.round(2.5 * fps), 'the first move starts when the opening wide shot ends')
  assert.deepEqual(autoCamera(rec([click(9.5, 960, 540)], 10), { fps }), [], 'too late to hold: dropped')
  // Near the end the zoom arrives early so it still holds 1.8 s and is out a second before the end.
  const [push, pull] = autoCamera(rec([click(7, 960, 540)], 10), { fps })
  assert.equal(pull.at + pull.duration, 9 * fps)
  assert.ok(Math.abs(pull.at - (push.at + push.duration) - 1.8 * fps) <= 1, 'holds 1.8 s, to the frame')
})

test('nearby clicks share one zoom framing them all; distant ones in time get their own', () => {
  const grouped = autoCamera(rec([click(4, 400, 300), click(5, 700, 400), click(6.5, 560, 350)]), { fps })
  assert.equal(grouped.length, 2)
  assert.deepEqual([grouped[0].x, grouped[0].y], [550, 350])
  assert.ok(grouped[0].zoom >= 1.25 && grouped[0].zoom <= 1.8)
  assert.equal(grouped[1].at, Math.round(8 * fps))

  const apart = autoCamera(rec([click(4, 400, 300), click(14, 1500, 800)], 30), { fps })
  assert.equal(apart.length, 4)
  assert.deepEqual(apart.filter((m) => m.zoom !== 1).map((m) => [m.x, m.y]), [[400, 300], [1500, 800]])
})

test('clicks too far apart to frame together do not share a zoom, and no zoom yo-yos', () => {
  const moves = autoCamera(rec([click(4, 100, 100), click(5, 1800, 1000)]), { fps })
  // Both shots would be back to back: the one kept is wide on either side of it.
  assert.equal(moves.length, 2)
  for (let i = 2; i < moves.length; i += 2) {
    const gap = moves[i].at - (moves[i - 1].at + moves[i - 1].duration)
    assert.ok(gap >= Math.round(1.5 * fps) - 1, 'a real wide shot between two zooms')
  }
})

test('clips map recording seconds to part frames, and page and scale map click px', () => {
  // A 3840 px import authored at scale 2, the page below an 87 px header, shown from 10 s after a 3 s first clip.
  const events = [click(12, 2 * 960, 2 * (87 + 400))]
  const moves = autoCamera({ duration: 20, cutIn: 0, size: { width: 3840, height: 2160 }, events },
    { fps, clips: [[0, 3], [10, 16]], scale: 2, page: { x: 0, y: 87, w: 1920, h: 993 } })
  assert.equal(moves.length, 2)
  assert.deepEqual([moves[0].x, Math.round(moves[0].y)], [960, 487])
  const ramp = Math.round(zoomTransitionMs(moves[0].zoom) / 1000 * fps)
  assert.equal(moves[0].at, Math.round((3 + 2 - 0.5) * fps) - ramp)
  // Clicks outside the page (the cropped chrome) are ignored.
  assert.deepEqual(autoCamera({ duration: 20, size: { width: 3840, height: 2160 }, events: [click(12, 100, 40)] },
    { fps, clips: [[10, 16]], scale: 2, page: { x: 0, y: 87, w: 1920, h: 993 } }), [])
})
