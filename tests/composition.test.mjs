import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { test } from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beat } from '@lakeshore-labs/vibereel/film'
import { createComposition } from '@lakeshore-labs/vibereel/composition'
import { Redact, SideBySide } from '@lakeshore-labs/vibereel/parts'
import { createFilmStyle } from '@lakeshore-labs/vibereel/style'
import { captionIntervals } from '@lakeshore-labs/vibereel/timeline'

test('metadata uses the same recording and project clock as the rendered beat', async () => {
  const style = createFilmStyle({ fps: 24 })
  const demo = beat('demo', 'Demo', '', ({ recorded }) => [
    { len: style.shotLen(0, recorded?.duration ?? 1), el: null },
  ])
  const film = createComposition({ video: 'tour', style, beats: { demo }, versions: { tour: ['demo', 'demo'] } })
  const result = await film.metadata({ version: 'tour', recs: {}, voices: [], music: [] },
    file => file === 'captures/demo/events.json',
    async () => ({ duration: 2, size: { width: 320, height: 180 }, events: [] }))
  assert.equal(result.durationInFrames, 2 * (48 + style.motion.uiHold) - style.motion.OV)
  assert.equal(style.atRec(1)(1.5), 12)
})

test('metadata exposes absolute part starts after voice timing, trim and overlaps', async () => {
  const style = createFilmStyle({ fps: 20, pace: { transition: 0.25 }, cue: { lead: 0, afterPhrase: 0, pad: 0, breath: 0 } })
  const demo = beat('demo', 'Demo', 'Full line', ({ beat, recs: { capture } }) => [
    { len: 80, el: null, say: beat.line },
    { len: style.shotLen(capture.cutIn, capture.duration, 0), endHoldFrames: 10, el: null },
  ], ['capture'], { short: 'Hello' })
  const film = createComposition({ video: 'tour', style, beats: { demo }, versions: { tour: ['demo', 'demo:short'] } })
  const files = new Map([
    ['captures/capture/events.json', { cutIn: 1, duration: 3, size: { width: 320, height: 180 }, events: [] }],
    ['tts/00000001.mp3', ''],
    ['tts/00000001.json', { text: 'Hello', words: [{ text: 'Hello', type: 'word', start: 0, end: 2 }], seconds: 2, provider: 'say', voice: 'v', made: '2026-01-01T00:00:00.000Z' }],
    ['tts/tour/takes.json', { 'demo.short': '00000001' }],
  ])
  const metadata = version => film.metadata({ version, recs: {}, voices: [], music: [] }, f => files.has(f), async f => files.get(f))
  const result = await metadata('tour')
  // First line is estimated at 14 frames, second is voiced for 40. Both end on 50 frames of footage and hold.
  assert.equal(result.durationInFrames, 139)
  assert.deepEqual(result.props.segments, [
    { beat: 'demo', line: 'Full line', startFrame: 0, parts: [0, 9] },
    { beat: 'demo', variant: 'short', line: 'Hello', startFrame: 54, parts: [54, 89] },
  ])
  assert.deepEqual((await metadata('beat-demo-short')).props.segments, [
    { beat: 'demo', variant: 'short', line: 'Hello', startFrame: 0, parts: [0, 35] },
  ])
  files.set('captures/capture/failed.json', { message: 'Recording failed. Run vibereel record . capture again.' })
  await assert.rejects(metadata('tour'), /vibereel record \. capture/)
})

test('side by side accepts full-stage content, a separator and two highlighted values', () => {
  const props = { left: createElement('span', {}, 'Before'), right: createElement('span', {}, 'After') }
  const both = renderToStaticMarkup(createElement(SideBySide, { ...props, separator: '=', values: ['23', '47'] }))
  for (const label of ['Before', 'After', '=', '23', '47']) assert.ok(both.includes('>' + label + '<'))
  const pair = renderToStaticMarkup(createElement(SideBySide, props))
  assert.ok(!pair.includes('>=<'))
  assert.ok(!pair.includes('grid-row:2'))
})

test('a trimmed shot resolves caption cues from recording seconds or marks', () => {
  const style = createFilmStyle({ fps: 24, tempo: 0.5 })
  const rec = { events: [
    { t: 0.1, name: 'result', x: 0, y: 0 },
    { t: 0.2, name: 'result', type: 'sh' },
    { t: 1.5, name: 'ready' },
    { t: 2.25, name: 'result', type: 'mark' },
  ] }
  const at = style.atRec(2, rec)
  assert.throws(() => at('absent'), /Missing recording mark "absent"/)
  const cues = [{ at: at('ready'), line: 'Loaded' }, { at: at('result'), line: 'Result' }, { at: at(2.5), line: 'Done' }]
  assert.deepEqual(captionIntervals(cues, 20), [
    { from: 0, to: 6, line: 'Loaded' }, { from: 6, to: 12, line: 'Result' }, { from: 12, to: 20, line: 'Done' },
  ])
  assert.deepEqual(captionIntervals(cues, 8), [{ from: 0, to: 6, line: 'Loaded' }, { from: 6, to: 8, line: 'Result' }])
  assert.throws(() => captionIntervals(cues.reverse(), 20), /increasing/)
  assert.equal(style.shotLen(2, 3), 24 + style.motion.uiHold)
  assert.equal(style.shotLen(2, 3, 0), 24)
  assert.equal(style.shotLen(2, 3, 1), 36)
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
    await import('@lakeshore-labs/vibereel/parts')
    await import('@lakeshore-labs/vibereel/composition')
  `])
})

test('Redact covers or blurs regions in recording px, only during their time range', () => {
  const regions = [
    { x: 10, y: 20, w: 100, h: 30 },
    { x: 200, y: 40, w: 50, h: 20, from: 1, to: 2, mode: 'blur' },
    { x: 2, y: 6, w: 4, h: 3, color: '#fafafa' },
  ]
  const at = (t) => renderToStaticMarkup(createElement(Redact, { regions, t, color: '#123456' }))
  const early = at(0.5)
  assert.match(early, /left:10px;top:20px;width:100px;height:30px;background:#123456/)
  assert.match(early, /left:2px;top:6px;width:4px;height:3px;background:#fafafa/)
  assert.doesNotMatch(early, /left:200px/)
  assert.match(at(1.5), /left:200px;top:40px;width:50px;height:20px;backdrop-filter:blur/)
  assert.doesNotMatch(at(2.5), /left:200px/)
})

test("snapcn's 1280x720 stage keeps the parts' share of the frame and renders at the output size", () => {
  const full = createFilmStyle()
  const stage = createFilmStyle({ layout: { W: 1280, H: 720 } })
  assert.deepEqual([full.unit, full.layout.margin, full.type.sizes.title, full.type.sizes.cursor], [1, 96, 150, 46])
  assert.equal(stage.unit, 2 / 3)
  assert.equal(stage.layout.margin, 64)
  assert.equal(stage.type.sizes.title, 100)
  assert.ok(Math.abs(stage.type.sizes.caption / stage.layout.H - full.type.sizes.caption / full.layout.H) < 1e-3)
  assert.equal(createFilmStyle({ layout: { W: 1280, H: 720, margin: 40 } }).layout.margin, 40)
  assert.throws(() => createFilmStyle({ layout: { W: 0, H: 720 } }), /layout/)
  const intro = beat('intro', 'Intro', '', () => [{ len: 30, el: null }], [])
  const { Compositions } = createComposition({ video: 'stage', beats: { intro }, versions: { stage: ['intro'] }, style: stage, output: { width: 1920, height: 1080 } })
  const [version] = [Compositions().props.children].flat()
  assert.deepEqual([version.props.width, version.props.height], [1920, 1080])
})
