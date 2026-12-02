#!/usr/bin/env node
// vibereel: the CLI, built from src/cli.ts. It checks the Node version package.json's engines names first, so an older
// Node gets the fix instead of a syntax or missing-API error.
import { readFileSync } from 'node:fs'

const { engines } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const need = engines.node.replace(/^>=/u, '')
const older = (a, b) => {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number))
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] < y[i]
  return false
}
if (older(process.versions.node, need)) {
  console.error(`vibereel needs Node ${need} or newer (this is ${process.versions.node}): install it from nodejs.org or with your version manager.`)
  process.exit(1)
}
const { runCli } = await import('../dist/node.js')
await runCli(process.argv.slice(2))
// A request that failed before a response can leave a client's timeout timer running: exit now instead.
if (process.exitCode) process.exit(process.exitCode)
