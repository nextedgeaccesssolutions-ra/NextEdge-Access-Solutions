export function isHttpsImageReference(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const candidate = value.trim();
  if (!candidate) return false;

  // Root-relative paths are resolved against the site's HTTPS canonical origin.
  if (candidate.startsWith("/") && !candidate.startsWith("//")) return true;

  try {
    const parsed = new URL(candidate);
    return parsed.protocol === "https:" && parsed.hostname.length > 0;
  } catch {
    return false;
  }
}
