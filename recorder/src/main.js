import { upload } from "@vercel/blob/client";

const AI_AUDIO = "https://codeswitch-bench.pages.dev/audio/tts";
const LANGS = [
  ["id", "Indonesian", "Bahasa Indonesia"],
  ["ko", "Korean", "한국어"],
  ["zh", "Mandarin", "中文"],
  ["es", "Spanish", "Español"],
  ["ja", "Japanese", "日本語"],
];
const CATS = { "1a": "English + one foreign word", "1b": "English + foreign place or name", "2a": "Foreign sentence + one English word", "2b": "Foreign sentence + English name", "3": "Mixed sentence" };
const UA = navigator.userAgent;
const APPLE_WEBKIT = /iPad|iPhone|iPod/.test(UA) || (/Safari\//.test(UA) && !/Chrome|Chromium|Edg|OPR|Android|Firefox/.test(UA)) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);
const IN_APP = /FBAN|FBAV|FB_IAB|Instagram|Line\/|Snapchat|TikTok|musical_ly|LinkedInApp|Twitter|GSA\/|Messenger|WhatsApp|KAKAOTALK|NAVER|WeChat|MicroMessenger/i.test(UA);
const MIMES = APPLE_WEBKIT
  ? ["audio/mp4;codecs=mp4a.40.2", "audio/mp4", "audio/webm;codecs=opus", "audio/webm"]
  : ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"];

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
let blocked = false;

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

function normType(type) {
  const t = (type || "").toLowerCase();
  if (/mp4|m4a|aac|quicktime/.test(t)) return "audio/mp4";
  if (t.includes("ogg")) return "audio/ogg";
  if (t.includes("webm")) return "audio/webm";
  return APPLE_WEBKIT ? "audio/mp4" : "audio/webm";
}

function extFor(type) {
  if (type.includes("mp4")) return "mp4";
  if (type.includes("ogg")) return "ogg";
  return "webm";
}

function canRecord() {
  return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof MediaRecorder !== "undefined");
}

function streamLive() {
  return !!stream && stream.getAudioTracks().some((t) => t.readyState === "live" && !t.muted);
}

async function inspect(blob) {
  try {
    const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const buf = await new Ctx(1, 44100, 44100).decodeAudioData(await blob.arrayBuffer());
    let peak = 0;
    for (let c = 0; c < buf.numberOfChannels; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < d.length; i += 4) { const v = Math.abs(d[i]); if (v > peak) peak = v; }
    }
    return { duration: buf.duration, peak };
  } catch {
    return null;
  }
}

function pauseAi() {
  document.querySelectorAll("audio").forEach((a) => { try { a.pause(); } catch {} });
}

async function copyLink(btn) {
  const url = location.href;
  let ok = false;
  try { await navigator.clipboard.writeText(url); ok = true; } catch {}
  if (!ok) {
    const i = el("input", { value: url, readonly: "" });
    document.body.append(i);
    i.select();
    try { ok = document.execCommand("copy"); } catch {}
    i.remove();
  }
  btn.textContent = ok ? "Link copied ✓" : url;
}

function openElsewhere() {
  const b = el("button", { class: "primary", onclick: (e) => copyLink(e.currentTarget) }, "Copy link");
  return el("div", { class: "card warn", id: "open-elsewhere" },
    el("b", {}, "Open this page in Safari or Chrome to record"),
    el("p", { class: "muted", style: "margin:0" }, IN_APP ? "This app's built-in browser can't use the microphone. Tap ⋯ or the share icon and choose Open in Safari/Chrome, or copy the link and paste it there." : "This browser can't use the microphone here. Copy the link and open it in Safari (iPhone) or Chrome (Android)."),
    b);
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
  if (blocked || !canRecord()) actions.append(el("div", { style: "grid-column:1/-1" }, openElsewhere()));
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
      el("div", { class: "full", style: "grid-column:1/-1;min-height:0;font-size:16px" }, audio, clip.duration ? el("div", { class: "muted", id: "clip-len" }, `${clip.duration.toFixed(1)} s recorded`) : null),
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

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "hidden") return;
  if (recorder && recorder.state !== "inactive") { recorder.stop(); return; }
  releaseStream();
});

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
  pauseAi();
  if (!canRecord()) { blocked = true; render(); setMsg("This browser can't record audio.", "err"); return; }
  try {
    try { if (navigator.audioSession) navigator.audioSession.type = "play-and-record"; } catch {}
    if (!streamLive()) {
      releaseStream();
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } });
    }
    const mime = pickMime();
    let rec;
    try { rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream); }
    catch { rec = new MediaRecorder(stream); }
    recorder = rec;
    chunks = [];
    const started = Date.now();
    rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onstop = async () => {
      const raw = (chunks[0] && chunks[0].type) || rec.mimeType || mime;
      const type = normType(raw);
      const blob = new Blob(chunks, { type });
      const took = (Date.now() - started) / 1000;
      chunks = [];
      if (document.visibilityState === "hidden") releaseStream();
      const info = blob.size >= 1000 ? await inspect(blob) : null;
      const short = info ? info.duration < Math.max(1, took * 0.5) : blob.size < 3000 * took;
      const silent = info ? info.peak < 0.003 : false;
      if (blob.size >= 1000 && took >= 1 && (short || silent)) {
        clip = null;
        state = "idle";
        releaseStream();
        render();
        setMsg(silent ? "Recording failed: the mic gave silence. Tap Record and try again. If it keeps happening, close other apps using the mic and reload." : `Recording failed: only ${info ? info.duration.toFixed(1) + " s" : "part"} of ${took.toFixed(1)} s was saved. Tap Record and try again.`, "err");
        return;
      }
      if (blob.size < 1000) {
        clip = null;
        state = "idle";
        render();
        setMsg(Date.now() - started < 800 ? "Too short. Tap Record, read the sentence, then tap Stop." : "Nothing was recorded. Tap Record and try again. If it keeps happening, reload the page.", "err");
        return;
      }
      clip = { blob, type, ext: extFor(type), url: URL.createObjectURL(blob), duration: info ? info.duration : null };
      state = "review";
      message = { text: document.visibilityState === "hidden" ? "Recording stopped when you left the page. Listen back, then save or re-record." : "Listen back, then save or re-record.", kind: "" };
      render();
      const pb = document.getElementById("playback");
      if (pb) { try { pb.load(); } catch {} }
    };
    rec.onerror = () => { setMsg("Recording error. Tap Record again.", "err"); };
    if (APPLE_WEBKIT) rec.start(); else rec.start(1000);
    blocked = false;
    state = "recording";
    render();
    setMsg("Recording… read the sentence, then tap Stop.", "");
  } catch (e) {
    releaseStream();
    state = "idle";
    const name = e && e.name;
    if (IN_APP || name === "NotFoundError" || name === "TypeError") blocked = true;
    render();
    if (name === "NotAllowedError" || name === "SecurityError") setMsg(IN_APP ? "Microphone blocked in this app's browser." : APPLE_WEBKIT ? "Microphone blocked. Safari: tap aA in the address bar → Website Settings → Microphone → Allow. Chrome/Brave: open the iPhone Settings app → Chrome (or Brave) → turn Microphone on. Then reload and tap Record. Safari works best." : "Microphone blocked. Tap the lock icon in the address bar → Permissions → Microphone → Allow, then tap Record.", "err");
    else if (name === "NotFoundError") setMsg("No microphone found.", "err");
    else if (name === "NotReadableError") setMsg("The microphone is busy in another app (call, voice memo). Close it, then tap Record.", "err");
    else setMsg("Could not start recording: " + (e.message || e), "err");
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
    const side = new Blob([JSON.stringify({ id: t.id, lang, speaker, ext: clip.ext, type: clip.type, bytes: clip.blob.size, duration: clip.duration, recorded_at: new Date().toISOString() })], { type: "application/json" });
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
  const only = (new URLSearchParams(location.search).get("ids") || "").split(",").filter(Boolean);
  tasks = only.length ? Object.fromEntries(Object.entries(j).map(([k, v]) => [k, v.filter((t) => only.includes(t.id))])) : j;
  if (speaker && lang && tasks[lang]) { chooseLang(lang); } else render();
});
render();
