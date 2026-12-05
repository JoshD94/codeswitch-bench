import { upload } from "@vercel/blob/client";

const AI_AUDIO = "https://codeswitch-bench.vercel.app/audio/tts";
const LANGS = [
  ["id", "Indonesian", "Bahasa Indonesia"],
  ["ko", "Korean", "한국어"],
  ["zh", "Mandarin", "中文"],
  ["es", "Spanish", "Español"],
  ["ja", "Japanese", "日本語"],
];
const CATS = { "1a": "English + one foreign word", "1b": "English + foreign place or name", "2a": "Foreign sentence + one English word", "2b": "Foreign sentence + English name", "3": "Mixed sentence" };
const MIMES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];

const app = document.getElementById("app");
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};

let tasks = null;
let speaker = store.get("speaker", "");
let lang = new URLSearchParams(location.search).get("lang") || store.get("lang", "");
let idx = 0;
let done = new Set();
let stream = null;
let recorder = null;
let chunks = [];
let clip = null;
let state = "idle";
let message = { text: "", kind: "" };
let busy = false;

function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v);
  }
  for (const kid of kids.flat()) if (kid != null) e.append(kid);
  return e;
}

function pickMime() {
  if (typeof MediaRecorder === "undefined") return "";
  return MIMES.find((m) => MediaRecorder.isTypeSupported(m)) || "";
}

function extFor(type) {
  if (type.includes("mp4")) return "mp4";
  if (type.includes("ogg")) return "ogg";
  return "webm";
}

function setMsg(text, kind = "") {
  message = { text, kind };
  const s = document.getElementById("status");
  if (s) { s.textContent = text; s.className = "status " + kind; }
}

function slug(s) {
  return s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "anon";
}

function loadLocalDone() {
  try { return new Set(JSON.parse(store.get(`done:${lang}:${slug(speaker)}`, "[]"))); } catch { return new Set(); }
}
function saveLocalDone() { store.set(`done:${lang}:${slug(speaker)}`, JSON.stringify([...done])); }

async function chooseLang(l) {
  lang = l;
  store.set("lang", l);
  done = loadLocalDone();
  clip = null;
  state = "idle";
  idx = 0;
  setMsg("");
  try {
    const r = await fetch(`/api/done?lang=${l}&speaker=${encodeURIComponent(slug(speaker))}`);
    if (r.ok) for (const id of (await r.json()).done) done.add(id);
    saveLocalDone();
  } catch {}
  const first = tasks[lang].findIndex((t) => !done.has(t.id));
  idx = first === -1 ? 0 : first;
  render();
}

function sentenceNode(t) {
  const p = el("p", { class: "sentence", lang });
  let rest = t.text;
  const keys = [...t.keys].sort((a, b) => t.text.indexOf(a) - t.text.indexOf(b));
  for (const k of keys) {
    const i = rest.indexOf(k);
    if (i === -1) continue;
    p.append(rest.slice(0, i), el("b", {}, k));
    rest = rest.slice(i + k.length);
  }
  p.append(rest);
  return p;
}

function renderName() {
  const input = el("input", { id: "name", placeholder: "Your name", autocomplete: "name", value: speaker });
  const go = () => {
    const v = input.value.trim();
    if (!v) return;
    speaker = v;
    store.set("speaker", v);
    if (lang && tasks[lang]) chooseLang(lang); else render();
  };
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
  app.replaceChildren(
    el("h1", {}, "CodeSwitch Recorder"),
    el("p", { class: "muted" }, "Who is recording? Asked once, saved on this phone."),
    input,
    el("button", { class: "primary", id: "name-go", onclick: go }, "Continue"),
  );
}

function renderLangs() {
  app.replaceChildren(
    el("div", { class: "row" }, el("h1", { class: "grow" }, "Pick a language"), el("button", { class: "small", onclick: () => { speaker = ""; store.set("speaker", ""); render(); } }, speaker)),
    el("p", { class: "muted" }, "20 short sentences each. Read them naturally, English parts too."),
    el("div", { class: "langs" }, LANGS.map(([c, en, nat]) => el("button", { "data-lang": c, onclick: () => chooseLang(c) }, nat, el("small", {}, en)))),
  );
}

function renderRecord() {
  const list = tasks[lang];
  const t = list[idx];
  const cat = t.id.split("-")[1];
  const isDone = done.has(t.id);
  const pct = Math.round((done.size / list.length) * 100);

  const dots = el("div", { class: "dots" }, list.map((x, i) => el("button", {
    class: (done.has(x.id) ? "done " : "") + (i === idx ? "cur" : ""),
    "data-i": i,
    onclick: () => go(i),
  }, String(i + 1))));

  const actions = el("div", { class: "actions" });
  if (state === "idle") {
    actions.append(
      el("button", { class: "rec full", id: "rec", onclick: startRec }, isDone ? "● Re-record" : "● Record"),
      el("button", { onclick: () => go(idx - 1), disabled: idx === 0 ? "" : null }, "← Back"),
      el("button", { onclick: () => go(idx + 1), disabled: idx === list.length - 1 ? "" : null }, "Skip →"),
    );
  } else if (state === "recording") {
    actions.append(el("button", { class: "full", id: "stop", onclick: stopRec }, "■ Stop"));
  } else {
    const audio = el("audio", { controls: "", src: clip.url, id: "playback" });
    actions.append(
      el("div", { class: "full", style: "grid-column:1/-1;min-height:0;font-size:16px" }, audio),
      el("button", { onclick: reRecord, disabled: busy ? "" : null }, "↺ Re-record"),
      el("button", { class: "primary", id: "save", onclick: save, disabled: busy ? "" : null }, busy ? "Saving…" : "Save & next →"),
    );
  }

  app.replaceChildren(
    el("div", { class: "row" },
      el("button", { class: "small", onclick: leave, disabled: state === "recording" || busy ? "" : null }, "← Languages"),
      el("div", { class: "grow muted", style: "text-align:right" }, `${done.size} of ${list.length} done`)),
    el("div", { class: "bar" }, el("i", { style: `width:${pct}%` })),
    el("div", { class: "card" },
      el("div", { class: "cat" }, `${idx + 1} of ${list.length} · ${CATS[cat] || cat}${isDone ? " · ✓ saved" : ""}`),
      sentenceNode(t),
      el("div", { class: "ai" }, el("div", { class: "cat" }, "AI voice"), el("audio", { controls: "", preload: "none", src: `${AI_AUDIO}/${lang}/${t.id}.mp3`, id: "ai-voice" }))),
    actions,
    el("div", { id: "status", class: "status " + message.kind }, message.text),
    dots,
  );
}

function render() {
  if (!tasks) { app.replaceChildren(el("p", { class: "muted" }, "Loading…")); return; }
  if (!speaker) return renderName();
  if (!lang || !tasks[lang]) return renderLangs();
  if (!done) done = new Set();
  renderRecord();
}

function releaseStream() {
  if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
}

function leave() {
  releaseStream();
  lang = "";
  store.set("lang", "");
  clip = null;
  state = "idle";
  render();
}

function go(i) {
  const n = tasks[lang].length;
  if (i < 0 || i >= n || state === "recording" || busy) return;
  clip = null;
  state = "idle";
  idx = i;
  setMsg("");
  render();
}

async function startRec() {
  setMsg("");
  try {
    if (!stream || !stream.active) {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } });
    }
    const mime = pickMime();
    recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
    chunks = [];
    recorder.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    recorder.onstop = () => {
      const type = (recorder.mimeType || mime || "audio/webm").split(";")[0];
      const blob = new Blob(chunks, { type });
      clip = { blob, type, ext: extFor(type), url: URL.createObjectURL(blob) };
      state = "review";
      render();
    };
    recorder.start();
    state = "recording";
    render();
    setMsg("Recording… read the sentence, then tap Stop.", "");
  } catch (e) {
    setMsg("Microphone blocked: " + (e.message || e), "err");
  }
}

function stopRec() {
  if (recorder && recorder.state !== "inactive") recorder.stop();
}

function reRecord() {
  clip = null;
  state = "idle";
  setMsg("");
  render();
}

async function save() {
  const t = tasks[lang][idx];
  busy = true;
  render();
  setMsg("Uploading…");
  try {
    const base = `human/${lang}/${slug(speaker)}/${t.id}`;
    await upload(`${base}.${clip.ext}`, clip.blob, { access: "private", handleUploadUrl: "/api/upload", contentType: clip.type });
    const side = new Blob([JSON.stringify({ id: t.id, lang, speaker, ext: clip.ext, type: clip.type, bytes: clip.blob.size, recorded_at: new Date().toISOString() })], { type: "application/json" });
    await upload(`${base}.json`, side, { access: "private", handleUploadUrl: "/api/upload", contentType: "application/json" });
    done.add(t.id);
    saveLocalDone();
    busy = false;
    clip = null;
    state = "idle";
    const next = tasks[lang].findIndex((x, i) => i > idx && !done.has(x.id));
    const any = next !== -1 ? next : tasks[lang].findIndex((x) => !done.has(x.id));
    if (any === -1) { idx = Math.min(idx + 1, tasks[lang].length - 1); setMsg(`All ${tasks[lang].length} done. Thank you!`, "ok"); }
    else { idx = any; setMsg("Saved ✓", "ok"); }
    render();
  } catch (e) {
    busy = false;
    render();
    setMsg("Upload failed: " + (e.message || e) + ". Tap Save again.", "err");
  }
}

fetch("/tasks.json").then((r) => r.json()).then((j) => {
  tasks = j;
  if (speaker && lang && tasks[lang]) { chooseLang(lang); } else render();
});
render();
