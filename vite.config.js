import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(process.cwd(), 'index.html'),
        about: resolve(process.cwd(), 'about.html'),
        contact: resolve(process.cwd(), 'contact.html'),
        privacy: resolve(process.cwd(), 'privacy-policy.html'),
        terms: resolve(process.cwd(), 'terms.html'),
        faq: resolve(process.cwd(), 'faq.html'),
        guides: resolve(process.cwd(), 'guides.html')
      }
    }
  }
})
