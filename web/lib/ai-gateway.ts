export const DEFAULT_AI_GATEWAY_MODEL = "openai/gpt-4o-mini";
export const FREE_OPENROUTER_MODEL = "openrouter/free";
export const FREE_GEMINI_MODEL = "gemini-3.8-flash";
export const GROQ_MODEL = "openai/gpt-oss-120b";
export const XAI_GROK_MODEL = "grok-4.7";

export function usesProjectAIGateway(task: string): boolean {
  return task === "specialist" || task === "outreach" || task === "voice";
}

export type AIGatewayResult = { text: string; model: string } | { error: string };
type Provider = "openrouter" | "gemini" | "groq" | "xai" | "vercel";

/** Maps a provider name as stored in the aiw_model_routes registry onto a
 *  runtime this module can actually call. A registry row naming anything else
 *  (omniroute, ollama) has no implementation here, so it is never selected and
 *  can never be enabled by the control plane's health check. */
const REGISTRY_PROVIDERS: Record<string, Provider> = {
  "vercel-ai-gateway": "vercel",
  vercel: "vercel",
  openrouter: "openrouter",
  gemini: "gemini",
  google: "gemini",
  groq: "groq",
  xai: "xai",
  grok: "xai",
};

/** Provider names a registry row may use and still be enableable. Anything else
 *  is denied as provider_not_implemented, so the admin UI lists these. */
export const SUPPORTED_REGISTRY_PROVIDERS: string[] = Object.keys(REGISTRY_PROVIDERS);

export function mapRegistryProvider(value: unknown): Provider | null {
  const key = String(value ?? "").trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(REGISTRY_PROVIDERS, key) ? REGISTRY_PROVIDERS[key] : null;
}

export type RegistrySelection = { provider: Provider; model: string; routeName: string; timeoutMs?: number };

/** Short cache so routing does not add a Supabase round trip to every inference
 *  call. It also bounds how long a toggle takes to take effect across warm
 *  serverless instances, which do not share memory. */
const REGISTRY_CACHE_MS = 60_000;
let registryCache: { at: number; selection: RegistrySelection | null } | null = null;

export function clearRegistryRouteCache(): void {
  registryCache = null;
}

/** Highest-priority enabled route this runtime can serve, or null to leave the
 *  environment configuration in charge.
 *
 *  Routing must never be the reason inference fails, so every failure here —
 *  Supabase unconfigured, unreachable, or holding only unsupported providers —
 *  resolves to null and falls back to the previous env-driven behaviour. */
async function readEnabledRoutes(fetchImpl: typeof fetch): Promise<Array<Record<string, unknown>>> {
  // Read at call time, not module load, so tests and a late-bound environment
  // both see the current configuration.
  const key = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!key) return [];
  const base = process.env.SUPABASE_URL || "https://smlxekhbaefbvdbfxpew.supabase.co";
  const response = await fetchImpl(
    `${base}/rest/v1/aiw_model_routes?enabled=eq.true&select=route_name,provider,model,priority,timeout_ms&order=priority.asc`,
    { cache: "no-store", headers: { apikey: key, authorization: `Bearer ${key}`, "content-type": "application/json" } },
  );
  if (!response.ok) return [];
  const raw = await response.text();
  return raw ? JSON.parse(raw) as Array<Record<string, unknown>> : [];
}

export async function selectRegistryRoute(now: number = Date.now(), fetchImpl: typeof fetch = fetch): Promise<RegistrySelection | null> {
  if (registryCache && now - registryCache.at < REGISTRY_CACHE_MS) return registryCache.selection;
  let selection: RegistrySelection | null = null;
  try {
    const rows = await readEnabledRoutes(fetchImpl);
    for (const row of rows ?? []) {
      const provider = mapRegistryProvider(row.provider);
      const model = String(row.model ?? "").trim();
      if (!provider || !model) continue;
      const timeoutCandidate = Number(row.timeout_ms);
      const timeoutMs = Number.isFinite(timeoutCandidate) && timeoutCandidate >= 1_000 && timeoutCandidate <= 60_000
        ? Math.trunc(timeoutCandidate)
        : undefined;
      selection = { provider, model, routeName: String(row.route_name ?? ""), ...(timeoutMs ? { timeoutMs } : {}) };
      break;
    }
  } catch {
    selection = null;
  }
  registryCache = { at: now, selection };
  return selection;
}
type UnknownRecord = Record<string, unknown>;
const record = (value: unknown): UnknownRecord | null =>
  value !== null && typeof value === "object" && !Array.isArray(value) ? value as UnknownRecord : null;

function collectText(value: unknown, depth = 0): string {
  if (depth > 6 || value == null) return "";
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map((part) => collectText(part, depth + 1)).filter(Boolean).join("\n");
  const item = record(value);
  if (!item) return "";
  for (const key of ["text", "output_text", "content", "parts"]) {
    const candidate = item[key];
    if (typeof candidate === "string" && candidate.trim()) return candidate;
    if (Array.isArray(candidate) || record(candidate)) {
      const nested = collectText(candidate, depth + 1);
      if (nested.trim()) return nested;
    }
  }
  return "";
}

/** Extract user-facing answer text only; never substitute private reasoning for an answer. */
export function extractGatewayText(payload: unknown): string {
  const root = record(payload);
  if (!root) return "";
  if (typeof root.output_text === "string" && root.output_text.trim()) return root.output_text.trim();
  const choices = Array.isArray(root.choices) ? root.choices : [];
  for (const choice of choices) {
    const item = record(choice);
    const message = record(item?.message);
    const delta = record(item?.delta);
    const content = collectText(message?.content ?? message?.output_text ?? item?.text ?? delta?.content);
    if (content.trim()) return content.trim();
  }
  const output = Array.isArray(root.output) ? root.output : [];
  for (const entry of output) {
    const item = record(entry);
    const content = collectText(item?.content ?? item?.text);
    if (content.trim()) return content.trim();
  }
  const content = collectText(root.content);
  if (content.trim()) return content.trim();
  const candidates = Array.isArray(root.candidates) ? root.candidates : [];
  for (const candidate of candidates) {
    const item = record(candidate);
    const message = record(item?.content);
    const parts = collectText(message?.parts);
    if (parts.trim()) return parts.trim();
  }
  return "";
}

async function generateProviderText(
  provider: Exclude<Provider, "vercel">,
  input: { system: string; user: string },
  apiKey: string,
  fetchImpl: typeof fetch,
  modelOverride?: string,
  requestOptions: { maxTokens?: number; timeoutMs?: number } = {},
): Promise<AIGatewayResult> {
  const isOpenRouter = provider === "openrouter";
  const isGemini = provider === "gemini";
  const isGroq = provider === "groq";
  const url = isOpenRouter
    ? "https://openrouter.ai/api/v1/chat/completions"
    : isGemini
      ? "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"
      : isGroq
        ? "https://api.groq.com/openai/v1/chat/completions"
        : "https://api.x.ai/v1/chat/completions";
  const model = modelOverride?.trim() || (isOpenRouter ? FREE_OPENROUTER_MODEL : isGemini ? FREE_GEMINI_MODEL : isGroq ? GROQ_MODEL : XAI_GROK_MODEL);
  const providerName = isOpenRouter ? "OpenRouter" : isGemini ? "Gemini" : isGroq ? "Groq" : "xAI Grok";
  try {
    const response = await fetchImpl(url, {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
        ...(isOpenRouter ? { "http-referer": process.env.SITE_URL || "https://www.nextedge-access-solutions.com", "x-title": "NEAS AI Workforce" } : {}),
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: input.system },
          { role: "user", content: input.user },
        ],
        max_tokens: requestOptions.maxTokens ?? 1600,
        temperature: 0.3,
      }),
      signal: AbortSignal.timeout(requestOptions.timeoutMs ?? 45_000),
    });
    const payload = await response.json().catch(() => ({})) as UnknownRecord;
    if (!response.ok) {
      const errorObject = record(payload.error);
      if (response.status === 401 || response.status === 403) return { error: `${providerName} rejected the server-side API key. Verify the key in Vercel environment variables.` };
      if (response.status === 402) return { error: `${providerName} account credits or quota are exhausted.` };
      if (response.status === 429) return { error: `${providerName} rate limit or account quota reached.` };
      return { error: `${providerName} inference failed (${response.status}): ${String(errorObject?.message ?? "provider request failed").slice(0, 180)}` };
    }
    const text = extractGatewayText(payload);
    return text
      ? { text, model: `${provider}:${model}` }
      : { error: `${providerName} returned no usable answer text. No response was saved.` };
  } catch {
    return { error: `Could not reach the configured ${provider} API or the request timed out. No alternate provider was used.` };
  }
}

/** Classifies an OpenRouter failure as one the configured Groq fallback should
 *  carry, returning a short reason for the surfaced model label, or null to let
 *  the original error stand.
 *
 *  Capacity, quota and routing failures qualify. That includes the 404 OpenRouter
 *  returns when every endpoint for a model is filtered out by the account's
 *  data-policy or guardrail settings ("0 endpoints out of N requested are
 *  available"). That condition is persistent rather than transient, and it
 *  previously failed the whole call — so specialist, outreach and voice inference
 *  broke while a healthy Groq fallback sat configured and unused.
 *
 *  A rejected API key deliberately does not qualify. That is a configuration
 *  fault an administrator needs to see and fix, not one to mask behind a silent
 *  provider switch. A timeout does not qualify either: the provider timeout is
 *  45s and the calling routes cap at 60s, so a second attempt would exceed the
 *  function budget and fail anyway. */
export function openRouterFailoverReason(error: string): string | null {
  if (/rejected the server-side API key/i.test(error)) return null;
  if (/rate limit|account quota|credits or quota are exhausted/i.test(error)) return "OpenRouter quota";
  if (/endpoints out of|no endpoints|data policy|guardrail/i.test(error)) return "OpenRouter had no eligible endpoints";
  if (/inference failed \((?:404|409|5\d\d)\)/i.test(error)) return "OpenRouter failure";
  return null;
}

export async function generateAIGatewayText(
  input: { system: string; user: string },
  options: {
    token?: string;
    request?: Request;
    apiKey?: string;
    model?: string;
    provider?: Provider;
    providerApiKey?: string;
    fetchImpl?: typeof fetch;
    maxTokens?: number;
    timeoutMs?: number;
  } = {},
): Promise<AIGatewayResult> {
  const fetchImpl = options.fetchImpl ?? fetch;
  // An explicit provider (a health check probing one specific route, or a test)
  // bypasses the registry entirely. Otherwise the enabled routes decide, and the
  // environment configuration remains the fallback when none applies.
  const registry = options.provider ? null : await selectRegistryRoute(Date.now(), fetchImpl);
  const configuredProvider = options.provider ?? registry?.provider ?? (process.env.NEAS_AI_PROVIDER?.trim() || (process.env.OPENROUTER_API_KEY?.trim() ? "openrouter" : "vercel"));
  if (!["openrouter", "gemini", "groq", "xai", "vercel"].includes(configuredProvider)) {
    return { error: "NEAS_AI_PROVIDER must be set to openrouter, gemini, groq, xai or vercel. No inference request was sent." };
  }
  const provider = configuredProvider as Provider;
  // Only honour the registry's model when its provider is the one being used,
  // so a model name is never sent to a runtime it does not belong to.
  const registryModel = registry && registry.provider === provider ? registry.model : undefined;
  // Treat the saved route timeout as a hard upper bound. An explicit caller timeout may be shorter, never longer.
  const explicitTimeoutMs = Number.isFinite(options.timeoutMs) && (options.timeoutMs ?? 0) > 0 ? options.timeoutMs : undefined;
  const timeoutMs = registry?.timeoutMs
    ? Math.min(explicitTimeoutMs ?? registry.timeoutMs, registry.timeoutMs)
    : explicitTimeoutMs;
  const requestOptions = { ...options, ...(timeoutMs ? { timeoutMs } : {}) };

  if (provider !== "vercel") {
    const keyName = provider === "openrouter" ? "OPENROUTER_API_KEY"
      : provider === "gemini" ? "GEMINI_API_KEY"
      : provider === "groq" ? "GROQ_API_KEY" : "XAI_API_KEY";
    const apiKey = (options.providerApiKey ?? process.env[keyName] ?? "").trim();
    if (!apiKey) {
      return { error: `NEAS AI provider is set to ${provider}, but ${keyName} is missing. Add the key as a Vercel server-side environment variable. No provider fallback was used.` };
    }
    // Direct provider billing is separate from the Vercel project budget. OpenRouter failover is limited to the explicitly configured Groq key; it never falls back from Vercel OIDC or changes the selected provider for other errors.
    const primary = await generateProviderText(provider, input, apiKey, fetchImpl, registryModel, requestOptions);
    if (provider === "openrouter" && "error" in primary) {
      const failoverReason = openRouterFailoverReason(primary.error);
      if (failoverReason) {
        const groqKey = (process.env.GROQ_API_KEY ?? "").trim();
        if (!groqKey) return { error: `${primary.error} Automatic Groq fallback is not configured because GROQ_API_KEY is missing.` };
        const fallback = await generateProviderText("groq", input, groqKey, fetchImpl, undefined, requestOptions);
        if (!("error" in fallback)) return { ...fallback, model: `${fallback.model} (automatic fallback after ${failoverReason})` };
        return { error: `${primary.error} Groq fallback also failed: ${fallback.error}` };
      }
    }
    return primary;
  }

  // Vercel Functions expose the deployment OIDC token on the incoming Request.
  const token = options.token ?? options.request?.headers.get("x-vercel-oidc-token") ?? process.env.VERCEL_OIDC_TOKEN;
  const apiKey = options.apiKey ?? process.env.AI_GATEWAY_API_KEY;
  const model = options.model ?? registryModel ?? DEFAULT_AI_GATEWAY_MODEL;

  // Static Gateway keys are intentionally rejected so the project OIDC budget remains enforceable.
  if (apiKey) {
    return { error: "NEAS AI Gateway is configured for project OIDC billing. Remove AI_GATEWAY_API_KEY so the monthly project budget can enforce its limit." };
  }
  if (!token) {
    return { error: "NEAS AI Gateway is not available in this runtime: the Vercel project OIDC token is missing. No direct-provider fallback was attempted because it would bypass the approved project budget." };
  }

  try {
    const gatewayRequest = () => fetchImpl("https://ai-gateway.vercel.sh/v1/chat/completions", {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: input.system },
          { role: "user", content: input.user },
        ],
        max_tokens: options.maxTokens ?? 4000,
      }),
      signal: AbortSignal.timeout(requestOptions.timeoutMs ?? 45_000),
    });
    let response = await gatewayRequest();
    // Retry one short, transient 429 in-place. Respect Retry-After, but keep the
    // extra wait bounded so voice callers are not left hanging for long windows.
    if (response.status === 429) {
      const retryAfter = response.headers.get("retry-after");
      const seconds = retryAfter ? Number(retryAfter) : Number.NaN;
      const dateDelay = retryAfter && !Number.isFinite(seconds) ? Date.parse(retryAfter) - Date.now() : Number.NaN;
      const delayMs = Number.isFinite(seconds) ? seconds * 1000
        : Number.isFinite(dateDelay) ? dateDelay : 400;
      if (delayMs >= 0 && delayMs <= 1200) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        response = await gatewayRequest();
      }
    }
    const payload = await response.json().catch(() => ({})) as UnknownRecord;
    if (!response.ok) {
      const errorObject = record(payload.error);
      if (response.status === 402) return { error: "NEAS AI Gateway rejected the request because the monthly project budget or available Gateway credits are exhausted. No alternate provider was used." };
      if (response.status === 401 || response.status === 403) return { error: "NEAS AI Gateway rejected Vercel project authentication. Verify AI Gateway access and OIDC federation for this Vercel project." };
      if (response.status === 429) return { error: "NEAS AI Gateway rate limit reached. Please retry later; no alternate provider was used." };
      return { error: "NEAS AI Gateway request failed (" + response.status + "): " + String(errorObject?.message ?? "Gateway request failed").slice(0, 240) };
    }
    const text = extractGatewayText(payload);
    if (text) return { text, model };
    const choices = Array.isArray(payload.choices) ? payload.choices : [];
    const firstChoice = record(choices[0]);
    const finishReason = String(firstChoice?.finish_reason ?? "not supplied").slice(0, 60);
    const usage = record(payload.usage);
    const completionDetails = record(usage?.completion_tokens_details ?? usage?.output_tokens_details);
    const reasoningTokens = Number(completionDetails?.reasoning_tokens ?? 0);
    const tokenDiagnostic = Number.isFinite(reasoningTokens) && reasoningTokens > 0 ? "; reasoning tokens: " + reasoningTokens : "";
    const requestId = String(response.headers.get("x-request-id") ?? payload.id ?? "not supplied").slice(0, 100);
    return { error: "NEAS AI Gateway returned a successful response but no recognised text content (finish reason: " + finishReason + "; request: " + requestId + tokenDiagnostic + "). The response was not saved. Please retry or inspect the Gateway response format." };
  } catch {
    return { error: "Could not reach NEAS AI Gateway or the request timed out. No alternate provider was used." };
  }
}
