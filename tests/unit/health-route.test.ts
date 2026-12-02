import { describe, it, expect, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { GET } from "@/app/api/health/route";

describe("GET /api/health", () => {
  it("returns 200 with structured health snapshot, cic_netzero schema, and zero secrets", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("x-request-id")).toBeTruthy();

    const body = (await res.json()) as Record<string, unknown>;
    expect(body.status).toBe("ok");
    expect(body.service).toBe("cic-netzero-web");
    expect(body.dbSchema).toBe("cic_netzero");
    expect(body.requestId).toBeTruthy();

    const raw = JSON.stringify(body);
    expect(raw).not.toContain("SERVICE_ROLE");
    expect(raw).not.toContain("SMTP_PASS");
  });
});
