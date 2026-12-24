// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { satteri } from "@astrojs/markdown-satteri";
import { glossaryPlugin } from "./src/lib/rehype-glossary.mjs";

export default defineConfig({
  // The live domain (Vercel). Used for canonical URLs, link previews and the sitemap.
  site: "https://firstprinciples.debangi.com",
  // Astro's default Markdown processor, plus the glossary plugin (marks each term's first use on a page).
  markdown: { processor: satteri({ hastPlugins: [glossaryPlugin] }) },
  // The map is the home page (it used to be /topics/, which replaced the separate problem and read lists); old
  // links land on it.
  redirects: { "/topics": "/", "/problems": "/", "/concepts": "/" },
  integrations: [react(), mdx(), sitemap({ filter: (page) => !page.endsWith("/404/") && !page.includes("/studio/") && !/\/topics\/([^/]+\/)?$/.test(page) && !page.endsWith("/continue/") })],
  // resvg ships a native binary; load it from node_modules instead of bundling it.
  // PGlite (the SQL course's in-browser Postgres) loads its WebAssembly by URL, which Vite's pre-bundling breaks.
  vite: { ssr: { external: ["@resvg/resvg-js"] }, optimizeDeps: { exclude: ["@electric-sql/pglite"] } },
});
