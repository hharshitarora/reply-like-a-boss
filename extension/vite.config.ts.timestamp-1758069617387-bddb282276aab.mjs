// vite.config.ts
import { defineConfig, loadEnv } from "file:///Users/harshitarora/Library/CloudStorage/OneDrive-Personal/My%20Stuff/Coding/reply-like-a-boss/extension/node_modules/vite/dist/node/index.js";
import { viteStaticCopy } from "file:///Users/harshitarora/Library/CloudStorage/OneDrive-Personal/My%20Stuff/Coding/reply-like-a-boss/extension/node_modules/vite-plugin-static-copy/dist/index.js";
import { resolve } from "path";
var __vite_injected_original_dirname = "/Users/harshitarora/Library/CloudStorage/OneDrive-Personal/My Stuff/Coding/reply-like-a-boss/extension";
var vite_config_default = defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    define: {
      "import.meta.env.VITE_REWRITE_API_URL": JSON.stringify(env.VITE_REWRITE_API_URL || ""),
      "import.meta.env.VITE_FIREBASE_API_KEY": JSON.stringify(env.VITE_FIREBASE_API_KEY || ""),
      "import.meta.env.VITE_FIREBASE_AUTH_DOMAIN": JSON.stringify(env.VITE_FIREBASE_AUTH_DOMAIN || ""),
      "import.meta.env.VITE_FIREBASE_PROJECT_ID": JSON.stringify(env.VITE_FIREBASE_PROJECT_ID || "")
    },
    build: {
      outDir: "dist",
      rollupOptions: {
        input: {
          background: resolve(__vite_injected_original_dirname, "src/background.ts"),
          content: resolve(__vite_injected_original_dirname, "src/content.ts"),
          popup: resolve(__vite_injected_original_dirname, "src/popup.ts")
        },
        output: {
          entryFileNames: "[name].js",
          chunkFileNames: "[name].js",
          assetFileNames: "[name][extname]"
        }
      }
    },
    plugins: [
      viteStaticCopy({
        targets: [
          { src: "manifest.json", dest: "." },
          { src: "popup.html", dest: "." },
          { src: "assets/**", dest: "assets" },
          { src: "src/styles.css", dest: "." }
        ]
      })
    ]
  };
});
export {
  vite_config_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCIvVXNlcnMvaGFyc2hpdGFyb3JhL0xpYnJhcnkvQ2xvdWRTdG9yYWdlL09uZURyaXZlLVBlcnNvbmFsL015IFN0dWZmL0NvZGluZy9yZXBseS1saWtlLWEtYm9zcy9leHRlbnNpb25cIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfZmlsZW5hbWUgPSBcIi9Vc2Vycy9oYXJzaGl0YXJvcmEvTGlicmFyeS9DbG91ZFN0b3JhZ2UvT25lRHJpdmUtUGVyc29uYWwvTXkgU3R1ZmYvQ29kaW5nL3JlcGx5LWxpa2UtYS1ib3NzL2V4dGVuc2lvbi92aXRlLmNvbmZpZy50c1wiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9pbXBvcnRfbWV0YV91cmwgPSBcImZpbGU6Ly8vVXNlcnMvaGFyc2hpdGFyb3JhL0xpYnJhcnkvQ2xvdWRTdG9yYWdlL09uZURyaXZlLVBlcnNvbmFsL015JTIwU3R1ZmYvQ29kaW5nL3JlcGx5LWxpa2UtYS1ib3NzL2V4dGVuc2lvbi92aXRlLmNvbmZpZy50c1wiO2ltcG9ydCB7IGRlZmluZUNvbmZpZywgbG9hZEVudiB9IGZyb20gJ3ZpdGUnO1xuaW1wb3J0IHsgdml0ZVN0YXRpY0NvcHkgfSBmcm9tICd2aXRlLXBsdWdpbi1zdGF0aWMtY29weSc7XG5pbXBvcnQgeyByZXNvbHZlIH0gZnJvbSAncGF0aCc7XG5cbmV4cG9ydCBkZWZhdWx0IGRlZmluZUNvbmZpZygoeyBtb2RlIH0pID0+IHtcbiAgY29uc3QgZW52ID0gbG9hZEVudihtb2RlLCBwcm9jZXNzLmN3ZCgpLCAnJyk7XG4gIFxuICByZXR1cm4ge1xuICAgIGRlZmluZToge1xuICAgICAgJ2ltcG9ydC5tZXRhLmVudi5WSVRFX1JFV1JJVEVfQVBJX1VSTCc6IEpTT04uc3RyaW5naWZ5KGVudi5WSVRFX1JFV1JJVEVfQVBJX1VSTCB8fCAnJyksXG4gICAgICAnaW1wb3J0Lm1ldGEuZW52LlZJVEVfRklSRUJBU0VfQVBJX0tFWSc6IEpTT04uc3RyaW5naWZ5KGVudi5WSVRFX0ZJUkVCQVNFX0FQSV9LRVkgfHwgJycpLFxuICAgICAgJ2ltcG9ydC5tZXRhLmVudi5WSVRFX0ZJUkVCQVNFX0FVVEhfRE9NQUlOJzogSlNPTi5zdHJpbmdpZnkoZW52LlZJVEVfRklSRUJBU0VfQVVUSF9ET01BSU4gfHwgJycpLFxuICAgICAgJ2ltcG9ydC5tZXRhLmVudi5WSVRFX0ZJUkVCQVNFX1BST0pFQ1RfSUQnOiBKU09OLnN0cmluZ2lmeShlbnYuVklURV9GSVJFQkFTRV9QUk9KRUNUX0lEIHx8ICcnKSxcbiAgICB9LFxuICAgIGJ1aWxkOiB7XG4gICAgICBvdXREaXI6ICdkaXN0JyxcbiAgICAgIHJvbGx1cE9wdGlvbnM6IHtcbiAgICAgICAgaW5wdXQ6IHtcbiAgICAgICAgICBiYWNrZ3JvdW5kOiByZXNvbHZlKF9fZGlybmFtZSwgJ3NyYy9iYWNrZ3JvdW5kLnRzJyksXG4gICAgICAgICAgY29udGVudDogcmVzb2x2ZShfX2Rpcm5hbWUsICdzcmMvY29udGVudC50cycpLFxuICAgICAgICAgIHBvcHVwOiByZXNvbHZlKF9fZGlybmFtZSwgJ3NyYy9wb3B1cC50cycpXG4gICAgICAgIH0sXG4gICAgICAgIG91dHB1dDoge1xuICAgICAgICAgIGVudHJ5RmlsZU5hbWVzOiAnW25hbWVdLmpzJyxcbiAgICAgICAgICBjaHVua0ZpbGVOYW1lczogJ1tuYW1lXS5qcycsXG4gICAgICAgICAgYXNzZXRGaWxlTmFtZXM6ICdbbmFtZV1bZXh0bmFtZV0nXG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9LFxuICAgIHBsdWdpbnM6IFtcbiAgICAgIHZpdGVTdGF0aWNDb3B5KHtcbiAgICAgICAgdGFyZ2V0czogW1xuICAgICAgICAgIHsgc3JjOiAnbWFuaWZlc3QuanNvbicsIGRlc3Q6ICcuJyB9LFxuICAgICAgICAgIHsgc3JjOiAncG9wdXAuaHRtbCcsIGRlc3Q6ICcuJyB9LFxuICAgICAgICAgIHsgc3JjOiAnYXNzZXRzLyoqJywgZGVzdDogJ2Fzc2V0cycgfSxcbiAgICAgICAgICB7IHNyYzogJ3NyYy9zdHlsZXMuY3NzJywgZGVzdDogJy4nIH1cbiAgICAgICAgXVxuICAgICAgfSlcbiAgICBdXG4gIH07XG59KTtcblxuXG4iXSwKICAibWFwcGluZ3MiOiAiO0FBQXNlLFNBQVMsY0FBYyxlQUFlO0FBQzVnQixTQUFTLHNCQUFzQjtBQUMvQixTQUFTLGVBQWU7QUFGeEIsSUFBTSxtQ0FBbUM7QUFJekMsSUFBTyxzQkFBUSxhQUFhLENBQUMsRUFBRSxLQUFLLE1BQU07QUFDeEMsUUFBTSxNQUFNLFFBQVEsTUFBTSxRQUFRLElBQUksR0FBRyxFQUFFO0FBRTNDLFNBQU87QUFBQSxJQUNMLFFBQVE7QUFBQSxNQUNOLHdDQUF3QyxLQUFLLFVBQVUsSUFBSSx3QkFBd0IsRUFBRTtBQUFBLE1BQ3JGLHlDQUF5QyxLQUFLLFVBQVUsSUFBSSx5QkFBeUIsRUFBRTtBQUFBLE1BQ3ZGLDZDQUE2QyxLQUFLLFVBQVUsSUFBSSw2QkFBNkIsRUFBRTtBQUFBLE1BQy9GLDRDQUE0QyxLQUFLLFVBQVUsSUFBSSw0QkFBNEIsRUFBRTtBQUFBLElBQy9GO0FBQUEsSUFDQSxPQUFPO0FBQUEsTUFDTCxRQUFRO0FBQUEsTUFDUixlQUFlO0FBQUEsUUFDYixPQUFPO0FBQUEsVUFDTCxZQUFZLFFBQVEsa0NBQVcsbUJBQW1CO0FBQUEsVUFDbEQsU0FBUyxRQUFRLGtDQUFXLGdCQUFnQjtBQUFBLFVBQzVDLE9BQU8sUUFBUSxrQ0FBVyxjQUFjO0FBQUEsUUFDMUM7QUFBQSxRQUNBLFFBQVE7QUFBQSxVQUNOLGdCQUFnQjtBQUFBLFVBQ2hCLGdCQUFnQjtBQUFBLFVBQ2hCLGdCQUFnQjtBQUFBLFFBQ2xCO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUNBLFNBQVM7QUFBQSxNQUNQLGVBQWU7QUFBQSxRQUNiLFNBQVM7QUFBQSxVQUNQLEVBQUUsS0FBSyxpQkFBaUIsTUFBTSxJQUFJO0FBQUEsVUFDbEMsRUFBRSxLQUFLLGNBQWMsTUFBTSxJQUFJO0FBQUEsVUFDL0IsRUFBRSxLQUFLLGFBQWEsTUFBTSxTQUFTO0FBQUEsVUFDbkMsRUFBRSxLQUFLLGtCQUFrQixNQUFNLElBQUk7QUFBQSxRQUNyQztBQUFBLE1BQ0YsQ0FBQztBQUFBLElBQ0g7QUFBQSxFQUNGO0FBQ0YsQ0FBQzsiLAogICJuYW1lcyI6IFtdCn0K
