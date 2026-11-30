import assert from 'node:assert/strict'
import { test } from 'node:test'
import { beat } from '@lakeshore-labs/video-vibe/film'
import { createComposition } from '@lakeshore-labs/video-vibe/composition'
import { createFilmStyle } from '@lakeshore-labs/video-vibe/style'

test('metadata uses the same recording and project clock as the rendered beat', async () => {
  const style = createFilmStyle({ fps: 24 })
  const demo = beat('demo', 'Demo', '', ({ recorded }) => [
    { len: style.shotLen(0, recorded?.duration ?? 1), el: null },
  ])
  const film = createComposition({ style, beats: { demo }, versions: { tour: ['demo', 'demo'] } })
  const result = await film.metadata({ version: 'tour', recs: {}, voices: [], music: [] },
    file => file === 'demo/events.json',
    async () => ({ duration: 2, size: { width: 320, height: 180 }, events: [] }))
  assert.equal(result.durationInFrames, 2 * (48 + style.motion.uiHold) - style.motion.OV)
  assert.equal(style.atRec(1)(1.5), 12)
})
