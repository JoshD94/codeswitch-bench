import { handleUpload } from "@vercel/blob/client";

const TYPES = ["audio/webm", "audio/mp4", "audio/ogg", "audio/mpeg", "audio/wav", "application/json"];
const PATH = /^human\/(id|ko|zh|es|ja)\/[a-z0-9]+(?:-[a-z0-9]+)*\/\1-(1a|1b|2a|2b|3)-0(0[1-9]|[1-4][0-9]|50)\.(webm|mp4|ogg|mp3|wav|json)$/;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "POST only" });
    return;
  }
  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const json = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        if (!PATH.test(pathname)) throw new Error("bad path");
        return {
          allowedContentTypes: TYPES,
          maximumSizeInBytes: 20 * 1024 * 1024,
          addRandomSuffix: false,
          allowOverwrite: true,
        };
      },
      onUploadCompleted: async () => {},
    });
    res.status(200).json(json);
  } catch (e) {
    res.status(400).json({ error: String(e.message || e) });
  }
}
