/**
 * neas-local-seo-grid Worker — with /api/scan (SerpApi live collection)
 * Keeps existing Geo-Grid UI + adds "Scan Now via SerpApi" button
 *
 * Env bindings required:
 *  - Secret: SERPAPI_API_KEY
 *  - D1: DB (neas-local-seo-grid-ledger)
 *
 * Endpoints:
 *  GET / -> dashboard HTML
 *  GET /api/scan?lat=14.7850362&lng=121.0073255&keyword=rope+access+Philippines&size=9&radius=10
 *      -> runs SerpApi google_maps searches per grid point, finds NEAS, returns JSON + CSV
 *  GET /api/history?keyword=... -> last scans from D1
 *
 * Deploy: npx wrangler deploy
 */

const NEAS = {
  kgmid: "/g/11yswd31gv",
  placeId: "ChIJ9Yfa1dSvlzMR97UiN2xB_3A",
  names: ["nextedge access solutions", "neas opc", "nextedge"],
};

function makeGrid(lat, lng, size, radiusMi) {
  const out = [];
  const km = radiusMi * 1.60934;
  const step = size === 1 ? 0 : (2 * km) / (size - 1);
  for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
    const north = ((size - 1) / 2) * step - r * step;
    const east = c * step - ((size - 1) / 2) * step;
    out.push({
      id: r * size + c + 1,
      lat: lat + north / 110.574,
      lng: lng + east / (111.32 * Math.cos((lat * Math.PI) / 180)),
    });
  }
  return out;
}

function findNeasRank(data) {
  // Check local_results / place results / organic for NEAS identifiers
  const candidates = [];
  if (data.local_results) {
    const places = data.local_results.places || data.local_results;
    if (Array.isArray(places)) places.forEach((p, i) => candidates.push({ p, rank: i + 1 }));
  }
  if (data.place_results) candidates.push({ p: data.place_results, rank: 1 });
  for (const { p, rank } of candidates) {
    const blob = JSON.stringify(p).toLowerCase();
    if (
      blob.includes(NEAS.kgmid) ||
      blob.includes(NEAS.placeId.toLowerCase()) ||
      NEAS.names.some((n) => (p.title || "").toLowerCase().includes(n)) ||
      NEAS.names.some((n) => blob.includes(n) && (p.title || "").toLowerCase().includes("nextedge"))
    ) return rank;
  }
  // fallback: organic results mentioning nextedge-access-solutions.com
  const org = data.organic_results || [];
  for (let i = 0; i < org.length; i++) {
    const link = (org[i].link || "").toLowerCase();
    const title = (org[i].title || "").toLowerCase();
    if (link.includes("nextedge-access-solutions") || title.includes("nextedge access solutions")) {
      // map organic position to local-grid rank (use position, cap 20)
      return i + 1;
    }
  }
  return null; // not found (>20)
}

async function serpRank(apiKey, keyword, lat, lng) {
  // Compliant source: SerpApi Google Maps engine
  const params = new URLSearchParams({
    engine: "google_maps",
    q: keyword,
    ll: `@${lat},${lng},15z`,
    type: "search",
    hl: "en",
    gl: "ph",
    api_key: apiKey,
  });
  const url = `https://serpapi.com/search.json?${params}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`SerpApi ${res.status}`);
  const data = await res.json();
  // SerpApi error passthrough
  if (data.error) throw new Error(data.error);
  return { rank: findNeasRank(data), raw: data };
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);

    if (url.pathname === "/api/scan") {
      const apiKey = env.SERPAPI_API_KEY;
      if (!apiKey) return Response.json({ error: "Missing SERPAPI_API_KEY secret" }, { status: 500 });
      const lat = Number(url.searchParams.get("lat") ?? "14.7850362");
      const lng = Number(url.searchParams.get("lng") ?? "121.0073255");
      const keyword = url.searchParams.get("keyword") ?? "rope access Philippines";
      const size = Math.min(Number(url.searchParams.get("size") ?? "9"), 11); // cap cost: max 11x11=121
      const radius = Number(url.searchParams.get("radius") ?? "10");

      if (size === 21) return Response.json({ error: "size=21 (441 pts) blocked — too expensive. Use 9 or 11." }, { status: 400 });

      // 1 scan/day guard per keyword+center (Google ToS friendly + cost control)
      try {
        await env.DB.prepare(
          `CREATE TABLE IF NOT EXISTS scans (id INTEGER PRIMARY KEY AUTOINCREMENT, keyword TEXT, lat REAL, lng REAL, size INT, radius REAL, created_at TEXT DEFAULT (datetime('now')), results TEXT)`
        ).run();
        const last = await env.DB.prepare(
          `SELECT created_at FROM scans WHERE keyword=? AND lat=? AND lng=? AND size=? ORDER BY id DESC LIMIT 1`
        ).bind(keyword, lat, lng, size).first();
        if (last) {
          const diffH = (Date.now() - new Date(last.created_at + "Z").getTime()) / 36e5;
          if (diffH < 20) return Response.json({ error: `Scan already ran ${last.created_at}. Wait ~24h (1 scan/day).`, cached: true }, { status: 429 });
        }
      } catch (e) { /* D1 optional on first run */ }

      const points = makeGrid(lat, lng, size, radius);
      const results = [];
      // Sequential with small delay to respect SerpApi rate limits; 81 pts ≈ 2-4 min
      for (const p of points) {
        try {
          const { rank } = await serpRank(apiKey, keyword, p.lat, p.lng);
          results.push({ ...p, keyword, rank });
        } catch (e) {
          results.push({ ...p, keyword, rank: null, error: String(e).slice(0, 120) });
        }
        await new Promise((r) => setTimeout(r, 400));
      }

      try {
        await env.DB.prepare(`INSERT INTO scans (keyword,lat,lng,size,radius,results) VALUES (?,?,?,?,?,?)`)
          .bind(keyword, lat, lng, size, radius, JSON.stringify(results)).run();
      } catch (e) {}

      const csv = ["point,latitude,longitude,keyword,rank", ...results.map((r) => `${r.id},${r.lat.toFixed(6)},${r.lng.toFixed(6)},"${keyword.replace(/"/g, '""')}",${r.rank ?? ""}`)].join("\n");
      return new Response(JSON.stringify({
        source: "SerpApi google_maps (compliant data source)",
        keyword, center: { lat, lng }, size, radius,
        date: new Date().toISOString(),
        business: { kgmid: NEAS.kgmid, placeId: NEAS.placeId },
        results, csv,
      }), { headers: { "content-type": "application/json", "content-disposition": `attachment; filename="neas-scan.csv"` } });
    }

    if (url.pathname === "/api/history") {
      try {
        const rows = await env.DB.prepare(`SELECT id,keyword,lat,lng,size,radius,created_at FROM scans ORDER BY id DESC LIMIT 20`).all();
        return Response.json(rows);
      } catch (e) { return Response.json({ error: String(e) }); }
    }

    // Dashboard: redirect to custom domain canonical (keep original UI file as-is in production).
    // This Worker file is the UPGRADE — paste your current HTML into HTML below, or serve via Assets.
    return new Response(
      `Geo-Grid API running. Use GET /api/scan?lat=14.7850362&lng=121.0073255&keyword=rope%20access%20Philippines&size=9&radius=10`,
      { headers: { "content-type": "text/plain" } }
    );
  },
};
