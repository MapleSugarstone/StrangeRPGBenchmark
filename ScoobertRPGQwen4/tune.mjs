// One-off balance tuner: scales boss hp/atk in data.ts to hit a target win rate.
// Usage: node tune.mjs <hpMult> <atkMult>
// Then run `npm run test:balance` and check the win rates.
import { readFileSync, writeFileSync } from "node:fs";

const hpMult = parseFloat(process.argv[2] ?? "1");
const atkMult = parseFloat(process.argv[3] ?? "1");
const path = "src/battle/data.ts";
let src = readFileSync(path, "utf8");

const bossIds = ["taxman","static_sermon","somnus","first_voice","unwritten_king","hollow_sun","redactor","half_written","blank_page"];

for (const id of bossIds) {
  // Find the enemy block: `id: { ... },` up to the matching close before the next entry.
  const re = new RegExp(`(${id}:\\s*\\{[\\s\\S]*?stats:\\s*\\{[^}]*?hp:\\s*)(\\d+)([^}]*?atk:\\s*)(\\d+)`, "m");
  const m = src.match(re);
  if (!m) { console.log("no match for", id); continue; }
  const newHp = Math.round(parseInt(m[2]) * hpMult);
  const newAtk = Math.round(parseInt(m[4]) * atkMult);
  src = src.replace(re, `$1${newHp}$3${newAtk}`);
  console.log(`${id}: hp ${m[2]} -> ${newHp}, atk ${m[4]} -> ${newAtk}`);
}
writeFileSync(path, src);
console.log("written");