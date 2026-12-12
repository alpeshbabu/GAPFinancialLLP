import type { MDXComponents } from "mdx/types";
import Link from "next/link";
import { Callout, CheckList } from "@/components/marketing/blocks";
import { slugify } from "@/lib/slugify";

function textOf(children: React.ReactNode): string {
  if (typeof children === "string") return children;
  if (Array.isArray(children)) return children.map(textOf).join("");
  return "";
}

const components: MDXComponents = {
  h2: ({ children }) => <h2 id={slugify(textOf(children))}>{children}</h2>,
  a: ({ href = "", children }) =>
    href.startsWith("/") ? <Link href={href}>{children}</Link> : <a href={href} rel="noopener noreferrer">{children}</a>,
  Callout,
  Checklist: CheckList,
};

export function useMDXComponents(): MDXComponents {
  return components;
}
