// Imports Remotion's bundler resolves: YAML as data (remotion.config.ts; parse each value with its schema), and files
// from assets/ as URLs.
declare module '*.yaml' {
  const data: Record<string, unknown>
  export default data
}
declare module '*.png' {
  const src: string
  export default src
}
declare module '*.svg' {
  const src: string
  export default src
}
declare module '*.mp3' {
  const src: string
  export default src
}
