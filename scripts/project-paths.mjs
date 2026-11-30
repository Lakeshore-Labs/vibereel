import path from 'node:path'

export function projectId(value, label = 'beat') {
  if (!value || !/^[\w-][\w.-]*$/u.test(value)) throw new Error(`Use a ${label} name containing letters, digits, dots, hyphens, or underscores: ${value ?? ''}`)
  return value
}

export function publicBeat(project, beat) {
  return path.resolve(project, 'public', projectId(beat))
}
