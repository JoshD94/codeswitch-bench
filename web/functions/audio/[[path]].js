export const onRequestGet = async ({ request, env }) => {
  const range = request.headers.get("range");
  const res = await env.ASSETS.fetch(new Request(request.url, { method: "GET" }));
  const m = range && /^bytes=(\d*)-(\d*)$/.exec(range.trim());
  if (!m || res.status !== 200) return res;
  const buf = await res.arrayBuffer();
  const size = buf.byteLength;
  let start = m[1] === "" ? size - Number(m[2]) : Number(m[1]);
  let end = m[1] === "" || m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
  start = Math.max(0, start);
  const headers = new Headers(res.headers);
  headers.set("accept-ranges", "bytes");
  if (start >= size || start > end) {
    headers.set("content-range", `bytes */${size}`);
    return new Response(null, { status: 416, headers });
  }
  headers.set("content-range", `bytes ${start}-${end}/${size}`);
  headers.set("content-length", String(end - start + 1));
  return new Response(buf.slice(start, end + 1), { status: 206, headers });
};
