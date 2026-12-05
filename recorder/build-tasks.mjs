import { readFileSync, writeFileSync } from "node:fs";

const langs = ["id", "ko", "zh", "es", "ja"];
const file = JSON.parse(readFileSync("../tasks/subsets/human_subset.json", "utf8"));
const subset = file.items;
const kept = new Set(file.recorded_kept || []);

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const out = {};
langs.forEach((lang, li) => {
  const picked = subset.filter((s) => s.lang === lang).map((s) => s.id);
  const extra = [...kept].filter((id) => id.startsWith(`${lang}-`) && !picked.includes(id));
  const want = new Set([...picked, ...extra]);
  const rows = readFileSync(`../tasks/${lang}.jsonl`, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l))
    .filter((r) => want.has(r.id))
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((r) => ({ id: r.id, text: r.text, keys: r.keys.map((k) => k.text) }));
  if (rows.length !== want.size) throw new Error(`${lang}: ${rows.length} of ${want.size} found`);
  const rand = rng(20261205 + li);
  for (let i = rows.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [rows[i], rows[j]] = [rows[j], rows[i]];
  }
  out[lang] = [...rows.filter((r) => !extra.includes(r.id)), ...rows.filter((r) => extra.includes(r.id))];
});
writeFileSync("public/tasks.json", JSON.stringify(out));
console.log(Object.entries(out).map(([k, v]) => `${k}:${v.length}`).join(" "));
