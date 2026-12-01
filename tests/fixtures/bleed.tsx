// Full-bleed parts in a packaged consumer: public/captures/page/raw.mp4 is 320x200 with a 20 px red "browser chrome"
// strip, a blue left half and a white right half, and a yellow box (260-300, 100-140) from 0.5 s.
import { registerRoot } from 'remotion'
import { beat } from '@lakeshore-labs/video-vibe/film'
import { createComposition } from '@lakeshore-labs/video-vibe/composition'
import { BleedStudio, LiftStudio } from '@lakeshore-labs/video-vibe/studio'
import { Bleed, EndDim, Lift } from '@lakeshore-labs/video-vibe/parts'
import { createFilmStyle } from '@lakeshore-labs/video-vibe/style'

const style = createFilmStyle({ fps: 24, layout: { W: 320, H: 180 }, pace: { transition: 0 } })
const page = { x: 0, y: 20, w: 320, h: 160 }
const shot = beat('shot', 'Shot', '', ({ recs }) => [{
  len: 24, enter: 'none', exit: 'none',
  el: <Bleed src="page" rec={recs.page} clips={[[0, 0.2], [0.8, 1]]} page={page} fill="#ff00ff"
    camera={[{ at: 12, duration: 1, zoom: 2, x: 240, y: 100 }]}
    redact={[{ x: 0, y: 20, w: 40, h: 40, color: '#00ffff' }]}
    marks={[{ x: 20, y: 150, w: 60, h: 20, at: 3 }]} />,
}], ['page'])
const end = beat('end', 'End', '', ({ recs }) => [{
  len: 12, enter: 'none', exit: 'none',
  el: <>
    <Bleed src="page" rec={recs.page} clips={[[0.1, 0.1]]} page={page} fill="#ff00ff" cursor={false} />
    <EndDim frames={1} />
    <Lift src="page" rec={recs.page} t={0.1} pieces={{ x: 200, y: 40, w: 40, h: 40 }} box={{ x: 20, y: 20, w: 80 }} ring={false} />
  </>,
}], ['page'])

const { Compositions } = createComposition({ video: 'bleed', style, beats: { shot, end }, versions: { all: ['shot', 'end'] }, output: { width: 640, height: 360 } })
// Studio-editable shots: their props panels are bleedSchema's and liftSchema's forms.
registerRoot(() => <>
  <Compositions />
  <BleedStudio id="tune-bleed" style={style} defaultProps={{ src: 'page', clips: [[0, 0.2], [0.8, 1]], page, fill: '#ff00ff', camera: [] }} />
  <LiftStudio id="tune-lift" style={style} defaultProps={{ src: 'page', t: 0.1, pieces: { x: 200, y: 40, w: 40, h: 40 }, box: { x: 20, y: 20, w: 80 } }} />
</>)
