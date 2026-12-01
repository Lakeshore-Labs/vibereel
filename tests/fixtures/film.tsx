import { registerRoot } from 'remotion'
import { beat } from '@lakeshore-labs/video-vibe/film'
import { createComposition } from '@lakeshore-labs/video-vibe/composition'
import { Headline, Shot } from '@lakeshore-labs/video-vibe/parts'
import { createFilmStyle } from '@lakeshore-labs/video-vibe/style'

const style = createFilmStyle({
  fps: 24,
  layout: { W: 320, H: 180 },
  palette: { background: '#00ff00' },
})
const demo = beat('demo', 'Demo', 'Hello', ({ recorded }) => [{
  len: style.sec(2), keep: true, say: 'Hello', enter: 'none', exit: 'none',
  el: <>
    <Shot id="demo" rec={recorded} from={0} to={1} box={{ x: 20, y: 40, w: 160 }} />
    <Headline lines={['Hello']} x={200} y={60} size={24} />
  </>,
}])

const { Compositions } = createComposition({ video: 'film', style, beats: { demo }, versions: { tour: ['demo'] } })
registerRoot(Compositions)
