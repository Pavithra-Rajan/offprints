import type { CSSProperties } from "react";
import type { Paper, PaperSection } from "./types";

export interface SectionInfo extends PaperSection {
  index: number;
  color: string;
}

export type StackItem =
  | { kind: "divider"; section: SectionInfo; key: string }
  | { kind: "paper"; section: SectionInfo; paper: Paper; key: string };

/** Divider first, then its papers, for every section */
export function toItems(sections: PaperSection[]): StackItem[] {
  return sections.flatMap((s, index) => {
    const section = { ...s, index, color: s.color ?? `var(--ps-tint-${[5, 4, 2, 6, 3, 1][index % 6]})` };
    return [
      { kind: "divider" as const, section, key: `${index}-divider` },
      ...s.papers.map((paper, i) => ({ kind: "paper" as const, section, paper, key: `${index}-${i}` })),
    ];
  });
}

export const sheetColor = (i: number) => `var(--ps-tint-${[1, 4, 2, 6, 3, 5][i % 6]})`;

export const itemLabel = (item: StackItem) =>
  item.kind === "divider" ? `${item.section.label} divider` : item.paper.title;

export const tabText = (section: PaperSection) => section.tab ?? section.label;

export interface SceneProps {
  items: StackItem[];
  current: number;
  onPick: (i: number) => void;
}

/** Lets CSS custom properties through in a style object */
export type Style = CSSProperties & Record<`--${string}`, string | number>;
