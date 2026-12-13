// Vercel serverless proxy: avoids CORS issues when fetching the upstream API.
const UPSTREAM = process.env.VIDEO_API_URL || "https://movie-api.shacks.tech/adult";

module.exports = async (req, res) => {
  try {
    const qs = new URLSearchParams(req.query || {}).toString();
    const url = qs ? `${UPSTREAM}${UPSTREAM.includes("?") ? "&" : "?"}${qs}` : UPSTREAM;
    const r = await fetch(url, { headers: { accept: "application/json" } });
    const body = await r.text();
    res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");
    res.setHeader("Content-Type", r.headers.get("content-type") || "application/json");
    res.status(r.status).send(body);
  } catch (e) {
    res.status(502).json({ error: "Upstream request failed", detail: String(e) });
  }
};
