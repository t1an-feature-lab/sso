import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./docs.css";
import { DocsShell } from "./docs-shell";

export const metadata: Metadata = {
  title: "接入文档 · Auth Center",
};

export default function DocsLayout({ children }: { children: ReactNode }) {
  return <DocsShell>{children}</DocsShell>;
}
