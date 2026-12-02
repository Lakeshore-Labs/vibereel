import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { vibereel } from './cli.mjs'


test('init writes a project whose example needs no app', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'vibereel-init-'))
  try {
    const run = vibereel(['init', 'My Films'], dir)
    assert.equal(run.status, 0, run.stderr)
    const project = path.join(dir, 'My Films')
    for (const file of ['.gitignore', '.env.example', 'AGENTS.md', 'CLAUDE.md', 'components/task-list.tsx', 'components/snap-cn/announce-title.tsx', 'components/snap-cn/wordmark-cut.tsx', 'lib/snap-cn-ui/index.ts', 'videos/example/video.tsx', 'recordings/app.yaml'])
      assert.ok(existsSync(path.join(project, file)), file)
    const pkg = JSON.parse(readFileSync(path.join(project, 'package.json'), 'utf8'))
    assert.equal(pkg.name, 'my-films')
    assert.match(pkg.dependencies['@lakeshore-labs/vibereel'], /\/releases\/download\/v\d+\.\d+\.\d+\/lakeshore-labs-vibereel-\d+\.\d+\.\d+\.tgz$/)
    // The MCP servers come with the plugin, so a project has no .mcp.json to duplicate them.
    assert.ok(!existsSync(path.join(project, '.mcp.json')))
    // The example video records nothing: the config needs no APP_ORIGIN, and the video names no recording.
    assert.doesNotMatch(readFileSync(path.join(project, 'vibereel.config.yaml'), 'utf8'), /^\s*baseUrl:/m)
    assert.doesNotMatch(readFileSync(path.join(project, 'videos/example/video.tsx'), 'utf8'), /<Bleed|recs\./)
    // A second init in the same place writes nothing.
    assert.match(vibereel(['init', 'My Films'], dir).stderr, /already has/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('draft voice off macOS says what to do instead', { skip: process.platform === 'darwin' }, () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'vibereel-draft-'))
  try {
    vibereel(['init', '.'], dir)
    assert.match(vibereel(['voice', '--draft'], dir).stderr, /draft voice needs macOS `say`; set ELEVENLABS_API_KEY/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('init writes the Codex film roles, each with only its own skills on', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'vibereel-roles-'))
  try {
    assert.equal(vibereel(['init', '.'], dir).status, 0)
    const critique = readFileSync(path.join(dir, '.codex/agents/critique.toml'), 'utf8')
    assert.match(critique, /^name = "critique"$/m)
    assert.match(critique, /\$film-critique skill/)
    // Off: the other roles' skills, the orchestrator and the upstream skills critique does not use. On: its own.
    // Each by its project name and its plugin name.
    for (const off of ['film-build', 'make-film', 'remotion-best-practices', 'text-to-speech', 'vibereel:film-build']) assert.match(critique, new RegExp(`name = "${off}"\\nenabled = false`))
    for (const on of ['film-critique', 'snapcn', 'copywriting']) assert.doesNotMatch(critique, new RegExp(`name = "(vibereel:)?${on}"`))
    // --agents writes them again in an existing project, and only there.
    rmSync(path.join(dir, '.codex'), { recursive: true })
    assert.equal(vibereel(['init', '--agents', '.'], dir).status, 0)
    assert.ok(existsSync(path.join(dir, '.codex/agents/finish.toml')))
    assert.match(vibereel(['init', '--agents', 'elsewhere'], dir).stderr, /not a vibereel project/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
