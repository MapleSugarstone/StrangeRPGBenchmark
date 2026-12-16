// Copies the page and the bundled script into dist/ with relative paths for the collection site.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist);
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
if (!html.includes('src="build/game.js"')) throw new Error("index.html no longer loads build/game.js");
fs.writeFileSync(path.join(dist, "index.html"), html.split('src="build/game.js"').join('src="game.js"'));
fs.copyFileSync(path.join(root, "build", "game.js"), path.join(dist, "game.js"));
console.log("Built dist/index.html and dist/game.js");
