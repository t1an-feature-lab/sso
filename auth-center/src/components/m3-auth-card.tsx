import type { ReactNode } from "react";
import { Card } from "@astryxdesign/core/Card";
import { Center } from "@astryxdesign/core/Center";
import "./m3-auth-card.css";

function BrandIcon() {
  return (
    <span className="login-brand-icon" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
        <path
          d="M12 2 3.75 5v6c0 5.05 3.52 9.45 8.25 10.5 4.73-1.05 8.25-5.45 8.25-10.5V5L12 2Z"
          fill="var(--color-accent)"
        />
        <circle cx="12" cy="9.6" r="2.25" fill="var(--color-on-accent)" />
        <path
          d="M10.85 11.2h2.3l.4 4.1h-3.1l.4-4.1Z"
          fill="var(--color-on-accent)"
        />
      </svg>
    </span>
  );
}

export function M3AuthCard({
  leading,
  title,
  titleId,
  subtitle,
  children,
}: {
  leading?: ReactNode;
  title: string;
  titleId?: string;
  subtitle?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main>
      <Center axis="both" padding={4} minHeight="100dvh" className="login-page">
        <Card width="100%" maxWidth={960} padding={0} className="login-card">
          <div className="login-card-header">
            <BrandIcon />
            <span className="login-header-title">使用 Auth Center 登录</span>
          </div>
          <div className="login-card-body">
            <div className="login-intro">
              {leading}
              <h1 id={titleId} className="login-title">{title}</h1>
              {subtitle}
            </div>
            {children}
          </div>
        </Card>
      </Center>
    </main>
  );
}
