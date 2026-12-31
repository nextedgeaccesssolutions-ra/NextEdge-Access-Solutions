import { appendFileSync } from "node:fs";

const baseUrl = new URL(
  process.env.NEAS_BASE_URL || "https://www.nextedge-access-solutions.com"
);
const timeoutMs = 15_000;
// GitHub-hosted runners can receive Cloudflare Bot Fight challenges even
// while the public site is healthy. A User-Agent-based WAF exception is not
// an authentication control and must not be used. Treat a challenge as an
// access/monitoring failure: origin availability remains unverified.
const userAgent = "NEAS-Production-Health-Monitor/1.1";
const maxAttempts = 3;
const checks = [
  { path: "/", contains: "NextEdge Access Solutions" },
  { path: "/services", contains: "Our Services" },
  { path: "/about" },
  { path: "/contact" },
  { path: "/partners" },
  { path: "/our-clients" },
  { path: "/store", contains: "NEAS ONLINE STORE" },
  { path: "/sitemap.xml", contains: "<urlset" },
  { path: "/robots.txt", contains: "Sitemap:" },
  {
    path: "/api/health",
    validate: body => {
      const data = JSON.parse(body);
      return data.ok === true && data.database === "ok";
    },
  },
];

const results = [];
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function request(path) {
  const url = new URL(path, baseUrl);
  let lastError = "unknown error";
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await fetch(url, {
        redirect: "follow",
        signal: AbortSignal.timeout(timeoutMs),
        headers: { "user-agent": userAgent, accept: "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8" },
      });
      const body = await response.text();
      if (!response.ok) {
        const challenged =
          response.status === 403 &&
          (response.headers.get("cf-mitigated") === "challenge" ||
            /just a moment/i.test(body.slice(0, 2000)));
        throw new Error(
          challenged
            ? "Cloudflare bot challenge blocked this monitor (HTTP 403); origin health is UNVERIFIED, not confirmed down. Configure a narrowly scoped authenticated monitoring path; do not bypass WAF by User-Agent."
            : "HTTP " + response.status
        );
      }
      return { response, body };
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      if (attempt < maxAttempts) await sleep(1_500 * attempt);
    }
  }
  throw new Error("failed after " + maxAttempts + " attempts: " + lastError);
}

async function checkRoute(check) {
  try {
    const result = await request(check.path);
    if (
      check.contains &&
      !result.body.toLowerCase().includes(check.contains.toLowerCase())
    ) {
      throw new Error(
        "HTTP " +
          result.response.status +
          ', expected page marker "' +
          check.contains +
          '" missing'
      );
    }
    if (check.validate && !check.validate(result.body)) {
      throw new Error("health endpoint did not report ok=true and database=ok");
    }
    return { path: check.path, ok: true, status: result.response.status };
  } catch (error) {
    return {
      path: check.path,
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

for (const check of checks) {
  const result = await checkRoute(check);
  results.push(result);
  console.log(
    (result.ok ? "PASS " : "FAIL ") +
      result.path +
      (result.ok ? " " + result.status : ": " + result.error)
  );
}

const store = results.find(item => item.path === "/store");
if (store && store.ok) {
  try {
    const result = await request("/store");
    const productPath = result.body.match(
      /href=["'](\/store\/p\/[A-Za-z0-9_-]+)["']/i
    )?.[1];
    if (!productPath) throw new Error("no product detail link found on /store");
    const product = await request(productPath);
    if (!/"seller"\s*:/.test(product.body))
      throw new Error("product JSON-LD seller field missing");
    results.push({
      path: productPath,
      ok: true,
      status: product.response.status,
    });
    console.log(
      "PASS " +
        productPath +
        " " +
        product.response.status +
        " (seller structured data)"
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    results.push({ path: "/store/product-detail", ok: false, error: message });
    console.log("FAIL /store/product-detail: " + message);
  }
}

const failures = results.filter(item => !item.ok);
const monitorBlocked = failures.some(item =>
  /origin health is UNVERIFIED/i.test(item.error || "")
);
const verdict = monitorBlocked ? "blocked" : failures.length ? "fail" : "pass";
const summary = failures.length
  ? failures.map(item => item.path + ": " + item.error).join("; ")
  : "All " + results.length + " production checks passed";

if (process.env.GITHUB_OUTPUT) {
  appendFileSync(
    process.env.GITHUB_OUTPUT,
    "summary=" + summary.replace(/[\r\n]/g, " ") + "\n"
  );
  appendFileSync(
    process.env.GITHUB_OUTPUT,
    "verdict=" + verdict + "\n"
  );
}
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    "## NEAS production health\n\n- Target: " +
      baseUrl.origin +
      "\n- Result: " +
      (verdict === "blocked" ? "MONITORING BLOCKED — ORIGIN UNVERIFIED" : failures.length ? "FAILED" : "HEALTHY") +
      "\n- " +
      summary +
      "\n"
  );
}
console.log(
  "\nNEAS production health: " +
    (verdict === "blocked" ? "MONITORING BLOCKED — ORIGIN UNVERIFIED" : failures.length ? "FAILED" : "HEALTHY") +
    " — " +
    summary
);
if (failures.length) process.exitCode = 1;
