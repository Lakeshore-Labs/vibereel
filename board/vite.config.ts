// The board's page, built into the package as one HTML file (dist/board/index.html) with its script, styles and
// fonts inlined: the server sends it as is, and a snapshot is the same file with the data added.
import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { viteSingleFile } from "vite-plugin-singlefile"

export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile()],
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "./src"),
    },
  },
  build: {
    outDir: resolve(import.meta.dirname, "../dist/board"),
    emptyOutDir: true,
  },
  server: {
    proxy: { "/api": "http://localhost:4321", "/file": "http://localhost:4321" },
  },
})
