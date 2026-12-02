import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'

const cli = path.resolve('scripts/cli.mjs')
const vibereel = (args, cwd) => spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8', env: { PATH: process.env.PATH } })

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
