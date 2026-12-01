// Imports Remotion's bundler resolves: YAML as text (remotion.config.ts; parse it with `yaml` and its schema), and
// files from assets/ as URLs.
declare module '*.yaml' {
  const text: string
  export default text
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
