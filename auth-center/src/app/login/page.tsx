import { createHash } from "node:crypto";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/login-form";
import { M3AuthCard } from "@/components/m3-auth-card";
import { getCurrentUser } from "@/server/auth";
import { db } from "@/server/db";
import "./login.css";

export const metadata: Metadata = {
  title: "登录 · Auth Center",
};

async function getPendingAppName(next: string): Promise<string | null> {
  const requestId = new URL(next, "http://localhost").searchParams.get("request_id");
  if (!requestId) return null;

  const browserSecret = (await cookies()).get(`sso_oauth_${requestId}`)?.value;
  if (!browserSecret) return null;

  const pending = await db.authorizationRequest.findFirst({
    where: {
      id: requestId,
      browserHash: createHash("sha256").update(browserSecret).digest("hex"),
      expiresAt: { gt: new Date() },
    },
    select: {
      application: {
        select: { name: true, status: true },
      },
    },
  });

  return pending?.application.status === "active" ? pending.application.name : null;
}

export default async function LoginPage({ searchParams }: {
  searchParams: Promise<{ next?: string | string[]; mode?: string | string[] }>;
}) {
  const params = await searchParams;
  const requested = typeof params.next === "string" ? params.next : "";
  const next = requested.startsWith("/") && !requested.startsWith("//") && !requested.includes("\\") && !requested.startsWith("/login") ? requested : "";
  const switchingAccount = params.mode === "switch-account" && next.startsWith("/oauth/select-account?request_id=");
  const user = await getCurrentUser();
  if (user && !switchingAccount) redirect(next && !(next.startsWith("/admin") && user.role !== "admin") ? next : "/");

  const isOAuthNext = next.startsWith("/oauth/select-account?request_id=") || next.startsWith("/oauth/authorize?request_id=");
  const oauthAppName = isOAuthNext ? await getPendingAppName(next) : null;
  const destination = oauthAppName ?? (next.startsWith("/admin") ? "Auth Center 管理后台" : "Auth Center");

  return (
    <M3AuthCard
      title={switchingAccount ? "登录其他账号" : "登录"}
      subtitle={
        <p className="login-subtitle">
          继续前往 <span className="login-destination">{destination}</span>
        </p>
      }
    >
      <LoginForm next={next} backHref={switchingAccount ? next : undefined} />
    </M3AuthCard>
  );
}
