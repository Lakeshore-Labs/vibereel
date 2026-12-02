// @lakeshore-labs/vibereel/node: what needs Node, Playwright, FFmpeg, ElevenLabs or Remotion's renderer. The recorder,
// voice, captions, loudness mastering, sign-ins, rendering, review, and the command line.
export { recordFiles } from './node/record'
export { readRecording } from './node/steps'
export { takeName, voice, wordsFromAlignment } from './node/voice'
export { captions, toWebVtt, wordsToCaptions } from './node/captions'
export { master } from './node/master'
export { login } from './node/login'
export { render } from './node/render'
export { changes, review } from './node/review'
export { run as runCli } from './cli'
// The film pipeline's roles: the plugin's agents/ and the Codex roles init writes follow them.
export { roles } from './node/roles'
// The schemas of the files the tools write and of recording files: the node side parses every one it reads or writes.
export * from './node/artifacts'
export * from './recording'
