import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  buildDirectOAuthAuthorizeUrl,
  createSignedOAuthState,
  resolveOAuthRedirectUri,
  verifySignedOAuthState,
} from "@/lib/auth/direct-oauth";
import { authenticateCustomerWithOAuth } from "@/features/customers/oauth.service";

const ORIG_ENV = {
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
  GOOGLE_REDIRECT_URI: process.env.GOOGLE_REDIRECT_URI,
  FACEBOOK_CLIENT_ID: process.env.FACEBOOK_CLIENT_ID,
  FACEBOOK_CLIENT_SECRET: process.env.FACEBOOK_CLIENT_SECRET,
  FACEBOOK_REDIRECT_URI: process.env.FACEBOOK_REDIRECT_URI,
};

afterEach(() => {
  for (const [k, v] of Object.entries(ORIG_ENV)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
});

describe("Direct Google & Facebook OAuth 2.0 (1:1 legacy parity)", () => {
  it("signs and verifies OAuth CSRF state cookie and rejects tampered tokens", () => {
    const { state, cookieValue } = createSignedOAuthState(
      "google",
      "https://app.netzero2050.vn/customer/auth/google/callback",
    );
    const verified = verifySignedOAuthState(cookieValue, state);
    expect(verified).not.toBeNull();
    expect(verified?.provider).toBe("google");
    expect(verified?.redirectUri).toBe(
      "https://app.netzero2050.vn/customer/auth/google/callback",
    );

    expect(verifySignedOAuthState(cookieValue, "wrong-state")).toBeNull();
    expect(verifySignedOAuthState(`${cookieValue}tampered`, state)).toBeNull();
  });

  it("derives legacy /customer/auth/{provider}/callback URL and builds valid authorize URLs", () => {
    process.env.GOOGLE_CLIENT_ID = "test-google-client-id";
    process.env.GOOGLE_CLIENT_SECRET = "test-google-secret";
    delete process.env.GOOGLE_REDIRECT_URI;
    process.env.FACEBOOK_CLIENT_ID = "test-fb-app-id";
    process.env.FACEBOOK_CLIENT_SECRET = "test-fb-secret";
    delete process.env.FACEBOOK_REDIRECT_URI;

    const gRedirect = resolveOAuthRedirectUri(
      "google",
      "https://app.netzero2050.vn/customer/auth/google",
    );
    expect(gRedirect).toBe(
      "https://app.netzero2050.vn/customer/auth/google/callback",
    );

    const gUrl = buildDirectOAuthAuthorizeUrl("google", gRedirect, "st123");
    expect(gUrl.ok).toBe(true);
    if (gUrl.ok) {
      expect(gUrl.url).toContain("https://accounts.google.com/o/oauth2/v2/auth?");
      expect(gUrl.url).toContain("client_id=test-google-client-id");
      expect(gUrl.url).toContain("prompt=select_account");
    }

    const fbRedirect = resolveOAuthRedirectUri(
      "facebook",
      "https://app.netzero2050.vn/customer/auth/facebook",
    );
    expect(fbRedirect).toBe(
      "https://app.netzero2050.vn/customer/auth/facebook/callback",
    );

    const fbUrl = buildDirectOAuthAuthorizeUrl("facebook", fbRedirect, "st456");
    expect(fbUrl.ok).toBe(true);
    if (fbUrl.ok) {
      expect(fbUrl.url).toContain("https://www.facebook.com/v19.0/dialog/oauth?");
      expect(fbUrl.url).toContain("client_id=test-fb-app-id");
    }
  });

  it("links and logs in an existing active customer via Google or Facebook", async () => {
    const googleRes = await authenticateCustomerWithOAuth({
      provider: "google",
      providerId: "google-uid-368",
      email: "customer-368@mock.netzero.local",
      fullName: "CIC Test User",
      avatarUrl: "https://example.com/avatar-g.png",
    });
    expect(googleRes.ok).toBe(true);
    if (googleRes.ok) {
      expect(googleRes.customer.google_id).toBe("google-uid-368");
      expect(googleRes.customer.oauth_provider).toBe("google");
    }

    const fbRes = await authenticateCustomerWithOAuth({
      provider: "facebook",
      providerId: "fb-uid-368",
      email: "customer-368@mock.netzero.local",
      fullName: "CIC Test User",
      avatarUrl: "https://example.com/avatar-fb.png",
    });
    expect(fbRes.ok).toBe(true);
    if (fbRes.ok) {
      expect(fbRes.customer.facebook_id).toBe("fb-uid-368");
      expect(fbRes.customer.oauth_provider).toBe("facebook");
    }
  });

  it("matches legacy rules for unknown accounts: Google auto-creates pending approval, Facebook rejects", async () => {
    const fbUnknown = await authenticateCustomerWithOAuth({
      provider: "facebook",
      providerId: "fb-unknown-999",
      email: "unknown-fb-999@example.com",
      fullName: "Unknown FB",
      avatarUrl: null,
    });
    expect(fbUnknown.ok).toBe(false);
    if (!fbUnknown.ok) {
      expect(fbUnknown.error).toContain("chưa được đăng ký");
    }

    const googleNew = await authenticateCustomerWithOAuth({
      provider: "google",
      providerId: `google-new-${Date.now()}`,
      email: `new-google-${Date.now()}@example.com`,
      fullName: "New Google User",
      avatarUrl: null,
    });
    expect(googleNew.ok).toBe(false);
    if (!googleNew.ok) {
      expect(googleNew.error).toContain("chưa được admin phê duyệt");
    }
  });
});
