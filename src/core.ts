// @lakeshore-labs/video-vibe: the browser-safe core's schemas: recording files, the files the tools write, and the
// project config. The parts, composition and style subpaths are browser-safe too. No Node built-ins or environment
// reads, no Playwright or ElevenLabs: tests/boundary.test.mjs bundles every browser entry for the browser and fails on any.
export * from './recording'
export * from './artifacts'
export * from './config'
