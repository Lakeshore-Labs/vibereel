#!/usr/bin/env node
// video-vibe-record: `video-vibe record`, kept as its own bin.
import { runCli } from '../dist/node.js'

await runCli(['record', ...process.argv.slice(2)])
if (process.exitCode) process.exit(process.exitCode)
