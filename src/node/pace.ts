// The steps a recording plays faster (`speed`), applied as the footage is encoded: the footage and events.json share
// the resulting clock, so a video never knows the take was longer.

// Seconds of the take, from the first frame kept, in order.
export type Pace = { from: number; to: number; speed: number }

export function pacing(paces: Pace[], duration: number) {
  // The whole take as consecutive pieces: the paced steps, and speed 1 between them.
  const pieces: Pace[] = []
  let at = 0
  for (const p of paces) {
    const from = Math.max(at, p.from)
    const to = Math.min(duration, p.to)
    if (to <= from) continue
    if (from > at) pieces.push({ from: at, to: from, speed: 1 })
    pieces.push({ from, to, speed: p.speed })
    at = to
  }
  if (at < duration) pieces.push({ from: at, to: duration, speed: 1 })
  return {
    // A moment of the take, on the footage's clock.
    at: (t: number) => pieces.reduce((sum, p) => sum + Math.min(Math.max(t - p.from, 0), p.to - p.from) / p.speed, 0),
    // The same mapping as an FFmpeg filter, for a stream whose clock starts at the take's; none when nothing is paced.
    filter: paces.length ? `setpts='(${pieces.map((p) => `clip(T-${p.from.toFixed(4)},0,${(p.to - p.from).toFixed(4)})/${p.speed}`).join('+')})/TB'` : undefined,
  }
}
