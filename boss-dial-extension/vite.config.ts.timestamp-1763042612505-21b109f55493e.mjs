// vite.config.ts
import { defineConfig, loadEnv } from "file:///Users/harshitarora/Library/CloudStorage/OneDrive-Personal/My%20Stuff/Coding/reply-like-a-boss/boss-dial-extension/node_modules/vite/dist/node/index.js";
import { viteStaticCopy } from "file:///Users/harshitarora/Library/CloudStorage/OneDrive-Personal/My%20Stuff/Coding/reply-like-a-boss/boss-dial-extension/node_modules/vite-plugin-static-copy/dist/index.js";
import { resolve } from "path";
var __vite_injected_original_dirname = "/Users/harshitarora/Library/CloudStorage/OneDrive-Personal/My Stuff/Coding/reply-like-a-boss/boss-dial-extension";
var vite_config_default = defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    define: {
      "import.meta.env.VITE_REWRITE_API_URL": JSON.stringify(env.VITE_REWRITE_API_URL || ""),
      "import.meta.env.VITE_FIREBASE_API_KEY": JSON.stringify(env.VITE_FIREBASE_API_KEY || ""),
      "import.meta.env.VITE_FIREBASE_AUTH_DOMAIN": JSON.stringify(env.VITE_FIREBASE_AUTH_DOMAIN || ""),
      "import.meta.env.VITE_FIREBASE_PROJECT_ID": JSON.stringify(env.VITE_FIREBASE_PROJECT_ID || ""),
      "import.meta.env.VITE_ENABLE_DEMO_MODE": JSON.stringify(env.VITE_ENABLE_DEMO_MODE || "false"),
      "import.meta.env.VITE_ENABLE_DEBUG_LOGS": JSON.stringify(env.VITE_ENABLE_DEBUG_LOGS || "false")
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
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCIvVXNlcnMvaGFyc2hpdGFyb3JhL0xpYnJhcnkvQ2xvdWRTdG9yYWdlL09uZURyaXZlLVBlcnNvbmFsL015IFN0dWZmL0NvZGluZy9yZXBseS1saWtlLWEtYm9zcy9ib3NzLWRpYWwtZXh0ZW5zaW9uXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ZpbGVuYW1lID0gXCIvVXNlcnMvaGFyc2hpdGFyb3JhL0xpYnJhcnkvQ2xvdWRTdG9yYWdlL09uZURyaXZlLVBlcnNvbmFsL015IFN0dWZmL0NvZGluZy9yZXBseS1saWtlLWEtYm9zcy9ib3NzLWRpYWwtZXh0ZW5zaW9uL3ZpdGUuY29uZmlnLnRzXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ltcG9ydF9tZXRhX3VybCA9IFwiZmlsZTovLy9Vc2Vycy9oYXJzaGl0YXJvcmEvTGlicmFyeS9DbG91ZFN0b3JhZ2UvT25lRHJpdmUtUGVyc29uYWwvTXklMjBTdHVmZi9Db2RpbmcvcmVwbHktbGlrZS1hLWJvc3MvYm9zcy1kaWFsLWV4dGVuc2lvbi92aXRlLmNvbmZpZy50c1wiO2ltcG9ydCB7IGRlZmluZUNvbmZpZywgbG9hZEVudiB9IGZyb20gJ3ZpdGUnO1xuaW1wb3J0IHsgdml0ZVN0YXRpY0NvcHkgfSBmcm9tICd2aXRlLXBsdWdpbi1zdGF0aWMtY29weSc7XG5pbXBvcnQgeyByZXNvbHZlIH0gZnJvbSAncGF0aCc7XG5cbmV4cG9ydCBkZWZhdWx0IGRlZmluZUNvbmZpZygoeyBtb2RlIH0pID0+IHtcbiAgY29uc3QgZW52ID0gbG9hZEVudihtb2RlLCBwcm9jZXNzLmN3ZCgpLCAnJyk7XG4gIFxuICByZXR1cm4ge1xuICAgIGRlZmluZToge1xuICAgICAgJ2ltcG9ydC5tZXRhLmVudi5WSVRFX1JFV1JJVEVfQVBJX1VSTCc6IEpTT04uc3RyaW5naWZ5KGVudi5WSVRFX1JFV1JJVEVfQVBJX1VSTCB8fCAnJyksXG4gICAgICAnaW1wb3J0Lm1ldGEuZW52LlZJVEVfRklSRUJBU0VfQVBJX0tFWSc6IEpTT04uc3RyaW5naWZ5KGVudi5WSVRFX0ZJUkVCQVNFX0FQSV9LRVkgfHwgJycpLFxuICAgICAgJ2ltcG9ydC5tZXRhLmVudi5WSVRFX0ZJUkVCQVNFX0FVVEhfRE9NQUlOJzogSlNPTi5zdHJpbmdpZnkoZW52LlZJVEVfRklSRUJBU0VfQVVUSF9ET01BSU4gfHwgJycpLFxuICAgICAgJ2ltcG9ydC5tZXRhLmVudi5WSVRFX0ZJUkVCQVNFX1BST0pFQ1RfSUQnOiBKU09OLnN0cmluZ2lmeShlbnYuVklURV9GSVJFQkFTRV9QUk9KRUNUX0lEIHx8ICcnKSxcbiAgICAgICdpbXBvcnQubWV0YS5lbnYuVklURV9FTkFCTEVfREVNT19NT0RFJzogSlNPTi5zdHJpbmdpZnkoZW52LlZJVEVfRU5BQkxFX0RFTU9fTU9ERSB8fCAnZmFsc2UnKSxcbiAgICAgICdpbXBvcnQubWV0YS5lbnYuVklURV9FTkFCTEVfREVCVUdfTE9HUyc6IEpTT04uc3RyaW5naWZ5KGVudi5WSVRFX0VOQUJMRV9ERUJVR19MT0dTIHx8ICdmYWxzZScpLFxuICAgIH0sXG4gICAgYnVpbGQ6IHtcbiAgICAgIG91dERpcjogJ2Rpc3QnLFxuICAgICAgcm9sbHVwT3B0aW9uczoge1xuICAgICAgICBpbnB1dDoge1xuICAgICAgICAgIGJhY2tncm91bmQ6IHJlc29sdmUoX19kaXJuYW1lLCAnc3JjL2JhY2tncm91bmQudHMnKSxcbiAgICAgICAgICBjb250ZW50OiByZXNvbHZlKF9fZGlybmFtZSwgJ3NyYy9jb250ZW50LnRzJyksXG4gICAgICAgICAgcG9wdXA6IHJlc29sdmUoX19kaXJuYW1lLCAnc3JjL3BvcHVwLnRzJylcbiAgICAgICAgfSxcbiAgICAgICAgb3V0cHV0OiB7XG4gICAgICAgICAgZW50cnlGaWxlTmFtZXM6ICdbbmFtZV0uanMnLFxuICAgICAgICAgIGNodW5rRmlsZU5hbWVzOiAnW25hbWVdLmpzJyxcbiAgICAgICAgICBhc3NldEZpbGVOYW1lczogJ1tuYW1lXVtleHRuYW1lXSdcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0sXG4gICAgcGx1Z2luczogW1xuICAgICAgdml0ZVN0YXRpY0NvcHkoe1xuICAgICAgICB0YXJnZXRzOiBbXG4gICAgICAgICAgeyBzcmM6ICdtYW5pZmVzdC5qc29uJywgZGVzdDogJy4nIH0sXG4gICAgICAgICAgeyBzcmM6ICdwb3B1cC5odG1sJywgZGVzdDogJy4nIH0sXG4gICAgICAgICAgeyBzcmM6ICdhc3NldHMvKionLCBkZXN0OiAnYXNzZXRzJyB9LFxuICAgICAgICAgIHsgc3JjOiAnc3JjL3N0eWxlcy5jc3MnLCBkZXN0OiAnLicgfVxuICAgICAgICBdXG4gICAgICB9KVxuICAgIF1cbiAgfTtcbn0pO1xuXG5cbiJdLAogICJtYXBwaW5ncyI6ICI7QUFBb2dCLFNBQVMsY0FBYyxlQUFlO0FBQzFpQixTQUFTLHNCQUFzQjtBQUMvQixTQUFTLGVBQWU7QUFGeEIsSUFBTSxtQ0FBbUM7QUFJekMsSUFBTyxzQkFBUSxhQUFhLENBQUMsRUFBRSxLQUFLLE1BQU07QUFDeEMsUUFBTSxNQUFNLFFBQVEsTUFBTSxRQUFRLElBQUksR0FBRyxFQUFFO0FBRTNDLFNBQU87QUFBQSxJQUNMLFFBQVE7QUFBQSxNQUNOLHdDQUF3QyxLQUFLLFVBQVUsSUFBSSx3QkFBd0IsRUFBRTtBQUFBLE1BQ3JGLHlDQUF5QyxLQUFLLFVBQVUsSUFBSSx5QkFBeUIsRUFBRTtBQUFBLE1BQ3ZGLDZDQUE2QyxLQUFLLFVBQVUsSUFBSSw2QkFBNkIsRUFBRTtBQUFBLE1BQy9GLDRDQUE0QyxLQUFLLFVBQVUsSUFBSSw0QkFBNEIsRUFBRTtBQUFBLE1BQzdGLHlDQUF5QyxLQUFLLFVBQVUsSUFBSSx5QkFBeUIsT0FBTztBQUFBLE1BQzVGLDBDQUEwQyxLQUFLLFVBQVUsSUFBSSwwQkFBMEIsT0FBTztBQUFBLElBQ2hHO0FBQUEsSUFDQSxPQUFPO0FBQUEsTUFDTCxRQUFRO0FBQUEsTUFDUixlQUFlO0FBQUEsUUFDYixPQUFPO0FBQUEsVUFDTCxZQUFZLFFBQVEsa0NBQVcsbUJBQW1CO0FBQUEsVUFDbEQsU0FBUyxRQUFRLGtDQUFXLGdCQUFnQjtBQUFBLFVBQzVDLE9BQU8sUUFBUSxrQ0FBVyxjQUFjO0FBQUEsUUFDMUM7QUFBQSxRQUNBLFFBQVE7QUFBQSxVQUNOLGdCQUFnQjtBQUFBLFVBQ2hCLGdCQUFnQjtBQUFBLFVBQ2hCLGdCQUFnQjtBQUFBLFFBQ2xCO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUNBLFNBQVM7QUFBQSxNQUNQLGVBQWU7QUFBQSxRQUNiLFNBQVM7QUFBQSxVQUNQLEVBQUUsS0FBSyxpQkFBaUIsTUFBTSxJQUFJO0FBQUEsVUFDbEMsRUFBRSxLQUFLLGNBQWMsTUFBTSxJQUFJO0FBQUEsVUFDL0IsRUFBRSxLQUFLLGFBQWEsTUFBTSxTQUFTO0FBQUEsVUFDbkMsRUFBRSxLQUFLLGtCQUFrQixNQUFNLElBQUk7QUFBQSxRQUNyQztBQUFBLE1BQ0YsQ0FBQztBQUFBLElBQ0g7QUFBQSxFQUNGO0FBQ0YsQ0FBQzsiLAogICJuYW1lcyI6IFtdCn0K
