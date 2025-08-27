import { defineConfig } from 'vite';
import { viteStaticCopy } from 'vite-plugin-static-copy';

export default defineConfig({
  define: {
    'import.meta.env.VITE_REWRITE_API_URL': JSON.stringify(process.env.VITE_REWRITE_API_URL || ''),
    'import.meta.env.VITE_FIREBASE_API_KEY': JSON.stringify(process.env.VITE_FIREBASE_API_KEY || ''),
    'import.meta.env.VITE_FIREBASE_AUTH_DOMAIN': JSON.stringify(process.env.VITE_FIREBASE_AUTH_DOMAIN || ''),
    'import.meta.env.VITE_FIREBASE_PROJECT_ID': JSON.stringify(process.env.VITE_FIREBASE_PROJECT_ID || ''),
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


