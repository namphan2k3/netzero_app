import "server-only";
import { siteConfig } from "@/config/site";
import { cmsService } from "@/features/cms/service";

export interface PublicSiteBranding {
  siteName: string;
  organization: string;
  address: string;
  email: string;
  phone: string;
  website: string;
  landingUrl: string;
  copyrightText: string;
  logoCicUrl: string;
  logoAppUrl: string;
  logoFooterUrl: string;
  loginBannerUrl: string;
  facebookUrl: string;
  youtubeUrl: string;
  linkedinUrl: string;
}

function resolveSafePublicImage(raw: string | null | undefined, fallback: string): string {
  const s = raw?.trim();
  if (!s) return fallback;
  if (/^(?:https?:\/\/|data:image\/|\/)/i.test(s)) return s;
  if (s.includes("banner_1751862532.png")) return "/images/banner_1751862532.png";
  return fallback;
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
  const loginBanner =
    banners.find((b) => b.banner_type === 4 && b.image_url) ??
    banners.find((b) => b.banner_type === 1 && b.image_url) ??
    null;

  return {
    siteName: settings?.site_name?.trim() || siteConfig.name,
    organization: settings?.copyright_text?.trim() || siteConfig.organization,
    address: settings?.address?.trim() || siteConfig.contact.address,
    email: settings?.email?.trim() || siteConfig.contact.email,
    phone: settings?.phone_number?.trim() || siteConfig.contact.phone,
    website: social.company?.trim() || siteConfig.contact.website,
    landingUrl: social.website?.trim() || siteConfig.defaultUrl,
    copyrightText: settings?.copyright_text?.trim() || siteConfig.organization,
    logoCicUrl: resolveSafePublicImage(settings?.logo_cic_url, "/images/logo-cic-orange.png"),
    logoAppUrl: resolveSafePublicImage(settings?.logo_app_url, "/images/logo-app-white.png"),
    logoFooterUrl: resolveSafePublicImage(settings?.logo_footer_url, "/images/logo-cic.png"),
    loginBannerUrl: resolveSafePublicImage(
      loginBanner?.image_url,
      "/images/banner_1751862532.png",
    ),
    facebookUrl: social.facebook?.trim() || "https://www.facebook.com/netzero2050CIC/",
    youtubeUrl:
      social.youtube?.trim() ||
      "https://www.youtube.com/@congtycpcongnghevatuvancic6186",
    linkedinUrl:
      social.linkedin?.trim() && /linkedin\.com/i.test(social.linkedin)
        ? social.linkedin.trim()
        : "https://www.linkedin.com/",
  };
}
