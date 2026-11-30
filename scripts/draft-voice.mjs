// Measure each sentence with the local speech engine. Word boundaries within a sentence are estimates.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

export function draftVoice(text, voice, rate) {
  const dir = mkdtempSync(path.join(tmpdir(), 'video-vibe-say-'))
  const run = (command, args, input) => {
    try {
      return execFileSync(command, args, {cwd: dir, input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe']})
    } catch (error) {
      if (error.code === 'ENOENT') throw new Error(`Draft voice needs macOS say and FFmpeg (ffmpeg and ffprobe) on PATH. Missing ${command}.`)
      const fix = command === 'say' ? " Choose an installed SAY_VOICE from say -v '?' and a positive SAY_RATE." : ''
      throw new Error(`${command} failed: ${error.stderr?.trim() || error.message}.${fix}`)
    }
  }

  try {
    const words = []
    const clips = []
    let elapsed = 0
    const sentences = new Intl.Segmenter(undefined, {granularity: 'sentence'}).segment(text)
    for (const {segment} of sentences) {
      const sentence = segment.trim()
      if (!sentence) continue
      const file = `${clips.length}.aiff`
      run('say', ['-v', voice, '-r', rate, '-o', file, '-f', '-'], sentence)
      const duration = Number(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]))
      if (!(duration > 0 && Number.isFinite(duration))) throw new Error(`No speech produced by macOS voice ${voice}. Check SAY_VOICE and SAY_RATE.`)
      const tokens = sentence.split(/\s+/u)
      const total = tokens.reduce((n, word) => n + word.length, 0)
      let length = 0
      for (const word of tokens) {
        const start = elapsed + duration * (length / total)
        length += word.length
        words.push({text: word, start, end: elapsed + duration * (length / total), type: 'word'})
      }
      elapsed += duration
      clips.push(`file '${file}'`)
    }
    writeFileSync(path.join(dir, 'list.txt'), clips.join('\n'))
    run('ffmpeg', ['-v', 'error', '-f', 'concat', '-i', 'list.txt', '-ar', '44100', '-ac', '1', '-b:a', '128k', 'vo.mp3'])
    return {audio: readFileSync(path.join(dir, 'vo.mp3')), transcript: {text, words}}
  } finally {
    rmSync(dir, {recursive: true, force: true})
  }
}
