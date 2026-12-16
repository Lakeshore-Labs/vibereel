// vibereel: the command line, on top of the node entry. Run in a project (vibereel init).
import { existsSync } from 'node:fs'
import { board } from './node/board'
import { captions } from './node/captions'
import { init } from './node/init'
import { messageOf } from './node/load'
import { login } from './node/login'
import { master } from './node/master'
import { recordFiles } from './node/record'
import { render } from './node/render'
import { review } from './node/review'
import { status } from './node/status'
import { voice } from './node/voice'

const usage = `Usage: vibereel <command> [arguments]

  init [dir]                         A new project: config, Remotion entry, the Codex film roles, an example video that needs no app
  init --agents [dir]                (Re)write the Codex film roles, .codex/agents/<role>.toml, in an existing project
  init --pro [dir]                   Install snapcn Pro components too: components.json sends SNAPCN_API_KEY from .env
  status [video ...]                 Each film's pipeline stages from its handoff files, and what waits for you
  board [video] [--port <n>]         The film's review board at http://localhost:4321: the brief, each beat's lines and
                                     frames, the current cut; edits and notes go to videos/<video>/feedback.md
  board [video] --snapshot <out.html>
                                     The same board as one self-contained HTML file, sending off
  login <name> [url]                 Sign in in Chrome (url defaults to $APP_ORIGIN); saves .auth/<name>.json for auth: <name>
  record <recordings/name.yaml> ...  Run each recording's steps in Chrome; capture to .vibereel/captures/<name>/
  voice [video ...] [--draft]        Voice each narration line into .vibereel/tts/ (ElevenLabs, or macOS say)
  captions [video ...]               WebVTT beside each current voice take
  render [video ...] [--master | --preview]
                                     Each video (default: every one in remotion.ts) to out/<video>.mp4; --master masters each;
                                     --preview: half size, fast, to out/<video>.preview.mp4
  review <video> [--changed] [--threshold <1-255>]
                                     From the preview, the frames where the picture changes: out/review/<video>/sheet-N.jpg,
                                     <frame>.png, index.json, each marked new, changed or same since the last review
  review <video> --beat <id> [--changed]
                                     The same for one beat: only its frames rendered, to out/review/<video>/beat-<id>/
  review <video> --frame <n> ... [--rects "<selector>,..."]
                                     Exact frames, full size, to out/review/<video>/frames/<n>.png; --rects prints where
                                     each element is in a Live beat's stage at that frame (stage px), or that it is not there
  master <in.mp4> <out.mp4>          Loudness to -16 LUFS, -1.5 dBTP

Preview in Remotion Studio: pnpm studio (remotion studio)`

async function main(argv: string[]): Promise<number> {
  const [command, ...args] = argv
  if (existsSync('.env')) process.loadEnvFile('.env')
  switch (command) {
    case 'init':
      init(args)
      return 0
    case 'status':
      status(args)
      return 0
    case 'board':
      board(args)
      return 0
    case 'login':
      await login(args)
      return 0
    case 'record':
      return await recordFiles(args) ? 0 : 1
    case 'voice':
      await voice(args)
      return 0
    case 'review':
      await review(args)
      return 0
    case 'render':
      await render(args)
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
