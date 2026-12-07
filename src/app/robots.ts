import type { MetadataRoute } from "next";
import { getPublicSiteBranding } from "@/lib/public-site-settings";
import { resolveCanonicalBaseUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const branding = await getPublicSiteBranding().catch(() => ({
    setIndex: true,
  }));
  const baseUrl = resolveCanonicalBaseUrl();

  if (!branding.setIndex) {
    return {
      rules: [
        {
          userAgent: "*",
          disallow: "/",
        },
      ],
    };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin/", "/api/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
