// @lakeshore-labs/video-vibe/node: what needs Node, Playwright, FFmpeg or ElevenLabs. The recorder, voice, captions,
// loudness mastering, and the command line.
export { recordFiles } from './node/record'
export { readRecording } from './node/steps'
export { takeName, voice, wordsFromAlignment } from './node/voice'
export { captions, toWebVtt, wordsToCaptions } from './node/captions'
export { master } from './node/master'
export { run as runCli } from './cli'
// The schemas of the files the tools write and of recording files: the node side parses every one it reads or writes.
export * from './node/artifacts'
export * from './recording'
