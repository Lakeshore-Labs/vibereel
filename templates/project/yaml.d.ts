// remotion.config.ts imports .yaml files as text; parse them with `yaml` and their schema.
declare module '*.yaml' {
  const text: string
  export default text
}
