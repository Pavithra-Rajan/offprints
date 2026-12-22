import { normalizePapers } from "./normalize";
import { fetchZotero } from "./zotero";
import type { PaperSection, PaperSource } from "./types";

/** Loads papers from a list, the URL of a JSON file, or Zotero */
export async function loadPapers(source: PaperSource, signal?: AbortSignal): Promise<PaperSection[]> {
  if (typeof source === "string") {
    const res = await fetch(source, { signal });
    if (!res.ok) throw new Error(`offprints: ${source} answered ${res.status}`);
    const body = await res.text();
    let data: unknown;
    try {
      data = JSON.parse(body);
    } catch {
      // Dev servers and hosts often answer a wrong path with index.html
      throw new Error(`offprints: ${source} is not JSON. Is the path right?`);
    }
    return normalizePapers(data);
  }
  return Array.isArray(source) ? normalizePapers(source) : fetchZotero(source, signal);
}
