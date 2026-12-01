// Titles in a packaged consumer: a line far too long for the frame is set small enough to fit inside the margins.
import { registerRoot } from 'remotion'
import { beat } from '@lakeshore-labs/video-vibe/film'
import { createComposition } from '@lakeshore-labs/video-vibe/composition'
import { Headline, Title } from '@lakeshore-labs/video-vibe/parts'
import { createFilmStyle } from '@lakeshore-labs/video-vibe/style'

const style = createFilmStyle({ fps: 24, layout: { W: 640, H: 360, margin: 40 }, pace: { transition: 0 }, palette: { background: '#ffffff', text: '#000000', accent: '#000000' } })
const long = beat('long', 'Long', '', () => [{
  len: 48, enter: 'none', exit: 'none',
  el: <Title lines={['A *headline* that is much too long for this frame']} />,
}])
const placed = beat('placed', 'Placed', '', () => [{
  len: 48, enter: 'none', exit: 'none',
  el: <Headline lines={['Placed headline running off the right edge']} x={320} y={150} size={60} />,
}])
const short = beat('short', 'Short', '', () => [{
  len: 48, enter: 'none', exit: 'none',
  el: <Headline lines={['Hi']} x={40} y={150} size={60} />,
}])
const { Compositions } = createComposition({ video: 'title', style, beats: { long, placed, short }, versions: { long: ['long'], placed: ['placed'], short: ['short'] } })
registerRoot(Compositions)
