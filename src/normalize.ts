import type { CslItem, FlatPaper, Paper, PaperSection } from "./types";

export const UNFILED = "Papers";

/** Drops anything that is not a web link, such as `javascript:` */
export function safeUrl(url: unknown): string | undefined {
  return typeof url === "string" && /^https?:\/\//i.test(url.trim()) ? url.trim() : undefined;
}

export function linkOf(url: unknown, doi: unknown): string | undefined {
  if (safeUrl(url)) return safeUrl(url);
  if (typeof doi !== "string" || !doi.trim()) return undefined;
  return safeUrl(doi) ?? `https://doi.org/${encodeURI(doi.trim())}`;
}

function cslNote(item: CslItem): string | undefined {
  const names = (item.author ?? []).map((a) => a.family ?? a.literal ?? a.given).filter(Boolean);
  const who = names.length > 2 ? `${names[0]} et al.` : names.join(" and ");
  const year = item.issued?.["date-parts"]?.[0]?.[0];
  return [who, year].filter(Boolean).join(", ") || undefined;
}

function toPaper(raw: unknown, where: string): Paper {
  const entry = raw as (FlatPaper & CslItem) | null;
  if (typeof entry?.title !== "string" || !entry.title.trim()) {
    throw new Error(`offprints: ${where} has no "title"`);
  }
  const note = entry.note ?? cslNote(entry);
  const url = linkOf(entry.url ?? entry.URL, entry.DOI);
  return { title: entry.title.trim(), ...(note && { note }), ...(url && { url }) };
}

/** Turns any supported list into sections, or throws saying which entry is wrong */
export function normalizePapers(input: unknown): PaperSection[] {
  if (!Array.isArray(input)) throw new Error("offprints: expected an array of sections or papers");

  const sections: PaperSection[] = [];
  const grouped = new Map<string, PaperSection>();
  input.forEach((entry, i) => {
    if (Array.isArray(entry?.papers)) {
      if (typeof entry.label !== "string") throw new Error(`offprints: section ${i + 1} has no "label"`);
      const { label, tab, subtitle, color } = entry as PaperSection;
      sections.push({
        label,
        ...(tab && { tab }),
        ...(subtitle && { subtitle }),
        ...(color && { color }),
        papers: entry.papers.map((p: unknown, j: number) => toPaper(p, `paper ${j + 1} in "${label}"`)),
      });
      return;
    }
    const paper = toPaper(entry, `entry ${i + 1}`);
    const label = (entry as FlatPaper).section ?? UNFILED;
    let section = grouped.get(label);
    if (!section) {
      section = { label, papers: [] };
      grouped.set(label, section);
      sections.push(section);
    }
    section.papers.push(paper);
  });
  return sections.filter((s) => s.papers.length > 0);
}
