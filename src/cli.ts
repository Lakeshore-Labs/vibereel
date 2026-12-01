// video-vibe: the command line, on top of the node entry. An older film's commands (a film directory with
// beats/<id>/record.mjs and vo.txt) keep working.
import { z } from 'zod'
import { captions } from './node/captions'
import { contact } from './node/contact'
import { messageOf } from './node/load'
import { master } from './node/master'
import { recordFiles, recordLegacy } from './node/record'
import { voiceCommand } from './node/voice'

const usage = `Usage: video-vibe <command> [arguments]

  record <recordings/name.yaml> ...       Run each recording's steps in Chrome and capture them
  voice <film directory> [beat ...]       Voice each narration line (ElevenLabs, or macOS say with --draft)
  captions <beat> ...                     WebVTT from the voice timings
  master <in.mp4> <out.mp4>               Loudness to -16 LUFS, -1.5 dBTP

Older films: new, record <dir> [beat], import, contact, login, explore`

// The older commands are plain scripts beside this build; loaded by path so they run as they are.
const script = (name: string): Promise<unknown> => import(new URL(`../scripts/${name}`, import.meta.url).href)

async function main(argv: string[]): Promise<number> {
  const [command, ...args] = argv
  switch (command) {
    case 'record':
      return (args.length && args.every((a) => /\.ya?ml$/i.test(a)) ? await recordFiles(args, undefined) : await recordLegacy(args)) ? 0 : 1
    case 'voice':
      await voiceCommand(args)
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
    case 'new':
    case 'import': {
      process.argv.splice(2, process.argv.length, ...args)
      await script(command === 'new' ? 'new.mjs' : 'import-footage.mjs')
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
