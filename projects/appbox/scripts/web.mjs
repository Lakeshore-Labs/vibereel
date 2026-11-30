// Build the browser distribution consumed by product/site. React and Remotion must be the player's own instances.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import react from '@vitejs/plugin-react'

const root = fileURLToPath(new URL('../', import.meta.url))
await build({
  root,
  configFile: false,
  publicDir: false,
  plugins: [
    react(),
    { name: 'narration-text', enforce: 'pre', load(id) {
      if (id.endsWith('.txt')) return {code: `export default ${JSON.stringify(readFileSync(id, 'utf8'))}`, moduleType: 'js'}
    } },
  ],
  build: {
    lib: { entry: root + 'player.ts', formats: ['es'], fileName: () => 'appbox-film.mjs' },
    rolldownOptions: { external: /^(react|react-dom|remotion|@remotion\/google-fonts)(\/|$)/ },
  },
})
const { filmAssets } = await import('../dist/appbox-film.mjs')
const { existsSync, writeFileSync } = await import('node:fs')
const assets = filmAssets(file => existsSync(new URL('../public/' + file, import.meta.url)))
writeFileSync(new URL('../dist/assets.json', import.meta.url), JSON.stringify(assets, null, 2) + '\n')
