import type { NextRequest } from "next/server";
import { handleOAuthCallback } from "@/features/customers/oauth.service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return handleOAuthCallback(request);
}
