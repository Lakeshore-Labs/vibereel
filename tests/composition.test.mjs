import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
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

test('importing the scene and composition starts no font downloads', () => {
  execFileSync(process.execPath, ['--input-type=module', '-e', `
    import { registerHooks } from 'node:module'
    registerHooks({ resolve(name, context, next) {
      if (name.startsWith('@remotion/google-fonts/')) return {
        shortCircuit: true, url: 'data:text/javascript,export function loadFont(){throw Error("Unexpected font request")}',
      }
      return next(name, context)
    } })
    await import('@lakeshore-labs/video-vibe/parts')
    await import('@lakeshore-labs/video-vibe/composition')
  `])
})
