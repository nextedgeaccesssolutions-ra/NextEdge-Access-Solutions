import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { sql } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { aiwSupabase, aiwAudit } from "@/lib/aiw-supabase";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const INDUSTRIES = [
  "Construction", "Civil Engineering", "General Contractors", "Rope Access",
  "Renewable Energy", "Offshore & Onshore", "Scaffolding",
  "Construction Suppliers", "Engineering & Infrastructure", "Construction Recruitment",
] as const;
const REGIONS = ["Philippines", "Saudi Arabia", "Qatar", "UAE", "Worldwide"] as const;
const KEYWORDS: Record<string, string[]> = {
  "Construction": ["construction contractors", "building construction"],
  "Civil Engineering": ["civil engineering", "infrastructure engineering"],
  "General Contractors": ["general contractors", "main contractors"],
  "Rope Access": ["industrial rope access", "IRATA rope access"],
  "Renewable Energy": ["renewable energy", "wind turbine technicians"],
  "Offshore & Onshore": ["offshore construction", "onshore energy"],
  "Scaffolding": ["scaffolding contractors", "industrial scaffolding"],
  "Construction Suppliers": ["construction materials suppliers", "construction equipment suppliers"],
  "Engineering & Infrastructure": ["engineering infrastructure", "infrastructure projects"],
  "Construction Recruitment": ["construction recruitment", "engineering jobs"],
};
const REGION_QUERY: Record<string, string> = {
  "Philippines": "Philippines", "Saudi Arabia": "Saudi Arabia", "Qatar": "Qatar",
  "UAE": "United Arab Emirates", "Worldwide": "international",
};
const MEMBERSHIP_STATUSES = ["not_requested", "request_submitted", "joined", "rejected", "questions_received"] as const;
const json = (data: unknown, status = 200) => NextResponse.json(data, { status });
const clean = (value: unknown, max = 500) => String(value ?? "").trim().slice(0, max);

async function requireAdmin() {
  const user = await getUser();
  return user?.role === "admin" ? user : null;
}

let schemaReady: Promise<void> | null = null;
async function ensureSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      await sql`create table if not exists aiw_facebook_groups (
        id bigserial primary key,
        group_name text not null,
        group_url text not null,
        normalized_url text not null unique,
        industry text not null check (industry in ('Construction','Civil Engineering','General Contractors','Rope Access','Renewable Energy','Offshore & Onshore','Scaffolding','Construction Suppliers','Engineering & Infrastructure','Construction Recruitment')),
        region text not null check (region in ('Philippines','Saudi Arabia','Qatar','UAE','Worldwide')),
        description text not null default '',
        member_count integer not null default 0 check (member_count >= 0),
        activity text not null default 'Unknown',
        qualification_score integer not null default 0 check (qualification_score between 0 and 100),
        priority text not null default 'C - Low priority' check (priority in ('A - High priority','B - Review','C - Low priority')),
        qualification_reasons text[] not null default '{}',
        approval_status text not null default 'pending' check (approval_status in ('pending','approved','rejected')),
        membership_status text not null default 'not_requested' check (membership_status = any(array['not_requested','request_submitted','joined','rejected','questions_received']::text[])),
        admin_questions text not null default '',
        notes text not null default '',
        converted_lead_id bigint references aiw_leads(id) on delete set null,
        aiw_task_id uuid,
        created_by integer references users(id) on delete set null,
        reviewed_by integer references users(id) on delete set null,
        reviewed_at timestamptz,
        created_at timestamptz not null default now(),
        updated_at timestamptz not null default now()
      )`;
      await sql`create index if not exists aiw_facebook_groups_review_idx on aiw_facebook_groups(approval_status, qualification_score desc, created_at desc)`;
      await sql`create index if not exists aiw_facebook_groups_industry_region_idx on aiw_facebook_groups(industry, region)`;
      await sql`create table if not exists aiw_facebook_searches (
        id bigserial primary key,
        search_date date not null default current_date,
        industry text not null,
        region text not null,
        keyword text not null,
        search_url text not null,
        created_by integer references users(id) on delete set null,
        created_at timestamptz not null default now(),
        unique(search_date, search_url)
      )`;
      await sql`create index if not exists aiw_facebook_searches_date_idx on aiw_facebook_searches(search_date, created_at desc)`;
    })().catch((error) => { schemaReady = null; throw error; });
  }
  await schemaReady;
}

function normalizeGroupUrl(raw: string) {
  const parsed = new URL(raw);
  if (!["facebook.com", "www.facebook.com", "m.facebook.com"].includes(parsed.hostname.toLowerCase())) {
    throw new Error("Use a Facebook group URL.");
  }
  if (!parsed.pathname.startsWith("/groups/")) throw new Error("URL must point to a Facebook group.");
  parsed.search = "";
  parsed.hash = "";
  return parsed.toString().replace(/\/$/, "");
}

function qualify(input: { name: string; description: string; industry: string; region: string; members: number; activity: string }) {
  const haystack = (input.name + " " + input.description).toLowerCase();
  let score = 0;
  const reasons: string[] = [];
  const industryHit = [input.industry, ...(KEYWORDS[input.industry] || [])].find((term) => haystack.includes(term.toLowerCase()));
  if (industryHit) { score += 35; reasons.push("Industry relevance"); }
  const regionTerm = REGION_QUERY[input.region]?.toLowerCase();
  if (regionTerm && haystack.includes(regionTerm)) { score += 20; reasons.push("Geographic relevance"); }
  if (input.members >= 10000) { score += 20; reasons.push("10,000+ members"); }
  else if (input.members >= 1000) { score += 15; reasons.push("1,000+ members"); }
  else if (input.members >= 200) { score += 8; reasons.push("200+ members"); }
  const activity = input.activity.toLowerCase();
  if (/daily|very active/.test(activity)) { score += 25; reasons.push("High activity"); }
  else if (/weekly|active/.test(activity)) { score += 15; reasons.push("Regular activity"); }
  else if (/monthly|low/.test(activity)) { score += 5; reasons.push("Limited activity"); }
  score = Math.min(100, score);
  return { score, priority: score >= 60 ? "A - High priority" : score >= 35 ? "B - Review" : "C - Low priority", reasons };
}

async function createWorkforceTask(groupIds: number[], actorId: number) {
  const agents = await aiwSupabase("aiw_agents?agent_id=eq.lead-generation&select=agent_id,name,enabled,runtime_status&limit=1") as Array<Record<string, unknown>>;
  const agent = agents[0];
  if (!agent || agent.enabled !== true) throw new Error("NEAS AI Workforce Lead Generation agent is unavailable or disabled.");
  const task = await aiwSupabase("aiw_tasks", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      title: "Review approved Facebook construction and industrial groups",
      objective: "Review the approved Facebook group records supplied in the task input. Identify only publicly stated, verifiable business opportunities and recommend which group contexts may yield relevant NEAS B2B prospects. Do not scrape member lists, collect unnecessary personal data, contact people, post, join groups, or submit membership requests. Return evidence, relevance, suggested next steps, and uncertainty. Human approval is required for outreach and external actions.",
      agent_id: "lead-generation",
      department_code: "BDS",
      status: "queued",
      priority: "normal",
      input: { source: "facebook_group_acquisition", group_ids: groupIds, approved_by: String(actorId), external_actions: "human_approval_required" },
      created_by: String(actorId),
      assigned_by: String(actorId),
      idempotency_key: "facebook-group-review:" + randomUUID(),
      requires_approval: false,
      approval_category: null,
      max_delegation_depth: 0,
    }),
  }) as Array<Record<string, unknown>>;
  const created = task[0];
  if (!created?.id) throw new Error("AI Workforce did not return a task ID.");
  await aiwSupabase("aiw_task_events", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      task_id: created.id, event_type: "task_created", actor_type: "human", actor_id: String(actorId),
      message: "Approved Facebook group batch queued for internal lead research. External actions remain approval-gated.",
      payload: { source: "facebook_group_acquisition", groupIds },
    }),
  });
  await aiwAudit("human", String(actorId), "facebook_group.batch_queued", "aiw_facebook_groups", groupIds.join(","), "success", { groupIds, taskId: created.id });
  return { id: String(created.id), runtimeStatus: String(agent.runtime_status || "unknown") };
}

export async function GET() {
  const user = await requireAdmin();
  if (!user) return json({ error: "Admin access required." }, 403);
  try {
    await ensureSchema();
    const [groups, searches, metrics] = await Promise.all([
      sql`select id, group_name, group_url, industry, region, description, member_count, activity,
        qualification_score, priority, qualification_reasons, approval_status, membership_status,
        admin_questions, notes, converted_lead_id, aiw_task_id, created_at, updated_at
        from aiw_facebook_groups order by qualification_score desc, created_at desc limit 500`,
      sql`select id, industry, region, keyword, search_url, created_at from aiw_facebook_searches
        where search_date = current_date order by id asc`,
      sql`select count(*)::int as total,
        count(*) filter (where approval_status='pending')::int as pending,
        count(*) filter (where approval_status='approved')::int as approved,
        count(*) filter (where membership_status='joined')::int as joined,
        count(*) filter (where converted_lead_id is not null)::int as converted
        from aiw_facebook_groups`,
    ]);
    return json({ ok: true, industries: INDUSTRIES, regions: REGIONS, dailyTarget: 20, groups, searches, metrics: metrics[0] });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Unable to load Facebook acquisition CRM." }, 503);
  }
}

export async function POST(req: Request) {
  const user = await requireAdmin();
  if (!user) return json({ error: "Admin access required." }, 403);
  const origin = req.headers.get("origin");
  if (origin) {
    try { if (new URL(origin).host !== new URL(req.url).host) return json({ error: "Bad origin." }, 403); }
    catch { return json({ error: "Bad origin." }, 403); }
  }
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") return json({ error: "Invalid request." }, 400);
  try {
    await ensureSchema();
    if (body.action === "generateSearches") {
      const today = await sql`select count(*)::int as count from aiw_facebook_searches where search_date=current_date`;
      const remaining = Math.max(0, 20 - Number(today[0]?.count || 0));
      const combinations: Array<{ industry: string; region: string; keyword: string }> = [];
      const offset = (new Date().getUTCDate() * 7) % (INDUSTRIES.length * REGIONS.length);
      for (let i = 0; i < INDUSTRIES.length * REGIONS.length && combinations.length < remaining; i++) {
        const n = (offset + i) % (INDUSTRIES.length * REGIONS.length);
        const industry = INDUSTRIES[Math.floor(n / REGIONS.length)];
        const region = REGIONS[n % REGIONS.length];
        const keyword = KEYWORDS[industry][Math.floor((offset + i) / (INDUSTRIES.length * REGIONS.length)) % KEYWORDS[industry].length];
        combinations.push({ industry, region, keyword: keyword + " " + REGION_QUERY[region] });
      }
      for (const item of combinations) {
        const searchUrl = "https://www.facebook.com/search/groups/?q=" + encodeURIComponent(item.keyword);
        await sql`insert into aiw_facebook_searches(search_date,industry,region,keyword,search_url,created_by)
          values(current_date,${item.industry},${item.region},${item.keyword},${searchUrl},${user.id})
          on conflict(search_date,search_url) do nothing`;
      }
      const searches = await sql`select id,industry,region,keyword,search_url,created_at from aiw_facebook_searches where search_date=current_date order by id asc`;
      await sql`insert into aiw_workflow_runs(workflow,status,summary,actor_id)
        values('Facebook group discovery','completed',${"Prepared "+combinations.length+" Facebook group search links; group review and data capture remain human-led."},${user.id})`;
      return json({ ok: true, searches, target: 20, remaining: Math.max(0, 20 - searches.length), message: "Search links prepared. Facebook results must be reviewed and group details entered by an administrator." });
    }

    if (body.action === "saveGroup") {
      const groupName = clean(body.groupName, 180);
      const groupUrl = clean(body.groupUrl, 1000);
      const industry = clean(body.industry, 80);
      const region = clean(body.region, 80);
      const description = clean(body.description, 2500);
      const members = Math.max(0, Math.min(100000000, Number(body.memberCount) || 0));
      const activity = clean(body.activity, 40) || "Unknown";
      if (!groupName || !INDUSTRIES.includes(industry as typeof INDUSTRIES[number]) || !REGIONS.includes(region as typeof REGIONS[number])) {
        return json({ error: "Enter a group name and choose a supported industry and region." }, 400);
      }
      let normalizedUrl = "";
      try { normalizedUrl = normalizeGroupUrl(groupUrl); } catch (error) { return json({ error: error instanceof Error ? error.message : "Invalid group URL." }, 400); }
      const rating = qualify({ name: groupName, description, industry, region, members, activity });
      const saved = await sql`insert into aiw_facebook_groups
        (group_name,group_url,normalized_url,industry,region,description,member_count,activity,qualification_score,priority,qualification_reasons,created_by)
        values(${groupName},${groupUrl},${normalizedUrl},${industry},${region},${description},${members},${activity},${rating.score},${rating.priority},${sql.array(rating.reasons)},${user.id})
        on conflict(normalized_url) do nothing returning id`;
      if (!saved.length) return json({ error: "This group URL already exists in the NEAS acquisition CRM. Existing record was left unchanged." }, 409);
      await sql`insert into aiw_workflow_runs(workflow,status,summary,actor_id)
        values('Facebook group qualification','completed',${groupName+" scored "+rating.score+"/100 ("+rating.priority+")."},${user.id})`;
      return json({ ok: true, id: Number(saved[0].id), qualification: rating }, 201);
    }

    if (body.action === "batchReview") {
      const ids = Array.isArray(body.ids) ? [...new Set(body.ids.map(Number).filter((n) => Number.isSafeInteger(n) && n > 0))].slice(0, 100) : [];
      const decision = clean(body.decision, 20);
      if (!ids.length || !["approved", "rejected"].includes(decision)) return json({ error: "Select groups and choose approve or reject." }, 400);
      const updated = await sql`update aiw_facebook_groups set approval_status=${decision}, reviewed_by=${user.id}, reviewed_at=now(), updated_at=now()
        where id = any(${sql.array(ids)}::bigint[]) and approval_status='pending'
        returning id, group_name`;
      if (!updated.length) return json({ error: "No selected groups were pending review." }, 409);
      let aiwTask: { id: string; runtimeStatus: string } | null = null;
      let aiwWarning: string | null = null;
      if (decision === "approved") {
        try {
          aiwTask = await createWorkforceTask(updated.map((row) => Number(row.id)), user.id);
          await sql`update aiw_facebook_groups set aiw_task_id=${aiwTask.id}::uuid where id=any(${sql.array(updated.map((row) => Number(row.id)))}::bigint[])`;
        } catch (error) {
          aiwWarning = error instanceof Error ? error.message : "AI Workforce task could not be created.";
        }
      }
      await sql`insert into aiw_workflow_runs(workflow,status,summary,actor_id)
        values('Facebook group batch review',${aiwWarning ? "needs_review" : "completed"},${updated.length+" groups "+decision+". "+(aiwTask ? "AI Workforce task "+aiwTask.id+" queued." : aiwWarning || "")},${user.id})`;
      return json({ ok: true, updated: updated.length, decision, aiwTask, aiwWarning });
    }

    if (body.action === "updateMembership") {
      const id = Number(body.id);
      const status = clean(body.status, 40);
      if (!Number.isSafeInteger(id) || !MEMBERSHIP_STATUSES.includes(status as typeof MEMBERSHIP_STATUSES[number])) return json({ error: "Invalid group or membership status." }, 400);
      const questions = clean(body.adminQuestions, 2000);
      const updated = await sql`update aiw_facebook_groups set membership_status=${status},admin_questions=${questions},updated_at=now()
        where id=${id} returning group_name`;
      if (!updated.length) return json({ error: "Group not found." }, 404);
      await sql`insert into aiw_workflow_runs(workflow,status,summary,actor_id)
        values('Facebook membership status update','completed',${updated[0].group_name+" status set to "+status+" by administrator."},${user.id})`;
      return json({ ok: true });
    }

    if (body.action === "convertToLead") {
      const id = Number(body.id);
      const company = clean(body.company, 160);
      const contact = clean(body.contact, 120);
      const email = clean(body.email, 240).toLowerCase();
      const phone = clean(body.phone, 60);
      const service = clean(body.service, 180);
      if (!Number.isSafeInteger(id) || !company || !service) return json({ error: "A group, verified company name and NEAS service interest are required." }, 400);
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Enter a valid business email." }, 400);
      const group = await sql`select id,group_name,approval_status,converted_lead_id from aiw_facebook_groups where id=${id} limit 1`;
      if (!group.length) return json({ error: "Group not found." }, 404);
      if (group[0].approval_status !== "approved") return json({ error: "Approve the group before creating a CRM lead." }, 409);
      if (group[0].converted_lead_id) return json({ error: "This group is already linked to CRM lead #"+group[0].converted_lead_id+"." }, 409);
      const duplicate = await sql`select id,company,email from aiw_leads where lower(company)=lower(${company})
        and (${email}='' or email='' or lower(email)=lower(${email})) order by created_at desc limit 5`;
      if (duplicate.length) return json({ error: "Possible existing CRM lead found. No record was created; review the matches first.", duplicates: duplicate }, 409);
      const inserted = await sql`insert into aiw_leads(company,contact,email,phone,service,source,stage,estimated_value,contact_status,created_by)
        values(${company},${contact},${email},${phone},${service},${"Facebook Group Acquisition: "+group[0].group_name},'new',0,'unreviewed',${user.id}) returning id`;
      const leadId = Number(inserted[0].id);
      await sql`update aiw_facebook_groups set converted_lead_id=${leadId},updated_at=now() where id=${id} and converted_lead_id is null`;
      await sql`insert into aiw_workflow_runs(workflow,status,summary,lead_id,actor_id)
        values('Facebook group to CRM lead','completed',${company+" added from approved Facebook group "+group[0].group_name},${leadId},${user.id})`;
      return json({ ok: true, leadId });
    }

    return json({ error: "Unknown action." }, 400);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Facebook group acquisition request failed." }, 500);
  }
}
