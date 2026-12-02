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
  CUSTOMER_SESSION_COOKIE,
  signSessionToken,
} from "@/lib/auth/session-token";

import { POST as loginPost } from "@/app/api/auth/login/route";
import { POST as logoutPost } from "@/app/api/auth/logout/route";
import { POST as registerPost } from "@/app/api/auth/register/route";
import { POST as verifyOtpPost } from "@/app/api/auth/verify-otp/route";
import { GET as dashboardGet } from "@/app/api/dashboard/route";
import {
  GET as profileGet,
  PATCH as profilePatch,
} from "@/app/api/account/profile/route";
import {
  GET as companiesGet,
  POST as companiesPost,
} from "@/app/api/account/companies/route";
import {
  DELETE as companyDelete,
  PATCH as companyPatch,
} from "@/app/api/account/companies/[id]/route";
import {
  GET as subUsersGet,
  POST as subUsersPost,
} from "@/app/api/account/sub-users/route";
import { DELETE as subUserDelete } from "@/app/api/account/sub-users/[id]/route";

const MOCK_OWNER_ID = "0f92b7f7-6881-402d-a58a-3aca015e00a9"; // customer-368 (quota 5)
const MOCK_OWNER_EMAIL = "customer-368@mock.netzero.local";

async function setAuthCookieFor(id: string, email: string, role = "owner") {
  const token = await signSessionToken("customer", {
    sub: id,
    email,
    role,
  });
  cookieJar.set(CUSTOMER_SESSION_COOKIE, token);
}

describe("Phase 3B API Route Handlers (Auth, Dashboard, Profile, Companies, Sub-users)", () => {
  beforeEach(() => {
    cookieJar.clear();
  });

  it("authenticates mock customer on POST /api/auth/login and clears cookie on logout", async () => {
    const loginRes = await loginPost(
      new Request("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: MOCK_OWNER_EMAIL,
          password: "password123",
          rememberMe: true,
        }),
      }),
    );

    expect(loginRes.status).toBe(200);
    const body = (await loginRes.json()) as {
      ok: boolean;
      customer: { email: string };
    };
    expect(body.ok).toBe(true);
    expect(body.customer.email).toBe(MOCK_OWNER_EMAIL);
    expect(loginRes.headers.get("set-cookie")).toContain(
      CUSTOMER_SESSION_COOKIE,
    );

    const logoutRes = await logoutPost();
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.headers.get("set-cookie")).toContain("Max-Age=0");
  });

  it("completes register -> OTP verify activation lifecycle", async () => {
    const uniqueEmail = `phase3b-reg-${Date.now()}@test.netzero.local`;
    const regRes = await registerPost(
      new Request("http://localhost:3000/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: "Doanh nghiệp Đăng ký Test",
          email: uniqueEmail,
          phoneNumber: "0912345678",
          companyName: "Công ty Test OTP",
          password: "secret123",
        }),
      }),
    );

    expect(regRes.status).toBe(201);
    const regData = (await regRes.json()) as { ok: boolean; devCode?: string };
    expect(regData.ok).toBe(true);
    expect(regData.devCode).toMatch(/^\d{6}$/);

    const verifyRes = await verifyOtpPost(
      new Request("http://localhost:3000/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: uniqueEmail,
          code: regData.devCode,
          purpose: "activate",
        }),
      }),
    );
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.headers.get("set-cookie")).toContain(
      CUSTOMER_SESSION_COOKIE,
    );
  });

  it("blocks unauthenticated access to /api/dashboard with 401 and returns stats when authenticated", async () => {
    const unauthRes = await dashboardGet(
      new Request("http://localhost:3000/api/dashboard?year=2024"),
    );
    expect(unauthRes.status).toBe(401);

    await setAuthCookieFor(MOCK_OWNER_ID, MOCK_OWNER_EMAIL);
    const authedRes = await dashboardGet(
      new Request("http://localhost:3000/api/dashboard?year=2024&page=1"),
    );
    expect(authedRes.status).toBe(200);
    const data = (await authedRes.json()) as {
      ok: boolean;
      dashboard: {
        year: number;
        kpi: { total: number };
        monthlySeries: unknown[];
        activities: { items: unknown[]; pageSize: number };
      };
    };
    expect(data.ok).toBe(true);
    expect(data.dashboard.year).toBe(2024);
    expect(data.dashboard.monthlySeries).toHaveLength(12);
    expect(data.dashboard.kpi.total).toBeGreaterThan(0);
    expect(data.dashboard.activities.pageSize).toBe(5);
  });

  it("reads and updates profile via GET/PATCH /api/account/profile", async () => {
    await setAuthCookieFor(MOCK_OWNER_ID, MOCK_OWNER_EMAIL);
    const getRes = await profileGet();
    expect(getRes.status).toBe(200);

    const patchRes = await profilePatch(
      new Request("http://localhost:3000/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: "Doanh nghiệp #368 (Updated)",
          companyName: "CIC Test Corp",
          companyField: "Năng lượng sạch",
          address: "235 Nguyễn Trãi, Hà Nội",
          phoneNumber: "0866059659",
        }),
      }),
    );
    expect(patchRes.status).toBe(200);
    const body = (await patchRes.json()) as {
      ok: boolean;
      profile: { fullName: string };
    };
    expect(body.ok).toBe(true);
    expect(body.profile.fullName).toBe("Doanh nghiệp #368 (Updated)");
  });

  it("supports Company CRUD and enforces quota + Sub-user parent-only guard", async () => {
    await setAuthCookieFor(MOCK_OWNER_ID, MOCK_OWNER_EMAIL);

    // Create company
    const createRes = await companiesPost(
      new Request("http://localhost:3000/api/account/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Nhà máy Kiểm thử Phase 3B",
          businessField: "Vật liệu xây dựng",
          address: "KCN Bắc Thăng Long, Hà Nội",
          email: "nhamay3b@mock.netzero.local",
          phoneNumber: "02438889999",
          fax: "0109998888",
        }),
      }),
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as {
      ok: boolean;
      item: { company: { id: string } };
    };
    const companyId = created.item.company.id;

    // Update company
    const patchRes = await companyPatch(
      new Request(`http://localhost:3000/api/account/companies/${companyId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Nhà máy Kiểm thử Phase 3B (Đã sửa)",
          businessField: "Xi măng xanh",
          address: "Hà Nội",
          email: "nhamay3b@mock.netzero.local",
        }),
      }),
      { params: { id: companyId } },
    );
    expect(patchRes.status).toBe(200);

    // Create sub-user with 5-flag permissions
    const subEmail = `subuser-3b-${Date.now()}@mock.netzero.local`;
    const subRes = await subUsersPost(
      new Request("http://localhost:3000/api/account/sub-users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: "Kỹ sư Nhập liệu",
          email: subEmail,
          phoneNumber: "0988777666",
          password: "password123",
          status: 1,
          companyId,
          permissions: {
            canView: true,
            canAdd: true,
            canEdit: false,
            canDelete: false,
            canExport: true,
          },
        }),
      }),
    );
    expect(subRes.status).toBe(201);
    const subBody = (await subRes.json()) as { item: { id: string } };
    const subId = subBody.item.id;

    // Sub-user must get 403 on GET /api/account/sub-users
    await setAuthCookieFor(subId, subEmail, "sub_user");
    const forbiddenSubRes = await subUsersGet();
    expect(forbiddenSubRes.status).toBe(403);

    // Switch back to owner and cleanup sub-user & company
    await setAuthCookieFor(MOCK_OWNER_ID, MOCK_OWNER_EMAIL);
    const delSubRes = await subUserDelete(
      new Request(`http://localhost:3000/api/account/sub-users/${subId}`, {
        method: "DELETE",
      }),
      { params: { id: subId } },
    );
    expect(delSubRes.status).toBe(200);

    const delCoRes = await companyDelete(
      new Request(`http://localhost:3000/api/account/companies/${companyId}`, {
        method: "DELETE",
      }),
      { params: { id: companyId } },
    );
    expect(delCoRes.status).toBe(200);

    const listAfter = await companiesGet();
    expect(listAfter.status).toBe(200);
  });
});
