import { beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { GET as mediaGet } from "@/app/media/[...path]/route";
import { resolveSafePublicImageUrl } from "@/features/articles/sanitize";
import { resolvePublicAssetUrl } from "@/lib/format";
import {
  buildPublicMediaRouteUrl,
  sanitizeMediaObjectSegments,
} from "@/lib/storage/public-media";

describe("Storage Portability & Media Route Handler", () => {
  beforeAll(() => {
    process.env.DATA_SOURCE = "mock";
  });

  it("normalizes Supabase storage URLs and storage: URIs to domain-independent /media paths", () => {
    expect(buildPublicMediaRouteUrl("media/2026-12/test.png")).toBe(
      "/media/cic-netzero-public/media/2026-12/test.png",
    );

    expect(
      resolvePublicAssetUrl("/media/cic-netzero-public/media/2026-12/test.png"),
    ).toBe("/media/cic-netzero-public/media/2026-12/test.png");

    expect(
      resolvePublicAssetUrl("storage:cic-netzero-public/media/2026-12/test.png"),
    ).toBe("/media/cic-netzero-public/media/2026-12/test.png");

    expect(
      resolvePublicAssetUrl(
        "https://oldproject.supabase.co/storage/v1/object/public/cic-netzero-public/media/2026-12/test.png",
      ),
    ).toBe("/media/cic-netzero-public/media/2026-12/test.png");

    expect(
      resolveSafePublicImageUrl(
        "https://oldproject.supabase.co/storage/v1/object/public/cic-netzero-public/media/2026-12/banner.webp",
      ),
    ).toBe("/media/cic-netzero-public/media/2026-12/banner.webp");
  });

  it("rejects path traversal and private bucket access in sanitize & GET /media", async () => {
    expect(sanitizeMediaObjectSegments(["..", "secret.png"])).toBeNull();
    expect(sanitizeMediaObjectSegments(["media", "a\\b.png"])).toBeNull();
    expect(sanitizeMediaObjectSegments(["media", "ok.png"])).toBe("media/ok.png");

    const privateRes = await mediaGet(
      new Request("http://localhost/media/cic-netzero-private-docs/evidences/a.pdf"),
      { params: { path: ["cic-netzero-private-docs", "evidences", "a.pdf"] } },
    );
    expect(privateRes.status).toBe(403);

    const traversalRes = await mediaGet(
      new Request("http://localhost/media/cic-netzero-public/../.env"),
      { params: { path: ["cic-netzero-public", "..", ".env"] } },
    );
    expect(traversalRes.status).toBe(400);
  });

  it("serves existing local static images cleanly via /media/cic-netzero-public fallback", async () => {
    const okRes = await mediaGet(
      new Request("http://localhost/media/cic-netzero-public/images/favicon.png"),
      { params: { path: ["cic-netzero-public", "images", "favicon.png"] } },
    );
    expect(okRes.status).toBe(200);
    expect(okRes.headers.get("content-type")).toBe("image/png");
    const buf = await okRes.arrayBuffer();
    expect(buf.byteLength).toBeGreaterThan(100);
  });
});
