import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

function localVercelApiPlugin() {
  return {
    name: "local-vercel-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const urlPath = (req.url || "").split("?")[0];
        const handlers = {
          "/api/send-brochure": "../../api/send-brochure.js",
          "/api/send-contact": "../../api/send-contact.js",
        };
        const target = handlers[urlPath];
        if (!target) return next();

        try {
          // Dynamically reload .env from monorepo root and apps/web on each API call
          const rootEnv = loadEnv("development", path.resolve(__dirname, "../.."), "");
          const webEnv = loadEnv("development", __dirname, "");
          Object.assign(process.env, rootEnv, webEnv);

          let rawBody = "";
          for await (const chunk of req) {
            rawBody += chunk;
          }
          req.body = rawBody ? JSON.parse(rawBody) : {};

          res.status = (code) => {
            res.statusCode = code;
            return res;
          };
          res.json = (payload) => {
            if (!res.headersSent) {
              res.setHeader("Content-Type", "application/json");
            }
            res.end(JSON.stringify(payload));
            return res;
          };

          const resolved = require.resolve(path.resolve(__dirname, target));
          delete require.cache[resolved];
          const handler = require(resolved);
          await handler(req, res);
        } catch (err) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: err.message || "Internal error" }));
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localVercelApiPlugin()],
  resolve: {
    alias: [
      { find: "@/hooks", replacement: path.resolve(__dirname, "hooks") },
      { find: "@/lib", replacement: path.resolve(__dirname, "web/lib") },
      { find: "@/api", replacement: path.resolve(__dirname, "web/api") },
      { find: "@", replacement: path.resolve(__dirname, "web") },
    ],
  },
  build: {
    // Optimize build output
    target: ["es2015", "safari13"],
    minify: "terser",
    terserOptions: {
      compress: {
        drop_console: true, // Remove console.logs in production
        drop_debugger: true,
        pure_funcs: ["console.log", "console.info"],
      },
    },
    rollupOptions: {
      output: {
        // Manual chunk splitting for better caching
        manualChunks: {
          "react-vendor": ["react", "react-dom", "react-router-dom"],
          "animation-vendor": ["framer-motion", "@lottiefiles/dotlottie-react"],
          "ui-vendor": ["lucide-react"],
        },
      },
    },
    // Increase chunk size warning limit
    chunkSizeWarningLimit: 1000,
    // Enable CSS code splitting
    cssCodeSplit: true,
    // Source maps only for errors
    sourcemap: false,
  },
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:3001",
        changeOrigin: true,
      },
    },
  },
  // Optimize dependencies
  optimizeDeps: {
    include: ["react", "react-dom", "react-router-dom", "framer-motion"],
  },
});
