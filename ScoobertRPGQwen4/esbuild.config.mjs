import { build } from "esbuild";

const watch = process.argv.includes("--watch");

/** @type {import("esbuild").BuildOptions} */
const opts = {
  entryPoints: ["src/game.ts"],
  bundle: true,
  format: "iife",
  outfile: "build/game.js",
  sourcemap: false,
  target: "es2020",
};

if (watch) {
  const ctx = await import("esbuild");
  const c = await ctx.context(opts);
  console.log("watching...");
  await new Promise(() => {});
} else {
  await build(opts);
  console.log("built build/game.js");
}