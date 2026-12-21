import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

const CLEAN_ROUTES: Record<string, string> = {
  '/': 'public/novo/index.html',
  '/index.html': 'public/novo/index.html',
  '/hub-intelligence': 'public/novo/up-intelligence.html',
  '/up-intelligence': 'public/novo/up-intelligence.html',
  '/organize': 'public/novo/organize.html',
  '/scale': 'public/novo/scale.html',
  '/dossies': 'public/novo/dossies.html',
  '/dossie-franqueado': 'public/novo/dossie-franqueado.html',
  '/dossie-franqueador': 'public/novo/dossie-franqueador.html',
  '/market-intelligence': 'public/novo/market-intelligence.html',
}

function marinhoRootHomePlugin(): Plugin {
  return {
    name: 'marinho-root-home',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = (req.url || '/').split('?')[0]
        const targetRel = CLEAN_ROUTES[pathname]
        if (targetRel) {
          const fullPath = path.resolve(process.cwd(), targetRel)
          if (fs.existsSync(fullPath)) {
            res.statusCode = 200
            res.setHeader('Content-Type', 'text/html; charset=utf-8')
            res.end(fs.readFileSync(fullPath, 'utf-8'))
            return
          }
        }
        next()
      })
    },
    closeBundle() {
      const src = path.resolve(process.cwd(), 'public/novo/index.html')
      const dest = path.resolve(process.cwd(), 'dist/index.html')
      if (fs.existsSync(src)) {
        fs.copyFileSync(src, dest)
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), marinhoRootHomePlugin()],
  server: { proxy: { '/api': 'http://localhost:3001' } },
  build: {
    rollupOptions: {
      input: {
        app: path.resolve(__dirname, 'app.html'),
      },
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'stripe': ['@stripe/stripe-js'],
          'pdf': ['pdfjs-dist'],
        },
      },
    },
  },
})
