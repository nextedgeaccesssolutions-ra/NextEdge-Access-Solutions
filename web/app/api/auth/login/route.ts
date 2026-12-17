import bcrypt from "@/lib/bcrypt";
import { loginRowByEmail } from "@/lib/accounts";
import { createSession } from "@/lib/auth";
import { hasStrongSessionSecret } from "@/lib/session-key";
import { bad, ok, str } from "@/lib/http";
import { rateLimitRequest } from "@/lib/rate-limit";

// Precomputed so no hashing runs at module load (costly CPU on Workers, and it
// crashed the route before the random source was set).
const DUMMY_HASH = "$2b$12$kAEM60H.BPct8Dz11XMvIefAa8EhpGH3KBAxhfTe9UJ9hYMAqbUBS";

export async function POST(req: Request) {
  const limited = rateLimitRequest(req, "auth-login", 10, 15 * 60_000);
  if (limited) return limited;
  if (!hasStrongSessionSecret()) {
    return bad("The sign-in service is temporarily unavailable. Please try again shortly.", 503);
  }

  try {
    const rawBody = await req.json().catch(() => ({}));
    const b: Record<string, unknown> = rawBody && typeof rawBody === "object" && !Array.isArray(rawBody) ? rawBody as Record<string, unknown> : {};
    const email = str(b.email, 320)?.toLowerCase();
    const password = typeof b.password === "string" ? b.password : "";

    if (!email || !password) return bad("Enter your email and password.");

    const u = await loginRowByEmail(email);
    const valid = u?.password_hash
      ? await bcrypt.compare(password, u.password_hash)
      : await bcrypt.compare(password, DUMMY_HASH);

    if (!u || !u.password_hash || !valid) {
      return bad("Incorrect email or password. If you had an account before 18 December 2026, use Forgot password to set a new password. If you registered with Google or Facebook, use that sign-in method.", 401);
    }
    if (b.portal === "admin" && u.role !== "admin") {
      return bad("This account does not have admin access.", 403);
    }

    await createSession(u.id);
    return ok({ ok: true, role: u.role });
  } catch (error) {
    // Keep credentials, SQL values, cookies and provider responses out of logs.
    const e = error as { name?: string; code?: string };
    console.error("[auth/login] Authentication request failed", {
      errorName: e?.name || "UnknownError",
      errorCode: e?.code || "NO_CODE",
    });
    return bad("The sign-in service is temporarily unavailable. Please try again shortly.", 503);
  }
}
