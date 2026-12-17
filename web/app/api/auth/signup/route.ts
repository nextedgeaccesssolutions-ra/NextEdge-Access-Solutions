import bcrypt from "@/lib/bcrypt";
import { createUser, idRoleByEmail } from "@/lib/accounts";
import { createSession } from "@/lib/auth";
import { hasStrongSessionSecret } from "@/lib/session-key";
import { bad, ok, str } from "@/lib/http";
import { rateLimitRequest } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const limited = rateLimitRequest(req, "auth-signup", 5, 60 * 60_000);
  if (limited) return limited;
  if (!hasStrongSessionSecret()) {
    return bad("Account registration is temporarily unavailable. Please try again shortly.", 503);
  }

  const rawBody = await req.json().catch(() => ({}));
  const b: Record<string, unknown> = rawBody && typeof rawBody === "object" && !Array.isArray(rawBody) ? rawBody as Record<string, unknown> : {};
  const email = str(b.email, 320)?.toLowerCase();
  const name = str(b.name, 160);
  const phone = str(b.phone, 40);
  const password = typeof b.password === "string" ? b.password : "";
  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return bad("Enter a valid email address.");
  if (!name) return bad("Enter your name or company.");
  if (password.length < 8 || password.length > 200) return bad("Password must be at least 8 characters.");
  if (await idRoleByEmail(email)) return bad("An account with this email already exists. Please log in.", 409);
  const hash = await bcrypt.hash(password, 12);
  const u = await createUser({ email, name, phone, passwordHash: hash, role: "customer" });
  await createSession(u.id);
  return ok({ ok: true, role: "customer" });
}
