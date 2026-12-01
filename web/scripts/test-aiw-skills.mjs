import assert from "node:assert/strict";
import test from "node:test";
import { resolveAiwSpecialistPermission } from "../lib/aiw-authority.ts";
import { getAiwSkill, listAiwSkills } from "../lib/aiw-skills.ts";

const SPECIALIST_IDS = [
  "JARVIS", "SALES", "MARKETING", "CONTENT", "SKILLS", "PERFORMANCE",
  "AUTHORITY", "APPROACH", "HUMAN", "EMPATHY", "PRO", "ENGINEERING",
  "QUALIFY", "QUALITY", "INTEGRITY", "ADVANCED", "MODELS", "BRANCHES",
  "CODE", "FINANCE", "CUSTOMER", "PROJECTS", "AUDIT",
];

const EXPECTED_SKILL_BY_SPECIALIST = {
  JARVIS: "executive-orchestration",
  SALES: "proposal-bid-commercial",
  MARKETING: "marketing-seo-demand",
  CONTENT: "marketing-seo-demand",
  SKILLS: "agent-quality-integrity",
  PERFORMANCE: "agent-quality-integrity",
  AUTHORITY: "agent-quality-integrity",
  APPROACH: "marketing-seo-demand",
  HUMAN: "client-relationship-service",
  EMPATHY: "client-relationship-service",
  PRO: "client-relationship-service",
  ENGINEERING: "cost-estimation-cash-discipline",
  QUALIFY: "proposal-bid-commercial",
  QUALITY: "rope-access-technical-hseq",
  INTEGRITY: "agent-quality-integrity",
  ADVANCED: "renewable-wind-project-intelligence",
  MODELS: "ai-gateway-reliability",
  BRANCHES: "renewable-wind-project-intelligence",
  CODE: "ai-gateway-reliability",
  FINANCE: "cost-estimation-cash-discipline",
  CUSTOMER: "client-relationship-service",
  PROJECTS: "cost-estimation-cash-discipline",
  AUDIT: "agent-quality-integrity",
};

const EXPECTED_WORKFORCE_ID_BY_SPECIALIST = {
  JARVIS: "orchestrator",
  SALES: "lead-qualifier",
  MARKETING: "marketing-strategy",
  CONTENT: "content",
  SKILLS: "knowledge",
  PERFORMANCE: "agent-quality",
  AUTHORITY: "integrity",
  APPROACH: "outreach",
  HUMAN: "human-interaction",
  EMPATHY: "human-interaction",
  PRO: "outreach",
  ENGINEERING: "rope-access",
  QUALIFY: "contracts",
  QUALITY: "hseq",
  INTEGRITY: "integrity",
  ADVANCED: "model-router",
  MODELS: "model-router",
  BRANCHES: "orchestrator",
  CODE: "code-engineer",
  FINANCE: "finance",
  CUSTOMER: "relationship",
  PROJECTS: "offshore-power",
  AUDIT: "agent-quality",
};



test("skill registry exposes a substantial, unique skill library", () => {
  const skills = listAiwSkills();
  assert.ok(skills.length >= 10);
  assert.ok(skills.some((skill) => skill.id === "ai-gateway-reliability"));
  assert.equal(new Set(skills.map((skill) => skill.id)).size, skills.length);
  for (const skill of skills) {
    assert.ok(skill.name.length > 5);
    assert.ok(skill.description.length > 20);
    assert.ok(skill.agentIds.length > 0);
  }
});

test("all 23 specialists resolve through explicit skills and authority mappings", () => {
  assert.equal(SPECIALIST_IDS.length, 23);
  for (const agent of SPECIALIST_IDS) {
    const skill = getAiwSkill(agent);
    assert.equal(skill.id, EXPECTED_SKILL_BY_SPECIALIST[agent], `${agent} must retain its documented primary skill`);
    assert.ok(skill.agentIds.includes(agent), `${agent} must have an explicit skill assignment`);
    assert.ok(skill.instructions.trim().length > 200, agent);

    const defaultDecision = resolveAiwSpecialistPermission(agent, null);
    assert.equal(defaultDecision.workforceAgentId, EXPECTED_WORKFORCE_ID_BY_SPECIALIST[agent], `${agent} must retain its explicit authority ID mapping`);
    assert.ok(defaultDecision.workforceAgentId, `${agent} must map to a server-side authority ID`);

    const missingSavedAuthority = resolveAiwSpecialistPermission(agent, {
      updatedAt: "2026-11-22T00:00:00.000Z",
      agents: [],
    });
    assert.equal(missingSavedAuthority.allowed, false, `${agent} must fail closed when saved authority is missing`);
  }
});

test("all 23 specialists fail closed when disabled or observe-only", () => {
  for (const specialist of SPECIALIST_IDS) {
    const baseline = resolveAiwSpecialistPermission(specialist, null);
    assert.ok(baseline.workforceAgentId, `${specialist} must resolve to an authority ID`);

    const disabled = resolveAiwSpecialistPermission(specialist, {
      updatedAt: "2026-11-28T00:00:00.000Z",
      agents: [{ id: baseline.workforceAgentId, enabled: false, authority: "execute_approved" }],
    });
    assert.equal(disabled.allowed, false, `${specialist} must fail closed when disabled`);

    const observeOnly = resolveAiwSpecialistPermission(specialist, {
      updatedAt: "2026-11-28T00:00:00.000Z",
      agents: [{ id: baseline.workforceAgentId, enabled: true, authority: "observe" }],
    });
    assert.equal(observeOnly.allowed, false, `${specialist} must fail closed when observe-only`);
  }
});

test("all 23 specialists fail closed when saved authority contains an unknown enum value", () => {
  for (const specialist of SPECIALIST_IDS) {
    const baseline = resolveAiwSpecialistPermission(specialist, null);
    assert.ok(baseline.workforceAgentId, `${specialist} must map to an authority ID`);

    const invalidAuthority = resolveAiwSpecialistPermission(specialist, {
      updatedAt: "2026-11-29T00:00:00.000Z",
      agents: [{ id: baseline.workforceAgentId, enabled: true, authority: "unrecognized_authority" }],
    });
    assert.equal(invalidAuthority.allowed, false, `${specialist} must fail closed for an unknown authority level`);
  }
});

test("unknown specialists do not silently inherit the executive skill", () => {
  assert.throws(
    () => getAiwSkill("NOT_A_SPECIALIST"),
    /No documented AI Workforce skill is registered/,
  );
});

test("model and code specialists resolve to the AI Gateway reliability skill", () => {
  assert.equal(getAiwSkill("MODELS").id, "ai-gateway-reliability");
  assert.equal(getAiwSkill("CODE").id, "ai-gateway-reliability");
});

test("skill metadata returned to UI excludes private prompt instructions", () => {
  for (const skill of listAiwSkills()) {
    assert.equal("instructions" in skill, false);
  }
});
