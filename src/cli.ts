// video-vibe: the command line, on top of the node entry. Run in a project (video-vibe init).
import { existsSync } from 'node:fs'
import { captions } from './node/captions'
import { init } from './node/init'
import { messageOf } from './node/load'
import { master } from './node/master'
import { recordFiles } from './node/record'
import { voice } from './node/voice'

const usage = `Usage: video-vibe <command> [arguments]

  init [dir]                         A new project: config, Remotion entry, an example recording and video
  record <recordings/name.yaml> ...  Run each recording's steps in Chrome; capture to .video-vibe/captures/<name>/
  voice [video ...] [--draft]        Voice each narration line into .video-vibe/tts/ (ElevenLabs, or macOS say)
  captions [video ...]               WebVTT beside each current voice take
  master <in.mp4> <out.mp4>          Loudness to -16 LUFS, -1.5 dBTP

Render with Remotion: npx remotion studio, npx remotion render <video> out/<video>.mp4`

async function main(argv: string[]): Promise<number> {
  const [command, ...args] = argv
  if (existsSync('.env')) process.loadEnvFile('.env')
  switch (command) {
    case 'init':
      init(args)
      return 0
    case 'record':
      return await recordFiles(args) ? 0 : 1
    case 'voice':
      await voice(args)
      return 0
    case 'master':
      master(args)
      return 0
    case 'captions':
      captions(args)
      return 0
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
