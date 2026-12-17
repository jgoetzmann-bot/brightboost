import { describe, expect, it, vi } from "vitest";
import request from "supertest";
import app from "../server";

const ping = vi.hoisted(() => vi.fn());
vi.mock("../utils/prisma", () => ({ default: { $queryRaw: ping } }));

describe("public API health probes", () => {
  it("checks the database without leaking errors and recovers on a fresh check", async () => {
    ping.mockResolvedValueOnce([{ ok: 1 }]);
    await request(app).get("/api/ready").expect(200, { status: "ready" });
    ping.mockRejectedValueOnce(new Error("database connection details"));
    await request(app)
      .get("/api/ready")
      .expect("Cache-Control", /no-store/)
      .expect(503, { status: "unavailable" });
    ping.mockResolvedValueOnce([{ ok: 1 }]);
    await request(app).head("/api/ready").expect(200);
  });

  it("keeps liveness independent and shares a bounded probe during an outage", async () => {
    ping.mockClear();
    let recover!: () => void;
    const pending = new Promise<void>((resolve) => {
      recover = resolve;
    });
    ping.mockReturnValueOnce(pending);
    const first = request(app)
      .get("/api/ready")
      .then((res) => res.status);
    await vi.waitFor(() => expect(ping).toHaveBeenCalledOnce());
    await request(app)
      .get("/health")
      .set("Authorization", "Bearer expired")
      .expect(200);
    const second = request(app)
      .get("/api/ready")
      .then((res) => res.status);
    expect(await Promise.all([first, second])).toEqual([503, 503]);
    // A timed-out database call must not accumulate more probes in the pool.
    await request(app).get("/api/ready").expect(503);
    expect(ping).toHaveBeenCalledOnce();
    recover();
    await pending;
    ping.mockResolvedValueOnce([{ ok: 1 }]);
    await request(app).get("/api/ready").expect(200);
    expect(ping).toHaveBeenCalledTimes(2);
  }, 4000);
});
