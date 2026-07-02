import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  publicDir: false,
  build: {
    outDir: "dist/assets",
    emptyOutDir: false,
    sourcemap: true,
    lib: {
      entry: resolve(__dirname, "src/content/content-script.ts"),
      name: "VocabLibraryContent",
      formats: ["iife"],
      fileName: () => "content-script.js"
    }
  }
});
