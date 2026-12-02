// Runs the built CLI in a directory, with only PATH from the environment.
import { spawnSync } from 'node:child_process'
import path from 'node:path'

const cli = path.resolve('scripts/cli.mjs')
export const vibereel = (args, cwd) => spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8', env: { PATH: process.env.PATH } })
