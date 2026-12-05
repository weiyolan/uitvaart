/** Plain-text excerpt of a (markdown-ish) Sanity description: drops a leading
    bold-only heading line ("**Nederlands**"), strips *_#> and links, collapses
    whitespace, cuts at a word boundary + "…". */
export function plainExcerpt(text: string | null | undefined, max = 220): string {
  if (!text) return "";
  const lines = text.split(/\r?\n/);
  while (lines.length > 1 && /^\s*(\*\*|__)[^*_]+(\*\*|__)\s*$/.test(lines[0])) lines.shift();
  const plain = lines
    .join(" ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_#>`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length <= max) return plain;
  const cut = plain.slice(0, max + 1);
  const at = cut.lastIndexOf(" ");
  return `${(at > max * 0.6 ? cut.slice(0, at) : plain.slice(0, max)).replace(/[\s,.;:!?–-]+$/, "")}…`;
}
