import type { NextRequest } from "next/server";
import { handleOAuthCallback } from "@/features/customers/oauth.service";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  context: { params: { provider: string } },
) {
  return handleOAuthCallback(request, context.params.provider);
}
