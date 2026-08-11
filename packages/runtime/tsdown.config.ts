import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.ts", "src/recipe.ts"],
  format: ["esm"],
  dts: true,
  sourcemap: true,
  target: "es2022",
});
