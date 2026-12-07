import JSZip from "jszip";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const cookieJar = new Map<string, string>();

vi.mock("next/headers", () => ({
  cookies: () => ({
    get: (name: string) => {
      const value = cookieJar.get(name);
      return value ? { name, value } : undefined;
    },
  }),
}));

import {
  DELETE as articleDelete,
  PATCH as articlePatch,
} from "@/app/api/admin/articles/[id]/route";
import {
  GET as articlesGet,
  POST as articlesPost,
} from "@/app/api/admin/articles/route";
import {
  DELETE as bannerDelete,
  PATCH as bannerPatch,
} from "@/app/api/admin/banners/[id]/route";
import {
  GET as bannersGet,
  POST as bannersPost,
} from "@/app/api/admin/banners/route";
import {
  DELETE as customerDelete,
  PATCH as customerPatch,
} from "@/app/api/admin/customers/[id]/route";
import { PATCH as customerStatusPatch } from "@/app/api/admin/customers/[id]/status/route";
import {
  GET as customersGet,
  POST as customersPost,
} from "@/app/api/admin/customers/route";
import { DELETE as mediaDelete } from "@/app/api/admin/media/[id]/route";
import { POST as mediaPost } from "@/app/api/admin/media/route";
import {
  DELETE as pageDelete,
  PATCH as pagePatch,
} from "@/app/api/admin/pages/[id]/route";
import {
  GET as pagesGet,
  POST as pagesPost,
} from "@/app/api/admin/pages/route";
import {
  DELETE as redirectDelete,
  PATCH as redirectPatch,
} from "@/app/api/admin/redirects/[id]/route";
import {
  GET as redirectsGet,
  POST as redirectsPost,
} from "@/app/api/admin/redirects/route";
import {
  GET as settingsGet,
  PATCH as settingsPatch,
} from "@/app/api/admin/settings/route";
import {
  GET as adminSitemapsGet,
  POST as adminSitemapsPost,
} from "@/app/api/admin/sitemaps/route";
import {
  DELETE as adminUserDelete,
  PATCH as adminUserPatch,
} from "@/app/api/admin/users/[id]/route";
import {
  GET as adminUsersGet,
  POST as adminUsersPost,
} from "@/app/api/admin/users/route";
import { GET as reportsResultsGet } from "@/app/api/reports/results/route";
import { GET as publicSitemapGet } from "@/app/sitemap.xml/route";
import { adminUsersService } from "@/features/admin-users/service";
import { MASKED_SECRET_PLACEHOLDER } from "@/features/cms/schema";
import {
  ADMIN_SESSION_COOKIE,
  CUSTOMER_SESSION_COOKIE,
  signSessionToken,
} from "@/lib/auth/session-token";

const SEEDED_ADMIN_ID = "e80362a6-df5d-419c-9f32-b731a2b85109";
const SEEDED_CUSTOMER_ID = "0f92b7f7-6881-402d-a58a-3aca015e00a9";

// Valid 1x1 transparent PNG
const VALID_PNG_BYTES = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
  "base64",
);

async function setAdminCookie(
  id: string,
  email: string,
  role: "admin" | "staff" | "user",
) {
  const token = await signSessionToken("admin", { sub: id, email, role });
  cookieJar.set(ADMIN_SESSION_COOKIE, token);
}

async function setCustomerCookie(id: string, email: string) {
  const token = await signSessionToken("customer", {
    sub: id,
    email,
    role: "owner",
  });
  cookieJar.set(CUSTOMER_SESSION_COOKIE, token);
}

describe("Phase 5B Admin Customers, Admin Users RBAC, CMS, Media, Sitemap & Settings->Word", () => {
  beforeEach(() => {
    cookieJar.clear();
  });

  it("enforces strict 3-role RBAC across customers, users, settings, sitemaps, and CMS", async () => {
    const tempStaff = await adminUsersService.createAdmin({
      actorId: SEEDED_ADMIN_ID,
      input: {
        username: `staff_5b_${Date.now()}`,
        fullName: "Nhân viên 5B",
        email: `staff-5b-${Date.now()}@mock.netzero.local`,
        role: "staff",
        status: 1,
      },
    });
    const tempEditor = await adminUsersService.createAdmin({
      actorId: SEEDED_ADMIN_ID,
      input: {
        username: `editor_5b_${Date.now()}`,
        fullName: "Cộng tác viên 5B",
        email: `editor-5b-${Date.now()}@mock.netzero.local`,
        role: "user",
        status: 1,
      },
    });

    try {
      // 1. Role `user` (editor): allowed on CMS, blocked (403) on customers/users/settings/sitemaps
      await setAdminCookie(tempEditor.id, tempEditor.email, "user");
      expect((await bannersGet()).status).toBe(200);
      expect(
        (await articlesGet(new Request("http://localhost/api/admin/articles"))).status,
      ).toBe(200);
      expect((await pagesGet()).status).toBe(200);
      expect((await redirectsGet()).status).toBe(200);

      expect((await customersGet()).status).toBe(403);
      expect((await adminUsersGet()).status).toBe(403);
      expect((await settingsGet()).status).toBe(403);
      expect(
        (await adminSitemapsGet()).status,
      ).toBe(403);

      // 2. Role `staff`: allowed on settings & customer status toggle, blocked (403) on admin users & customer create/delete
      await setAdminCookie(tempStaff.id, tempStaff.email, "staff");
      expect((await settingsGet()).status).toBe(200);
      expect((await customersGet()).status).toBe(200);

      const statusRes = await customerStatusPatch(
        new Request(`http://localhost/api/admin/customers/${SEEDED_CUSTOMER_ID}/status`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: 1 }),
        }),
        { params: { id: SEEDED_CUSTOMER_ID } },
      );
      expect(statusRes.status).toBe(200);

      expect((await adminUsersGet()).status).toBe(403);
      const staffCreateCust = await customersPost(
        new Request("http://localhost/api/admin/customers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            fullName: "Blocked",
            email: "blocked@mock.netzero.local",
            companyQuota: 1,
            status: 1,
          }),
        }),
      );
      expect(staffCreateCust.status).toBe(403);

      const staffDelCust = await customerDelete(
        new Request(`http://localhost/api/admin/customers/${SEEDED_CUSTOMER_ID}`, {
          method: "DELETE",
        }),
        { params: { id: SEEDED_CUSTOMER_ID } },
      );
      expect(staffDelCust.status).toBe(403);
    } finally {
      await adminUsersService.deleteAdmin({
        actorId: SEEDED_ADMIN_ID,
        targetAdminId: tempStaff.id,
      });
      await adminUsersService.deleteAdmin({
        actorId: SEEDED_ADMIN_ID,
        targetAdminId: tempEditor.id,
      });
    }
  });

  it("blocks admin self-demotion and self-deletion (400 SELF_DEMOTION_FORBIDDEN) and supports full Admin Users CRUD", async () => {
    await setAdminCookie(
      SEEDED_ADMIN_ID,
      "admin-1@mock.netzero.local",
      "admin",
    );

    const selfDemote = await adminUserPatch(
      new Request(`http://localhost/api/admin/users/${SEEDED_ADMIN_ID}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: "Admin Self",
          role: "staff",
          status: 1,
        }),
      }),
      { params: { id: SEEDED_ADMIN_ID } },
    );
    expect(selfDemote.status).toBe(400);
    const selfDemoteJson = (await selfDemote.json()) as { code?: string };
    expect(selfDemoteJson.code).toBe("SELF_DEMOTION_FORBIDDEN");

    const selfDelete = await adminUserDelete(
      new Request(`http://localhost/api/admin/users/${SEEDED_ADMIN_ID}`, {
        method: "DELETE",
      }),
      { params: { id: SEEDED_ADMIN_ID } },
    );
    expect(selfDelete.status).toBe(400);

    // Create -> Update role (revokes sessions) -> Delete another admin
    const createdRes = await adminUsersPost(
      new Request("http://localhost/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: `qa_admin_${Date.now()}`,
          fullName: "QA Admin Temp",
          email: `qa-admin-${Date.now()}@mock.netzero.local`,
          role: "staff",
          status: 1,
        }),
      }),
    );
    expect(createdRes.status).toBe(201);
    const { item } = (await createdRes.json()) as { item: { id: string } };

    const patchRes = await adminUserPatch(
      new Request(`http://localhost/api/admin/users/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: "QA Admin Demoted",
          role: "user",
          status: 1,
        }),
      }),
      { params: { id: item.id } },
    );
    expect(patchRes.status).toBe(200);

    const delRes = await adminUserDelete(
      new Request(`http://localhost/api/admin/users/${item.id}`, {
        method: "DELETE",
      }),
      { params: { id: item.id } },
    );
    expect(delRes.status).toBe(200);
  });

  it("runs full CRUD on Customers, Banners, Articles, Pages, Redirects, Media (XSS SVG blocked) & public /sitemap.xml", async () => {
    await setAdminCookie(
      SEEDED_ADMIN_ID,
      "admin-1@mock.netzero.local",
      "admin",
    );

    // Customer CRUD
    const cPost = await customersPost(
      new Request("http://localhost/api/admin/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: "Công ty Test 5B",
          email: `cust-5b-${Date.now()}@mock.netzero.local`,
          phoneNumber: "0912345678",
          companyQuota: 3,
          status: 1,
        }),
      }),
    );
    expect(cPost.status).toBe(201);
    const createdCust = ((await cPost.json()) as { item: { id: string } }).item;
    expect(
      (
        await customerPatch(
          new Request(`http://localhost/api/admin/customers/${createdCust.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              fullName: "Công ty Test 5B Updated",
              companyQuota: 10,
              status: 1,
            }),
          }),
          { params: { id: createdCust.id } },
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await customerDelete(
          new Request(`http://localhost/api/admin/customers/${createdCust.id}`, {
            method: "DELETE",
          }),
          { params: { id: createdCust.id } },
        )
      ).status,
    ).toBe(200);

    // Banner CRUD
    const bPost = await bannersPost(
      new Request("http://localhost/api/admin/banners", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: "Banner 5B Test", banner_type: 1, sort: 9, status: 1 }),
      }),
    );
    expect(bPost.status).toBe(201);
    const bId = ((await bPost.json()) as { item: { id: string } }).item.id;
    expect(
      (
        await bannerPatch(
          new Request(`http://localhost/api/admin/banners/${bId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: "Banner 5B Updated" }),
          }),
          { params: { id: bId } },
        )
      ).status,
    ).toBe(200);
    expect(
      (await bannerDelete(new Request(`http://localhost/api/admin/banners/${bId}`), { params: { id: bId } }))
        .status,
    ).toBe(200);

    // Article CRUD + Sitemap verification (gated news excluded; public term included)
    const aPost = await articlesPost(
      new Request("http://localhost/api/admin/articles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          article_type: "news",
          title: "Bài viết kiểm thử 5B",
          content: "<p>Nội dung chuẩn</p><script>alert(1)</script>",
          is_featured: true,
          status: 1,
        }),
      }),
    );
    expect(aPost.status).toBe(201);
    const artItem = ((await aPost.json()) as { item: { id: string; slug: string; content: string } })
      .item;
    expect(artItem.content).not.toContain("<script>");

    const termPost = await articlesPost(
      new Request("http://localhost/api/admin/articles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          article_type: "term",
          title: "Chính sách kiểm thử 5B",
          content: "<p>Điều khoản công khai</p>",
          status: 1,
        }),
      }),
    );
    expect(termPost.status).toBe(201);
    const termItem = ((await termPost.json()) as { item: { id: string; slug: string } }).item;

    // Public /sitemap.xml includes public term article and excludes auth-gated news
    const smRes = await publicSitemapGet();
    expect(smRes.status).toBe(200);
    const smXml = await smRes.text();
    expect(smXml).toContain("<urlset");
    expect(smXml).toContain(`/bai-viet/${termItem.slug}`);
    expect(smXml).not.toContain(`/bai-viet/${artItem.slug}`);

    expect(
      (
        await articleDelete(new Request(`http://localhost/api/admin/articles/${termItem.id}`), {
          params: { id: termItem.id },
        })
      ).status,
    ).toBe(200);

    expect(
      (await adminSitemapsGet()).status,
    ).toBe(200);
    expect(
      (
        await adminSitemapsPost(
          new Request("http://localhost/api/admin/sitemaps", { method: "POST" }),
        )
      ).status,
    ).toBe(200);

    expect(
      (
        await articlePatch(
          new Request(`http://localhost/api/admin/articles/${artItem.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ is_featured: false }),
          }),
          { params: { id: artItem.id } },
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await articleDelete(new Request(`http://localhost/api/admin/articles/${artItem.id}`), {
          params: { id: artItem.id },
        })
      ).status,
    ).toBe(200);

    // Page & Redirect CRUD
    const pPost = await pagesPost(
      new Request("http://localhost/api/admin/pages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Trang SEO 5B", seo_title: "SEO 5B", status: 1 }),
      }),
    );
    expect(pPost.status).toBe(201);
    const pId = ((await pPost.json()) as { item: { id: string } }).item.id;
    expect(
      (
        await pagePatch(
          new Request(`http://localhost/api/admin/pages/${pId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ seo_title: "SEO 5B Updated" }),
          }),
          { params: { id: pId } },
        )
      ).status,
    ).toBe(200);
    expect(
      (await pageDelete(new Request(`http://localhost/api/admin/pages/${pId}`), { params: { id: pId } }))
        .status,
    ).toBe(200);

    const rPost = await redirectsPost(
      new Request("http://localhost/api/admin/redirects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source_path: `/old-5b-${Date.now()}`,
          target_path: "/tin-tuc",
          status: 1,
        }),
      }),
    );
    expect(rPost.status).toBe(201);
    const rId = ((await rPost.json()) as { item: { id: string } }).item.id;
    expect(
      (
        await redirectPatch(
          new Request(`http://localhost/api/admin/redirects/${rId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ target_path: "/" }),
          }),
          { params: { id: rId } },
        )
      ).status,
    ).toBe(200);
    expect(
      (
        await redirectDelete(new Request(`http://localhost/api/admin/redirects/${rId}`), {
          params: { id: rId },
        })
      ).status,
    ).toBe(200);

    // Media upload: reject malicious SVG, accept valid PNG, then delete
    const badFd = new FormData();
    badFd.append(
      "file",
      new File(["<svg><script>alert(1)</script></svg>"], "xss.svg", {
        type: "image/svg+xml",
      }),
    );
    const badMediaRes = await mediaPost(
      new Request("http://localhost/api/admin/media", { method: "POST", body: badFd }),
    );
    expect(badMediaRes.status).toBe(400);

    const goodFd = new FormData();
    goodFd.append(
      "file",
      new File([VALID_PNG_BYTES], "ok-5b.png", { type: "image/png" }),
    );
    const goodMediaRes = await mediaPost(
      new Request("http://localhost/api/admin/media", { method: "POST", body: goodFd }),
    );
    expect(goodMediaRes.status).toBe(201);
    const mediaId = ((await goodMediaRes.json()) as { item: { id: string } }).item.id;
    expect(
      (
        await mediaDelete(new Request(`http://localhost/api/admin/media/${mediaId}`), {
          params: { id: mediaId },
        })
      ).status,
    ).toBe(200);
  });

  it("masks SMTP password in settings and reflects updated export_description immediately in Word .docx report", async () => {
    await setAdminCookie(
      SEEDED_ADMIN_ID,
      "admin-1@mock.netzero.local",
      "admin",
    );

    const customLegalNote = "CAN_CU_PHAP_LY_PHASE_5B_NGHI_DINH_119_2025";
    const patchRes = await settingsPatch(
      new Request("http://localhost/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          site_name: "CIC NetZero 2050",
          export_enabled: true,
          export_description: customLegalNote,
          export_footer: "CIC_FOOTER_5B_TEST",
          mail_setup: JSON.stringify({
            host: "smtp.cic.com.vn",
            password: "super-secret-smtp-pass",
          }),
        }),
      }),
    );
    expect(patchRes.status).toBe(200);
    const patchJson = (await patchRes.json()) as {
      item: { mail_setup: string | null };
    };
    expect(patchJson.item.mail_setup).toContain(MASKED_SECRET_PLACEHOLDER);
    expect(patchJson.item.mail_setup).not.toContain("super-secret-smtp-pass");

    // Verify Word .docx generated by /api/reports/results reflects customLegalNote immediately
    await setCustomerCookie(
      SEEDED_CUSTOMER_ID,
      "customer-368@mock.netzero.local",
    );
    const wordRes = await reportsResultsGet(
      new Request("http://localhost/api/reports/results?format=docx"),
    );
    expect(wordRes.status).toBe(200);
    const buf = Buffer.from(await wordRes.arrayBuffer());
    const zip = await JSZip.loadAsync(buf);
    const docXml = await zip.file("word/document.xml")?.async("string");
    expect(docXml).toContain(customLegalNote);

    // Turning off export_enabled blocks report generation (403 EXPORT_DISABLED)
    await setAdminCookie(
      SEEDED_ADMIN_ID,
      "admin-1@mock.netzero.local",
      "admin",
    );
    await settingsPatch(
      new Request("http://localhost/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          site_name: "CIC NetZero 2050",
          export_enabled: false,
        }),
      }),
    );
    await setCustomerCookie(
      SEEDED_CUSTOMER_ID,
      "customer-368@mock.netzero.local",
    );
    const blockedWord = await reportsResultsGet(
      new Request("http://localhost/api/reports/results?format=docx"),
    );
    expect(blockedWord.status).toBe(403);

    // Restore export_enabled = true
    await setAdminCookie(
      SEEDED_ADMIN_ID,
      "admin-1@mock.netzero.local",
      "admin",
    );
    await settingsPatch(
      new Request("http://localhost/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          site_name: "CIC NetZero 2050",
          export_enabled: true,
        }),
      }),
    );
  });
});
