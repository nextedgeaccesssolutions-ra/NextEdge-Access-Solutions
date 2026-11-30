"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { CSSProperties, FormEvent } from "react";

type SearchItem = { id: number; industry: string; region: string; keyword: string; search_url: string };
type Group = {
  id: number; group_name: string; group_url: string; industry: string; region: string;
  description: string; member_count: number; activity: string; qualification_score: number;
  priority: string; qualification_reasons: string[]; approval_status: string;
  membership_status: string; admin_questions: string; notes: string;
  converted_lead_id: number | null; aiw_task_id: string | null;
};
type State = { groups: Group[]; searches: SearchItem[]; industries: string[]; regions: string[]; metrics: { total: number; pending: number; approved: number; joined: number; converted: number }; dailyTarget: number };
const SERVICES = [
  "Rope Access & Industrial Services", "Wind Turbine / Renewable Energy", "Met Mast & Telecom Towers",
  "Offshore / Onshore / Power Plant", "Facade / Waterproofing / Cleaning", "NDT / Inspection / Welding",
  "Training / Consultancy / PPE", "Construction & Civil Engineering",
];
const MEMBERSHIP = [
  ["not_requested", "Not requested"], ["request_submitted", "Request submitted"],
  ["joined", "Joined"], ["rejected", "Rejected"], ["questions_received", "Questions received"],
];
const panel: CSSProperties = { background: "rgba(9,28,42,.92)", border: "1px solid #254052", borderRadius: 14, padding: 18 };
const field: CSSProperties = { width: "100%", padding: "10px 12px", background: "#071925", color: "#edf4f8", border: "1px solid #355064", borderRadius: 8, outline: "none" };
const button: CSSProperties = { background: "#c9973d", color: "#071925", fontWeight: 800, border: 0, borderRadius: 8, padding: "10px 14px", cursor: "pointer" };
const muted: CSSProperties = { color: "#a9bdca", fontSize: 13 };
const label: CSSProperties = { display: "grid", gap: 6, color: "#dce8ef", fontSize: 13 };

export default function FacebookGroupsClient() {
  const [data, setData] = useState<State | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState<number[]>([]);
  const [leadGroup, setLeadGroup] = useState<Group | null>(null);
  const [lead, setLead] = useState({ company: "", contact: "", email: "", phone: "", service: SERVICES[0] });
  const [form, setForm] = useState({ groupName: "", groupUrl: "", industry: "Construction", region: "Philippines", description: "", memberCount: "0", activity: "Unknown" });

  const load = useCallback(async () => {
    const response = await fetch("/api/admin/ai-workforce/facebook-groups", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Could not load acquisition CRM.");
    setData(result);
    setSelected((old) => old.filter((id) => result.groups.some((g: Group) => g.id === id && g.approval_status === "pending")));
  }, []);

  useEffect(() => {
    load().catch((error) => setMessage(error.message));
  }, [load]);

  const request = async (body: Record<string, unknown>) => {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/ai-workforce/facebook-groups", {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Request failed.");
      if (result.aiwWarning) setMessage("Groups approved, but AI Workforce task sync needs attention: " + result.aiwWarning);
      else if (result.aiwTask) setMessage("Batch approved. AI Workforce task queued: " + result.aiwTask.id + ". Agent runtime status: " + result.aiwTask.runtimeStatus + ".");
      else setMessage(result.message || "Saved successfully.");
      await load();
      return result;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Request failed.");
      return null;
    } finally { setBusy(false); }
  };

  useEffect(() => {
    if (data && data.searches.length === 0 && !busy) {
      request({ action: "generateSearches" });
    }
    // Generate the daily search batch once when the dashboard first loads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.searches.length]);

  const selectedPending = useMemo(() => selected.filter((id) => data?.groups.some((g) => g.id === id && g.approval_status === "pending")), [selected, data]);

  async function saveGroup(e: FormEvent) {
    e.preventDefault();
    const result = await request({ action: "saveGroup", ...form, memberCount: Number(form.memberCount) || 0 });
    if (result?.ok) setForm({ groupName: "", groupUrl: "", industry: "Construction", region: "Philippines", description: "", memberCount: "0", activity: "Unknown" });
  }

  async function review(decision: "approved" | "rejected") {
    const result = await request({ action: "batchReview", ids: selectedPending, decision });
    if (result?.ok) setSelected([]);
  }

  async function convertLead(e: FormEvent) {
    e.preventDefault();
    if (!leadGroup) return;
    const result = await request({ action: "convertToLead", id: leadGroup.id, ...lead });
    if (result?.ok) { setMessage("CRM lead #" + result.leadId + " created and linked. Existing CRM records were not modified."); setLeadGroup(null); setLead({ company: "", contact: "", email: "", phone: "", service: SERVICES[0] }); }
  }

  const groups = data?.groups || [];
  return (
    <main style={{ minHeight: "100vh", background: "radial-gradient(circle at 20% 0%,#123044 0,#071622 45%,#06111b 100%)", color: "#edf4f8", padding: "28px clamp(14px,3vw,42px)" }}>
      <div style={{ maxWidth: 1500, margin: "0 auto", display: "grid", gap: 18 }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
          <div>
            <div style={{ color: "#d2a04b", letterSpacing: 2, fontSize: 11, fontWeight: 800 }}>NEXTEDGE ACCESS SOLUTIONS · BUSINESS DEVELOPMENT</div>
            <h1 style={{ fontSize: "clamp(24px,3vw,36px)", margin: "6px 0" }}>Facebook Group Acquisition</h1>
            <p style={muted}>Discovery, qualification, batch review and CRM handoff. Facebook actions remain user-controlled.</p>
          </div>
          <a href="https://neas-apex.vercel.app/" target="_blank" rel="noreferrer" style={{ ...button, textDecoration: "none" }}>Open NEAS AI Workforce ↗</a>
        </header>

        {message && <div role="status" style={{ ...panel, borderColor: message.includes("needs attention") ? "#b98238" : "#32664e", color: "#f0d8a6" }}>{message}</div>}

        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12 }}>
          {[
            ["Groups tracked", data?.metrics.total ?? "—"], ["Pending review", data?.metrics.pending ?? "—"],
            ["Batch approved", data?.metrics.approved ?? "—"], ["Joined (manual status)", data?.metrics.joined ?? "—"],
            ["Linked CRM leads", data?.metrics.converted ?? "—"], ["Daily search target", "20"],
          ].map(([title, value]) => <div key={title} style={panel}><div style={muted}>{title}</div><div style={{ fontSize: 28, fontWeight: 800, color: "#f0cc83", marginTop: 4 }}>{value}</div></div>)}
        </section>

        <section style={panel}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <div><h2 style={{ margin: 0, fontSize: 19 }}>Daily discovery searches</h2><p style={muted}>20 search links per day across 10 industries and 5 regions. Review Facebook results and add genuine groups below.</p></div>
            <button style={button} disabled={busy} onClick={() => request({ action: "generateSearches" })}>Prepare today's searches</button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))", gap: 8, marginTop: 12 }}>
            {(data?.searches || []).map((item) => <a key={item.id} href={item.search_url} target="_blank" rel="noreferrer" style={{ color: "#e8d3a4", border: "1px solid #29465a", borderRadius: 8, padding: 10, textDecoration: "none", fontSize: 12 }}>
              <b>{item.industry}</b><span style={{ color: "#93aebe" }}> · {item.region}</span><div style={{ color: "#b8c9d3", marginTop: 4 }}>{item.keyword}</div>
            </a>)}
          </div>
        </section>

        <section style={{ ...panel, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 18 }}>
          <div>
            <h2 style={{ margin: "0 0 6px", fontSize: 19 }}>Add a reviewed group</h2>
            <p style={muted}>Enter only group details visible to you. No member-list scraping or automated joining.</p>
            <form onSubmit={saveGroup} style={{ display: "grid", gap: 10 }}>
              <label style={label}>Facebook group name<input style={field} required maxLength={180} value={form.groupName} onChange={e=>setForm({...form,groupName:e.target.value})}/></label>
              <label style={label}>Facebook group URL<input style={field} required type="url" placeholder="https://www.facebook.com/groups/..." value={form.groupUrl} onChange={e=>setForm({...form,groupUrl:e.target.value})}/></label>
              <label style={label}>Industry<select style={field} value={form.industry} onChange={e=>setForm({...form,industry:e.target.value})}>{(data?.industries || []).map(x=><option key={x}>{x}</option>)}</select></label>
              <label style={label}>Region<select style={field} value={form.region} onChange={e=>setForm({...form,region:e.target.value})}>{(data?.regions || []).map(x=><option key={x}>{x}</option>)}</select></label>
              <label style={label}>Visible group description<textarea style={{...field,minHeight:70}} value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <label style={label}>Member count<input style={field} type="number" min="0" value={form.memberCount} onChange={e=>setForm({...form,memberCount:e.target.value})}/></label>
                <label style={label}>Activity<select style={field} value={form.activity} onChange={e=>setForm({...form,activity:e.target.value})}>{["Unknown","Very active","Daily","Active","Weekly","Low","Monthly"].map(x=><option key={x}>{x}</option>)}</select></label>
              </div>
              <button style={button} disabled={busy}>Save & qualify group</button>
            </form>
          </div>

          <div>
            <h2 style={{ margin: "0 0 6px", fontSize: 19 }}>Batch approval</h2>
            <p style={muted}>Select pending groups, then approve or reject the batch. Approval queues an internal Lead Generation task in NEAS AI Workforce; it does not join groups or contact members.</p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button style={button} disabled={busy || selectedPending.length===0} onClick={()=>review("approved")}>Approve selected ({selectedPending.length})</button>
              <button style={{ ...button, background: "#703f42", color: "#fff" }} disabled={busy || selectedPending.length===0} onClick={()=>review("rejected")}>Reject selected</button>
            </div>
            <div style={{ marginTop: 14, ...muted }}>Approved groups can be opened for manual review. Membership questions and outcomes are tracked below. A qualified organization is added to the CRM only through the explicit conversion form.</div>
          </div>
        </section>

        <section style={panel}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <div><h2 style={{ margin: 0, fontSize: 19 }}>Group qualification CRM</h2><p style={muted}>A/B/C priority is a heuristic, not a verification of group quality.</p></div>
            <button style={{ ...button, background: "#203f53", color: "#f0d8a6" }} onClick={()=>load().catch(e=>setMessage(e.message))}>Refresh</button>
          </div>
          <div style={{ overflowX: "auto", marginTop: 12 }}>
            <table style={{ width: "100%", minWidth: 1100, borderCollapse: "collapse", fontSize: 12 }}>
              <thead><tr style={{ color: "#b7cbd7", textAlign: "left" }}>{["Select","Group","Industry / Region","Score","Approval","Membership","CRM"].map(x=><th key={x} style={{ padding: 10, borderBottom: "1px solid #355064" }}>{x}</th>)}</tr></thead>
              <tbody>
                {groups.map(g=><tr key={g.id}>
                  <td style={{ padding: 10, borderBottom: "1px solid #1d3545" }}>{g.approval_status==="pending"&&<input type="checkbox" checked={selected.includes(g.id)} onChange={e=>setSelected(old=>e.target.checked?[...old,g.id]:old.filter(x=>x!==g.id))}/>}</td>
                  <td style={{ padding: 10, borderBottom: "1px solid #1d3545", maxWidth: 320 }}><a href={g.group_url} target="_blank" rel="noreferrer" style={{ color: "#f0d8a6", fontWeight: 700 }}>{g.group_name} ↗</a><div style={muted}>{Number(g.member_count).toLocaleString()} members · {g.activity}</div><div style={{color:"#8fa9b8",fontSize:11}}>{(g.qualification_reasons||[]).join(" · ")}</div></td>
                  <td style={{ padding: 10, borderBottom: "1px solid #1d3545" }}>{g.industry}<div style={muted}>{g.region}</div></td>
                  <td style={{ padding: 10, borderBottom: "1px solid #1d3545" }}><b style={{ color: g.qualification_score>=60?"#8ed3ae":"#f0d8a6" }}>{g.qualification_score}/100</b><div style={muted}>{g.priority}</div></td>
                  <td style={{ padding: 10, borderBottom: "1px solid #1d3545" }}>{g.approval_status}</td>
                  <td style={{ padding: 10, borderBottom: "1px solid #1d3545" }}><select style={{...field,minWidth:150,padding:6}} value={g.membership_status} disabled={busy} onChange={e=>request({action:"updateMembership",id:g.id,status:e.target.value})}>{MEMBERSHIP.map(([v,t])=><option value={v} key={v}>{t}</option>)}</select></td>
                  <td style={{ padding: 10, borderBottom: "1px solid #1d3545" }}>{g.converted_lead_id?<span style={{color:"#8ed3ae"}}>Lead #{g.converted_lead_id}</span>:g.approval_status==="approved"?<button style={{...button,padding:"7px 9px"}} onClick={()=>setLeadGroup(g)}>Convert to lead</button>:"—"}</td>
                </tr>)}
                {groups.length===0&&<tr><td colSpan={7} style={{padding:18,color:"#a9bdca"}}>No groups saved yet. Prepare today's searches, review Facebook results and add qualified groups.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>

        {leadGroup&&<section style={{...panel,borderColor:"#c9973d"}}>
          <h2 style={{marginTop:0}}>Convert approved group into a CRM lead</h2>
          <p style={muted}>Enter a real organization and verified business details. The system checks for likely duplicates before inserting into the existing AI Workforce CRM. Supplier records and existing leads are not overwritten.</p>
          <form onSubmit={convertLead} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))",gap:10}}>
            <label style={label}>Company / organization<input style={field} required value={lead.company} onChange={e=>setLead({...lead,company:e.target.value})}/></label>
            <label style={label}>Contact name / role<input style={field} value={lead.contact} onChange={e=>setLead({...lead,contact:e.target.value})}/></label>
            <label style={label}>Business email<input style={field} type="email" value={lead.email} onChange={e=>setLead({...lead,email:e.target.value})}/></label>
            <label style={label}>Business phone<input style={field} value={lead.phone} onChange={e=>setLead({...lead,phone:e.target.value})}/></label>
            <label style={label}>NEAS service interest<select style={field} value={lead.service} onChange={e=>setLead({...lead,service:e.target.value})}>{SERVICES.map(x=><option key={x}>{x}</option>)}</select></label>
            <div style={{display:"flex",alignItems:"end",gap:8}}><button style={button} disabled={busy}>Create CRM lead</button><button type="button" style={{...button,background:"#29465a",color:"#fff"}} onClick={()=>setLeadGroup(null)}>Cancel</button></div>
          </form>
        </section>}

        <footer style={muted}>Data source: NEAS central AI Workforce CRM. Group records are stored separately; conversion is explicit and duplicate-checked. Facebook membership requests, posts and outreach are never automated by this module.</footer>
      </div>
    </main>
  );
}
