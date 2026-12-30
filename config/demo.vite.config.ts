// Đóng gói bản chạy thử thành một file HTML duy nhất: JS, CSS và font nhúng sẵn, mở thẳng bằng trình duyệt.
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'

const inlineAll = (): Plugin => ({
  name: 'inline-all',
  enforce: 'post',
  generateBundle(_options, bundle) {
    const html = Object.values(bundle).find((file) => file.fileName.endsWith('.html'))
    if (!html || html.type !== 'asset') return
    let page = String(html.source)
    for (const file of Object.values(bundle)) {
      if (file.type === 'chunk') {
        const code = file.code.replaceAll('</script', '<\\/script')
        page = page.replace(
          new RegExp(`<script[^>]*src="[^"]*${file.fileName}"[^>]*></script>`),
          () => `<script type="module">${code}</script>`
        )
        delete bundle[file.fileName]
      } else if (file.fileName.endsWith('.css')) {
        page = page.replace(
          new RegExp(`<link[^>]*href="[^"]*${file.fileName}"[^>]*>`),
          () => `<style>${String(file.source)}</style>`
        )
        delete bundle[file.fileName]
      }
    }
    html.source = page
  }
})

export default defineConfig({
  root: resolve(__dirname, '../src/demo'),
  base: './',
  plugins: [react(), inlineAll()],
  build: {
    outDir: resolve(__dirname, '../dist/demo'),
    emptyOutDir: true,
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    cssCodeSplit: false,
    modulePreload: false,
    rollupOptions: { output: { inlineDynamicImports: true } }
  }
})
