import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

/**
 * Renders admin-written Markdown. Raw HTML is not rendered (react-markdown escapes it by default),
 * so article bodies can't inject scripts or markup.
 */
export function MarkdownBody({ source }: { source: string }) {
  return (
    <Markdown
      remarkPlugins={[remarkGfm]}
      components={{
        h1: "h2", // the page already has the article title as its h1
        a: ({ href, children }) => {
          const external = href?.startsWith("http");
          return (
            <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
              {children}
            </a>
          );
        },
      }}
    >
      {source}
    </Markdown>
  );
}
