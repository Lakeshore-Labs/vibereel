// Each audience's film: its beats in order, by id; `<id>:<variant>` plays the beat with its line variant
// (beats/<id>/vo.<variant>.txt). Every id must be a beat.
export const versions: Record<string, string[]> = {
  teaser: ['intro', 'change', 'trust', 'yours', 'close:teaser'],
  partners: ['intro', 'os', 'branding', 'themes', 'connect', 'problem', 'ask', 'built', 'workflows', 'people', 'assistants', 'trusted', 'ship', 'install', 'mcp', 'devices', 'social', 'combine', 'infra', 'close'],
  developers: ['intro', 'anatomy', 'ask:standalone', 'built', 'workflows', 'mcp', 'developers', 'install', 'infra', 'close'],
  security: ['intro', 'infra', 'signin', 'people', 'access', 'assistants', 'trusted', 'record', 'mcp', 'close'],
  operations: ['intro', 'os', 'problem', 'ask', 'built', 'workflows', 'people', 'trusted', 'devices', 'combine', 'close'],
  agencies: ['intro', 'branding', 'themes', 'ask:standalone', 'built', 'ship', 'install', 'social', 'close'],
  social: ['intro', 'problem', 'ask', 'built', 'trusted', 'mcp', 'combine', 'close'],
}
