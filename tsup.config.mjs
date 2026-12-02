// Builds dist/: one ESM entry and one declaration entry per public subpath of package.json `exports`.
import { readdirSync } from 'node:fs'
import { defineConfig } from 'tsup'

const entry = {
  index: 'src/core.ts', // @lakeshore-labs/vibereel: browser-safe core
  node: 'src/node.ts', // @lakeshore-labs/vibereel/node
  film: 'src/film.ts',
  timeline: 'src/timeline.ts',
  theme: 'src/theme.ts',
  composition: 'src/composition.tsx',
  parts: 'src/parts/index.ts',
  style: 'src/style.ts',
  studio: 'src/studio.tsx', // Studio-only shots, with zod schemas a Player leaves out
  'board-player': 'src/board-player.tsx', // the board's live player page, bundled by the project's Remotion bundler
}
for (const file of readdirSync('src/components/snap-cn')) if (file.endsWith('.tsx')) entry[`components/${file.slice(0, -4)}`] = `src/components/snap-cn/${file}`

// dependencies and peerDependencies stay external by default; relative imports are bundled, which is what makes the
// extensionless `./timeline` style imports resolvable by Node. Node built-ins (always imported as node:*) stay
// external; only the node entry reaches them (tests/boundary.test.mjs checks the core).
export default defineConfig({
  entry, format: 'esm', platform: 'neutral', target: 'es2022', external: [/^node:/],
  dts: { compilerOptions: { types: ['node'] } }, clean: true, splitting: true, sourcemap: false,
})
