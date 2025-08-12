import { webcrypto as nodeCrypto } from 'node:crypto';
import { defineConfig } from 'vite';
import { viteStaticCopy } from 'vite-plugin-static-copy';

// Polyfill Web Crypto for older Node versions used by Vite during build
if (!(globalThis as any).crypto) {
  (globalThis as any).crypto = nodeCrypto as unknown as Crypto;
}

export default defineConfig({
  define: {
    'import.meta.env.VITE_REWRITE_API_URL': JSON.stringify(process.env.VITE_REWRITE_API_URL || ''),
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        content: 'src/content.ts',
        background: 'src/background.ts',
        styles: 'src/styles.css'
      },
      output: {
        entryFileNames: (chunk) => {
          return `[name].js`;
        },
        assetFileNames: (asset) => {
          if (asset.name?.endsWith('.css')) return 'styles.css';
          return `[name][extname]`;
        }
      }
    }
  },
  plugins: [
    viteStaticCopy({
      targets: [
        { src: 'manifest.json', dest: '.' },
        { src: 'assets/**', dest: 'assets' }
      ]
    })
  ]
});


