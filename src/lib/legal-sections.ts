export type LegalSection = {
  title: string;
  body: string;
};

function isHeadingLine(line: string, previousLine: string): boolean {
  const text = line.trim();
  if (!text) return false;
  if (/^Article\s+\d+\b/i.test(text)) return true;
  if (/^\d+\.\s+\S/.test(text)) return true;
  const startsBlock = !previousLine.trim();
  if (!startsBlock) return false;
  if (text === "Directrice de la publication") return true;
  if (text.endsWith("?") && text.length <= 90 && !text.startsWith("•")) return true;
  return false;
}

/** Découpe un texte légal en sections, sans modifier le texte publié. */
export function splitLegalSections(content: string): LegalSection[] {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const sections: LegalSection[] = [];
  let title = "";
  let body: string[] = [];

  const flush = () => {
    if (!title && body.every((line) => !line.trim())) return;
    sections.push({ title, body: body.join("\n").replace(/^\n+/, "").replace(/\n+$/, "") });
    title = "";
    body = [];
  };

  let previousLine = "";
  for (const line of lines) {
    if (isHeadingLine(line, previousLine) && (title || body.some((item) => item.trim()))) {
      flush();
      title = line.trim();
      previousLine = line;
      continue;
    }
    if (isHeadingLine(line, previousLine) && !title && body.every((item) => !item.trim())) {
      title = line.trim();
      previousLine = line;
      continue;
    }
    body.push(line);
    previousLine = line;
  }
  flush();
  return sections.length > 0 ? sections : [{ title: "", body: content }];
}

export function joinLegalSections(sections: LegalSection[]): string {
  return sections
    .map((section) => {
      const title = section.title.trim();
      const body = section.body.replace(/^\n+/, "").replace(/\n+$/, "");
      if (title && body) return `${title}\n${body}`;
      return title || body;
    })
    .filter(Boolean)
    .join("\n\n");
}
