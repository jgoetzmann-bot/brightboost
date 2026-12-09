import { routeBudgets } from "./src/build/routeBudgets.mjs";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { visualizer } from "rollup-plugin-visualizer";
import viteCompression from "vite-plugin-compression";
import {
  analyticsIngestionOrigin,
  INVALID_ANALYTICS_HOST_WARNING,
} from "./src/lib/analyticsHost";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  base: "/", // Force absolute asset paths for nested routes
  plugins: [
    {
      name: "sanitize-analytics-host",
      config({ root, envDir }, { mode }) {
        const directory = path.resolve(root ?? process.cwd(), envDir ?? ".");
        const raw = loadEnv(
          mode,
          directory,
          "VITE_POSTHOG_HOST",
        ).VITE_POSTHOG_HOST;
        if (!raw) return;
        const origin = analyticsIngestionOrigin(raw);
        if (!origin) console.warn(INVALID_ANALYTICS_HOST_WARNING);
        // Vite applies this define to direct reads and the serialized env object.
        // A harmless invalid marker preserves the one-time visitor warning.
        return {
          define: {
            "import.meta.env.VITE_POSTHOG_HOST": JSON.stringify(
              origin ?? "invalid",
            ),
          },
        };
      },
    },
    react(),
    mode === "production" && routeBudgets(__dirname),
    mode === "development" && componentTagger(),
    visualizer({
      filename: "dist/bundle-report.html",
      open: false,
      gzipSize: true,
      brotliSize: true,
      template: "treemap",
    }),
    viteCompression({
      deleteOriginFile: false,
      algorithm: "brotliCompress",
      filter: /\.(js|css|html|svg)$/i,
      threshold: 10240, // Only compress files larger than 10KB
      verbose: true,
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@shared": path.resolve(__dirname, "./shared"),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    host: "::",
    watch: {
      // #823: guard sandboxes (#815/#822) are built inside the checkout as
      // .bb-guard-sandbox-* so their Vite can reach the real node_modules. A
      // fresh sandbox's copied tsconfig.json otherwise makes this watcher
      // force a full-reload mid-run, dropping the Vitest browser connection —
      // the Storybook project extends this config, so its browser-mode server
      // inherits this ignore. Vite merges the list with its built-in ignores.
      ignored: ["**/.bb-guard-sandbox-*/**"],
    },
    proxy: {
      "/api": {
        target: "http://localhost:3000",
        changeOrigin: true,
        secure: false,
        configure: (proxy, _options) => {
          proxy.on("error", (err, _req, _res) => {
            console.log("proxy error", err);
          });
          proxy.on("proxyReq", (proxyReq, req, _res) => {
            console.log("Sending Request to the Target:", req.method, req.url);
          });
          proxy.on("proxyRes", (proxyRes, req, _res) => {
            console.log(
              "Received Response from the Target:",
              proxyRes.statusCode,
              req.url,
            );
          });
        },
      },
    },
  },
  test: {
    environment: "jsdom",
  },
  build: {
    outDir: "dist",
    manifest: true,
    ssrManifest: true,
    sourcemap: mode === "development",
    target: "es2021",
    cssCodeSplit: true,
    // Reduce chunk size warnings
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      external: [
        "**/__tests__/**",
        "**/test/**",
        "**/stories/**",
        "**/components/ui/**",
      ],
      output: {
        manualChunks: {
          vendor: ["react", "react-dom"],
          router: ["react-router-dom"],
          ui: ["@dnd-kit/core", "@dnd-kit/sortable"],
        },
      },
    },
  },
}));
