// Reading files from disk: every file is parsed with its schema, and a bad one is named with its issues.
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { parse } from 'yaml'
import { z } from 'zod'
import { configSchema, type Config } from '../config'

// A beat, recording or composition name, safe as a directory name.
export const projectId = (value: string | undefined, label = 'beat') => {
  if (!value || !/^[\w-][\w.-]*$/u.test(value)) throw new Error(`Use a ${label} name containing letters, digits, dots, hyphens, or underscores: ${value ?? ''}`)
  return value
}

export const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error))

const json = (file: string): unknown => JSON.parse(readFileSync(file, 'utf8'))

// `file`, read with `read` (JSON by default) and parsed with `schema`.
export function parseFile<S extends z.core.$ZodType>(schema: S, file: string, read: (file: string) => unknown = json): z.output<S> {
  if (!existsSync(file)) throw new Error(`No file at ${file}`)
  const parsed = z.safeParse(schema, read(file))
  if (!parsed.success) throw new Error(`${file} is not valid: ${parsed.error.issues.map((i) => `${i.path.join('.') || '(top)'}: ${i.message}`).join('; ')}`)
  return parsed.data
}

// `$VAR` and `${VAR}` in every string of `value`, from the environment.
const substitute = (value: unknown): unknown => {
  if (typeof value === 'string') return value.replace(/\$(?:\{(\w+)\}|(\w+))/gu, (_, braced?: string, bare?: string) => {
    const name = braced ?? bare ?? ''
    const set = process.env[name]
    if (set === undefined) throw new Error(`video-vibe.config.yaml uses $${name}, which is not set. Add it to .env (see .env.example).`)
    return set
  })
  if (Array.isArray(value)) return value.map(substitute)
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, substitute(v)]))
  return value
}

// The project's video-vibe.config.yaml (in the current directory; an empty file is all defaults), with `$VAR` from the environment.
export const readConfig = (): Config => parseFile(configSchema, path.resolve('video-vibe.config.yaml'), (f) => substitute(parse(readFileSync(f, 'utf8')) ?? {}))
