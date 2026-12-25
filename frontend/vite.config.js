import fs from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The browser talks only to its own origin; /api is passed on to Spring Boot.
// This keeps the session cookie first-party and makes CORS unnecessary.
const proxy = {
  '/api': {
    target: process.env.API_URL || 'http://localhost:8080',
    rewrite: (url) => url.replace(/^\/api/, ''),
  },
}

// `vite preview`: pages without a prerendered file get the empty shell (app.html), not the home page.
// On a real server the same rule is: try_files $uri $uri/index.html /app.html
const spaShell = {
  name: 'spa-shell',
  configurePreviewServer(server) {
    server.middlewares.use((req, _res, next) => {
      const url = req.url.split('?')[0]
      const file = path.join('dist', decodeURIComponent(url))
      const isPage = req.method === 'GET' && !url.startsWith('/api') && !path.extname(url)
      if (isPage && !fs.existsSync(path.join(file, 'index.html'))) req.url = '/app.html'
      else if (isPage && !url.endsWith('/')) req.url = `${url}/index.html`
      next()
    })
  },
}

export default defineConfig({
  plugins: [react(), spaShell],
  server: { proxy },
  preview: { proxy },
})
