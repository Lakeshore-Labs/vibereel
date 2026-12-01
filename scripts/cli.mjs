#!/usr/bin/env node
// video-vibe: the CLI, built from src/cli.ts.
import { runCli } from '../dist/node.js'

await runCli(process.argv.slice(2))
// A request that failed before a response can leave a client's timeout timer running: exit now instead.
if (process.exitCode) process.exit(process.exitCode)
