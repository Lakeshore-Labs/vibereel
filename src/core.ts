// @lakeshore-labs/video-vibe: the browser-safe core: where the files the tools write are and their types, and the
// project config's and narration's schemas (zod/mini: a video parses those hand-written files in the browser). The
// schemas of recording files and of the files the tools write are on the node side (./node), which parses them.
// The parts, composition, style and studio subpaths are browser-safe too. No Node built-ins or environment reads, no
// Playwright or ElevenLabs: tests/boundary.test.mjs bundles every browser entry for the browser and fails on any.
export * from './artifacts'
export * from './config'
export type { Recording, Step } from './recording'
