// Same-origin proxy for the VibePilot governor API.
//
// The dashboard is a public static site, so it must never hold the API token.
// This function keeps GOVERNOR_API_TOKEN server-side and forwards the request.
// Called as /api/governor?path=/api/todos -> https://webhooks.vibestribe.rocks/api/todos
// The bearer token comes from GOVERNOR_API_TOKEN (server-side, never shipped to the browser).
export default async function handler(req, res) {
  const base = new URL(
    (process.env.GOVERNOR_API_URL || "https://webhooks.vibestribe.rocks").replace(/\/+$/, "") + "/"
  );
  const token = process.env.GOVERNOR_API_TOKEN || "";

  let rel = req.query.path;
  if (Array.isArray(rel)) rel = rel.join("/");
  rel = rel || "/";
  if (!rel.startsWith("/") || rel.startsWith("//")) {
    res.status(400).json({ error: "bad path" });
    return;
  }

  let target;
  try {
    target = new URL(rel, base);
  } catch {
    res.status(400).json({ error: "bad path" });
    return;
  }
  if (target.origin !== base.origin) {
    res.status(400).json({ error: "bad path" });
    return;
  }

  const headers = { ...req.headers };
  for (const h of ["host", "content-length", "connection", "cookie", "accept-encoding"]) {
    delete headers[h];
  }
  if (token) {
    headers.authorization = `Bearer ${token}`;
  }

  let body;
  if (req.method !== "GET" && req.method !== "HEAD") {
    if (Buffer.isBuffer(req.body) || typeof req.body === "string") {
      body = req.body;
    } else if (req.body !== undefined) {
      body = JSON.stringify(req.body);
    }
  }

  try {
    const upstream = await fetch(target, { method: req.method, headers, body });
    res.status(upstream.status);
    upstream.headers.forEach((value, key) => {
      const k = key.toLowerCase();
      if (["content-encoding", "transfer-encoding", "connection", "content-length"].includes(k)) return;
      res.setHeader(key, value);
    });
    const buf = Buffer.from(await upstream.arrayBuffer());
    res.send(buf);
  } catch {
    res.status(502).json({ error: "governor unreachable" });
  }
}
