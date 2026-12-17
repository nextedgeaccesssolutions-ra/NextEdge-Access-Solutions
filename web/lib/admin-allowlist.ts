/** Emails allowed to hold an admin account, from the ADMIN_GOOGLE_EMAILS secret
 *  (comma separated). Shared by Google admin sign-in and the forgot-password setup. */
export function adminAllowlist(raw = process.env.ADMIN_GOOGLE_EMAILS): Set<string> {
  return new Set((raw || "").split(",").map((v) => v.trim().toLowerCase()).filter(Boolean));
}

export function isAllowlistedAdmin(email: string): boolean {
  return adminAllowlist().has(email.trim().toLowerCase());
}
