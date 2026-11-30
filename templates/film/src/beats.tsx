import { beat } from '@lakeshore-labs/video-vibe/film'
import { Headline, Shot } from '@lakeshore-labs/video-vibe/parts'
import { createFilmStyle } from '@lakeshore-labs/video-vibe/style'
import brand from '../brand.json'

export const style = createFilmStyle({ fps: 24, font: brand.font, palette: brand.palette })
const demo = beat('demo', 'Introduction', 'Welcome.', ({ recorded }) => [{
  len: style.sec(3), say: 'Welcome.', keep: true,
  el: <>
    <Headline lines={[brand.name]} x={96} y={160} />
    {recorded && <Shot id="demo" rec={recorded} from={0} to={recorded.duration}
      box={{ x: 96, y: 350, w: 960 }} />}
  </>,
}])
export const beats = { demo }
