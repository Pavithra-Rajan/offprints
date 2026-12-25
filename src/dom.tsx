import { createRoot } from "react-dom/client";
import { PaperStack, type PaperStackProps } from "./PaperStack";

export interface MountedStack {
  update: (props: PaperStackProps) => void;
  unmount: () => void;
}

/** Puts a stack in any element, for pages that are not written in React */
export function mountPaperStack(element: Element, props: PaperStackProps): MountedStack {
  const root = createRoot(element);
  const update = (next: PaperStackProps) => root.render(<PaperStack {...next} />);
  update(props);
  return { update, unmount: () => root.unmount() };
}

export type { PaperStackProps } from "./PaperStack";
export type * from "./types";
