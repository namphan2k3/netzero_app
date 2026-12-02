import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "@/lib/env";
import { isValidUuid } from "@/lib/types";

let cachedServerClient: SupabaseClient | null = null;

export const SUPABASE_DB_SCHEMA = env.SUPABASE_DB_SCHEMA;
export const SUPABASE_STORAGE_BUCKET = env.SUPABASE_STORAGE_BUCKET;
export const SUPABASE_PRIVATE_DOCS_BUCKET = env.SUPABASE_PRIVATE_DOCS_BUCKET;

/**
 * Định tuyến lời gọi `/auth/v1/*` sang `SUPABASE_AUTH_URL` riêng (nếu cấu hình).
 * - Giai đoạn Supabase Cloud: để trống `SUPABASE_AUTH_URL` → dùng `<SUPABASE_URL>/auth/v1`.
 * - Giai đoạn Supabase Self-Host Viettel: cấu hình `SUPABASE_AUTH_URL=http://127.0.0.1:9997`
 *   để chạy container GoTrue tách biệt `supabase-auth-netzero` mà không phải sửa code.
 */
function createScopedSupabaseFetch(
  supabaseUrl: string,
  authUrl: string | undefined,
  actorId?: string | null,
  forceNoStore = false,
): typeof fetch {
  const cleanBase = supabaseUrl.replace(/\/+$/, "");
  const authPrefix = `${cleanBase}/auth/v1`;
  const cleanAuthUrl = authUrl ? authUrl.replace(/\/+$/, "") : null;

  return async (input, init) => {
    let targetInput = input;

    if (cleanAuthUrl) {
      const rawUrl =
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url;

      if (rawUrl.startsWith(authPrefix)) {
        const rewrittenUrl = `${cleanAuthUrl}${rawUrl.slice(authPrefix.length)}`;
        targetInput =
          typeof input === "string" || input instanceof URL
            ? rewrittenUrl
            : new Request(rewrittenUrl, input);
      }
    }

    const method = (init?.method ?? "GET").toUpperCase();
    const isMutation = method !== "GET" && method !== "HEAD";
    const headers = new Headers(init?.headers);

    if (isMutation && actorId && isValidUuid(actorId) && !headers.has("x-cic-actor-id")) {
      headers.set("x-cic-actor-id", actorId);
    }

    return fetch(targetInput, {
      ...init,
      headers,
      ...(forceNoStore || isMutation ? { cache: init?.cache ?? "no-store" } : {}),
    });
  };
}

/**
 * Thay origin nội bộ (ví dụ `http://127.0.0.1:8000` trên Viettel Self-Host)
 * thành origin công khai (`SUPABASE_PUBLIC_URL` / `NEXT_PUBLIC_SUPABASE_URL`) cho trình duyệt.
 */
export function rewriteStorageOriginForBrowser(rawUrl: string): string {
  const publicBase =
    env.SUPABASE_PUBLIC_URL ?? env.NEXT_PUBLIC_SUPABASE_URL ?? null;
  if (!publicBase) return rawUrl;

  try {
    const parsedRaw = new URL(rawUrl);
    const parsedPublic = new URL(publicBase);
    if (parsedRaw.origin === parsedPublic.origin) return rawUrl;
    return `${parsedPublic.origin}${parsedRaw.pathname}${parsedRaw.search}${parsedRaw.hash}`;
  } catch {
    return rawUrl;
  }
}

export function isSupabaseConfigured(): boolean {
  const url = env.SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY ?? env.SUPABASE_ANON_KEY;
  return Boolean(url && key);
}

/**
 * Supabase Server Client dùng cho tầng `db.repo.ts` và Storage server-side.
 * Tự động định tuyến toàn bộ `.from(...)` và `.rpc(...)` vào schema `cic_netzero`.
 */
export function getSupabaseClient(): SupabaseClient {
  if (cachedServerClient) {
    return cachedServerClient;
  }

  const supabaseUrl = env.SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = env.SUPABASE_SERVICE_ROLE_KEY ?? env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      "SUPABASE_NOT_CONFIGURED: Thiếu SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY / SUPABASE_ANON_KEY trong .env.local.",
    );
  }

  cachedServerClient = createClient(supabaseUrl, supabaseKey, {
    db: {
      schema: SUPABASE_DB_SCHEMA as "public",
    },
    global: {
      fetch: createScopedSupabaseFetch(supabaseUrl, env.SUPABASE_AUTH_URL),
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return cachedServerClient;
}

/**
 * Tạo Supabase Client gắn ngữ cảnh người thực hiện (`actorId`) cho các mutation cần audit log.
 */
export function createSupabaseActorClient(actorId: string | null): SupabaseClient {
  const supabaseUrl = env.SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = env.SUPABASE_SERVICE_ROLE_KEY ?? env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error(
      "SUPABASE_NOT_CONFIGURED: Thiếu cấu hình Supabase trong biến môi trường.",
    );
  }

  return createClient(supabaseUrl, supabaseKey, {
    db: {
      schema: SUPABASE_DB_SCHEMA as "public",
    },
    global: {
      fetch: createScopedSupabaseFetch(
        supabaseUrl,
        env.SUPABASE_AUTH_URL,
        actorId,
        true,
      ),
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

function sanitizeStoragePath(rawPath: string): string | null {
  const safePath = rawPath.trim().replace(/^\/+/, "");
  if (!safePath || safePath.includes("..") || safePath.includes("\\")) {
    return null;
  }
  return safePath;
}

export async function uploadToPublicBucket(
  storageObjectPath: string,
  bytes: Uint8Array,
  contentType: string,
): Promise<{ ok: boolean; publicUrl: string | null; bucket: string; error: string | null }> {
  const safePath = sanitizeStoragePath(storageObjectPath);
  if (!safePath) {
    return {
      ok: false,
      publicUrl: null,
      bucket: SUPABASE_STORAGE_BUCKET,
      error: "Đường dẫn tệp không hợp lệ.",
    };
  }

  const supabase = getSupabaseClient();
  const { error } = await supabase.storage
    .from(SUPABASE_STORAGE_BUCKET)
    .upload(safePath, bytes, {
      contentType,
      cacheControl: "31536000",
      upsert: false,
    });

  if (error) {
    return {
      ok: false,
      publicUrl: null,
      bucket: SUPABASE_STORAGE_BUCKET,
      error: error.message,
    };
  }

  const { data } = supabase.storage
    .from(SUPABASE_STORAGE_BUCKET)
    .getPublicUrl(safePath);

  const resolvedUrl = data?.publicUrl
    ? rewriteStorageOriginForBrowser(data.publicUrl)
    : null;

  return {
    ok: Boolean(resolvedUrl),
    publicUrl: resolvedUrl,
    bucket: SUPABASE_STORAGE_BUCKET,
    error: resolvedUrl ? null : "Không tạo được Public URL.",
  };
}

export async function uploadToPrivateDocsBucket(
  storageObjectPath: string,
  bytes: Uint8Array,
  contentType: string,
): Promise<{ ok: boolean; objectPath: string | null; bucket: string; error: string | null }> {
  const safePath = sanitizeStoragePath(storageObjectPath);
  if (!safePath) {
    return {
      ok: false,
      objectPath: null,
      bucket: SUPABASE_PRIVATE_DOCS_BUCKET,
      error: "Đường dẫn tệp minh chứng không hợp lệ.",
    };
  }

  const supabase = getSupabaseClient();
  const { error } = await supabase.storage
    .from(SUPABASE_PRIVATE_DOCS_BUCKET)
    .upload(safePath, bytes, {
      contentType,
      cacheControl: "3600",
      upsert: false,
    });

  if (error) {
    return {
      ok: false,
      objectPath: null,
      bucket: SUPABASE_PRIVATE_DOCS_BUCKET,
      error: error.message,
    };
  }

  return {
    ok: true,
    objectPath: safePath,
    bucket: SUPABASE_PRIVATE_DOCS_BUCKET,
    error: null,
  };
}

/**
 * Cấp Signed URL ngắn hạn (60s–1800s) cho hồ sơ minh chứng kiểm kê GHG trong Private Bucket.
 */
export async function createPrivateDocumentSignedUrl(
  objectPath: string,
  expiresInSec = 900,
): Promise<{ ok: boolean; signedUrl: string | null; expiresInSec: number; bucket: string }> {
  const safePath = sanitizeStoragePath(objectPath);
  if (!safePath) {
    throw new Error("Đường dẫn tệp riêng tư không hợp lệ.");
  }

  const boundedTtl = Math.min(Math.max(Math.floor(expiresInSec), 60), 1800);

  if (env.DATA_SOURCE !== "db" || !isSupabaseConfigured()) {
    return {
      ok: true,
      signedUrl: `/api/private-docs?object=${encodeURIComponent(safePath)}&expires=${boundedTtl}`,
      expiresInSec: boundedTtl,
      bucket: SUPABASE_PRIVATE_DOCS_BUCKET,
    };
  }

  const supabase = getSupabaseClient();
  const { data, error } = await supabase.storage
    .from(SUPABASE_PRIVATE_DOCS_BUCKET)
    .createSignedUrl(safePath, boundedTtl);

  if (error || !data?.signedUrl) {
    return {
      ok: false,
      signedUrl: null,
      expiresInSec: boundedTtl,
      bucket: SUPABASE_PRIVATE_DOCS_BUCKET,
    };
  }

  return {
    ok: true,
    signedUrl: rewriteStorageOriginForBrowser(data.signedUrl),
    expiresInSec: boundedTtl,
    bucket: SUPABASE_PRIVATE_DOCS_BUCKET,
  };
}
