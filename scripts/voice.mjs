#!/usr/bin/env node
// video-vibe-voice: `video-vibe voice`, kept as its own bin.
import { runCli } from '../dist/node.js'

await runCli(['voice', ...process.argv.slice(2)])
if (process.exitCode) process.exit(process.exitCode)
