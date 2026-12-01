// The project config, video-vibe.config.yaml, as zod.
import { z } from 'zod'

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
