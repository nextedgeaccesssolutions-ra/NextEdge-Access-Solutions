import { describe, expect, it } from "vitest";
import bcrypt from "@/lib/bcrypt";

describe("Workers-safe bcrypt", () => {
  it("hashes and verifies with the Web Crypto random fallback", async () => {
    const hash = await bcrypt.hash("correct horse", 4);
    expect(await bcrypt.compare("correct horse", hash)).toBe(true);
    expect(await bcrypt.compare("wrong", hash)).toBe(false);
  });

  it("keeps the login route's precomputed dummy hash valid", async () => {
    const dummy = "$2b$12$kAEM60H.BPct8Dz11XMvIefAa8EhpGH3KBAxhfTe9UJ9hYMAqbUBS";
    expect(await bcrypt.compare("not-a-real-password", dummy)).toBe(true);
  });
});
