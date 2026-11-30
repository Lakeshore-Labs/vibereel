// Builds dist/: one ESM entry and one declaration entry per public subpath of package.json `exports`.
import { readdirSync } from 'node:fs'
import { defineConfig } from 'tsup'

const entry = {
  film: 'src/film.ts',
  timeline: 'src/timeline.ts',
  theme: 'src/lib/snap-cn-ui/index.ts',
  composition: 'src/composition.tsx',
  parts: 'src/parts/index.ts',
  style: 'src/style.ts',
}
for (const file of readdirSync('src/components/snap-cn')) if (file.endsWith('.tsx')) entry[`components/${file.slice(0, -4)}`] = `src/components/snap-cn/${file}`

// dependencies and peerDependencies stay external by default; relative imports are bundled, which is what makes the
// extensionless `./timeline` style imports resolvable by Node.
export default defineConfig({ entry, format: 'esm', platform: 'neutral', target: 'es2022', dts: true, clean: true, splitting: true, sourcemap: false })
