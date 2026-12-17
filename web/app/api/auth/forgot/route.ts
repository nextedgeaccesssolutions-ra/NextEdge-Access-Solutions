import { accountStore, createUser, idRoleByEmail } from "@/lib/accounts";
import { isAllowlistedAdmin } from "@/lib/admin-allowlist";
import { bad, ok, str } from "@/lib/http";
import { createResetLink, sendResetEmail, originOf } from "@/lib/reset";
import { rateLimitRequest } from "@/lib/rate-limit";
export async function POST(req: Request) {
  const limited = rateLimitRequest(req, "auth-forgot", 5, 15 * 60_000);
  if (limited) return limited;
  const rawBody = await req.json().catch(() => ({}));
  const b: Record<string, unknown> = rawBody && typeof rawBody === "object" && !Array.isArray(rawBody) ? rawBody as Record<string, unknown> : {};
  const email = str(b.email, 320)?.toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad("Enter a valid email address.");
  let u = await idRoleByEmail(email);
  // Accounts moved to Cloudflare D1 empty, so people who registered before the move
  // have no record yet. Forgot password creates a passwordless account for them
  // (admin for an email on ADMIN_GOOGLE_EMAILS, customer otherwise) and sends the
  // link. The link only reaches that inbox, so nothing is granted until its owner
  // opens it and sets a password. Their old account, copied later, keeps this one.
  if (!u && accountStore() === "d1") {
    const admin = isAllowlistedAdmin(email);
    const name = admin ? "NEAS Admin" : email.split("@")[0].slice(0, 160);
    try { u = await createUser({ email, name, role: admin ? "admin" : "customer" }); }
    catch { u = await idRoleByEmail(email); } // created by a parallel request
  }
  if (u) { const link = await createResetLink(u.id, originOf(req)); await sendResetEmail(email, link); }
  // Same answer whether or not the account exists, so emails can't be discovered.
  return ok({ ok: true });
}
