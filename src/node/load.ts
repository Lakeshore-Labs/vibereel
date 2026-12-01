// Reading files from disk: every file is parsed with its schema, and a bad one is named with its issues.
import { existsSync, readFileSync } from 'node:fs'
import type { z } from 'zod'

// A beat, recording or composition name, safe as a directory name.
export const projectId = (value: string | undefined, label = 'beat') => {
  if (!value || !/^[\w-][\w.-]*$/u.test(value)) throw new Error(`Use a ${label} name containing letters, digits, dots, hyphens, or underscores: ${value ?? ''}`)
  return value
}

export const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error))

const json = (file: string): unknown => JSON.parse(readFileSync(file, 'utf8'))

// `file`, read with `read` (JSON by default) and parsed with `schema`.
export function parseFile<S extends z.ZodType>(schema: S, file: string, read: (file: string) => unknown = json): z.output<S> {
  if (!existsSync(file)) throw new Error(`No file at ${file}`)
  const parsed = schema.safeParse(read(file))
  if (!parsed.success) throw new Error(`${file} is not valid: ${parsed.error.issues.map((i) => `${i.path.join('.') || '(top)'}: ${i.message}`).join('; ')}`)
  return parsed.data
}
