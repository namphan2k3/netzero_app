import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import robots from "@/app/robots";
import { GET as sitemapGet } from "@/app/sitemap.xml/route";
import { buildArticleHref, buildArticleSlug } from "@/lib/article-url";
import {
  buildPageMetadata,
  buildRobotsDirective,
  hasNonEmptyQuery,
  LEGACY_INDEX_ROBOTS,
  NOINDEX_ROBOTS,
  resolveCanonicalBaseUrl,
  stripHtmlToMetaDescription,
} from "@/lib/seo";
import { resolveLegacyStaticAlias } from "@/lib/seo-redirects-edge";

describe("SEO & URL Legacy Parity", () => {
  const prevSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;

  beforeAll(() => {
    process.env.DATA_SOURCE = "mock";
    process.env.NEXT_PUBLIC_SITE_URL = "https://app.netzero2050.vn";
  });

  afterAll(() => {
    if (prevSiteUrl === undefined) {
      delete process.env.NEXT_PUBLIC_SITE_URL;
    } else {
      process.env.NEXT_PUBLIC_SITE_URL = prevSiteUrl;
    }
  });

  it("formats /bai-viet/{slug}-{legacy_id} when legacy_id exists and leaves new articles clean", () => {
    expect(
      buildArticleSlug({
        slug: "huong-dan-tinh-toan-nguon-co-dinh",
        legacy_id: 504,
      }),
    ).toBe("huong-dan-tinh-toan-nguon-co-dinh-504");
    expect(
      buildArticleSlug({
        slug: "huong-dan-tinh-toan-nguon-co-dinh-504",
        legacy_id: 504,
      }),
    ).toBe("huong-dan-tinh-toan-nguon-co-dinh-504");
    expect(
      buildArticleHref({
        slug: "bai-viet-moi",
        legacy_id: null,
      }),
    ).toBe("/bai-viet/bai-viet-moi");
  });

  it("evaluates robots directives matching AppServiceProvider rules", () => {
    expect(buildRobotsDirective({ setIndex: true })).toBe(LEGACY_INDEX_ROBOTS);
    expect(buildRobotsDirective({ setIndex: false })).toBe(NOINDEX_ROBOTS);
    expect(buildRobotsDirective({ setIndex: true, hasQuery: true })).toBe(
      NOINDEX_ROBOTS,
    );
    expect(buildRobotsDirective({ setIndex: true, forceNoIndex: true })).toBe(
      NOINDEX_ROBOTS,
    );

    expect(hasNonEmptyQuery(undefined)).toBe(false);
    expect(hasNonEmptyQuery({})).toBe(false);
    expect(hasNonEmptyQuery({ next: "" })).toBe(false);
    expect(hasNonEmptyQuery({ next: "/ket-qua-phat-thai" })).toBe(true);
  });

  it("extracts plain meta description from HTML and resolves legacy static aliases", () => {
    const desc = stripHtmlToMetaDescription(
      "<p>Kiểm kê <strong>khí nhà kính</strong>&nbsp;ISO 14064-1.</p>",
    );
    expect(desc).toBe("Kiểm kê khí nhà kính ISO 14064-1.");

    expect(resolveLegacyStaticAlias("/login")).toBe("/admin/login");
    expect(
      resolveLegacyStaticAlias("/pham-vi-1/cap-nhat-nguon-co-dinh/42"),
    ).toBe("/pham-vi-1/nguon-co-dinh/cap-nhat/42");
    expect(resolveLegacyStaticAlias("/cap-nhat-hap-thu-tu-cay-xanh/99")).toBe(
      "/hap-thu-tu-cay-xanh/cap-nhat/99",
    );
    expect(resolveLegacyStaticAlias("/tin-tuc")).toBeNull();
  });

  it("builds complete page Metadata (canonical, hreflang, OG, Twitter, robots, icons)", async () => {
    const meta = await buildPageMetadata({
      path: "/customer/login",
      title: (siteName) => `Đăng Nhập Hệ Thống Tính Toán Phát Thải | ${siteName}`,
      description: (siteName) => `Truy cập hệ thống ${siteName}`,
      absoluteTitle: true,
    });

    const baseUrl = resolveCanonicalBaseUrl();
    expect(meta.alternates?.canonical).toBe(`${baseUrl}/customer/login`);
    expect(meta.alternates?.languages?.vi).toBe(`${baseUrl}/customer/login`);
    expect(meta.robots).toBe(LEGACY_INDEX_ROBOTS);
    expect(meta.openGraph?.url).toBe(`${baseUrl}/customer/login`);
    expect((meta.twitter as { card?: string } | undefined)?.card).toBe(
      "summary_large_image",
    );
    expect(meta.icons).toBeTruthy();

    const metaWithQuery = await buildPageMetadata({
      path: "/customer/login",
      title: "Login",
      description: "Desc",
      searchParams: { next: "/" },
    });
    expect(metaWithQuery.robots).toBe(NOINDEX_ROBOTS);
  });

  it("generates robots.txt rules and public sitemap.xml entries", async () => {
    const robotsCfg = await robots();
    expect(robotsCfg.sitemap).toContain("/sitemap.xml");
    expect(Array.isArray(robotsCfg.rules)).toBe(true);

    const res = await sitemapGet(new Request("http://localhost:3010/sitemap.xml"));
    expect(res.status).toBe(200);
    const xml = await res.text();
    expect(xml).toContain("/customer/login");
    expect(xml).toContain("/customer/register");
    expect(xml).toContain("<urlset");
  });
});
