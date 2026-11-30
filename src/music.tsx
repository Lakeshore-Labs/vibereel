import { Html5Audio, interpolate, staticFile } from 'remotion'
import { useFilmStyle } from './style'

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const

// A beat's music cue (public/<beat>/music.mp3), placed in its beat's Sequence: it fades in over the first `fadeIn`
// frames and out over the last `fadeOut`, so neighbouring cues crossfade over the transition overlap, and it ducks
// while a voice plays. `voiced`: the [from, to] frames, relative to the beat, in which a voice-over plays.
export const Music = ({ file, voiced, len, fadeIn, fadeOut }: { file: string; voiced: [number, number][]; len: number; fadeIn: number; fadeOut: number }) => {
  const { hold, sound } = useFilmStyle()
  const ramp = hold(sound.duck)
  const volume = (f: number) => {
    const duck = Math.max(0, ...voiced.map(([a, b]) => interpolate(f, [a - ramp, a, b, b + ramp], [0, 1, 1, 0], clamp)))
    const edge = Math.min(fadeIn ? interpolate(f, [0, fadeIn], [0, 1], clamp) : 1, interpolate(f, [len - fadeOut, len], [1, 0], clamp))
    return (sound.music + (sound.ducked - sound.music) * duck) * edge
  }
  return <Html5Audio src={staticFile(file)} volume={volume} />
}
