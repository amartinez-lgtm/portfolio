import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'wholesale-dev-routes',
      configureServer(server) {
        // Match the Cloudflare Pages wholesale function on local product links.
        server.middlewares.use((req, _res, next) => {
          if (req.headers.accept?.includes('text/html') && /^\/wholesale(?:[/?]|$)/.test(req.url || '')) {
            req.url = '/wholesale/index.html'
          }
          next()
        })
      },
    },
  ],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      input: {
        main:    resolve(__dirname, 'index.html'),
        token:   resolve(__dirname, 'token/index.html'),
        store:   resolve(__dirname, 'store/index.html'),
        busts:   resolve(__dirname, 'busts/index.html'),
        gallery: resolve(__dirname, 'gallery/index.html'),
        wholesale: resolve(__dirname, 'wholesale/index.html'),
      },
      output: {
        manualChunks: {
          react: ['react', 'react-dom'],
        },
      },
    },
  },
})
