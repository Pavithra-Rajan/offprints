#!/usr/bin/env node
import { writeFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { fetchZotero } from "./zotero";

const HELP = `Save a Zotero library as a JSON file for offprints.

  offprints --user <id> [--collection <key>]... [--tag <tag>] [--out papers.json]
  offprints --group <id> ...

For a private library, put an API key in the ZOTERO_API_KEY environment variable.`;

async function main() {
  const { values } = parseArgs({
    options: {
      user: { type: "string" },
      group: { type: "string" },
      collection: { type: "string", multiple: true },
      tag: { type: "string" },
      out: { type: "string", default: "papers.json" },
      help: { type: "boolean", short: "h" },
    },
  });
  if (values.help || (!values.user && !values.group)) {
    console.log(HELP);
    if (!values.help) process.exitCode = 1;
    return;
  }
  const sections = await fetchZotero({
    userId: values.user,
    groupId: values.group,
    collections: values.collection,
    tag: values.tag,
    apiKey: process.env.ZOTERO_API_KEY,
  });
  const count = sections.reduce((n, s) => n + s.papers.length, 0);
  // An empty answer is more likely a wrong tag than a wish to wipe the file
  if (count === 0) throw new Error("offprints: no papers matched, so nothing was written");
  await writeFile(values.out!, JSON.stringify(sections, null, 2) + "\n");
  console.log(`Wrote ${count} papers in ${sections.length} sections to ${values.out}`);
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
