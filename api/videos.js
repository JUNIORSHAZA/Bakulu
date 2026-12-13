// Vercel serverless proxy for the video API (avoids CORS).
// Save as: api/videos.js
// Usage: /api/videos?path=category/trending&page=1
//        /api/videos?path=search&q=amateur&page=1
//        /api/videos?path=categories
//        /api/videos?path=video/ad-db6a99a202
const BASE = process.env.VIDEO_API_BASE || "https://movie-api.shacks.tech/api/adult";
const ALLOWED = /^(categories|category\/[A-Za-z0-9_-]+|search|video\/[A-Za-z0-9_-]+)$/;

module.exports = async (req, res) => {
  const query = { ...(req.query || {}) };
  const path = String(query.path || "category/trending").replace(/^\/+|\/+$/g, "");
  delete query.path;

  if (!ALLOWED.test(path)) {
    res.status(400).json({ error: "Path not allowed" });
    return;
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const qs = new URLSearchParams(query).toString();
    const url = `${BASE}/${path}${qs ? "?" + qs : ""}`;
    const r = await fetch(url, { headers: { accept: "application/json" }, signal: ctrl.signal });
    const body = await r.text();
    res.setHeader("Cache-Control", r.ok ? "s-maxage=300, stale-while-revalidate=600" : "no-store");
    res.setHeader("Content-Type", r.headers.get("content-type") || "application/json");
    res.status(r.status).send(body);
  } catch (e) {
    res.setHeader("Cache-Control", "no-store");
    res.status(502).json({ error: "Upstream request failed" });
  } finally {
    clearTimeout(timer);
  }
};
