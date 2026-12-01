// After the build: the JSON Schemas of the files a project authors, for editor autocomplete (the yaml-language-server
// comment at the top of each file points at them in node_modules).
import { writeFileSync } from 'node:fs'
import { z } from 'zod'
import { configSchema, narrationSchema } from '../dist/index.js'
import { includeFileSchema, recordingSchema } from '../dist/node.js'

const schemas = { config: configSchema, recording: recordingSchema, include: includeFileSchema, narration: narrationSchema }
for (const [name, schema] of Object.entries(schemas)) {
  writeFileSync(new URL(`../dist/${name}.schema.json`, import.meta.url), JSON.stringify(z.toJSONSchema(schema, { io: 'input' }), null, 2) + '\n')
}
