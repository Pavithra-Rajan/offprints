import { useEffect, useState } from "react";
import { itemLabel, sheetColor, tabText, type SceneProps, type Style } from "./items";
import { useScale } from "./useScale";

// ---- Pile geometry (px, at scale 1) ----
// Cropped tight around the pile plus one pulled-out sheet, so it fills the column
const SCENE_W = 440;
const SCENE_H = 352;
const SHEET_W = 200;
const SHEET_H = 258;
const MAX_GAP = 3.6; // height between sheets
const MAX_HEIGHT = 130; // a taller pile would leave the scene, so its sheets sit closer
const PULL = 112; // how far the current sheet slides out
const NUDGE = 20; // hover

// ---- Falling in on load (ms) ----
const FALL = 520; // one sheet's drop
const FALL_SPREAD = 1100; // from the first sheet let go to the last

// Deterministic mess, so the pile looks hand-stacked but never reshuffles
const jitter = (i: number, seed: number, range: number) => {
  const n = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
  return (n - Math.floor(n) - 0.5) * 2 * range;
};

export function PaperPile({ items, current, onPick }: SceneProps) {
  const [ref, scale] = useScale(SCENE_W, 1.25);
  const [hovered, setHovered] = useState<number | null>(null);
  // The top sheet waits for the pile to land before it slides out
  const [landed, setLanded] = useState(false);
  useEffect(() => {
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setLanded(true), still ? 0 : FALL + FALL_SPREAD);
    return () => clearTimeout(timer);
  }, []);

  const gap = Math.min(MAX_GAP, MAX_HEIGHT / items.length);

  return (
    <div ref={ref} className="ps-scene-wrap ps-pile-wrap" style={{ height: SCENE_H * scale }}>
      <div
        className="ps-pile-scene"
        style={{ width: SCENE_W, height: SCENE_H, transform: `scale(${scale}) translateX(-50%)` }}
      >
        <div className="ps-pile">
          <div
            aria-hidden
            className="ps-pile-shadow"
            style={{ width: SHEET_W + 8, height: SHEET_H + 8, left: -SHEET_W / 2 - 12, top: -SHEET_H / 2 + 4 }}
          />
          {items.map((item, i) => {
            const isDivider = item.kind === "divider";
            const active = i === current;
            const slide = i === 0 && !landed ? 0 : active ? PULL : hovered === i ? NUDGE : 0;
            const x = isDivider ? 0 : jitter(i, 1, 6);
            const y = isDivider ? 0 : jitter(i, 2, 6);
            const turn = isDivider ? 0 : jitter(i, 3, 3.5);
            // Bottom sheet lands first
            const delay = ((items.length - 1 - i) / Math.max(1, items.length - 1)) * FALL_SPREAD;
            const style: Style = {
              width: SHEET_W,
              height: SHEET_H,
              left: -SHEET_W / 2,
              top: -SHEET_H / 2,
              // First item on top, like the order of the list
              transform: `translate3d(${x - slide}px, ${y}px, ${(items.length - i) * gap}px) rotateZ(${turn}deg)`,
              backgroundColor: isDivider ? item.section.color : sheetColor(i),
              // Animates `translate`/`rotate`, so it stacks with the transform above
              animation: `ps-fall ${FALL}ms ${delay}ms backwards`,
              "--ps-fall-x": `${jitter(i, 4, 50)}px`,
              "--ps-fall-turn": `${jitter(i, 5, 22)}deg`,
            };
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onPick(i)}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered((h) => (h === i ? null : h))}
                onFocus={() => setHovered(i)}
                onBlur={() => setHovered(null)}
                aria-label={itemLabel(item)}
                aria-current={active || undefined}
                title={itemLabel(item)}
                className="ps-sheet ps-pile-sheet"
                style={style}
              >
                {item.kind === "divider" ? (
                  <>
                    <span className={i === 0 ? "ps-pile-label ps-pile-label-top" : "ps-pile-label"}>
                      {item.section.label}
                    </span>
                    {/* Index tab, sticking out of the front of the pile */}
                    <span
                      aria-hidden
                      className="ps-tab ps-tab-bottom"
                      style={{ left: item.section.index % 2 ? 100 : 10, background: item.section.color }}
                    >
                      <span>{tabText(item.section)}</span>
                    </span>
                  </>
                ) : (
                  <span aria-hidden className="ps-pile-print">
                    <span className="ps-pile-title">{item.paper.title}</span>
                    <span className="ps-pile-lines" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
