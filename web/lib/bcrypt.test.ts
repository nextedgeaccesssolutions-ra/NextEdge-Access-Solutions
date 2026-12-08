import { describe, expect, it, vi } from "vitest";

// Mocked so the root test job (which does not install web/ packages) can run it.
const setRandomFallback = vi.fn();
vi.mock("bcryptjs", () => ({ default: { setRandomFallback, compare: vi.fn(), hash: vi.fn() } }));

describe("Workers-safe bcrypt", () => {
  it("gives bcryptjs a Web Crypto random source (Workers has no Node crypto module)", async () => {
    await import("@/lib/bcrypt");
    expect(setRandomFallback).toHaveBeenCalledTimes(1);
    const fallback = setRandomFallback.mock.calls[0][0] as (n: number) => number[];
    const bytes = fallback(16);
    expect(bytes).toHaveLength(16);
    expect(bytes.every((b) => Number.isInteger(b) && b >= 0 && b <= 255)).toBe(true);
    expect(fallback(16)).not.toEqual(bytes);
  });
});
