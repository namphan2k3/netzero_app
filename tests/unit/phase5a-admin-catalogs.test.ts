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

import { POST as adminLoginPost } from "@/app/api/admin/auth/login/route";
import { GET as adminMeGet } from "@/app/api/admin/auth/me/route";
import {
  DELETE as catalogDelete,
  PATCH as catalogPatch,
} from "@/app/api/admin/catalogs/[resource]/[id]/route";
import {
  GET as catalogGet,
  POST as catalogPost,
} from "@/app/api/admin/catalogs/[resource]/route";
import { GET as adminDashboardGet } from "@/app/api/admin/dashboard/route";
import {
  GET as adminProfileGet,
  PATCH as adminProfilePatch,
} from "@/app/api/admin/profile/route";
import { ADMIN_CATALOG_RESOURCES } from "@/features/admin-catalogs/registry";
import { adminUsersService } from "@/features/admin-users/service";
import {
  ADMIN_SESSION_COOKIE,
  CUSTOMER_SESSION_COOKIE,
  signSessionToken,
} from "@/lib/auth/session-token";

const SEEDED_ADMIN_ID = "e80362a6-df5d-419c-9f32-b731a2b85109";
const SEEDED_CUSTOMER_ID = "0f92b7f7-6881-402d-a58a-3aca015e00a9";

async function setAdminCookie(
  id: string,
  email: string,
  role: "admin" | "staff" | "user",
  iat?: number,
) {
  const token = await signSessionToken("admin", { sub: id, email, role, iat });
  cookieJar.set(ADMIN_SESSION_COOKIE, token);
  return token;
}

describe("Phase 5A Admin Auth, RBAC 3 Roles, Dashboard & 10 GHG Catalogs CRUD", () => {
  beforeEach(() => {
    cookieJar.clear();
  });

  it("isolates admin auth from customer cookies and enforces 3-role RBAC (admin/staff/user)", async () => {
    // 1. Customer cookie cannot access any Admin API -> 401
    const custToken = await signSessionToken("customer", {
      sub: SEEDED_CUSTOMER_ID,
      email: "customer-368@mock.netzero.local",
      role: "owner",
    });
    cookieJar.set(CUSTOMER_SESSION_COOKIE, custToken);

    expect((await adminDashboardGet()).status).toBe(401);
    expect((await adminProfileGet()).status).toBe(401);
    expect(
      (
        await catalogGet(new Request("http://localhost/api/admin/catalogs/fueles"), {
          params: { resource: "fueles" },
        })
      ).status,
    ).toBe(401);

    cookieJar.clear();

    // 2. Admin login by legacy username "admin" works -> 200
    const loginRes = await adminLoginPost(
      new Request("http://localhost/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: "admin", password: "admin_password" }),
      }),
    );
    expect(loginRes.status).toBe(200);
    const loginJson = (await loginRes.json()) as {
      ok: boolean;
      admin: { id: string; role: string };
    };
    expect(loginJson.ok).toBe(true);
    expect(loginJson.admin.role).toBe("admin");

    // 3. Create temporary "user" (editor) and "staff" admins to verify RBAC
    const tempUser = await adminUsersService.createAdmin({
      actorId: SEEDED_ADMIN_ID,
      input: {
        username: `editor_${Date.now()}`,
        fullName: "Biên tập viên",
        email: `editor-${Date.now()}@mock.netzero.local`,
        role: "user",
        status: 1,
      },
    });
    const tempStaff = await adminUsersService.createAdmin({
      actorId: SEEDED_ADMIN_ID,
      input: {
        username: `staff_${Date.now()}`,
        fullName: "Chuyên viên hệ số",
        email: `staff-${Date.now()}@mock.netzero.local`,
        role: "staff",
        status: 1,
      },
    });

    // Role "user": allowed on /profile & /me, forbidden (403) on dashboard & catalogs
    await setAdminCookie(tempUser.id, tempUser.email, "user");
    expect((await adminMeGet()).status).toBe(200);
    expect((await adminProfileGet()).status).toBe(200);
    expect((await adminDashboardGet()).status).toBe(403);
    expect(
      (
        await catalogGet(new Request("http://localhost/api/admin/catalogs/fueles"), {
          params: { resource: "fueles" },
        })
      ).status,
    ).toBe(403);

    // Role "staff": allowed on dashboard & catalogs
    await setAdminCookie(tempStaff.id, tempStaff.email, "staff");
    expect((await adminDashboardGet()).status).toBe(200);
    expect(
      (
        await catalogGet(new Request("http://localhost/api/admin/catalogs/factors"), {
          params: { resource: "factors" },
        })
      ).status,
    ).toBe(200);

    // Cleanup temp admins
    await adminUsersService.deleteAdmin({
      actorId: SEEDED_ADMIN_ID,
      targetAdminId: tempUser.id,
    });
    await adminUsersService.deleteAdmin({
      actorId: SEEDED_ADMIN_ID,
      targetAdminId: tempStaff.id,
    });
  });

  it("revokes old admin tokens immediately upon password change", async () => {
    const tempAdmin = await adminUsersService.createAdmin({
      actorId: SEEDED_ADMIN_ID,
      input: {
        username: `pw_admin_${Date.now()}`,
        fullName: "Admin Đổi Mật Khẩu",
        email: `pw-admin-${Date.now()}@mock.netzero.local`,
        role: "admin",
        status: 1,
      },
    });

    const oldIat = Math.floor(Date.now() / 1000) - 60;
    const oldToken = await setAdminCookie(
      tempAdmin.id,
      tempAdmin.email,
      "admin",
      oldIat,
    );
    expect((await adminMeGet()).status).toBe(200);

    const changeRes = await adminProfilePatch(
      new Request("http://localhost/api/admin/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "password",
          currentPassword: "old_password",
          newPassword: "new_password_123",
        }),
      }),
    );
    expect(changeRes.status).toBe(200);

    // Replay old token -> rejected with 401 ADMIN_SESSION_REVOKED
    cookieJar.set(ADMIN_SESSION_COOKIE, oldToken);
    const replayRes = await adminMeGet();
    expect(replayRes.status).toBe(401);

    await adminUsersService.deleteAdmin({
      actorId: SEEDED_ADMIN_ID,
      targetAdminId: tempAdmin.id,
    });
  });

  it("loads all 10 catalogs cleanly (including legacy scopes?id=1 and factors without emissionId) and runs full CRUD", async () => {
    await setAdminCookie(
      SEEDED_ADMIN_ID,
      "admin-1@mock.netzero.local",
      "admin",
    );

    // 1. All 10 catalogs return HTTP 200
    for (const resource of ADMIN_CATALOG_RESOURCES) {
      const res = await catalogGet(
        new Request(`http://localhost/api/admin/catalogs/${resource}`),
        { params: { resource } },
      );
      expect(res.status, `GET /api/admin/catalogs/${resource} failed`).toBe(200);
      const json = (await res.json()) as { ok: boolean; rows: unknown[] };
      expect(json.ok).toBe(true);
      expect(Array.isArray(json.rows)).toBe(true);
    }

    // Legacy scopes?id=1 filter works
    const scope1Res = await catalogGet(
      new Request("http://localhost/api/admin/catalogs/scopes?id=1"),
      { params: { resource: "scopes" } },
    );
    expect(scope1Res.status).toBe(200);
    const scope1Json = (await scope1Res.json()) as { rows: unknown[] };
    expect(scope1Json.rows.length).toBeGreaterThanOrEqual(4);

    // Unknown resource -> 404
    const notFoundRes = await catalogGet(
      new Request("http://localhost/api/admin/catalogs/unknown"),
      { params: { resource: "unknown" } },
    );
    expect(notFoundRes.status).toBe(404);

    // 2. Full CRUD on annuals + validation 400
    const badRes = await catalogPost(
      new Request("http://localhost/api/admin/catalogs/annuals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year: 1800, value: -5 }),
      }),
      { params: { resource: "annuals" } },
    );
    expect(badRes.status).toBe(400);

    const createRes = await catalogPost(
      new Request("http://localhost/api/admin/catalogs/annuals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year: 2029, value: 0.6123, sort: 99 }),
      }),
      { params: { resource: "annuals" } },
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as {
      ok: boolean;
      item: { id: string; year: number; value: number };
    };
    expect(created.item.year).toBe(2029);
    expect(created.item.value).toBeCloseTo(0.6123, 4);

    const patchRes = await catalogPatch(
      new Request(
        `http://localhost/api/admin/catalogs/annuals/${created.item.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ year: 2029, value: 0.5987, sort: 100 }),
        },
      ),
      { params: { resource: "annuals", id: created.item.id } },
    );
    expect(patchRes.status).toBe(200);
    const patched = (await patchRes.json()) as {
      ok: boolean;
      item: { value: number };
    };
    expect(patched.item.value).toBeCloseTo(0.5987, 4);

    const delRes = await catalogDelete(
      new Request(
        `http://localhost/api/admin/catalogs/annuals/${created.item.id}`,
        { method: "DELETE" },
      ),
      { params: { resource: "annuals", id: created.item.id } },
    );
    expect(delRes.status).toBe(200);
  });
});
