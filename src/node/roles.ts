// The film pipeline's roles (docs/pipeline.md): each is a fresh agent that loads its own skill, `film-<role>`, and the
// upstream skills it works with. The plugin's agents/<role>.md (Claude Code) preload `skills`; the Codex roles
// `vibereel init` writes to .codex/agents/<role>.toml turn off every other skill vibereel installs. `reads` are skills
// the role opens by path at the step that needs them: Codex keeps them on, Claude Code does not preload them.
import { readdirSync, readFileSync } from 'node:fs'

export type Role = {
  name: string
  description: string
  skills: string[]
  reads: string[]
  effort: 'medium' | 'high'
  // Claude Code's model for the role (agents/<role>.md): opus where judgement is the work, sonnet where it is code.
  model: 'opus' | 'sonnet'
  // Claude Code's turn cap for one run of the role: it stops without a report when it hits it, and make-film stops too.
  // None for footage and build: their work (takes, a whole film) has no fair bound, and the critique loop's 3 rounds and
  // the spend gate still hold.
  maxTurns?: number
}

export const roles: Role[] = [
  {
    name: 'research', maxTurns: 40, model: 'sonnet', effort: 'medium', skills: ['film-research'], reads: [],
    description: 'The research stage of a vibereel film: reads the product and writes brief.md and facts.md. Start it only from the make-film skill.',
  },
  {
    name: 'script', maxTurns: 30, model: 'opus', effort: 'high', skills: ['film-script', 'copywriting', 'ad-creative'], reads: [],
    description: 'The script stage of a vibereel film: writes script.md and narration.yaml from the brief and facts. Start it only from the make-film skill.',
  },
  {
    name: 'direct', maxTurns: 40, model: 'opus', effort: 'high', skills: ['film-direct', 'snapcn', 'remotion-product-demo'],
    reads: ['remotion-launch-video', 'remotion-explainer-video', 'remotion-motion-graphics', 'remotion-kinetic-typography', 'remotion-logo-animation'],
    description: 'The direct stage of a vibereel film: writes storyboard.md (a snapcn component or product shot per beat) from the brief and script. Start it only from the make-film skill.',
  },
  {
    name: 'footage', model: 'sonnet', effort: 'medium', skills: ['film-footage'], reads: [],
    description: 'The footage stage of a vibereel film: records the product or films its components with Live, and writes footage.md. Start it only from the make-film skill.',
  },
  {
    name: 'build', model: 'sonnet', effort: 'medium', skills: ['film-build', 'remotion-best-practices', 'snapcn'],
    reads: ['remotion-markup', 'remotion-interactivity', 'remotion-captions', 'remotion-docs', 'remotion-multimedia'],
    description: 'The build stage of a vibereel film: style frames, then the video from the storyboard, script and footage, with draft voice and review sheets; fixes what critique lists. Start it only from the make-film skill.',
  },
  {
    name: 'critique', maxTurns: 30, model: 'opus', effort: 'high', skills: ['film-critique', 'snapcn', 'copywriting'], reads: [],
    description: 'The critique stage of a vibereel film: judges the review sheets against the storyboard, brief and facts, never the code, and writes critique.md. Start it only from the make-film skill.',
  },
  {
    name: 'finish', maxTurns: 40, model: 'sonnet', effort: 'medium', skills: ['film-finish', 'text-to-speech', 'music'], reads: ['sound-effects', 'setup-api-key'],
    description: 'The finish stage of a vibereel film: paid voice, music, the mastered render. Spends only after the user said yes in finish.md. Start it only from the make-film skill.',
  },
]

const packageFile = (file: string) => new URL(`../${file}`, import.meta.url)

// Every skill a vibereel project installs: the upstream ones package.json pins, and the package's own skills/.
function projectSkills(): string[] {
  const pkg = JSON.parse(readFileSync(packageFile('package.json'), 'utf8')) as { skills: { skills: string[] }[] }
  const own = readdirSync(packageFile('skills/'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)
  return [...new Set([...pkg.skills.flatMap((s) => s.skills), ...own])].sort()
}

const toml = (value: string) => JSON.stringify(value)

// A Codex role file: the role's skill does the work, and every other vibereel skill is off for it.
export function codexRole(role: Role, all = projectSkills()): string {
  const on = new Set([...role.skills, ...role.reads])
  const instructions = `You are the ${role.name} role of a vibereel film. Use the $film-${role.name} skill (.agents/skills/film-${role.name}/SKILL.md): read it first and follow it. Read only the input paths in your task, the files they name and your skills; anything else you need is a question in your file. Never ask the user anything: write questions into your file with status: draft. End with the path of the file you wrote and a one-line status.`
  return [
    `# Written by vibereel init --agents: the ${role.name} role of the film pipeline. make-film starts it with spawn_agent.`,
    `name = ${toml(role.name)}`,
    `description = ${toml(role.description)}`,
    `developer_instructions = ${toml(instructions)}`,
    `model_reasoning_effort = ${toml(role.effort)}`,
    // Codex names a skill that comes from the vibereel plugin `vibereel:<name>`, and one from the project `<name>`.
    ...all.filter((s) => !on.has(s)).flatMap((s) => [s, `vibereel:${s}`]).flatMap((s) => ['', '[[skills.config]]', `name = ${toml(s)}`, 'enabled = false']),
    '',
  ].join('\n')
}
