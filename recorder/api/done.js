import { list } from "@vercel/blob";

export default async function handler(req, res) {
  const lang = String(req.query.lang || "");
  if (!/^(id|ko|zh|es|ja)$/.test(lang)) {
    res.status(400).json({ error: "bad lang" });
    return;
  }
  const speaker = String(req.query.speaker || "");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(speaker)) {
    res.status(400).json({ error: "bad speaker" });
    return;
  }
  try {
    const done = {};
    let cursor;
    do {
      const page = await list({ prefix: `human/${lang}/${speaker}/`, cursor, limit: 1000 });
      for (const b of page.blobs) {
        const m = b.pathname.match(/\/([^/]+)\.(webm|mp4|ogg|mp3|wav)$/);
        if (m) done[m[1]] = b.pathname;
      }
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({ done: Object.keys(done) });
  } catch (e) {
    res.status(500).json({ error: String(e.message || e) });
  }
}
