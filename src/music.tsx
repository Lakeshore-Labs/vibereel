import { useMemo } from 'react'
import { Html5Audio, interpolate, staticFile } from 'remotion'
import { useFilmStyle } from './style'

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

// A beat's music cue (public/<beat>/music.mp3), placed in its beat's Sequence. Its volume callback fades it in over the
// first `fadeIn` frames and out over the last `fadeOut`, so neighbouring cues crossfade over the transition overlap, and
// ducks it under the narration's words: `words` are the [from, to] frames, relative to the beat, of each spoken word.
// Words closer than two ramps (sound.duck) share one dip, so the music stays down through a breath and comes back up
// in a real pause.
export const Music = ({ file, words, len, fadeIn, fadeOut }: { file: string; words: [number, number][]; len: number; fadeIn: number; fadeOut: number }) => {
  const { hold, sound } = useFilmStyle()
  const ramp = hold(sound.duck)
  const spans = useMemo(() => [...words].sort((x, y) => x[0] - y[0]).reduce<[number, number][]>((out, [a, b]) => {
    const last = out[out.length - 1]
    if (last && a - last[1] < 2 * ramp) last[1] = Math.max(last[1], b)
    else out.push([a, b])
    return out
  }, []), [words, ramp])
  return (
    <Html5Audio src={staticFile(file)} volume={(f) => {
      const duck = Math.max(0, ...spans.map(([a, b]) => interpolate(f, [a - ramp, a, b, b + ramp], [0, 1, 1, 0], clamp)))
      const edge = Math.min(fadeIn ? interpolate(f, [0, fadeIn], [0, 1], clamp) : 1, interpolate(f, [len - fadeOut, len], [1, 0], clamp))
      return interpolate(duck, [0, 1], [sound.music, sound.ducked]) * edge
    }} />
  )
}
