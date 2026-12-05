import { readFileSync, writeFileSync } from "node:fs";

const langs = ["id", "ko", "zh", "es", "ja"];
const out = {};
for (const lang of langs) {
  const rows = readFileSync(`../tasks/${lang}.jsonl`, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l));
  out[lang] = rows
    .filter((r) => Number(r.id.split("-").pop()) <= 10)
    .map((r) => ({ id: r.id, text: r.text, keys: r.keys.map((k) => k.text) }));
}
writeFileSync("public/tasks.json", JSON.stringify(out));
console.log(Object.entries(out).map(([k, v]) => `${k}:${v.length}`).join(" "));
