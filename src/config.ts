// The project config, video-vibe.config.yaml, and narration, as zod/mini: a video parses these hand-written files in
// the browser, and zod/mini keeps that to the checks it uses (full zod would weigh several hundred KB in a Player).
import * as z from 'zod/mini'
import { styleSchema } from './style'

const positiveInt = z.int().check(z.positive())

// The ElevenLabs voice: settings keep the API's names (similarity_boost); pronunciations become a pronunciation
// dictionary.
export const voiceSchema = z.strictObject({
  id: z.string().check(z.minLength(1), z.describe('ElevenLabs voice id')),
  name: z.exactOptional(z.string()),
  model: z.exactOptional(z.string()),
  settings: z.exactOptional(z.record(z.string(), z.unknown())).check(z.describe("The API's names, such as similarity_boost")),
  pronunciations: z.exactOptional(z.array(z.strictObject({ string_to_replace: z.string().check(z.minLength(1)), alias: z.string() }))),
})
export type Voice = z.infer<typeof voiceSchema>

// video-vibe.config.yaml. `$VAR` and `${VAR}` in a value come from the environment (src/node/load.ts readConfig); a
// video reading the file in the browser parses it as written.
export const configSchema = z.strictObject({
  $schema: z.exactOptional(z.string()),
  theme: z._default(styleSchema, {}).check(z.describe("The films' look: createFilmStyle's options")),
  voice: z.exactOptional(voiceSchema),
  defaults: z._default(z.strictObject({
    fps: z._default(z.number().check(z.positive()), 30),
    size: z._default(z.object({ width: positiveInt, height: positiveInt }), { width: 1920, height: 1080 })
      .check(z.describe('Frame size, and the browser viewport a recording uses unless it sets its own')),
    baseUrl: z.exactOptional(z.string()).check(z.describe('Origin of relative recording urls; HOST_ORIGIN overrides it')),
  }), { fps: 30, size: { width: 1920, height: 1080 } }),
})
export type Config = z.output<typeof configSchema>

// videos/<slug>/narration.yaml: each beat's line, by beat id (`<beat>.<variant>` for a variant). The voice command
// voices each line; the video imports the same file for its beats' lines.
export const narrationSchema = z.record(z.string().check(z.regex(/^[\w-][\w.-]*$/u, 'Letters, digits, dots, hyphens and underscores')), z.string().check(z.trim(), z.minLength(1)))
