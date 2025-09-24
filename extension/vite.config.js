import { defineConfig, loadEnv } from 'vite';
import { viteStaticCopy } from 'vite-plugin-static-copy';
import { resolve } from 'path';
export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '');
    return {
        define: {
            'import.meta.env.VITE_REWRITE_API_URL': JSON.stringify(env.VITE_REWRITE_API_URL || ''),
            'import.meta.env.VITE_FIREBASE_API_KEY': JSON.stringify(env.VITE_FIREBASE_API_KEY || ''),
            'import.meta.env.VITE_FIREBASE_AUTH_DOMAIN': JSON.stringify(env.VITE_FIREBASE_AUTH_DOMAIN || ''),
            'import.meta.env.VITE_FIREBASE_PROJECT_ID': JSON.stringify(env.VITE_FIREBASE_PROJECT_ID || ''),
        },
        build: {
            outDir: 'dist',
            rollupOptions: {
                input: {
                    background: resolve(__dirname, 'src/background.ts'),
                    content: resolve(__dirname, 'src/content.ts'),
                    popup: resolve(__dirname, 'src/popup.ts')
                },
                output: {
                    entryFileNames: '[name].js',
                    chunkFileNames: '[name].js',
                    assetFileNames: '[name][extname]'
                }
            }
        },
        plugins: [
            viteStaticCopy({
                targets: [
                    { src: 'manifest.json', dest: '.' },
                    { src: 'popup.html', dest: '.' },
                    { src: 'assets/**', dest: 'assets' },
                    { src: 'src/styles.css', dest: '.' }
                ]
            })
        ]
    };
});
