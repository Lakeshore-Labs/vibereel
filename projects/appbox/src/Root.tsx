import { Composition } from 'remotion'
import { createComposition } from '@lakeshore-labs/video-vibe/composition'
import { readAsset, studio } from '@lakeshore-labs/video-vibe/film'
import { beats } from './beats'
import { Backdrop, FontGate } from './Scene'
import { Hero, heroLength, heroMarks } from './Hero'
import { versions } from './versions'
import { FPS, output, style } from './theme'
export type { Props } from '@lakeshore-labs/video-vibe/film'

export const { Video, Compositions, pick, metadata } = createComposition({
  beats, versions, style, output, Background: Backdrop, Wrapper: FontGate,
})

export const Root = () => (
  <>
    <Compositions />
    {/* The site's hero loop: in no version. */}
    <Composition id="hero" component={Hero} defaultProps={{ marks: {} }} calculateMetadata={async () => ({ props: heroMarks(studio('hero/events.json') ? await readAsset('hero/events.json') : null) })} durationInFrames={heroLength} fps={FPS} width={output.width} height={output.height} />
  </>
)
