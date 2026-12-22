import { afterEach, expect, test, vi } from "vitest";
import { fetchZotero, loadPapers, normalizePapers } from "../src/index";

afterEach(() => vi.unstubAllGlobals());

const json = (body: unknown, headers: Record<string, string> = {}, status = 200) =>
  new Response(JSON.stringify(body), { status, headers });

const item = (title: string, collections: string[] = [], data = {}) => ({
  key: title,
  meta: { creatorSummary: "Lamport", parsedDate: "1978-07-01" },
  data: { itemType: "journalArticle", title, collections, ...data },
});

test("keeps sections and drops empty ones", () => {
  const section = { label: "A", subtitle: "s", papers: [{ title: "One", note: "n" }] };
  expect(normalizePapers([section, { label: "B", papers: [] }])).toEqual([section]);
});

test("groups a flat list by section", () => {
  const out = normalizePapers([{ title: "1", section: "A" }, { title: "2" }, { title: "3", section: "A" }]);
  expect(out.map((s) => [s.label, s.papers.length])).toEqual([["A", 2], ["Papers", 1]]);
});

test("reads CSL-JSON", () => {
  const [section] = normalizePapers([
    { title: "T", DOI: "10.1/x", author: [{ family: "A" }, { family: "B" }], issued: { "date-parts": [[2020, 1]] } },
  ]);
  expect(section.papers).toEqual([{ title: "T", note: "A and B, 2020", url: "https://doi.org/10.1/x" }]);
});

test("drops unsafe links and names the bad entry", () => {
  expect(normalizePapers([{ title: "T", url: "javascript:alert(1)" }])[0].papers[0]).toEqual({ title: "T" });
  expect(() => normalizePapers([{ title: "T" }, {}])).toThrow("entry 2");
  expect(() => normalizePapers({})).toThrow("array");
});

test("says so when a file is really an HTML page", async () => {
  vi.stubGlobal("fetch", async () => new Response("<!doctype html>"));
  await expect(loadPapers("/nope.json")).rejects.toThrow("not JSON");
});

test("groups a library by collection, across pages, without attachments", async () => {
  const items = [
    ...Array.from({ length: 100 }, (_, i) => item(`p${i}`, ["C1"])),
    item("loose", [], { DOI: "10.1/y" }),
    item("file.pdf", [], { itemType: "attachment" }),
  ];
  const fetch = vi.fn(async (input: string) => {
    const url = new URL(input);
    if (url.pathname.endsWith("/collections")) return json([{ key: "C1", data: { name: "Clocks" } }], { "Total-Results": "1" });
    const start = Number(url.searchParams.get("start"));
    return json(items.slice(start, start + 100), { "Total-Results": String(items.length) });
  });
  vi.stubGlobal("fetch", fetch);
  const out = await fetchZotero({ userId: 1, apiKey: "k", tag: "read" });
  expect(out.map((s) => [s.label, s.papers.length])).toEqual([["Clocks", 100], ["Papers", 1]]);
  expect(out[1].papers[0]).toEqual({ title: "loose", note: "Lamport, 1978", url: "https://doi.org/10.1/y" });
  expect(fetch).toHaveBeenCalledTimes(3);
  const [url, init] = fetch.mock.calls[1] as unknown as [string, RequestInit];
  expect(url).toContain("tag=read");
  expect(init.headers).toMatchObject({ "Zotero-API-Key": "k" });
});

test("keeps the order and labels of chosen collections", async () => {
  vi.stubGlobal("fetch", async (input: string) => {
    const { pathname } = new URL(input);
    if (pathname.endsWith("/items/top")) return json([item(pathname)], { "Total-Results": "1" });
    return json({ key: "A", data: { name: "From Zotero" } });
  });
  const out = await fetchZotero({ groupId: "5", collections: [{ key: "B", label: "Mine", tab: "M" }, "A"] });
  expect(out.map((s) => [s.label, s.tab])).toEqual([["Mine", "M"], ["From Zotero", undefined]]);
  expect(out[0].papers[0].title).toBe("/groups/5/collections/B/items/top");
});

test("retries when rate limited and explains refusals", async () => {
  const answers = [json({}, { "Retry-After": "0.01" }, 429), json([], { "Total-Results": "0" }), json([], { "Total-Results": "0" })];
  vi.stubGlobal("fetch", async () => answers.shift());
  expect(await fetchZotero({ userId: 1 })).toEqual([]);
  vi.stubGlobal("fetch", async () => json({}, {}, 403));
  await expect(fetchZotero({ userId: 1 })).rejects.toThrow("public");
  await expect(fetchZotero({ userId: "myname" })).rejects.toThrow("numeric");
});
