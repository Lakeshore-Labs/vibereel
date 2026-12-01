// The project config, video-vibe.config.yaml, as zod.
import { z } from 'zod'
import { styleSchema } from './style'

// The ElevenLabs voice: settings keep the API's names (similarity_boost); pronunciations become a pronunciation
// dictionary.
export const voiceSchema = z.object({
  id: z.string().min(1).describe('ElevenLabs voice id'),
  name: z.string().exactOptional(),
  model: z.string().exactOptional(),
  settings: z.record(z.string(), z.unknown()).exactOptional().describe("The API's names, such as similarity_boost"),
  pronunciations: z.array(z.object({ string_to_replace: z.string().min(1), alias: z.string() }).strict()).exactOptional(),
}).strict()
export type Voice = z.infer<typeof voiceSchema>

// video-vibe.config.yaml. `$VAR` and `${VAR}` in a value come from the environment (src/node/load.ts readConfig); a
// video reading the file in the browser parses it as written.
export const configSchema = z.object({
  $schema: z.string().exactOptional(),
  theme: styleSchema.default({}).describe("The films' look: createFilmStyle's options"),
  voice: voiceSchema.exactOptional(),
  defaults: z.object({
    fps: z.number().positive().default(30),
    size: z.object({ width: z.number().int().positive(), height: z.number().int().positive() }).default({ width: 1920, height: 1080 })
      .describe('Frame size, and the browser viewport a recording uses unless it sets its own'),
    baseUrl: z.string().exactOptional().describe('Origin of relative recording urls; HOST_ORIGIN overrides it'),
  }).strict().default({ fps: 30, size: { width: 1920, height: 1080 } }),
}).strict()
export type Config = z.output<typeof configSchema>

// videos/<slug>/narration.yaml: each beat's line, by beat id (`<beat>.<variant>` for a variant). The voice command
// voices each line; the video imports the same file for its beats' lines.
export const narrationSchema = z.record(z.string().regex(/^[\w-][\w.-]*$/u, 'Letters, digits, dots, hyphens and underscores'), z.string().trim().min(1))
