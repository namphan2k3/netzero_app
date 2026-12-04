import "server-only";
import { getCmsRepo } from "@/lib/repo-factory";

const SITEMAP_XML_KEY = "_sitemap_xml";
const SITEMAP_UPDATED_KEY = "_sitemap_updated_at";
const MAX_SITEMAP_BYTES = 2 * 1024 * 1024;

export interface UploadedSitemapInfo {
  exists: boolean;
  xml: string | null;
  updatedAt: string | null;
  sizeBytes: number;
}

export function validateSitemapXml(content: string): void {
  const bytes = Buffer.byteLength(content, "utf8");
  if (bytes === 0) {
    throw new Error("Tệp sitemap.xml không được để trống.");
  }
  if (bytes > MAX_SITEMAP_BYTES) {
    throw new Error("Kích thước tệp sitemap.xml không được vượt quá 2MB.");
  }
  const trimmed = content.trim();
  if (
    !/^(<\?xml\b|<urlset\b|<sitemapindex\b)/i.test(trimmed) ||
    !/(<\/urlset>|<\/sitemapindex>)\s*$/i.test(trimmed)
  ) {
    throw new Error(
      "Nội dung tệp không phải Sitemap XML hợp lệ (cần thẻ <urlset> hoặc <sitemapindex>).",
    );
  }
  if (/<script\b|javascript:/i.test(trimmed)) {
    throw new Error("Tệp XML chứa nội dung không an toàn.");
  }
}

function normalizeSocialRecord(
  raw: Record<string, unknown> | null | undefined,
): Record<string, string | null> {
  const out: Record<string, string | null> = {};
  if (!raw) return out;
  for (const [k, v] of Object.entries(raw)) {
    out[k] = typeof v === "string" ? v : null;
  }
  return out;
}

export async function getUploadedSitemap(): Promise<UploadedSitemapInfo> {
  const settings = await getCmsRepo().getSiteSettings();
  const links = normalizeSocialRecord(
    settings?.social_links as Record<string, unknown> | undefined,
  );
  const rawXml = links[SITEMAP_XML_KEY];
  const updatedAt = links[SITEMAP_UPDATED_KEY] ?? null;
  if (typeof rawXml === "string" && rawXml.trim().length > 0) {
    return {
      exists: true,
      xml: rawXml,
      updatedAt,
      sizeBytes: Buffer.byteLength(rawXml, "utf8"),
    };
  }
  return { exists: false, xml: null, updatedAt: null, sizeBytes: 0 };
}

export async function saveUploadedSitemap(xml: string): Promise<UploadedSitemapInfo> {
  validateSitemapXml(xml);
  const settings = await getCmsRepo().getSiteSettings();
  const nextUpdatedAt = new Date().toISOString();
  const nextSocial: Record<string, string | null> = {
    ...normalizeSocialRecord(
      settings?.social_links as Record<string, unknown> | undefined,
    ),
    [SITEMAP_XML_KEY]: xml,
    [SITEMAP_UPDATED_KEY]: nextUpdatedAt,
  };
  await getCmsRepo().updateSiteSettings({
    site_name: settings?.site_name ?? "CIC NetZero 2050",
    social_links: nextSocial,
  });
  return {
    exists: true,
    xml,
    updatedAt: nextUpdatedAt,
    sizeBytes: Buffer.byteLength(xml, "utf8"),
  };
}

export async function deleteUploadedSitemap(): Promise<boolean> {
  const settings = await getCmsRepo().getSiteSettings();
  const current = normalizeSocialRecord(
    settings?.social_links as Record<string, unknown> | undefined,
  );
  const hadFile =
    typeof current[SITEMAP_XML_KEY] === "string" &&
    current[SITEMAP_XML_KEY].trim().length > 0;
  const nextSocial: Record<string, string | null> = { ...current };
  delete nextSocial[SITEMAP_XML_KEY];
  delete nextSocial[SITEMAP_UPDATED_KEY];
  await getCmsRepo().updateSiteSettings({
    site_name: settings?.site_name ?? "CIC NetZero 2050",
    social_links: nextSocial,
  });
  return hadFile;
}
