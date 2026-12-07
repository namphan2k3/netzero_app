import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import {
  PUBLIC_MEDIA_BUCKET,
  readLocalPublicMediaFallback,
  sanitizeMediaObjectSegments,
} from "@/lib/storage/public-media";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: { path: string[] } },
) {
  const segments = params.path ?? [];
  if (segments.length < 2) {
    return NextResponse.json(
      { ok: false, error: "Đường dẫn tệp không hợp lệ." },
      { status: 400 },
    );
  }

  const [bucket, ...rest] = segments;
  if (bucket !== PUBLIC_MEDIA_BUCKET) {
    return NextResponse.json(
      { ok: false, error: "Không có quyền truy cập bucket này." },
      { status: 403 },
    );
  }

  const objectPath = sanitizeMediaObjectSegments(rest);
  if (!objectPath) {
    return NextResponse.json(
      { ok: false, error: "Đường dẫn tệp không hợp lệ." },
      { status: 400 },
    );
  }

  // 1. Ưu tiên đọc từ Supabase Storage khi đang bật DB và đã cấu hình NEXT_PUBLIC_SUPABASE_URL
  if (env.DATA_SOURCE === "db" && env.NEXT_PUBLIC_SUPABASE_URL) {
    try {
      const remoteUrl = `${env.NEXT_PUBLIC_SUPABASE_URL.replace(/\/+$/, "")}/storage/v1/object/public/${encodeURIComponent(bucket)}/${objectPath
        .split("/")
        .map((s) => encodeURIComponent(s))
        .join("/")}`;
      const upstream = await fetch(remoteUrl, {
        cache: "no-store",
        signal: AbortSignal.timeout(3000),
      });
      if (upstream.ok) {
        const contentType =
          upstream.headers.get("content-type") ?? "application/octet-stream";
        const body = await upstream.arrayBuffer();
        return new NextResponse(body, {
          status: 200,
          headers: {
            "Content-Type": contentType,
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-Content-Type-Options": "nosniff",
          },
        });
      }
    } catch {
      // Fallback sang thư mục local nếu Supabase Storage tạm chưa sẵn sàng
    }
  }

  // 2. Fallback an toàn sang file local (public/images/uploads/... hoặc public/...)
  const local = await readLocalPublicMediaFallback(objectPath);
  if (local) {
    return new NextResponse(new Uint8Array(local.bytes), {
      status: 200,
      headers: {
        "Content-Type": local.contentType,
        "Cache-Control": "public, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  return NextResponse.json(
    { ok: false, error: "Không tìm thấy tệp ảnh." },
    { status: 404 },
  );
}
