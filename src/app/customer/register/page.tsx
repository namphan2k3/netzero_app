import type { Metadata } from "next";
import { AuthSplitShell } from "@/components/auth/auth-split-shell";
import { RegisterForm } from "@/components/auth/register-form";
import { articlesService } from "@/features/articles/service";
import { buildArticleHref } from "@/lib/article-url";
import { buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}): Promise<Metadata> {
  return buildPageMetadata({
    path: "/customer/register",
    title: (siteName) => `Đăng Ký Tài Khoản | ${siteName}`,
    description: (siteName) =>
      `Tạo tài khoản miễn phí để bắt đầu theo dõi và tính toán lượng phát thải khí nhà kính cho doanh nghiệp. Tham gia ${siteName} hướng tới phát triển bền vững.`,
    absoluteTitle: true,
    searchParams,
  });
}

export default async function CustomerRegisterPage() {
  const activeTerm = await articlesService.getActiveTerm().catch(() => null);
  const termHref = activeTerm
    ? activeTerm.external_link &&
      !activeTerm.content?.trim() &&
      /^https?:\/\//i.test(activeTerm.external_link)
      ? activeTerm.external_link
      : buildArticleHref(activeTerm)
    : "/bai-viet/chinh-sach-su-dung-va-bao-mat-thong-tin-tren-website-507";

  return (
    <AuthSplitShell title="Đăng ký">
      <RegisterForm termHref={termHref} />
    </AuthSplitShell>
  );
}
