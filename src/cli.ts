// video-vibe: the command line, on top of the node entry. Run in a project (video-vibe init); an older film's
// commands (a film directory with beats/<id>/record.mjs and vo.txt) keep working.
import { existsSync, statSync } from 'node:fs'
import path from 'node:path'
import { z } from 'zod'
import { captions } from './node/captions'
import { contact } from './node/contact'
import { init } from './node/init'
import { messageOf } from './node/load'
import { master } from './node/master'
import { recordFiles, recordLegacy } from './node/record'
import { voiceCommand, voiceProject } from './node/voice'

const usage = `Usage: video-vibe <command> [arguments]

  init [dir]                         A new project: config, Remotion entry, an example recording and video
  record <recordings/name.yaml> ...  Run each recording's steps in Chrome; capture to .video-vibe/captures/<name>/
  voice [video ...] [--draft]        Voice each narration line into .video-vibe/tts/ (ElevenLabs, or macOS say)
  captions [key ...]                 WebVTT beside each voice take
  master <in.mp4> <out.mp4>          Loudness to -16 LUFS, -1.5 dBTP

Render with Remotion: npx remotion studio, npx remotion render <video> out/<video>.mp4

Older films: record <dir> [beat], voice <dir> [beat], captions <beat> --project <dir>, import, contact, login, explore`

// An older film's directory: it has beats/.
const isFilm = (arg: string | undefined) => arg !== undefined && existsSync(path.join(arg, 'beats')) && statSync(path.join(arg, 'beats')).isDirectory()

// The older commands are plain scripts beside this build; loaded by path so they run as they are.
const script = (name: string): Promise<unknown> => import(new URL(`../scripts/${name}`, import.meta.url).href)

async function main(argv: string[]): Promise<number> {
  const [command, ...args] = argv
  if (existsSync('.env')) process.loadEnvFile('.env')
  switch (command) {
    case 'init':
      init(args)
      return 0
    case 'record':
      return (args.length && args.every((a) => /\.ya?ml$/i.test(a)) ? await recordFiles(args) : await recordLegacy(args)) ? 0 : 1
    case 'voice':
      await (isFilm(args[0]) ? voiceCommand(args) : voiceProject(args))
      return 0
    case 'master':
      master(args)
      return 0
    case 'captions':
      captions(args)
      return 0
    case 'contact':
      await contact(args)
      return 0
    case 'import': {
      process.argv.splice(2, process.argv.length, ...args)
      await script('import-footage.mjs')
      return process.exitCode === undefined ? 0 : Number(process.exitCode)
    }
    case 'login':
    case 'explore': {
      process.argv.splice(2, process.argv.length, ...args)
      const tools = z.object({ browserTool: z.custom<(command: string) => Promise<void>>((v) => typeof v === 'function') }).parse(await script('browser-tools.mjs'))
      await tools.browserTool(command)
      return 0
    }
    default:
      console.log(usage)
      return command === '--help' || command === '-h' ? 0 : 1
  }
}

export async function run(argv: string[]) {
  try {
    process.exitCode = await main(argv)
  } catch (error) {
    console.error(messageOf(error))
    process.exitCode = 1
  }
}
