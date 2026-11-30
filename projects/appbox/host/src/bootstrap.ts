import React from 'react'
import ReactDOM from 'react-dom'

// The built Appbox desktop includes CommonJS grid components that load the host's React singletons.
const modules: Record<string, unknown> = { react: React, 'react-dom': ReactDOM }
Object.assign(globalThis, { require(name: string) {
  if (!Object.hasOwn(modules, name)) throw new Error(`Unknown desktop dependency: ${name}`)
  return modules[name]
} })

await import('./main')
