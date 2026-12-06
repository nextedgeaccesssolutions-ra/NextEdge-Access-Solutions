import { useMemo, useState } from "react";
import { ArrowLeft, Download, FileUp, MapPin, Plus, RefreshCw, Search, Settings2, Target, Trophy } from "lucide-react";
import { Link } from "wouter";

type Point = { id: number; lat: number; lng: number; rank: number | null };
const DEFAULT_CENTER = "Mandaluyong, Metro Manila, Philippines";
const DEFAULT_LAT = 14.5794;
const DEFAULT_LNG = 121.0359;

function makeGrid(lat: number, lng: number, size: number, radiusMiles: number): Point[] {
  const radiusKm = radiusMiles * 1.60934;
  const stepKm = (radiusKm * 2) / Math.max(1, size - 1);
  const points: Point[] = [];
  for (let row = 0; row < size; row++) for (let col = 0; col < size; col++) {
    const northKm = (size - 1) / 2 * stepKm - row * stepKm;
    const eastKm = col * stepKm - (size - 1) / 2 * stepKm;
    points.push({
      id: row * size + col + 1,
      lat: lat + northKm / 110.574,
      lng: lng + eastKm / (111.32 * Math.cos((lat * Math.PI) / 180)),
      rank: null,
    });
  }
  return points;
}

export default function LocalSeoGrid() {
  const [center, setCenter] = useState(() => localStorage.getItem("neas-grid-center") || DEFAULT_CENTER);
  const [keyword, setKeyword] = useState(() => localStorage.getItem("neas-grid-keyword") || "rope access Philippines");
  const [radius, setRadius] = useState(() => Number(localStorage.getItem("neas-grid-radius") || 10));
  const [size, setSize] = useState(() => Number(localStorage.getItem("neas-grid-size") || 21));
  const [lat, setLat] = useState(() => Number(localStorage.getItem("neas-grid-lat") || DEFAULT_LAT));
  const [lng, setLng] = useState(() => Number(localStorage.getItem("neas-grid-lng") || DEFAULT_LNG));
  const [selected, setSelected] = useState<Point | null>(null);
  const [notice, setNotice] = useState("No ranking scan has been run. Grid pins are geographic sampling points, not ranking results.");
  const [points, setPoints] = useState<Point[]>(() => makeGrid(
    Number(localStorage.getItem("neas-grid-lat") || DEFAULT_LAT),
    Number(localStorage.getItem("neas-grid-lng") || DEFAULT_LNG),
    Number(localStorage.getItem("neas-grid-size") || 21),
    Number(localStorage.getItem("neas-grid-radius") || 10),
  ));
  const ranked = points.filter(p => p.rank !== null);
  const avg = ranked.length ? ranked.reduce((sum, p) => sum + (p.rank || 0), 0) / ranked.length : null;
  const top3 = ranked.filter(p => (p.rank || 99) <= 3).length;
  const mapUrl = useMemo(() => {
    const d = radius * 0.0145;
    const bbox = [lng - d, lat - d, lng + d, lat + d].join("%2C");
    return "https://www.openstreetmap.org/export/embed.html?bbox=" + bbox + "&layer=mapnik&marker=" + lat + "%2C" + lng;
  }, [lat, lng, radius]);

  function saveSettings() {
    localStorage.setItem("neas-grid-center", center);
    localStorage.setItem("neas-grid-keyword", keyword);
    localStorage.setItem("neas-grid-radius", String(radius));
    localStorage.setItem("neas-grid-size", String(size));
    localStorage.setItem("neas-grid-lat", String(lat));
    localStorage.setItem("neas-grid-lng", String(lng));
    setPoints(makeGrid(lat, lng, size, radius));
    setSelected(null);
    setNotice("Settings saved on this device. Add ranking data by importing a CSV from a compliant rank-tracking source.");
  }

  function exportCsv() {
    const rows = ["point,latitude,longitude,keyword,rank", ...points.map(p => [p.id, p.lat.toFixed(6), p.lng.toFixed(6), '"' + keyword.replaceAll('"', '""') + '"', p.rank ?? ""].join(","))];
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "neas-geo-grid.csv"; a.click(); URL.revokeObjectURL(url);
  }

  function importCsv(file?: File) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const lines = String(reader.result || "").split(/\r?\n/).slice(1);
      const ranks = new Map<number, number>();
      for (const line of lines) {
        const cols = line.split(",");
        const id = Number(cols[0]); const rank = Number(cols[4]);
        if (Number.isInteger(id) && id > 0 && Number.isFinite(rank) && rank > 0) ranks.set(id, rank);
      }
      setPoints(old => old.map(p => ({ ...p, rank: ranks.get(p.id) ?? null })));
      setNotice("Imported ranking values from CSV. Confirm the source, keyword, scan date and search location before interpreting results.");
    };
    reader.readAsText(file);
  }

  return (
    <div className="min-h-screen bg-[#f4f7f6] text-[#102b35]">
      <header className="border-b border-[#dce5e1] bg-[#071d29] text-white">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-[#ca9332] text-[#071d29]"><Target size={22}/></div><div><div className="text-xs font-semibold uppercase tracking-[.22em] text-[#ebc07e]">NEAS Intelligence</div><div className="text-lg font-semibold">Local SEO Geo-Grid</div></div></div>
          <Link href="/" className="inline-flex items-center gap-2 rounded-lg border border-white/20 px-3 py-2 text-sm hover:bg-white/10"><ArrowLeft size={16}/> Website</Link>
        </div>
      </header>
      <main className="mx-auto max-w-[1600px] space-y-5 px-4 py-6 md:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.2em] text-[#9a6a1d]">Search visibility / local market</p><h1 className="mt-1 text-2xl font-bold md:text-3xl">Google Maps geographic ranking monitor</h1><p className="mt-1 text-sm text-slate-500">Plan geographic coverage, maintain keyword grids and import measured ranking results.</p></div><div className="flex gap-2"><label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#cbd8d2] bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50"><FileUp size={16}/> Import CSV<input type="file" accept=".csv,text/csv" className="hidden" onChange={e => importCsv(e.target.files?.[0])}/></label><button onClick={exportCsv} className="inline-flex items-center gap-2 rounded-lg bg-[#ca9332] px-3 py-2 text-sm font-semibold text-[#071d29] hover:bg-[#ebc07e]"><Download size={16}/> Export CSV</button></div></div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[["Average position", avg === null ? "—" : avg.toFixed(2), "Imported ranking points only"],["Top 3 positions", ranked.length ? top3 + " / " + ranked.length : "—", "No live scan is connected"],["Grid coverage", points.length.toLocaleString(), "Geographic sample points"],["Radius", radius + " miles", "Around selected center"]].map(([label,value,sub]) => <div key={label} className="rounded-xl border border-[#dce5e1] bg-white p-4 shadow-sm"><div className="text-sm text-slate-500">{label}</div><div className="mt-1 text-3xl font-bold tracking-tight">{value}</div><div className="mt-1 text-xs text-slate-400">{sub}</div></div>)}
        </div>
        <div className="grid gap-5 xl:grid-cols-[340px_minmax(0,1fr)]">
          <aside className="space-y-4">
            <section className="rounded-xl border border-[#dce5e1] bg-white p-5 shadow-sm">
              <div className="mb-4 flex items-center gap-2 font-semibold"><Settings2 size={18} className="text-[#b47c22]"/> Grid configuration</div>
              <label className="mb-1 block text-xs font-semibold text-slate-500">Business / map center</label><input value={center} onChange={e=>setCenter(e.target.value)} className="mb-3 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" placeholder="City, address or landmark"/>
              <label className="mb-1 block text-xs font-semibold text-slate-500">Target keyword</label><div className="mb-3 flex items-center gap-2 rounded-lg border border-slate-200 px-3"><Search size={16} className="text-slate-400"/><input value={keyword} onChange={e=>setKeyword(e.target.value)} className="w-full py-2 text-sm outline-none"/></div>
              <div className="grid grid-cols-2 gap-3"><div><label className="mb-1 block text-xs font-semibold text-slate-500">Grid size</label><select value={size} onChange={e=>setSize(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 px-2 py-2 text-sm">{[3,5,7,9,11,15,21].map(n=><option key={n} value={n}>{n} × {n} ({n*n})</option>)}</select></div><div><label className="mb-1 block text-xs font-semibold text-slate-500">Radius (miles)</label><select value={radius} onChange={e=>setRadius(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 px-2 py-2 text-sm">{[1,2,3,5,10,15,20].map(n=><option key={n} value={n}>{n} miles</option>)}</select></div></div>
              <div className="mt-3 grid grid-cols-2 gap-3"><div><label className="mb-1 block text-xs font-semibold text-slate-500">Center latitude</label><input type="number" step="0.000001" value={lat} onChange={e=>setLat(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 px-2 py-2 text-sm"/></div><div><label className="mb-1 block text-xs font-semibold text-slate-500">Center longitude</label><input type="number" step="0.000001" value={lng} onChange={e=>setLng(Number(e.target.value))} className="w-full rounded-lg border border-slate-200 px-2 py-2 text-sm"/></div></div>
              <button onClick={saveSettings} className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-[#071d29] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#123849]"><RefreshCw size={16}/> Save & generate grid</button>
            </section>
            <section className="rounded-xl border border-[#dce5e1] bg-white p-5 shadow-sm"><div className="mb-2 flex items-center gap-2 font-semibold"><Trophy size={18} className="text-[#ca9332]"/> Ranking data</div><p className="text-sm leading-6 text-slate-600">This dashboard does not claim live Google rankings. Import a CSV from a compliant rank data provider or enter results through a future connected data source.</p><div className="mt-3 rounded-lg bg-[#fff8e9] p-3 text-xs leading-5 text-[#76541e]">The initial map center is a configurable placeholder in Mandaluyong. Confirm your actual Google Business Profile location before using this grid for reporting.</div></section>
            {selected && <section className="rounded-xl border border-[#dce5e1] bg-white p-5 shadow-sm"><div className="font-semibold">Grid point #{selected.id}</div><p className="mt-2 text-sm text-slate-600">Lat: {selected.lat.toFixed(6)}</p><p className="text-sm text-slate-600">Lng: {selected.lng.toFixed(6)}</p><p className="mt-2 text-sm">Ranking: {selected.rank ?? "Not measured"}</p></section>}
          </aside>
          <section className="overflow-hidden rounded-xl border border-[#dce5e1] bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3"><div><div className="font-semibold">Geographic sampling grid</div><div className="text-xs text-slate-500">{center} · {points.length} points · {keyword}</div></div><div className="flex items-center gap-3 text-xs text-slate-500"><span className="inline-flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-full bg-slate-400"/> Not measured</span><span className="inline-flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-full bg-emerald-500"/> Imported rank</span></div></div>
            <div className="relative h-[520px] bg-[#e7efeb] md:h-[680px]"><iframe title="OpenStreetMap geographic center" src={mapUrl} className="absolute inset-0 h-full w-full border-0" loading="lazy"/><div className="pointer-events-none absolute inset-0" style={{background:"linear-gradient(90deg,rgba(7,29,41,.06) 1px,transparent 1px),linear-gradient(rgba(7,29,41,.06) 1px,transparent 1px)",backgroundSize:"36px 36px"}}/><div className="absolute inset-0 grid p-5" style={{gridTemplateColumns:"repeat(" + size + ", minmax(0,1fr))",gridTemplateRows:"repeat(" + size + ", minmax(0,1fr)",gap:size>15?"2px":"5px"}}>{points.map(p=><button key={p.id} title={"Point "+p.id+" · "+p.lat.toFixed(5)+", "+p.lng.toFixed(5)} onClick={()=>setSelected(p)} className={"pointer-events-auto m-auto grid aspect-square w-full max-w-7 place-items-center rounded-full border text-[7px] font-bold shadow-sm sm:max-w-8 sm:text-[9px] "+(p.rank===null?"border-slate-500 bg-slate-500/85 text-white hover:bg-[#071d29]":"border-emerald-700 bg-emerald-500 text-white")} style={{minWidth:size>15?8:12}}>{p.rank ?? ""}</button>)}</div><div className="absolute bottom-3 left-3 rounded-lg bg-white/95 px-3 py-2 text-xs font-medium shadow">Map center: {lat.toFixed(4)}, {lng.toFixed(4)} · Overlay points are sampling locations only</div></div>
            <div className="border-t border-slate-100 px-4 py-3 text-xs leading-5 text-slate-500">{notice}</div>
          </section>
        </div>
        <section className="rounded-xl border border-[#dce5e1] bg-white p-5"><h2 className="font-semibold">Recommended NEAS keyword set</h2><p className="mt-1 text-sm text-slate-500">Use one keyword per scan and track service areas separately.</p><div className="mt-3 flex flex-wrap gap-2">{["rope access Philippines","rope access Manila","industrial rope access","high rise window cleaning Manila","facade cleaning Philippines","wind turbine inspection Philippines","met mast installation Philippines","rope access training Philippines"].map(k=><button key={k} onClick={()=>setKeyword(k)} className="rounded-full border border-slate-200 px-3 py-1.5 text-xs text-slate-700 hover:border-[#ca9332] hover:bg-[#fff8e9]">{k}</button>)}</div></section>
      </main>
    </div>
  );
}
