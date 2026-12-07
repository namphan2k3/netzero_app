import "server-only";
import { notFound, redirect } from "next/navigation";
import { articlesService } from "@/features/articles/service";
import { companiesService } from "@/features/companies/service";
import { emissionsService } from "@/features/emissions/service";
import { buildArticleHref } from "@/lib/article-url";
import {
  assertCompanyPermission,
  AuthGuardError,
  requireCustomerSession,
} from "@/lib/auth/tenant-guard";
import {
  getPublicSiteBranding,
  type PublicSiteBranding,
} from "@/lib/public-site-settings";
import { isValidUuid } from "@/lib/types";

export interface SaasShellUser {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  address: string | null;
  companyName: string | null;
  companyField: string | null;
  avatarUrl: string | null;
  companyQuota: number;
  isParent: boolean;
  canCreateAccounts: boolean;
}

export interface SaasShellNewsItem {
  id: string;
  legacyId?: number | null;
  title: string;
  slug: string;
  summary: string | null;
  articleType: string;
  externalLink: string | null;
  hasContent: boolean;
  isFeatured: boolean;
  createdAt: string;
  isRead: boolean;
}

export interface SaasShellGuideItem {
  id: string;
  legacyId?: number | null;
  title: string;
  slug: string;
}

export interface SaasShellContext {
  user: SaasShellUser;
  companies: Array<{
    id: string;
    name: string;
    businessField: string | null;
  }>;
  latestNews: SaasShellNewsItem[];
  guides: SaasShellGuideItem[];
  unreadCount: number;
  termLink?: {
    title: string;
    href: string;
    external: boolean;
  };
  branding: PublicSiteBranding;
}

export async function getSaasShellContext(): Promise<SaasShellContext> {
  try {
    const { customer } = await requireCustomerSession();
    const [memberships, headerFeed, branding, activeTerm] = await Promise.all([
      companiesService.listForCustomer(customer.id),
      articlesService.getHeaderFeed(customer.id),
      getPublicSiteBranding(),
      articlesService.getActiveTerm().catch(() => null),
    ]);

    const termExternal = Boolean(
      activeTerm &&
        !activeTerm.content?.trim() &&
        activeTerm.external_link &&
        /^https?:\/\//i.test(activeTerm.external_link),
    );
    const termLink = {
      title: activeTerm?.title || "Chính sách sử dụng và bảo mật thông tin",
      href: activeTerm
        ? termExternal
          ? activeTerm.external_link!
          : buildArticleHref(activeTerm)
        : "/bai-viet/chinh-sach-su-dung-va-bao-mat-thong-tin-tren-website-507",
      external: termExternal,
    };

    return {
      user: {
        id: customer.id,
        fullName: customer.full_name ?? customer.username ?? customer.email,
        email: customer.email,
        phoneNumber: customer.phone_number,
        address: customer.address,
        companyName: customer.company_name,
        companyField: customer.company_field,
        avatarUrl: customer.avatar_url,
        companyQuota: customer.company_quota,
        isParent: customer.parent_customer_id === null,
        canCreateAccounts: customer.can_create_accounts !== false,
      },
      companies: memberships.map((m) => ({
        id: m.company.id,
        name: m.company.name,
        businessField: m.company.business_field,
      })),
      latestNews: headerFeed.latestNews,
      guides: headerFeed.guides,
      unreadCount: headerFeed.unreadCount,
      termLink,
      branding,
    };
  } catch (err) {
    if (err instanceof AuthGuardError) {
      redirect("/customer/login");
    }
    throw err;
  }
}

export async function assertEditableScopeRecord(params: {
  customerId: string;
  recordId: string;
}): Promise<void> {
  if (!isValidUuid(params.recordId)) {
    notFound();
  }
  const found = await emissionsService.getById(params.recordId);
  if (!found || !found.record.company_id) {
    notFound();
  }
  try {
    await assertCompanyPermission(
      params.customerId,
      found.record.company_id,
      "view",
    );
  } catch (err) {
    if (err instanceof AuthGuardError) {
      notFound();
    }
    throw err;
  }
}
