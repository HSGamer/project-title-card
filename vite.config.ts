import { defineConfig } from "vite-plus";

export default defineConfig({
  // Relative asset URLs so the GitHub Pages build works from a sub-path.
  base: "./",
  lint: { options: { typeAware: true, typeCheck: true } },
  test: {
    environment: "node",
  },
  pack: {
    entry: ["src/mod.ts", "src/cli.ts"],
    outDir: "dist-node",
    format: ["esm"],
    platform: "node",
    fixedExtension: false,
  },
});
