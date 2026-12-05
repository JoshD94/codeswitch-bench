const TYPES = ["audio/webm", "audio/mp4", "audio/ogg", "audio/mpeg", "audio/wav", "application/json"];
const PATH = /^human\/(id|ko|zh|es|ja)\/[a-z0-9]+(?:-[a-z0-9]+)*\/\1-(1a|1b|2a|2b|3)-0(0[1-9]|[1-4][0-9]|50)\.(webm|mp4|ogg|mp3|wav|json)$/;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

const b64 = (s) => {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
};

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

async function clientToken(rwToken, options) {
  const storeId = rwToken.split("_")[3];
  if (!storeId) throw new Error("bad BLOB_READ_WRITE_TOKEN");
  const payload = b64(JSON.stringify(options));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(rwToken), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = hex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(payload)));
  return `vercel_blob_client_${storeId}_${b64(`${sig}.${payload}`)}`;
}

export const onRequestPost = async ({ request, env }) => {
  try {
    const body = await request.json();
    if (body.type !== "blob.generate-client-token") return json({ error: "bad event" }, 400);
    const { pathname } = body.payload || {};
    if (!PATH.test(pathname || "")) return json({ error: "bad path" }, 400);
    const token = await clientToken(env.BLOB_READ_WRITE_TOKEN, {
      allowedContentTypes: TYPES,
      maximumSizeInBytes: 20 * 1024 * 1024,
      addRandomSuffix: false,
      allowOverwrite: true,
      pathname,
      validUntil: Date.now() + 60 * 60 * 1000,
    });
    return json({ type: body.type, clientToken: token });
  } catch (e) {
    return json({ error: String((e && e.message) || e) }, 400);
  }
};

export const onRequest = () => json({ error: "POST only" }, 405);
