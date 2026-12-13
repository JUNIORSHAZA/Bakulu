// Vercel serverless proxy: avoids CORS issues when fetching the upstream API.
// Save this file in your repo as: api/videos.js
const UPSTREAM = process.env.VIDEO_API_URL || "https://movie-api.shacks.tech/adult";

module.exports = async (req, res) => {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8000);
  try {
    const qs = new URLSearchParams(req.query || {}).toString();
    const url = qs ? `${UPSTREAM}${UPSTREAM.includes("?") ? "&" : "?"}${qs}` : UPSTREAM;
    const r = await fetch(url, {
      headers: { accept: "application/json" },
      signal: ctrl.signal,
    });
    const body = await r.text();
    if (r.ok) {
      res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");
    } else {
      res.setHeader("Cache-Control", "no-store");
    }
    res.setHeader("Content-Type", r.headers.get("content-type") || "application/json");
    res.status(r.status).send(body);
  } catch (e) {
    res.setHeader("Cache-Control", "no-store");
    res.status(502).json({ error: "Upstream request failed" });
  } finally {
    clearTimeout(timer);
  }
};
