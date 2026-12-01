#!/usr/bin/env node
const [command] = process.argv.splice(2, 1)
const commands = new Map([
  ['new', './new.mjs'],
  ['record', './record.mjs'],
  ['voice', './voice.mjs'],
  ['import', './import-footage.mjs'],
  ['contact', './contact.mjs'],
])
try {
  if (commands.has(command)) {
    await import(commands.get(command))
  } else if (command === 'master') {
    const { master } = await import('./master.mjs')
    master(process.argv.slice(2))
  } else if (command === 'captions') {
    const { captions } = await import('./captions.mjs')
    captions(process.argv.slice(2))
  } else if (command === 'login' || command === 'explore') {
    const { browserTool } = await import('./browser-tools.mjs')
    await browserTool(command)
  } else {
    console.log('Usage: video-vibe <new|record|voice|captions|master|import|contact|login|explore> [arguments]')
    if (command !== '--help' && command !== '-h') process.exitCode = 1
  }
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
