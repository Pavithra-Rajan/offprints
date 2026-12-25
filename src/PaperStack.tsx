import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { toItems, type StackItem } from "./items";
import { PaperFan } from "./PaperFan";
import { PaperPile } from "./PaperPile";
import type { PaperSection, PaperSource } from "./types";
import { usePapers } from "./usePapers";

export interface PaperStackProps {
  /** A list, the URL of a JSON file, or `{ type: "zotero", userId }` */
  source: PaperSource;
  /** A "pile" on the table (default) or an accordion file "fan" */
  display?: "pile" | "fan";
  /** "auto" (default) follows the visitor's system setting */
  theme?: "light" | "dark" | "auto";
  /** Show the list of titles next to the stack. Default true. */
  showList?: boolean;
  /** Let the arrow keys work anywhere on the page, not only when the stack has focus */
  globalKeys?: boolean;
  /** Shown while loading */
  loading?: ReactNode;
  /** Shown when loading fails */
  renderError?: (error: Error) => ReactNode;
  className?: string;
  style?: CSSProperties;
}

function Icon({ d }: { d: string }) {
  return (
    <svg aria-hidden className="ps-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}
const Left = () => <Icon d="M19 12H5m7 7-7-7 7-7" />;
const Right = () => <Icon d="M5 12h14m-7-7 7 7-7 7" />;

const papersCount = (n: number) => `${n} ${n === 1 ? "paper" : "papers"}`;

function SheetBody({ item, index }: { item: StackItem; index: number }) {
  if (item.kind === "divider") {
    return (
      <>
        <div>
          <p className="ps-sheet-heading">{item.section.label}</p>
          {item.section.subtitle && <p className="ps-sheet-subtitle">{item.section.subtitle}</p>}
        </div>
        <p className="ps-sheet-count">
          {papersCount(item.section.papers.length)} behind this tab <Right />
        </p>
      </>
    );
  }
  const { title, note, url } = item.paper;
  return (
    <>
      <div className="ps-sheet-top">
        <p className="ps-sheet-section">{item.section.label}</p>
        {note && (
          <span className="ps-note" style={{ transform: `rotate(${((index * 37) % 7) - 1}deg)` }}>
            {note}
          </span>
        )}
      </div>
      <p className="ps-sheet-title">
        {url ? (
          <a className="ps-highlight" href={url} target="_blank" rel="noopener noreferrer">
            {title}
          </a>
        ) : (
          <span className="ps-highlight">{title}</span>
        )}
      </p>
    </>
  );
}

function Stack({
  sections,
  display,
  showList,
  globalKeys,
}: { sections: PaperSection[] } & Required<Pick<PaperStackProps, "display" | "showList" | "globalKeys">>) {
  const items = useMemo(() => toItems(sections), [sections]);
  const [current, setCurrent] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const move = (by: number) => setCurrent((c) => (c + by + items.length) % items.length);

  // Arrow keys walk through the file
  useEffect(() => {
    const target = globalKeys ? window : ref.current;
    const onKey = (event: Event) => {
      const e = event as KeyboardEvent;
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const el = e.target as HTMLElement | null;
      if (el?.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el?.tagName ?? "")) return;
      const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!by) return;
      e.preventDefault();
      setCurrent((c) => (c + by + items.length) % items.length);
    };
    target?.addEventListener("keydown", onKey);
    return () => target?.removeEventListener("keydown", onKey);
  }, [globalKeys, items.length]);

  const item = items[current];
  const Scene = display === "fan" ? PaperFan : PaperPile;

  return (
    // Focusable, so clicking anywhere in the stack makes the arrow keys work
    <div ref={ref} tabIndex={-1} className={showList ? "ps-layout ps-with-list" : "ps-layout"}>
      <div className="ps-stage">
        <Scene items={items} current={current} onPick={setCurrent} />

        {/* The sheet pulled out of the file */}
        <div aria-live="polite">
          <div
            key={item.key}
            className={`ps-card ps-card-${item.kind}`}
            style={item.kind === "divider" ? { background: item.section.color } : undefined}
          >
            <SheetBody item={item} index={current} />
          </div>
        </div>

        <div className="ps-controls">
          <button type="button" className="ps-key" onClick={() => move(-1)} aria-label="Previous sheet">
            <Left />
          </button>
          <span className="ps-position">
            {current + 1} / {items.length}
          </span>
          <button type="button" className="ps-key" onClick={() => move(1)} aria-label="Next sheet">
            <Right />
          </button>
        </div>
      </div>

      {showList && (
        <div className="ps-list">
          {items.map((divider, start) => {
            if (divider.kind !== "divider") return null;
            const { section } = divider;
            return (
              <section key={divider.key}>
                <button type="button" className="ps-list-heading" onClick={() => setCurrent(start)}>
                  <span className="ps-swatch" style={{ background: section.color }} />
                  {section.label}
                </button>
                <ol>
                  {section.papers.map((paper, i) => {
                    const index = start + 1 + i;
                    const active = index === current;
                    return (
                      <li key={index}>
                        <button
                          type="button"
                          className="ps-list-item"
                          aria-current={active || undefined}
                          onClick={() => setCurrent(index)}
                        >
                          <span aria-hidden className="ps-list-number">
                            {active ? <Icon d="m9 18 6-6-6-6" /> : String(i + 1).padStart(2, "0")}
                          </span>
                          {/* Inline inner span so the highlighter stroke runs under every wrapped line */}
                          <span>
                            <span className={active ? "ps-highlight" : undefined}>{paper.title}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function PaperStack({
  source,
  display = "pile",
  theme = "auto",
  showList = true,
  globalKeys = false,
  loading = "Fetching papers…",
  renderError = () => "The papers could not be loaded.",
  className,
  style,
}: PaperStackProps) {
  const { sections, loading: isLoading, error } = usePapers(source);

  useEffect(() => {
    if (error) console.error(error);
  }, [error]);

  return (
    <div className={className ? `ps-root ${className}` : "ps-root"} data-ps-theme={theme} style={style}>
      {isLoading ? (
        <div role="status" className="ps-message">{loading}</div>
      ) : error ? (
        <div role="alert" className="ps-message">{renderError(error)}</div>
      ) : sections.length === 0 ? (
        <div className="ps-message">No papers yet.</div>
      ) : (
        // Remounts for a new source, so the position never points past the end
        <Stack
          key={JSON.stringify(source)}
          sections={sections}
          display={display}
          showList={showList}
          globalKeys={globalKeys}
        />
      )}
    </div>
  );
}
