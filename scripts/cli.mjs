#!/usr/bin/env node
const [command] = process.argv.splice(2, 1)
const commands = new Map([
  ['new', './new.mjs'],
  ['record', './record.mjs'],
  ['voice', './voice.mjs'],
])
if (commands.has(command)) {
  await import(commands.get(command))
} else {
  console.log('Usage: video-vibe <new|record|voice> <directory> [beat]')
  if (command !== '--help' && command !== '-h') process.exitCode = 1
}
