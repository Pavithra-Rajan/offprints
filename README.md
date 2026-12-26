# offprints

Show the papers you have read as a 3D pile or an accordion file. The list can come from Zotero or from a JSON file.

```sh
npm install offprints
```

## React

```tsx
import { PaperStack } from "offprints/react";
import "offprints/styles.css";

// A list you import or write inline
<PaperStack source={[{ title: "Attention Is All You Need", note: "Mar 2, 2026", section: "ML" }]} />

// The URL of a JSON file
<PaperStack source="/papers.json" />

// A public Zotero library
<PaperStack source={{ type: "zotero", userId: 475425 }} />
```

| Prop | Default | |
| --- | --- | --- |
| `source` | required | A list, a URL, or a Zotero library |
| `display` | `"pile"` | `"pile"` or `"fan"` |
| `theme` | `"auto"` | `"light"`, `"dark"`, or `"auto"` for the system setting |
| `showList` | `true` | Show the titles next to the stack |
| `globalKeys` | `false` | Arrow keys work anywhere on the page |
| `loading` | text | Shown while loading |
| `renderError` | text | `(error) => ReactNode` |
| `className`, `style` | | Passed to the outer element |

`usePapers(source)` returns `{ sections, loading, error }` if you want to draw the papers yourself.

## Without React

`offprints/dom` puts the same component in any element. It uses React internally, which npm installs for you.

```ts
import { mountPaperStack } from "offprints/dom";
import "offprints/styles.css";

const stack = mountPaperStack(document.querySelector("#papers")!, { source: "/papers.json" });
stack.update({ source: "/papers.json", display: "fan" });
stack.unmount();
```

For only the data, `offprints` itself has no UI and runs in browsers and Node:

```ts
import { loadPapers } from "offprints";

const sections = await loadPapers({ type: "zotero", userId: 475425 });
```

## Static lists

Three shapes work:

```jsonc
// Sections
[{ "label": "Distributed Systems", "tab": "Dist Sys", "subtitle": "Fall 2025", "color": "#dde4ec",
   "papers": [{ "title": "The Google File System", "note": "Sep 11, 2025", "url": "https://..." }] }]

// A flat list, grouped by "section"
[{ "title": "The Google File System", "section": "Distributed Systems" }]

// CSL JSON, as exported by Zotero (File > Export Library > CSL JSON)
```

Only `label`, `papers` and `title` are required.

## Zotero

```ts
{
  type: "zotero",
  userId: 475425,               // or groupId. The number on zotero.org/settings/keys, not your username
  collections: ["N7W92H48", { key: "9MK5KS97", label: "ML", tab: "ML", subtitle: "Spring" }],
  tag: "read",
}
```

Each collection becomes a section, and `collections` picks which ones and in what order. `tag` keeps only items with that tag, which is a handy way to mark what you have read. Without `collections`, every collection is shown, and items in none of them go under "Papers".

### Private libraries

Do not put an API key in a website: every visitor can read it. Save the list to a file when you build instead:

```sh
ZOTERO_API_KEY=... npx offprints --user 475425 --tag read --out public/papers.json
```

Then use `source="/papers.json"`. This is also faster for visitors, and works for public libraries too (leave out the key).

## Styling

Override the variables listed at the top of `styles.css`:

```css
.ps-root {
  --ps-font: Georgia, serif;
  --ps-accent: teal;
}
```

## Development

```sh
npm run example    # demo page
npm test
npm run typecheck
npm run build
```
