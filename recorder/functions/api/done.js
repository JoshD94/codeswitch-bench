const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

export const onRequestGet = async ({ request, env }) => {
  const q = new URL(request.url).searchParams;
  const lang = q.get("lang") || "";
  if (!/^(id|ko|zh|es|ja)$/.test(lang)) return json({ error: "bad lang" }, 400);
  const speaker = q.get("speaker") || "";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(speaker)) return json({ error: "bad speaker" }, 400);
  try {
    const done = {};
    let cursor;
    do {
      const params = new URLSearchParams({ prefix: `human/${lang}/${speaker}/`, limit: "1000" });
      if (cursor) params.set("cursor", cursor);
      const r = await fetch(`https://vercel.com/api/blob?${params}`, {
        headers: { authorization: `Bearer ${env.BLOB_READ_WRITE_TOKEN}`, "x-api-version": "13" },
      });
      if (!r.ok) throw new Error(`blob list ${r.status}`);
      const page = await r.json();
      for (const b of page.blobs) {
        const m = b.pathname.match(/\/([^/]+)\.(webm|mp4|ogg|mp3|wav)$/);
        if (m) done[m[1]] = b.pathname;
      }
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return json({ done: Object.keys(done) });
  } catch (e) {
    return json({ error: String((e && e.message) || e) }, 500);
  }
};
