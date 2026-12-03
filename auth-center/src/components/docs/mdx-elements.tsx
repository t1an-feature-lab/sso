"use client";

import {
  Children,
  isValidElement,
  useSyncExternalStore,
  type ComponentPropsWithoutRef,
  type ReactNode,
  type SVGProps,
} from "react";
import { Banner, type BannerStatus } from "@astryxdesign/core/Banner";
import { Blockquote } from "@astryxdesign/core/Blockquote";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Code, CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Divider } from "@astryxdesign/core/Divider";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { HStack, StackItem, VStack } from "@astryxdesign/core/Stack";
import { Heading, Text } from "@astryxdesign/core/Text";
import { useClipboard } from "@astryxdesign/core/hooks";
import { useAppToast } from "@/components/app-toast";

const subscribeToNothing = () => () => {};

function useIsInteractive() {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
}

function extractText(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractText).join("");
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    return extractText(node.props.children);
  }
  return Children.toArray(node).map(extractText).join("");
}

function slugifyHeading(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function SparklesIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z" />
      <path d="M5 3v4" />
      <path d="M3 5h4" />
    </svg>
  );
}

export function MdxH1({ children }: ComponentPropsWithoutRef<"h1">) {
  return (
    <Heading level={1} type="display-1" className="docs-h1">
      {children}
    </Heading>
  );
}

export function MdxH2({ id, children }: ComponentPropsWithoutRef<"h2">) {
  const headingId = id ?? slugifyHeading(extractText(children));
  return (
    <Heading level={2} id={headingId || undefined} className="docs-h2">
      {children}
    </Heading>
  );
}

export function MdxH3({ id, children }: ComponentPropsWithoutRef<"h3">) {
  const headingId = id ?? slugifyHeading(extractText(children));
  return (
    <Heading level={3} id={headingId || undefined} className="docs-h3">
      {children}
    </Heading>
  );
}

export function MdxP({ children }: ComponentPropsWithoutRef<"p">) {
  return (
    <Text as="p" type="body" className="docs-p">
      {children}
    </Text>
  );
}

export function MdxA({ href, children }: ComponentPropsWithoutRef<"a">) {
  const isExternal =
    typeof href === "string" &&
    (href.startsWith("http://") || href.startsWith("https://"));
  return (
    <Link
      href={href}
      isExternalLink={isExternal}
      type="inherit"
      weight="medium"
      hasUnderline
      className="docs-link"
    >
      {children}
    </Link>
  );
}

export function MdxPre({ children }: ComponentPropsWithoutRef<"pre">) {
  const isInteractive = useIsInteractive();
  let code = "";
  let language = "plaintext";

  if (isValidElement<{ className?: string; children?: ReactNode }>(children)) {
    const match = children.props.className?.match(/language-([^\s]+)/);
    if (match?.[1]) {
      language = match[1];
    }
    code = extractText(children.props.children).replace(/\n$/, "");
  } else {
    code = extractText(children).replace(/\n$/, "");
  }

  return (
    <div className="docs-codeblock">
      <CodeBlock
        code={code}
        language={language}
        hasCopyButton={isInteractive}
        width="100%"
      />
    </div>
  );
}

export function MdxInlineCode({ children }: ComponentPropsWithoutRef<"code">) {
  return <Code>{children}</Code>;
}

export function MdxHr() {
  return (
    <div className="docs-divider">
      <Divider />
    </div>
  );
}

export function MdxBlockquote({ children }: ComponentPropsWithoutRef<"blockquote">) {
  return (
    <div className="docs-blockquote">
      <Blockquote>{children}</Blockquote>
    </div>
  );
}

export function MdxUl({ children }: ComponentPropsWithoutRef<"ul">) {
  return <ul className="docs-ul">{children}</ul>;
}

export function MdxOl({ children }: ComponentPropsWithoutRef<"ol">) {
  return <ol className="docs-ol">{children}</ol>;
}

export function MdxLi({ children }: ComponentPropsWithoutRef<"li">) {
  return <li className="docs-li">{children}</li>;
}

function stripWhitespaceNodes(children: ReactNode): ReactNode[] {
  return Children.toArray(children).filter(
    (child) => !(typeof child === "string" && child.trim() === ""),
  );
}

export function MdxTable({ children }: ComponentPropsWithoutRef<"table">) {
  return (
    <div className="docs-table-wrap">
      <table className="docs-table">{stripWhitespaceNodes(children)}</table>
    </div>
  );
}

export function MdxThead({ children }: ComponentPropsWithoutRef<"thead">) {
  return <thead>{stripWhitespaceNodes(children)}</thead>;
}

export function MdxTbody({ children }: ComponentPropsWithoutRef<"tbody">) {
  return <tbody>{stripWhitespaceNodes(children)}</tbody>;
}

export function MdxTr({ children }: ComponentPropsWithoutRef<"tr">) {
  return <tr>{stripWhitespaceNodes(children)}</tr>;
}

export function MdxTh({ children }: ComponentPropsWithoutRef<"th">) {
  return <th>{children}</th>;
}

export function MdxTd({ children }: ComponentPropsWithoutRef<"td">) {
  return <td>{children}</td>;
}

export function DocSubtitle({ children }: { children: ReactNode }) {
  return (
    <Text as="p" type="supporting" color="secondary" className="docs-subtitle">
      {children}
    </Text>
  );
}

export function Callout({
  status = "info",
  title,
  description,
  children,
}: {
  status?: BannerStatus;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="docs-callout">
      <Banner
        status={status}
        title={title}
        description={description}
        collapsible={false}
      >
        {children}
      </Banner>
    </div>
  );
}

export function AiAssistCard({
  title = "AI 接入助手",
  summary,
  prompt,
}: {
  title?: string;
  summary: string;
  prompt: string;
}) {
  const { copy } = useClipboard();
  const toast = useAppToast();
  const isInteractive = useIsInteractive();

  return (
    <div className="docs-assist-card">
      <Card>
        <VStack gap={3}>
          <HStack wrap="wrap" gap={2} vAlign="center">
            <StackItem size="fill">
              <HStack gap={2} vAlign="center">
                <Icon icon={SparklesIcon} size="sm" color="secondary" />
                <Text type="body" weight="semibold">
                  {title}
                </Text>
              </HStack>
            </StackItem>
            {isInteractive && (
              <Button
                label="复制提示词"
                variant="ghost"
                size="sm"
                icon={<Icon icon="copy" />}
                onClick={async () => {
                  const ok = await copy(prompt);
                  if (ok) {
                    toast({
                      body: "已复制接入提示词",
                      uniqueID: "docs-copy-prompt",
                    });
                  }
                }}
              />
            )}
          </HStack>
          <Text type="body" color="secondary">
            {summary}
          </Text>
        </VStack>
      </Card>
    </div>
  );
}
