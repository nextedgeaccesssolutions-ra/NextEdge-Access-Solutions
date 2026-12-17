import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createUser, idRoleByEmail, idRoleByProvider, linkProvider } from "@/lib/accounts";
import { createSession } from "@/lib/auth";
import { hasStrongSessionSecret } from "@/lib/session-key";
import { loadConfig } from "@/lib/config";
import { enabled, fetchIdentity, isProvider } from "@/lib/oauth";

export async function GET(req: Request, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  const url = new URL(req.url);
  const fail = (msg: string) => NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(msg)}`, req.url));
  if (!isProvider(provider)) return fail("This sign-in option isn't available.");
  if (!hasStrongSessionSecret()) return fail("Sign-in is temporarily unavailable. Please try again later.");

  // Same hydration as the start route: the token exchange below needs the client secret too.
  await loadConfig().catch(() => {});
  if (!enabled(provider)) return fail("This sign-in option isn't available.");
  const jar = await cookies();
  let saved: { state?: string; provider?: string; next?: string } = {};
  try { saved = JSON.parse(jar.get("neas_oauth")?.value ?? "{}"); } catch {}
  jar.delete("neas_oauth");
  if (url.searchParams.get("error")) return fail("Sign-in was cancelled.");
  const code = url.searchParams.get("code");
  if (!code || !saved.state || saved.state !== url.searchParams.get("state") || saved.provider !== provider) return fail("Sign-in expired. Please try again.");

  let who;
  try { who = await fetchIdentity(req, provider, code); } catch (e) { return fail((e as Error).message); }

  let user = await idRoleByProvider(provider, who.providerId);
  if (!user) {
    const byEmail = await idRoleByEmail(who.email);
    if (byEmail) {
      // Never auto-link a social login to an admin, and only trust Google (which we require to be
      // email-verified) for linking to an existing customer. Facebook does not guarantee a verified email.
      if (byEmail.role === "admin") return fail("This email belongs to a staff account. Please use the admin login.");
      if (provider !== "google") return fail("An account with this email already exists. Log in with your email and password.");
      await linkProvider(byEmail.id, provider, who.providerId);
      user = byEmail;
    } else {
      user = await createUser({ email: who.email, name: who.name.slice(0, 160), role: "customer", provider: { name: provider, id: who.providerId } });
    }
  }
  if (user.role === "admin") return fail("Staff accounts must use the admin login.");
  await createSession(user.id);
  return NextResponse.redirect(new URL(saved.next || "/store", req.url));
}
