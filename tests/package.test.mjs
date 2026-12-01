// Packs the library the way a Git dependency or registry would ship it, installs the tarball with pnpm into a
// throwaway consumer outside this checkout (no symlinks, no workspace), then imports and typechecks the public
// subpaths from node_modules.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { getChromeExecutable } from '../scripts/browser.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const manifest = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'))
const name = manifest.name
const env = { ...process.env, CI: 'true' }
delete env.NODE_ENV

const run = (cmd, args, cwd, extra = {}) =>
  execFileSync(cmd, args, { cwd, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...extra })

let work, consumer, installed

const components = () => readdirSync(path.join(root, 'src/components/snap-cn')).filter((f) => f.endsWith('.tsx')).map((f) => f.replace(/\.tsx$/, ''))

before(() => {
  work = mkdtempSync(path.join(tmpdir(), 'video-vibe-pack-'))
  const dest = path.join(work, 'tarball')
  mkdirSync(dest)
  run('npm', ['pack', '--ignore-scripts', '--pack-destination', dest], root)
  const tarball = path.join(dest, readdirSync(dest).find((f) => f.endsWith('.tgz')))
  consumer = path.join(work, 'consumer')
  mkdirSync(consumer)
  const dev = manifest.devDependencies
  writeFileSync(path.join(consumer, 'package.json'), JSON.stringify({
    name: 'consumer', private: true, type: 'module',
    dependencies: {
      [name]: `file:${tarball}`,
      react: dev.react, 'react-dom': dev['react-dom'], remotion: dev.remotion,
      '@types/react': dev['@types/react'], typescript: dev.typescript, '@remotion/cli': dev.remotion,
      // What an init project imports besides the library.
      yaml: manifest.dependencies.yaml,
    },
  }))
  run('pnpm', ['install', '--prefer-offline', '--no-frozen-lockfile'], consumer, { timeout: 300_000 })
  installed = path.join(consumer, 'node_modules', name)
}, { timeout: 600_000 })

after(() => work && rmSync(work, { recursive: true, force: true }))

test('the tarball is installed as a copy and ships the build, not sources or projects', () => {
  assert.ok(realpathSync(installed).startsWith(realpathSync(consumer) + path.sep), 'installed inside the consumer, not linked to a workspace')
  assert.equal(existsSync(path.join(installed, 'projects')), false)
  assert.ok(existsSync(path.join(installed, 'dist')))
  assert.equal(existsSync(path.join(installed, 'src/film.ts')), false)
  assert.equal(existsSync(path.join(installed, 'tests')), false)
  for (const bin of ['scripts/record.mjs', 'scripts/voice.mjs']) assert.ok(statSync(path.join(installed, bin)).mode & 0o111, `${bin} is executable`)
  assert.ok(existsSync(path.join(installed, 'src/voice-files.mjs')))
  for (const file of ['cli', 'import-footage', 'browser-tools', 'project-paths']) {
    assert.ok(existsSync(path.join(installed, 'scripts', file + '.mjs')), file)
  }
  run('node', ['-e', `require('${name}/browser').getChromeExecutable()`], consumer)
})

test('Node imports every public subpath from node_modules', () => {
  const specs = [...Object.keys(manifest.exports).filter(key => !key.includes('*') && key !== './package.json').map((s) => (s === '.' ? name : `${name}/${s.slice(2)}`)), ...components().map((c) => `${name}/components/${c}`)]
  const script = `const out = []; for (const s of ${JSON.stringify(specs)}) { await import(s); out.push(s) } console.log(JSON.stringify(out))`
  const loaded = JSON.parse(run('node', ['--input-type=module', '-e', script], consumer))
  assert.deepEqual(loaded, specs)
})

test('the packaged film and timeline run', () => {
  const script = `
    import { beat, createFilm } from '${name}/film'
    import { createTimeline } from '${name}/timeline'
    import { voiceFiles } from '${name}/voice-files'
    const clip = beat('demo', 'Demo', 'A line.', () => [])
    const { lists } = createFilm({ beats: { demo: clip }, versions: { tour: ['demo'] }, fps: 30, overlap: 5, musicTail: 1, length: () => 60 })
    const t = createTimeline({ fps: 30, overlap: 3, cue: { lead: 0, breath: 0, afterPhrase: 0, pad: 0, wordSec: 0.3 } })
    console.log(JSON.stringify([lists.tour[0].line, typeof t.timeline, voiceFiles('a', 'b').audio]))`
  assert.equal(run('node', ['--input-type=module', '-e', script], consumer).trim(), '["A line.","function","a/vo.b.mp3"]')
})

for (const moduleResolution of ['NodeNext', 'Bundler']) {
  test(`declarations typecheck for a ${moduleResolution} consumer`, () => {
    const dir = path.join(consumer, `types-${moduleResolution}`)
    mkdirSync(dir)
    const lines = [
      `import { beat, createFilm, type Beat, type FilmConfig } from '${name}/film'`,
      `import { createTimeline, type Part } from '${name}/timeline'`,
      `import { voiceFiles } from '${name}/voice-files'`,
      `import * as theme from '${name}/theme'`,
      ...components().map((c, i) => `import * as c${i} from '${name}/components/${c}'`),
      ...['./parts', './style', './composition'].map((s, i) => `import * as o${i} from '${name}/${s.slice(2)}'`),
      // The core's declarations check without Node's types (this consumer has none).
      `import { recordingSchema, recordedSchema, type Recording } from '${name}'`,
      `const recording: Recording = recordingSchema.parse({ url: '/', steps: [{ action: 'click', text: 'Save', label: 'save' }] })`,
      `void recording; void recordedSchema`,
      `const b: Beat = beat('a', 'A', 'line', () => [])`,
      `const p: Part = { len: 1, el: null }`,
      `const shot: import('${name}/parts').BleedProps = { src: 'a', clips: [[0, 1]], camera: [{ at: 0, zoom: 2, x: 1, y: 2 }], redact: [{ x: 0, y: 0, w: 1, h: 1, mode: 'blur' }] }`,
      `void shot; void o2.BleedStudio; void o2.LiftStudio`,
      `const audio: string = voiceFiles('a').audio`,
      `// @ts-expect-error id must be a string`,
      `beat(1, 'A', 'line', () => [])`,
      `export { b, p, audio, theme, createFilm, createTimeline }`,
      `export type { FilmConfig }`,
    ]
    writeFileSync(path.join(dir, 'index.ts'), lines.join('\n'))
    writeFileSync(path.join(dir, 'tsconfig.json'), JSON.stringify({
      compilerOptions: { target: 'ES2022', module: moduleResolution === 'NodeNext' ? 'NodeNext' : 'ESNext', moduleResolution, jsx: 'react-jsx', strict: true, noEmit: true, skipLibCheck: false, types: [] },
      include: ['index.ts'],
    }))
    run(path.join(consumer, 'node_modules/.bin/tsc'), ['-p', dir], consumer)
  })
}

// An init project inside the consumer, so its imports resolve from the consumer's node_modules.
const initProject = (dir) => {
  const directory = path.join(consumer, dir)
  run(path.join(consumer, 'node_modules/.bin/video-vibe'), ['init', directory], consumer)
  return directory
}

test('the installed CLI writes a project whose video typechecks against the package', () => {
  const directory = initProject('typed-project')
  assert.ok(JSON.parse(readFileSync(path.join(directory, 'package.json'), 'utf8')).dependencies[name].startsWith('git+'))
  run(path.join(consumer, 'node_modules/.bin/tsc'), ['-p', directory], consumer)
})

test('an init project renders its recording from .video-vibe/captures and its voice take from .video-vibe/tts', () => {
  const directory = initProject('rendered-project')
  const capture = path.join(directory, '.video-vibe/captures/example')
  mkdirSync(capture, { recursive: true })
  run('ffmpeg', ['-loglevel', 'error', '-f', 'lavfi', '-i', 'color=red:s=320x180:r=30:d=2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', 'raw.mp4'], capture)
  writeFileSync(path.join(capture, 'events.json'), JSON.stringify({ duration: 2, cutIn: 0, size: { width: 320, height: 180 }, events: [] }))
  const tts = path.join(directory, '.video-vibe/tts')
  mkdirSync(tts)
  run('ffmpeg', ['-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=1', 'example-0123abcd.mp3'], tts)
  const line = 'This is the example page, recorded with Playwright and narrated over its link.'
  const words = line.split(' ').map((text, i) => ({ text, start: i * 0.07, end: (i + 1) * 0.07, type: 'word' }))
  writeFileSync(path.join(tts, 'example-0123abcd.json'), JSON.stringify({ text: line, words, seconds: 1, provider: 'say', voice: 'say test', made: '2026-01-01T00:00:00.000Z' }))
  const chrome = getChromeExecutable()
  // The project's remotion.config.ts gives the entry, the public dir and the YAML import.
  run(path.join(consumer, 'node_modules/.bin/remotion'), ['render', 'example', 'out/example.mp4', '--log=error', '--scale=0.25',
    ...(chrome ? ['--browser-executable=' + chrome] : [])], directory, { timeout: 180_000 })
  const out = path.join(directory, 'out/example.mp4')
  const { streams } = JSON.parse(run('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', out], consumer))
  const audio = run('ffmpeg', ['-v', 'error', '-i', out, '-vn', '-ac', '1', '-f', 's16le', '-'], consumer, { encoding: 'buffer' })
  assert.ok(new Int16Array(audio.buffer, audio.byteOffset, audio.length / 2).some((sample) => Math.abs(sample) > 500), 'the voice take is audible')
  const duration = Number(streams.find((s) => s.codec_type === 'video').duration)
  // The title is 2.5 s; the recording follows it to the end.
  const frame = run('ffmpeg', ['-v', 'error', '-ss', String(duration - 0.8), '-i', out, '-frames:v', '1', '-vf', 'crop=2:2:240:135', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], consumer, { encoding: 'buffer' })
  assert.ok(frame[0] > 200 && frame[1] < 60, `the capture is on screen at the end (${duration}s)`)
})

test('the bins start from the installed package and find the voice-files helper', () => {
  for (const bin of ['video-vibe-record', 'video-vibe-voice']) {
    let stderr = ''
    try { run(path.join(consumer, 'node_modules/.bin', bin), [], consumer) } catch (error) { stderr = error.stderr }
    assert.match(stderr, /Usage: (record|voice) /)
  }
})

test('composition contact uses the project config and resolved part starts', () => {
  const directory = initProject('review-project')
  const cli = path.join(consumer, 'node_modules/.bin/video-vibe')
  // Use the real bundler, installed Chrome and selectComposition. Capture the still requests
  // at the renderer boundary so this checks review orchestration without encoding images.
  const preload = path.join(consumer, 'observe-stills.cjs')
  writeFileSync(preload, `
    const { createRequire } = require('node:module')
    const requireCli = createRequire(require.resolve('@remotion/cli/package.json'))
    const renderer = requireCli('@remotion/renderer')
    require.cache[requireCli.resolve('@remotion/renderer')].exports = {
      ...renderer,
      renderStill: async ({frame, composition, output}) => {
        require('node:fs').writeFileSync(output, JSON.stringify({frame, id: composition.id}))
      },
    }
  `)
  const sheet = run(cli, ['contact', '--composition', 'example', '--project', directory], consumer, {
    env: { ...env, NODE_OPTIONS: '--require=' + JSON.stringify(preload) },
  }).trim()
  assert.match(readFileSync(sheet, 'utf8'), /example · part 1 · frame 0/)
  assert.deepEqual(JSON.parse(readFileSync(path.join(path.dirname(sheet), '001.png'), 'utf8')), { frame: 0, id: 'example' })
})

test('a separate Remotion project renders its own shot, theme and voice', () => {
  copyFileSync(path.join(root, 'tests/fixtures/film.tsx'), path.join(consumer, 'film.tsx'))
  const media = path.join(consumer, 'public/demo')
  mkdirSync(media, { recursive: true })
  run('ffmpeg', ['-loglevel', 'error', '-f', 'lavfi', '-i', 'color=red:s=160x90:r=24:d=1',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', 'footage.mp4'], media)
  run('ffmpeg', ['-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=1', 'vo.mp3'], media)
  writeFileSync(path.join(media, 'vo.json'), JSON.stringify({ text: 'Hello' }))
  writeFileSync(path.join(media, 'transcript.json'), JSON.stringify({ words: [{ text: 'Hello', start: 0, end: 0.6, type: 'word' }] }))
  writeFileSync(path.join(media, 'events.json'), JSON.stringify({ duration: 1, size: { width: 160, height: 90 }, events: [] }))
  const chrome = getChromeExecutable()
  run('pnpm', ['exec', 'remotion', 'render', 'film.tsx', 'tour', 'film.mp4', '--log=error',
    ...(chrome ? ['--browser-executable=' + chrome] : [])], consumer, { timeout: 180_000 })
  const { streams } = JSON.parse(run('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', 'film.mp4'], consumer))
  const video = streams.find(s => s.codec_type === 'video')
  assert.deepEqual([video.width, video.height, video.r_frame_rate, video.nb_frames], [320, 180, '24/1', '48'])
  assert.ok(streams.some(s => s.codec_type === 'audio'))
  const frame = run('ffmpeg', ['-v', 'error', '-ss', '1', '-i', 'film.mp4', '-frames:v', '1',
    '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], consumer, { encoding: 'buffer' })
  const pixel = (x, y) => [...frame.subarray((y * 320 + x) * 3, (y * 320 + x) * 3 + 3)]
  const [red, green] = pixel(75, 80)
  assert.ok(red > 200 && green < 50, 'recorded footage is visible in the shot')
  const [r, g] = pixel(310, 10)
  assert.ok(r < 50 && g > 200, 'the project background is visible')
  const audio = run('ffmpeg', ['-v', 'error', '-i', 'film.mp4', '-vn', '-ac', '1', '-f', 's16le', '-'], consumer, { encoding: 'buffer' })
  assert.ok(new Int16Array(audio.buffer, audio.byteOffset, audio.length / 2).some(sample => Math.abs(sample) > 500),
    'the narration is audible')
})

test('full-bleed parts crop the chrome, fill below the page, cover, follow clips and the camera, dim and lift', () => {
  copyFileSync(path.join(root, 'tests/fixtures/bleed.tsx'), path.join(consumer, 'bleed.tsx'))
  const media = path.join(consumer, 'public/page')
  mkdirSync(media, { recursive: true })
  run('ffmpeg', ['-loglevel', 'error', '-f', 'lavfi', '-i', 'color=white:s=320x200:r=24:d=1', '-vf',
    'drawbox=x=0:y=0:w=320:h=20:c=red:t=fill,drawbox=x=0:y=20:w=160:h=180:c=blue:t=fill,drawbox=x=260:y=100:w=40:h=40:c=yellow:t=fill:enable=gte(t\\,0.5)',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '1', 'footage.mp4'], media)
  writeFileSync(path.join(media, 'events.json'), JSON.stringify({ duration: 1, cutIn: 0, size: { width: 320, height: 200 },
    events: [{ t: 0.1, name: 'open', x: 100, y: 100 }, { t: 0.5, name: 'ready', type: 'mark' }] }))
  const chrome = getChromeExecutable()
  run('pnpm', ['exec', 'remotion', 'render', 'bleed.tsx', 'all', 'bleed.mp4', '--log=error', '--crf=1',
    ...(chrome ? ['--browser-executable=' + chrome] : [])], consumer, { timeout: 180_000 })
  if (process.env.KEEP_RENDER) copyFileSync(path.join(consumer, 'bleed.mp4'), process.env.KEEP_RENDER)
  const W = 640, H = 360
  const frames = run('ffmpeg', ['-v', 'error', '-i', 'bleed.mp4', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], consumer, { encoding: 'buffer', maxBuffer: 1 << 28 })
  assert.equal(frames.length, 36 * W * H * 3)
  // Layout px (320x180) at frame n, read from the 2x output.
  const at = (n, x, y) => [...frames.subarray(((n * H + y * 2) * W + x * 2) * 3, ((n * H + y * 2) * W + x * 2) * 3 + 3)]
  const near = (got, want, label) => assert.ok(got.every((v, i) => Math.abs(v - want[i]) < 40), `${label}: got ${got}, want ${want}`)
  near(at(2, 300, 2), [255, 255, 255], 'the chrome strip is cropped off: the page starts at the top')
  near(at(2, 100, 50), [0, 0, 255], 'the page fills the frame width')
  near(at(2, 100, 175), [255, 0, 255], 'a flat fill continues a short page')
  near(at(2, 10, 10), [0, 255, 255], 'a cover in recording coordinates')
  near(at(2, 280, 100), [255, 255, 255], 'the first clip plays before the yellow box')
  near(at(6, 280, 100), [255, 255, 0], 'the second clip skips the dead time to 0.8 s')
  // The box (260-300, 100-140) lands exactly on the page's px: 1:1, 20 px up for the cropped chrome. (The probes keep a
  // pixel inside its corners, where 4:2:0 chroma blends differently in @remotion/media's WebCodecs decode.)
  const yellow = (n, x, y) => { const [r, g, b] = at(n, x, y); return r > 200 && g > 200 && b < 80 }
  assert.deepEqual([yellow(6, 261, 81), yellow(6, 298, 118), yellow(6, 258, 100), yellow(6, 280, 78), yellow(6, 280, 122)], [true, true, false, false, false])
  near(at(20, 40, 90), [255, 255, 255], 'the camera pushed in on (240, 100)')
  near(at(20, 240, 130), [255, 255, 0], 'the footage zooms about the focus')
  near(at(20, 203, 93), [255, 255, 0], 'the zoomed box starts at the focus (layout 200, 90)')
  near(at(20, 196, 93), [255, 255, 255], 'not left of it')
  near(at(20, 203, 86), [255, 255, 255], 'nor above it')
  near(at(35, 300, 170), [97, 0, 97], 'the end dim darkens the picture')
  near(at(35, 60, 60), [255, 255, 255], 'a lifted piece sits above the dim')

  // The Studio shots: listed with lengths from their props (two clips of 5 frames, plus a 2 s hold), and rendering
  // the same picture as the part in a beat.
  const listed = run('pnpm', ['exec', 'remotion', 'compositions', 'bleed.tsx', '--quiet',
    ...(chrome ? ['--browser-executable=' + chrome] : [])], consumer, { timeout: 180_000 })
  assert.match(listed, /tune-bleed/)
  assert.match(listed, /tune-lift/)
  run('pnpm', ['exec', 'remotion', 'still', 'bleed.tsx', 'tune-bleed', 'tune.png', '--frame=2', '--log=error',
    ...(chrome ? ['--browser-executable=' + chrome] : [])], consumer, { timeout: 180_000 })
  const still = run('ffmpeg', ['-v', 'error', '-i', 'tune.png', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], consumer, { encoding: 'buffer' })
  const px = (x, y) => [...still.subarray((y * 320 + x) * 3, (y * 320 + x) * 3 + 3)]
  near(px(100, 50), [0, 0, 255], 'the Studio shot crops and fills like the beat')
  near(px(100, 175), [255, 0, 255], 'with its fill colour')
})

test('the shot-list schemas validate props for Studio', () => {
  const script = `
    import { bleedSchema, liftSchema } from '${name}/parts'
    console.log(JSON.stringify([
      bleedSchema.safeParse({ src: 'a', clips: [[0, 1]], camera: 'auto', fill: '#ffffff', marks: [{ x: 0, y: 0, w: 1, h: 1, at: 3 }] }).success,
      bleedSchema.safeParse({ src: 'a', camera: [{ at: -1 }] }).success,
      bleedSchema.safeParse({ src: 'a', clips: [[0]] }).success,
      liftSchema.safeParse({ src: 'a', t: 1, pieces: [{ x: 0, y: 0, w: 1, h: 1 }], box: { x: 0, y: 0, w: 10 } }).success,
    ]))`
  assert.deepEqual(JSON.parse(run('node', ['--input-type=module', '-e', script], consumer)), [true, false, false, true])
})

test('titles never overflow: fitText sets a too-long line small enough for its width', () => {
  copyFileSync(path.join(root, 'tests/fixtures/title.tsx'), path.join(consumer, 'title.tsx'))
  const chrome = getChromeExecutable()
  // Ink columns of the settled frame, as [first, last] x of any dark pixel.
  const inkSpan = (id) => {
    run('pnpm', ['exec', 'remotion', 'still', 'title.tsx', id, `${id}.png`, '--frame=40', '--log=error',
      ...(chrome ? ['--browser-executable=' + chrome] : [])], consumer, { timeout: 180_000 })
    const raw = run('ffmpeg', ['-v', 'error', '-i', `${id}.png`, '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], consumer, { encoding: 'buffer' })
    let first = Infinity, last = -1
    for (let i = 0; i < raw.length; i++) if (raw[i] < 128) { const x = i % 640; first = Math.min(first, x); last = Math.max(last, x) }
    return [first, last]
  }
  const [a, b] = inkSpan('long')
  assert.ok(a >= 40 && b <= 600, `the centred title stays inside the 40 px margins: ink from ${a} to ${b}`)
  assert.ok(b - a > 400, `and still fills most of the width: ${b - a} px`)
  const [, placedEnd] = inkSpan('placed')
  assert.ok(placedEnd <= 600, `a placed headline stops at the right margin: ink to ${placedEnd}`)
  const [c, d] = inkSpan('short')
  assert.ok(d - c > 40, `a short line keeps its requested size: ${d - c} px wide`)
})
