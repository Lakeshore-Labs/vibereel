import { Audio } from '@remotion/media'
import { mouseClick } from '@remotion/sfx'
import { Sequence } from 'remotion'
import { CursorTrack, TRAVEL_FRAMES, type CursorWaypoint } from '../components/snap-cn/cursor-track'
import { useFilmStyle } from '../style'

// snapcn's cursor track (with @remotion/mac-cursors' arrow). With the style's `sound.click` above 0, @remotion/sfx's
// mouse click plays at that volume as each click lands. It is fetched from remotion.media, so it is off by default.
export const Cursor = ({ path, size }: { path: CursorWaypoint[]; size?: number }) => {
  const { mode, sound } = useFilmStyle()
  return (
    <>
      <CursorTrack path={path} mode={mode} size={size} />
      {sound.click > 0 && path.filter((w) => w.click).map((w, i) => (
        <Sequence key={i} from={w.at + (w.duration ?? TRAVEL_FRAMES)} layout="none" name="Click">
          <Audio src={mouseClick} volume={sound.click} />
        </Sequence>
      ))}
    </>
  )
}
