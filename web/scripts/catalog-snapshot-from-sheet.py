import json, sys, openpyxl
wb = openpyxl.load_workbook(sys.argv[1], read_only=True, data_only=True)
ws = wb["NEAS Website Catalog"]
rows = list(ws.iter_rows(values_only=True))
hdr = [str(h or "").strip() for h in rows[0]]
ix = {h: i for i, h in enumerate(hdr)}
out, seen, synced = [], set(), set()
def s(v):
    if v is None: return ""
    if isinstance(v, float) and v.is_integer(): v = int(v)  # numeric item codes, e.g. 148100.0 -> 148100
    return str(v).strip()
def n(v):
    try: return float(str(v).replace(",", ""))
    except Exception: return None
for r in rows[1:]:
    pid = s(r[ix["Product ID"]])
    if not pid or pid in seen: continue
    active = s(r[ix["Active"]]).upper() in ("TRUE", "1", "YES")
    if not active: continue
    seen.add(pid)
    img = s(r[ix["Image URL"]])
    if img and not img.startswith("https://"): img = ""
    out.append({"id": pid, "code": s(r[ix["SKU"]]), "name": s(r[ix["Product Name"]]), "category": s(r[ix["Category"]]),
                "price": n(r[ix["Selling Price (PHP, VAT)"]]), "image": img,
                "description": s(r[ix["Description"]]), "features": s(r[ix["Technical Specifications"]]), "specs_url": s(r[ix["Specs URL"]])})
    synced.add(s(r[ix["Last Synced (UTC)"]]))
json.dump({"source": "NEAS Website Catalog tab (site's own catalogue write-back)", "lastSynced": max(synced), "products": out}, open(sys.argv[2], "w"), ensure_ascii=False, indent=1)
print(len(out), "products;", sum(1 for p in out if p["image"]), "with photos; last synced", max(synced))
