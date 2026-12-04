import { handleOAuthStart } from "@/features/customers/oauth.service";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: { provider: string } },
) {
  return handleOAuthStart(request, context.params.provider);
}
