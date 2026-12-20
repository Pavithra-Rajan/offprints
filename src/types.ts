export interface Paper {
  title: string;
  /** Short text for the sticky note, e.g. the date you read it */
  note?: string;
  /** Link to the paper. Only http(s) links are used. */
  url?: string;
}

export interface PaperSection {
  label: string;
  papers: Paper[];
  /** Short text for the index tab. Defaults to `label`. */
  tab?: string;
  /** Second line on the divider, e.g. a course name */
  subtitle?: string;
  /** Any CSS colour. Defaults to one from the theme. */
  color?: string;
}

/** An entry in a flat list: papers sharing a `section` are grouped together */
export interface FlatPaper extends Paper {
  section?: string;
}

/** The parts of CSL-JSON (Zotero: Export > CSL JSON) that are used */
export interface CslItem {
  title?: string;
  URL?: string;
  DOI?: string;
  author?: { family?: string; given?: string; literal?: string }[];
  issued?: { "date-parts"?: (string | number)[][] };
}

/** What a static list may look like */
export type PaperList = PaperSection[] | FlatPaper[] | CslItem[];

export interface ZoteroCollection {
  /** The collection key: the last part of its URL on zotero.org */
  key: string;
  label?: string;
  tab?: string;
  subtitle?: string;
  color?: string;
}

export interface ZoteroOptions {
  /** Numeric user ID, from zotero.org/settings/keys (not your username) */
  userId?: string | number;
  /** Numeric group ID, instead of `userId` */
  groupId?: string | number;
  /** Only for private libraries. Anyone can read a key that is used in the browser. */
  apiKey?: string;
  /** Collections to show, in order. Leave out for every collection. */
  collections?: (string | ZoteroCollection)[];
  /** Only show items with this tag, e.g. "read" */
  tag?: string;
}

export interface ZoteroSource extends ZoteroOptions {
  type: "zotero";
}

/** A list, the URL of a JSON file holding one, or a Zotero library */
export type PaperSource = PaperList | string | ZoteroSource;
