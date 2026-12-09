import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { readdirSync, readFileSync } from 'node:fs'

const page = (name) => fileURLToPath(new URL(name, import.meta.url))

const draftModule = 'virtual:portfolio-review-drafts'
const resolvedDraftModule = '\0' + draftModule

export default defineConfig(({ command, mode, isPreview }) => {
  if (command === 'build' && mode === 'blog-review') {
    throw new Error('Blog review is a guest-local dev server mode.')
  }
  const review = command === 'serve' && mode === 'blog-review' && !isPreview
  return {
    plugins: [
      react(),
      {
        name: 'portfolio-review-drafts',
        configureServer(server) {
          if (review && server.config.server.host !== '127.0.0.1') {
            throw new Error('Blog review requires the 127.0.0.1 bind address.')
          }
        },
        resolveId(id) {
          if (id === draftModule) return resolvedDraftModule
        },
        load(id) {
          if (id !== resolvedDraftModule) return
          if (!review) return 'export default {}'
          const folder = new URL('./drafts/blog/', import.meta.url)
          const entries = readdirSync(folder, { withFileTypes: true })
            .filter((entry) => entry.isFile() && entry.name.endsWith('.md'))
            .map(({ name }) => [
              name,
              readFileSync(new URL(encodeURIComponent(name), folder), 'utf8')
                .replace(/^---\r?\n/, '---\ndraft: true\n'),
            ])
          return 'export default ' + JSON.stringify(Object.fromEntries(entries))
        },
      },
    ],
    server: {
      fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/drafts/**', '**/backend/**'] },
    },
    preview: {
      headers: {
        'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'none'",
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
      },
    },
    build: {
      rollupOptions: {
        input: {
          main: page('./index.html'),
          notFound: page('./404.html'),
          privacy: page('./privacy.html'),
          resume: page('./resume.html'),
        },
      },
      chunkSizeWarningLimit: 1000,
    },
    test: {
      environment: 'node',
      include: ['src/**/*.test.{js,jsx}', 'api/**/*.test.js'],
    },
  }
})
