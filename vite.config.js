import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const SITE_URL = "https://adriansyahpn.com/";

/**
 * Client routes that exist at build time. Keep in sync with `routes` and the
 * note slugs in src/constants/index.js, and with public/sitemap.xml.
 */
const STATIC_ROUTES = [
  "projects",
  "projects/niskala",
  "projects/ios-loader",
  "projects/mac-loader",
  "journey",
  "notes",
  "notes/gles-ipad-to-windows",
  "notes/hybrid-harbor-cloud-ticketing",
  "notes/windows-system-guardrails",
  "contact",
];

/**
 * GitHub Pages has no rewrite rules, so a client route with no file of its
 * own is answered by 404.html with status 404. Each static route gets
 * `<route>/index.html` (status 200; Pages redirects `/route` to `/route/`)
 * with its own canonical, og:url and twitter:url, which in index.html point
 * at the home page. 404.html stays for unknown paths and boots the app there.
 */
const spaFallback = () => {
  let outDir = "dist";
  return {
    name: "spa-static-routes",
    apply: "build",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const indexPath = resolve(outDir, "index.html");
      const html = readFileSync(indexPath, "utf8");
      const homeUrl = `"${SITE_URL}"`;
      if (!html.includes(homeUrl)) throw new Error(`spa-static-routes: ${homeUrl} not found in index.html`);
      for (const route of STATIC_ROUTES) {
        const dir = resolve(outDir, route);
        mkdirSync(dir, { recursive: true });
        writeFileSync(resolve(dir, "index.html"), html.replaceAll(homeUrl, `"${SITE_URL}${route}/"`));
      }
      copyFileSync(indexPath, resolve(outDir, "404.html"));
    },
  };
};

// The site is served from the root of its custom domain, https://adriansyahpn.com/
// (public/CNAME), with clean URLs (BrowserRouter). Every built asset path starts
// at "/", so it resolves the same on /, /projects and /projects/niskala.
export default defineConfig({
  base: "/",
  plugins: [react(), tailwindcss(), spaFallback()],
  build: {
    outDir: "dist",
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        // Split heavy vendors into long-term cacheable chunks.
        manualChunks(id) {
          // Keep Vite's tiny dynamic-import helper in an always-loaded chunk;
          // left alone, Rollup can place it in the Three.js chunk and force
          // every page (even ones without 3D) to download Three.js up front.
          if (id.includes("vite/preload-helper") || id.includes("commonjsHelpers")) return "react";
          if (!id.includes("node_modules")) return undefined;
          if (
            id.includes("three") ||
            id.includes("@react-three") ||
            id.includes("postprocessing")
          ) {
            return "three";
          }
          if (id.includes("gsap")) return "gsap";
          // Vendor code changes only with a dependency update, so these chunks
          // stay cached across content releases of the site.
          if (/[\\/]node_modules[\\/](react-router|react-router-dom|cookie|set-cookie-parser)[\\/]/.test(id)) return "router";
          if (/[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return "react";
          return undefined;
        },
      },
    },
  },
});
