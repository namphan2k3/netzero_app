import type {
  BannerEntity,
  BannerUpsertInput,
  MediaAssetEntity,
  MediaCreateInput,
  PageEntity,
  PageUpsertInput,
  SeoRedirectEntity,
  SeoRedirectUpsertInput,
  SiteSettingsEntity,
  SiteSettingsUpdateInput,
} from "./schema";

export interface CmsRepository {
  // Banners
  listBanners(): Promise<BannerEntity[]>;
  createBanner(input: BannerUpsertInput): Promise<BannerEntity>;
  updateBanner(id: string, input: Partial<BannerUpsertInput>): Promise<BannerEntity | null>;
  deleteBanner(id: string): Promise<boolean>;

  // Pages (Meta descriptions & static pages)
  listPages(): Promise<PageEntity[]>;
  createPage(input: PageUpsertInput & { slug: string }): Promise<PageEntity>;
  updatePage(
    id: string,
    input: Partial<PageUpsertInput & { slug: string }>,
  ): Promise<PageEntity | null>;
  softDeletePage(id: string): Promise<boolean>;

  // SEO Redirects
  listRedirects(): Promise<SeoRedirectEntity[]>;
  createRedirect(input: SeoRedirectUpsertInput): Promise<SeoRedirectEntity>;
  updateRedirect(
    id: string,
    input: Partial<SeoRedirectUpsertInput>,
  ): Promise<SeoRedirectEntity | null>;
  deleteRedirect(id: string): Promise<boolean>;

  // Site Settings
  getSiteSettings(): Promise<SiteSettingsEntity | null>;
  updateSiteSettings(input: SiteSettingsUpdateInput): Promise<SiteSettingsEntity>;

  // Media Assets
  listMedia(): Promise<MediaAssetEntity[]>;
  findMediaById(id: string): Promise<MediaAssetEntity | null>;
  createMedia(input: MediaCreateInput): Promise<MediaAssetEntity>;
  deleteMedia(id: string): Promise<boolean>;
}
