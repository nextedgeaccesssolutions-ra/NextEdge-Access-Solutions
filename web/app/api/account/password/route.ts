import bcrypt from "@/lib/bcrypt";
import { passwordHashOf, setPasswordHash } from "@/lib/accounts";
import { getUser } from "@/lib/auth";
import { bad, ok } from "@/lib/http";
export async function POST(req: Request) {
  const u = await getUser();
  if (!u) return bad("Please log in.", 401);
  const b = await req.json().catch(() => ({}));
  const cur = typeof b.current === "string" ? b.current : "", next = typeof b.password === "string" ? b.password : "";
  if (next.length < 8 || next.length > 200) return bad("New password must be at least 8 characters.");
  const current = await passwordHashOf(u.id);
  if (current && !(await bcrypt.compare(cur, current))) return bad("Your current password is incorrect.", 401);
  await setPasswordHash(u.id, await bcrypt.hash(next, 12));
  return ok({ ok: true });
}
