"use client";
import { useEffect, useState } from "react";

type Row = {
  id: string; name: string; code: string; category: string; price: number;
  image: string; active: boolean; stock_quantity: number | null; approved_price: number | null;
  approved: boolean; meta_status: string; personal_status: string; personal_url: string;
};
const peso = (n: number) => "₱" + Number(n).toLocaleString("en-PH", { maximumFractionDigits: 2 });
const metaOptions = ["not_submitted", "feed_ready", "listed", "rejected", "paused"];
const personalOptions = ["not_listed", "draft", "pending_review", "active", "sold", "removed"];

export default function MarketplacePanel() {
  const [rows, setRows] = useState<Row[]>([]);
  const [busy, setBusy] = useState<string>("");
  const [message, setMessage] = useState("");
  const [stock, setStock] = useState<Record<string, string>>({});
  const [meta, setMeta] = useState<Record<string, string>>({});
  const [personal, setPersonal] = useState<Record<string, string>>({});
  const [urls, setUrls] = useState<Record<string, string>>({});

  async function load() {
    const r = await fetch("/api/admin/marketplace", { cache: "no-store" });
    const j = await r.json();
    if (!r.ok) throw new Error(j.error || "Could not load marketplace products.");
    setRows(j);
    setStock(Object.fromEntries(j.map((p: Row) => [p.id, p.stock_quantity == null ? "" : String(p.stock_quantity)])));
    setMeta(Object.fromEntries(j.map((p: Row) => [p.id, p.meta_status])));
    setPersonal(Object.fromEntries(j.map((p: Row) => [p.id, p.personal_status])));
    setUrls(Object.fromEntries(j.map((p: Row) => [p.id, p.personal_url || ""])));
  }
  useEffect(() => { load().catch(e => setMessage(e.message)); }, []);

  async function update(id: string, body: Record<string, unknown>, label: string) {
    setBusy(id); setMessage("");
    try {
      const r = await fetch("/api/admin/marketplace", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ productId: id, ...body }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Update failed.");
      await load(); setMessage(label);
    } catch (e) { setMessage((e as Error).message); }
    finally { setBusy(""); }
  }

  return <section style={{ display: "grid", gap: 16 }}>
    <div style={{ padding: 16, border: "1px solid #d7dce0", borderRadius: 12 }}>
      <h2 style={{ marginTop: 0 }}>NEAS Marketplace Synchronization</h2>
      <p className="muted">The NEAS website is the master product database. After one-time product approval and verified positive stock, the Meta feed uses the current website price and current product attributes automatically; subsequent price or product-detail changes do not require separate approval. Stock is never inferred: it must come from a verified inventory source.</p>
      <p><b>Meta Business catalog:</b> automatic feed synchronization for eligible approved products · <b>Personal Facebook Marketplace:</b> manual listing workflow unless Meta grants NEAS an eligible Marketplace Partner API integration. This panel does not change website prices or supplier financial records.</p><p><a href="https://web.facebook.com/marketplace/status" target="_blank" rel="noreferrer">Open your Facebook Marketplace listing status ↗</a></p>
      {message && <p role="status" style={{ color: "#9a5b00" }}>{message}</p>}
    </div>
    {rows.map(p => <article key={p.id} style={{ border: "1px solid #d7dce0", borderRadius: 12, padding: 14, display: "grid", gap: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div><b>{p.name}</b><div className="muted">{p.category} · {p.code || p.id} · Website price: {peso(p.price)}</div></div>
        <div><b>{!p.approved ? "Not approved" : "Approved · automatic live sync"}</b><div className="muted">Initial approval snapshot: {p.approved_price == null ? "—" : peso(p.approved_price)}</div></div>
      </div>
      <div style={{ display: "flex", gap: 8, alignItems: "end", flexWrap: "wrap" }}>
        <label style={{ display: "grid", gap: 4 }}>Verified physical stock
          <input className="input" type="number" min="0" step="1" style={{ width: 140 }} value={stock[p.id] ?? ""} onChange={e => setStock(v => ({ ...v, [p.id]: e.target.value }))} />
        </label>
        <button className="btn" disabled={busy === p.id} onClick={() => update(p.id, { action: "stock", stockQuantity: stock[p.id] === "" ? null : Number(stock[p.id]) }, "Stock quantity saved. Confirm it against the trusted inventory source before relying on feed availability.")}>Save verified stock</button>
        <button className="btn" disabled={busy === p.id || !p.active} onClick={() => update(p.id, { action: "approve" }, "Product approved for automatic Meta feed synchronization.")}>Approve product for automatic sync</button>
        <button className="btn" disabled={busy === p.id || !p.approved} onClick={() => update(p.id, { action: "revoke" }, "Approval revoked.")}>Revoke</button>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "end" }}>
        <label style={{ display: "grid", gap: 4 }}>Meta catalog status
          <select className="input" value={meta[p.id] ?? p.meta_status} onChange={e => setMeta(v => ({ ...v, [p.id]: e.target.value }))}>{metaOptions.map(x => <option key={x} value={x}>{x.replaceAll("_", " ")}</option>)}</select>
        </label>
        <label style={{ display: "grid", gap: 4 }}>Personal Marketplace status
          <select className="input" value={personal[p.id] ?? p.personal_status} onChange={e => setPersonal(v => ({ ...v, [p.id]: e.target.value }))}>{personalOptions.map(x => <option key={x} value={x}>{x.replaceAll("_", " ")}</option>)}</select>
        </label>
        <label style={{ display: "grid", gap: 4, flex: "1 1 260px" }}>Personal listing URL
          <input className="input" value={urls[p.id] ?? ""} placeholder="https://www.facebook.com/..." onChange={e => setUrls(v => ({ ...v, [p.id]: e.target.value }))} />
        </label>
        <button className="btn" disabled={busy === p.id} onClick={() => update(p.id, { action: "status", metaStatus: meta[p.id] ?? p.meta_status, personalStatus: personal[p.id] ?? p.personal_status, personalUrl: urls[p.id] ?? "" }, "Listing status saved.")}>Save listing status</button>
      </div>
      <small className="muted">Feed eligibility requires an active product, one-time product approval, positive verified stock, a positive live website price and a public HTTPS product image. Products that fail any check are excluded.</small>
    </article>)}
  </section>;
}
