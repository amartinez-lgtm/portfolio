import { defineConfig, type Connect } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

const bustRoutes:Connect.NextHandleFunction=(req,_res,next)=>{
  if(/^\/(create|quote)\/?(?:\?|$)/.test(req.url || '')) req.url='/busts/index.html'
  next()
}

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'pages-dev-routes',
      // Some Pages runtimes skip absolute source rules in _redirects.
      // Preserve paths, queries and legacy fragments on the public hostname.
      transformIndexHtml(_html,ctx) {
        if(!/^\/(busts|gallery)\//.test(ctx.path)) return []
        return [{
          tag:'script', injectTo:'head-prepend',
          children:"if(location.hostname==='portfolio-4n2.pages.dev')location.replace('https://levallc.com'+location.pathname+location.search+location.hash)"
        }]
      },
      configurePreviewServer(server) { server.middlewares.use(bustRoutes) },
      configureServer(server) {
        server.middlewares.use(bustRoutes)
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
