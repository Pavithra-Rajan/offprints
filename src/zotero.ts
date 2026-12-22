import { linkOf, UNFILED } from "./normalize";
import type { Paper, PaperSection, ZoteroOptions } from "./types";

const API = "https://api.zotero.org";
const PAGE = 100; // the most Zotero returns at once
const MAX_RETRIES = 3;

interface Item {
  key: string;
  meta: { creatorSummary?: string; parsedDate?: string };
  data: { itemType: string; title?: string; url?: string; DOI?: string; collections?: string[] };
}

interface Collection {
  key: string;
  data: { name: string };
}

const wait = (seconds: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const stop = () => {
      clearTimeout(timer);
      reject(signal?.reason);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", stop);
      resolve();
    }, seconds * 1000);
    signal?.addEventListener("abort", stop, { once: true });
  });

async function get(url: string, apiKey?: string, signal?: AbortSignal): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    signal?.throwIfAborted();
    const res = await fetch(url, {
      signal,
      headers: { "Zotero-API-Version": "3", ...(apiKey && { "Zotero-API-Key": apiKey }) },
    });
    if (res.ok) return res;
    if ((res.status === 429 || res.status === 503) && attempt < MAX_RETRIES) {
      await wait(Number(res.headers.get("Retry-After")) || 2 ** attempt, signal);
      continue;
    }
    if (res.status === 403) {
      throw new Error("offprints: Zotero refused access. Make the library public, or pass an API key that can read it.");
    }
    if (res.status === 404) {
      throw new Error("offprints: Zotero found nothing. Check the numeric user or group ID and the collection keys.");
    }
    throw new Error(`offprints: Zotero answered ${res.status}`);
  }
}

/** Zotero: a library as sections, one per collection */
export async function fetchZotero(
  { userId, groupId, apiKey, collections, tag }: ZoteroOptions,
  signal?: AbortSignal,
): Promise<PaperSection[]> {
  const id = String(userId ?? groupId ?? "");
  if ((userId == null) === (groupId == null) || !/^\d+$/.test(id)) {
    throw new Error("offprints: pass either a numeric userId or a numeric groupId (see zotero.org/settings/keys)");
  }
  const library = `${API}/${userId != null ? "users" : "groups"}/${id}`;

  async function all<T>(path: string, params: Record<string, string> = {}): Promise<T[]> {
    const found: T[] = [];
    for (;;) {
      const query = new URLSearchParams({ ...params, limit: String(PAGE), start: String(found.length) });
      const res = await get(`${library}/${path}?${query}`, apiKey, signal);
      const page = (await res.json()) as T[];
      found.push(...page);
      if (page.length === 0 || found.length >= Number(res.headers.get("Total-Results"))) return found;
      const backoff = Number(res.headers.get("Backoff"));
      if (backoff) await wait(backoff, signal);
    }
  }

  const itemParams: Record<string, string> = { sort: "dateAdded", direction: "desc", ...(tag && { tag }) };
  const isPaper = (item: Item) =>
    !["attachment", "note", "annotation"].includes(item.data.itemType) && !!item.data.title;
  const toPaper = ({ meta, data }: Item): Paper => {
    const note = [meta.creatorSummary, meta.parsedDate?.slice(0, 4)].filter(Boolean).join(", ");
    const url = linkOf(data.url, data.DOI);
    return { title: data.title!, ...(note && { note }), ...(url && { url }) };
  };

  const sections: PaperSection[] = [];
  if (collections) {
    // One at a time, as Zotero asks clients not to send requests in parallel
    for (const entry of collections) {
      const { key, label, ...look } = typeof entry === "string" ? { key: entry } : entry;
      const path = `collections/${encodeURIComponent(key)}`;
      const name = label ?? ((await (await get(`${library}/${path}`, apiKey, signal)).json()) as Collection).data.name;
      const items = await all<Item>(`${path}/items/top`, itemParams);
      sections.push({ ...look, label: name, papers: items.filter(isPaper).map(toPaper) });
    }
  } else {
    const names = await all<Collection>("collections", { sort: "title" });
    const items = (await all<Item>("items/top", itemParams)).filter(isPaper);
    for (const { key, data } of names) {
      sections.push({
        label: data.name,
        papers: items.filter((it) => it.data.collections?.includes(key)).map(toPaper),
      });
    }
    sections.push({ label: UNFILED, papers: items.filter((it) => !it.data.collections?.length).map(toPaper) });
  }
  return sections.filter((s) => s.papers.length > 0);
}
