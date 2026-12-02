// Remotion Studio for the board's Open in Studio links: the project's own `remotion studio --no-open`, which takes the
// first free port from 3000 or, when a Studio for this project already runs, says so and exits (Remotion matches it by
// the project's root). A Studio the board started stops with the board; one already running is left alone.
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'

export function startStudio(project: string, onReady: (url: string) => void) {
  const bin = path.join(project, 'node_modules', '.bin', process.platform === 'win32' ? 'remotion.cmd' : 'remotion')
  if (!existsSync(bin)) {
    console.log('vibereel board: no Remotion in this project (pnpm install), so Open in Studio has no Studio to open.')
    return () => undefined
  }
  const child = spawn(bin, ['studio', '--no-open'], { cwd: project, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, FORCE_COLOR: '0' } })
  let output = ''
  let ready = false
  const read = (chunk: Buffer) => {
    if (ready) return
    output += chunk.toString()
    // "Server ready … http://localhost:3001" for a new Studio, "Already running at http://localhost:3000" for the
    // project's own Studio.
    const url = /http:\/\/localhost:\d+/u.exec(output)?.[0]
    if (!url) return
    ready = true
    const reused = output.includes('Already running')
    console.log(`vibereel board: Remotion Studio ${reused ? 'already running' : 'started'} at ${url}`)
    onReady(url)
  }
  child.stdout.on('data', read)
  child.stderr.on('data', read)
  child.on('error', (error) => { console.log(`vibereel board: Remotion Studio did not start: ${error.message}`) })
  const stop = () => { if (child.exitCode === null) child.kill() }
  process.on('exit', stop)
  return stop
}
