import type { ReactNode } from "react";

/** Les titres numérotés déjà publiés (« 1. Hébergeur ») restent du texte simple. */
const BLOCK_MARKDOWN_RE = /(^|\n)\s{0,3}(#{1,3}\s|[-*]\s)/;
const INLINE_MARKDOWN_RE = /\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)/;
const MARKDOWN_RE = /(^|\n)\s{0,3}(#{1,3}\s|[-*]\s)|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)/;

export function hasRichTextMarkup(content: string): boolean {
  return MARKDOWN_RE.test(content);
}

function isPrivacyHref(href: string): boolean {
  return href === "/politique-de-confidentialite" || /\/politique-de-confidentialite\/?$/.test(href);
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let index = 0;
  while ((match = pattern.exec(text))) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    const token = match[0];
    if (token.startsWith("**")) {
      nodes.push(<strong key={`${keyPrefix}-b-${index}`}>{token.slice(2, -2)}</strong>);
    } else {
      const link = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (link) {
        const href = link[2];
        const openInNewTab =
          /^https?:\/\//i.test(href) || href.startsWith("mailto:") || isPrivacyHref(href);
        nodes.push(
          <a
            key={`${keyPrefix}-a-${index}`}
            href={href}
            className="underline underline-offset-2"
            {...(openInNewTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            {link[1]}
          </a>,
        );
      } else {
        nodes.push(token);
      }
    }
    last = match.index + token.length;
    index += 1;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

/** Affiche un texte simple. Sans mise en forme, le rendu reste celui d'aujourd'hui. */
export function RichText({ content, className }: { content: string; className?: string }) {
  if (!hasRichTextMarkup(content)) {
    return <div className={className ?? "whitespace-pre-line"}>{content}</div>;
  }

  if (!BLOCK_MARKDOWN_RE.test(content) && INLINE_MARKDOWN_RE.test(content) && !/\*\*[^*]+\*\*/.test(content)) {
    return <div className={className ?? "whitespace-pre-line"}>{renderInline(content, "plain")}</div>;
  }

  const blocks = content.replace(/\r\n/g, "\n").split(/\n{2,}/);
  return (
    <div className={className ?? "space-y-3"}>
      {blocks.map((block, blockIndex) => {
        const lines = block.split("\n");
        const first = lines[0] ?? "";
        if (/^###\s+/.test(first)) {
          return (
            <h3 key={blockIndex} className="text-lg font-medium">
              {renderInline(first.replace(/^###\s+/, ""), `h3-${blockIndex}`)}
            </h3>
          );
        }
        if (/^##\s+/.test(first)) {
          return (
            <h2 key={blockIndex} className="text-xl font-medium">
              {renderInline(first.replace(/^##\s+/, ""), `h2-${blockIndex}`)}
            </h2>
          );
        }
        if (/^#\s+/.test(first)) {
          return (
            <h2 key={blockIndex} className="text-2xl font-medium">
              {renderInline(first.replace(/^#\s+/, ""), `h1-${blockIndex}`)}
            </h2>
          );
        }
        if (lines.every((line) => /^\s*[-*]\s+/.test(line) || !line.trim())) {
          return (
            <ul key={blockIndex} className="list-disc space-y-1 pl-5">
              {lines
                .filter((line) => line.trim())
                .map((line, lineIndex) => (
                  <li key={lineIndex}>{renderInline(line.replace(/^\s*[-*]\s+/, ""), `ul-${blockIndex}-${lineIndex}`)}</li>
                ))}
            </ul>
          );
        }
        if (lines.every((line) => /^\s*\d+\.\s+/.test(line) || !line.trim())) {
          return (
            <ol key={blockIndex} className="list-decimal space-y-1 pl-5">
              {lines
                .filter((line) => line.trim())
                .map((line, lineIndex) => (
                  <li key={lineIndex}>{renderInline(line.replace(/^\s*\d+\.\s+/, ""), `ol-${blockIndex}-${lineIndex}`)}</li>
                ))}
            </ol>
          );
        }
        return (
          <p key={blockIndex} className="whitespace-pre-line">
            {renderInline(block, `p-${blockIndex}`)}
          </p>
        );
      })}
    </div>
  );
}
