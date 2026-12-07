import "server-only";
import { siteConfig } from "@/config/site";
import { cmsService } from "@/features/cms/service";
import { resolvePublicAssetUrl } from "@/lib/format";

export interface PublicBannerSlide {
  id: string;
  name: string;
  imageUrl: string;
  link: string | null;
}

export interface PublicSiteBranding {
  siteName: string;
  organization: string;
  address: string;
  email: string;
  phone: string;
  phonePrimary: string;
  website: string;
  landingUrl: string;
  copyrightText: string;
  logoUrl: string;
  faviconUrl: string;
  setIndex: boolean;
  logoCicUrl: string;
  logoAppUrl: string;
  logoFooterUrl: string;
  loginBannerUrl: string;
  loginBanners: PublicBannerSlide[];
  facebookUrl: string;
  zaloUrl: string;
  youtubeUrl: string;
  linkedinUrl: string;
  telegramUrl: string;
}

function resolveSafePublicImage(
  raw: string | null | undefined,
  fallback: string,
): string {
  const resolved = resolvePublicAssetUrl(raw);
  return resolved || fallback;
}

export async function getPublicSiteBranding(): Promise<PublicSiteBranding> {
  const [settings, banners] = await Promise.all([
    cmsService.getSiteSettingsRaw().catch(() => null),
    cmsService.listActiveBanners().catch(() => []),
  ]);

  const social = (settings?.social_links ?? {}) as Record<
    string,
    string | null | undefined
  >;

  const rawLoginBanners = banners.filter(
    (b) => (b.banner_type === 4 || b.banner_type === 1) && b.image_url,
  );
  const loginBanners: PublicBannerSlide[] =
    rawLoginBanners.length > 0
      ? rawLoginBanners.map((b) => ({
          id: b.id,
          name:
            b.name?.trim() ||
            "Đồng hành cùng các doanh nghiệp Việt, cung cấp các Giải pháp trọn gói tốt nhất",
          imageUrl: resolveSafePublicImage(
            b.image_url,
            "/images/banner_1751862532.png",
          ),
          link: b.link ?? null,
        }))
      : [
          {
            id: "default-login-banner",
            name: "Đồng hành cùng các doanh nghiệp Việt, cung cấp các Giải pháp trọn gói tốt nhất",
            imageUrl: "/images/banner_1751862532.png",
            link: null,
          },
        ];

  const loginBannerUrl =
    loginBanners[0]?.imageUrl ?? "/images/banner_1751862532.png";

  const rawCopyright =
    settings?.copyright_text?.trim() || siteConfig.organization;
  const orgName =
    social.full_name?.trim() ||
    rawCopyright.replace(/^Sản phẩm này của\s+/i, "").trim() ||
    siteConfig.organization;

  return {
    siteName: settings?.site_name?.trim() || siteConfig.name,
    organization: orgName,
    address: settings?.address?.trim() || siteConfig.contact.address,
    email: settings?.email?.trim() || siteConfig.contact.email,
    phone: settings?.phone_number?.trim() || siteConfig.contact.phone,
    phonePrimary:
      social.phone_footer?.trim() ||
      settings?.phone_number?.trim() ||
      siteConfig.contact.phone,
    website: social.company?.trim() || siteConfig.contact.website,
    landingUrl: social.website?.trim() || siteConfig.defaultUrl,
    copyrightText: rawCopyright,
    logoUrl: resolveSafePublicImage(
      settings?.logo_url,
      "/images/logo-app-green.png",
    ),
    faviconUrl: resolveSafePublicImage(
      settings?.logo_top_url,
      "/images/favicon.png",
    ),
    setIndex: social.set_index !== "0",
    logoCicUrl: resolveSafePublicImage(
      settings?.logo_cic_url,
      "/images/logo-cic-orange.png",
    ),
    logoAppUrl: resolveSafePublicImage(
      settings?.logo_app_url,
      "/images/logo-app-white.png",
    ),
    logoFooterUrl: resolveSafePublicImage(
      settings?.logo_footer_url,
      "/images/logo-cic.png",
    ),
    loginBannerUrl,
    loginBanners,
    facebookUrl:
      social.facebook?.trim() || "https://www.facebook.com/netzero2050CIC/",
    zaloUrl: social.zalo?.trim() || "https://zalo.me/",
    youtubeUrl:
      social.youtube?.trim() ||
      "https://www.youtube.com/@congtycpcongnghevatuvancic6186",
    linkedinUrl:
      social.linkedin?.trim() && /linkedin\.com/i.test(social.linkedin)
        ? social.linkedin.trim()
        : "https://www.linkedin.com/",
    telegramUrl: social.telegram?.trim() || "",
  };
}
