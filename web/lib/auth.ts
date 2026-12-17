import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { accountStore, userById } from "./accounts";
import { loadConfig } from "./config";
import { signingKey, verifyKeys } from "./session-key";

const COOKIE = "neas_session";
export type SessionUser = { id: number; email: string; name: string; phone: string | null; role: "customer" | "admin" };

export async function createSession(userId: number) {
  const claims = accountStore() === "d1" ? { uid: userId, st: "d1" } : { uid: userId };
  const token = await new SignJWT(claims).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("30d").sign(signingKey());
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
}

export async function clearSession() {
  (await cookies()).delete(COOKIE);
}

export async function getUser(): Promise<SessionUser | null> {
  await loadConfig().catch(() => {});
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;

  let keys: Uint8Array[];
  try {
    keys = verifyKeys();
  } catch {
    // Missing session configuration must never turn an anonymous request into a 500.
    return null;
  }

  let uid: number | null = null;
  for (const key of keys) {
    try {
      const { payload } = await jwtVerify(token, key);
      // A session is only valid for the account store that issued it (lib/accounts.ts).
      const issuedBy = payload.st === "d1" ? "d1" : "pg";
      if (issuedBy !== accountStore()) break;
      uid = Number(payload.uid);
      break;
    } catch {
      // Invalid or expired session tokens are unauthenticated.
    }
  }

  if (uid === null || !Number.isSafeInteger(uid)) return null;
  return (await userById(uid)) as SessionUser | null;
}
