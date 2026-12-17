import { beforeEach, describe, expect, it, vi } from "vitest";

const sql = vi.fn();
vi.mock("@/lib/db", () => ({ sql: (...a: unknown[]) => sql(...a) }));
const readPhoto = vi.fn();
vi.mock("@/lib/photo-store", () => ({ readPhoto: (id: string) => readPhoto(id) }));

const ID = "0123456789abcdef";
const call = async (id: string) => {
  const { GET } = await import("./route");
  return GET(new Request("https://x/api/img/" + id), { params: Promise.resolve({ id }) });
};

describe("public product photo", () => {
  beforeEach(() => { vi.resetModules(); sql.mockReset(); readPhoto.mockReset(); });

  it("serves the photo from R2 without touching the database", async () => {
    readPhoto.mockResolvedValueOnce({ mime: "image/png", data: new Uint8Array([1, 2, 3]).buffer });
    const res = await call(ID);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3]));
    expect(sql).not.toHaveBeenCalled();
  });

  it("falls back to the database when the photo is not in R2", async () => {
    readPhoto.mockResolvedValueOnce(null);
    sql.mockResolvedValueOnce([{ mime: "image/jpeg", data: Buffer.from([9]) }]);
    const res = await call(ID);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/jpeg");
  });

  it("answers 503, not a cached error, when neither R2 nor the database has it", async () => {
    readPhoto.mockResolvedValueOnce(null);
    sql.mockRejectedValueOnce(new Error("database unavailable"));
    const res = await call(ID);
    expect(res.status).toBe(503);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("rejects ids that are not 16 hex characters", async () => {
    const res = await call("../etc");
    expect(res.status).toBe(404);
    expect(readPhoto).not.toHaveBeenCalled();
  });
});
