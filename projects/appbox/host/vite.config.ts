import path from 'node:path'
import { realpathSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const platform = path.dirname(realpathSync(path.join(import.meta.dirname, 'node_modules/@appbox/platform-web')))

export default defineConfig({
  root: import.meta.dirname,
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') }, dedupe: ['react', 'react-dom'] },
  server: { port: 8360, strictPort: true, host: '127.0.0.1', fs: { allow: [path.resolve(import.meta.dirname, '../../..'), platform] }, watch: { usePolling: true, interval: 200 } },
})
