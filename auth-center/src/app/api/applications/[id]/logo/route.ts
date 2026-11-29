import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { getCurrentSessionHash, getCurrentUser } from "@/server/auth";
import { db } from "@/server/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UUID_RE = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i;

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401, headers: { "Cache-Control": "private, no-store" } });
  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  }

  let allowByConsent = false;
  if (user.role !== "admin") {
    const requestId = new URL(request.url).searchParams.get("request_id");
    if (requestId && UUID_RE.test(requestId)) {
      const browserSecret = (await cookies()).get(`sso_oauth_${requestId}`)?.value;
      const sessionHash = await getCurrentSessionHash();
      if (browserSecret && sessionHash) {
        const pending = await db.authorizationRequest.findFirst({
          where: {
            id: requestId,
            applicationId: id,
            browserHash: createHash("sha256").update(browserSecret).digest("hex"),
            sessionHash,
            expiresAt: { gt: new Date() },
            application: { status: "active" },
          },
          select: { id: true },
        });
        allowByConsent = Boolean(pending);
      }
    }
  }

  const logo = await db.application.findFirst({
    where: {
      id,
      ...(user.role === "admin" || allowByConsent ? {} : {
        OR: [{ ownerId: user.id }, { authorizations: { some: { userId: user.id } } }],
      }),
    },
    select: { logoData: true, logoMime: true },
  });
  if (!logo?.logoData || !logo.logoMime || !["image/png", "image/jpeg", "image/webp"].includes(logo.logoMime)) {
    return new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  }
  return new Response(new Uint8Array(logo.logoData), { headers: {
    "Content-Type": logo.logoMime,
    "Content-Length": String(logo.logoData.length),
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'",
  } });
}
