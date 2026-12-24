import { useMemo, useState, type CSSProperties, type PointerEvent } from "react";
import { itemLabel, sheetColor, tabText, type SceneProps, type StackItem } from "./items";
import { useScale } from "./useScale";

// ---- 3D accordion geometry (px, at scale 1) ----
const SCENE_W = 600; // includes side room so a pulled-out end sheet is not clipped
const SCENE_H = 365;
const PIVOT_Y = 268; // pivot height from the top of the scene
const DEPTH = 150; // how deep (front to back) each sheet is
const CARD_R = 215; // how far a sheet reaches from the pivot
const DIVIDER_R = 236;
const INSET = 36; // sheets start this far out, hidden behind the pleats
const PLEAT_R = 62; // small pleated gusset holding the sheets at the pivot
const PLEAT_THICKNESS = 8;
const SWEEP = 146; // degrees the fan opens
const COVER_R = 246; // stiff covers, a little taller than the dividers
const COVER_ANGLE = SWEEP / 2 + 5;
const COVER_LAYERS = 5; // stacked planes give the board its thickness
const MAX_PLEATS = 60; // more would be thinner than a pixel

function layout(items: StackItem[]) {
  // Leave an empty slot between sections so each divider reads as its own block
  let slot = 0;
  const slots = items.map((item, i) => {
    if (item.kind === "divider" && i > 0) slot += 1;
    return slot++;
  });
  const step = SWEEP / Math.max(1, slot - 1);
  const pleats = Math.min(slot, MAX_PLEATS);

  // Fan-shaped outline of the gusset, with one scallop point per pleat
  const points = [`${PLEAT_R}px ${PLEAT_R}px`];
  for (let k = 0; k <= pleats * 2; k++) {
    const a = ((-COVER_ANGLE + (COVER_ANGLE * k) / pleats) * Math.PI) / 180;
    const radius = k % 2 ? PLEAT_R : PLEAT_R - 3;
    points.push(`${(PLEAT_R + radius * Math.sin(a)).toFixed(2)}px ${(PLEAT_R - radius * Math.cos(a)).toFixed(2)}px`);
  }
  return {
    angles: slots.map((s) => -SWEEP / 2 + s * step),
    clip: `polygon(${points.join(", ")})`,
    pleat: COVER_ANGLE / pleats,
  };
}

// The case: a stiff board at each end of the fan, hinged at the pivot
function Covers() {
  return [-1, 1].flatMap((side) =>
    Array.from({ length: COVER_LAYERS }, (_, k) => {
      const board = k === 0 || k === COVER_LAYERS - 1;
      return (
        <div
          key={`${side}-${k}`}
          aria-hidden
          className="ps-cover"
          style={{
            width: DEPTH + 2,
            height: COVER_R,
            left: -(DEPTH + 2) / 2,
            top: -COVER_R,
            transform: `rotateZ(${side * COVER_ANGLE}deg) translateX(${side * k}px) rotateY(90deg)`,
            background: board ? "var(--ps-case)" : "var(--ps-case-edge)",
            boxShadow: board ? "inset 0 0 0 1.5px var(--ps-case-edge)" : undefined,
          }}
        />
      );
    }),
  );
}

export function PaperFan({ items, current, onPick }: SceneProps) {
  const [ref, scale] = useScale(SCENE_W, 1);
  const [hovered, setHovered] = useState<number | null>(null);
  const [turn, setTurn] = useState({ x: 0, y: 0 });
  const { angles, clip, pleat } = useMemo(() => layout(items), [items]);

  // Gentle parallax: the file turns a little toward the pointer
  const onMove = (e: PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    setTurn({ x: ((e.clientY - r.top) / r.height - 0.5) * -5, y: ((e.clientX - r.left) / r.width - 0.5) * 10 });
  };

  // Shared by the sheets and the gusset so both turn together
  const pivot: CSSProperties = {
    left: SCENE_W / 2 + 10,
    top: PIVOT_Y,
    transform: `rotateX(${-14 + turn.x}deg) rotateY(${-28 + turn.y}deg)`,
  };

  return (
    <div ref={ref} className="ps-scene-wrap ps-fan-wrap" style={{ height: SCENE_H * scale }}>
      <div
        className="ps-fan-scene"
        style={{ width: SCENE_W, height: SCENE_H, transform: `scale(${scale})` }}
        onPointerMove={onMove}
        onPointerLeave={() => setTurn({ x: 0, y: 0 })}
      >
        <div aria-hidden className="ps-fan-shadow" style={{ top: PIVOT_Y + 6 }} />

        {/* The 3D object. Origin = the pivot, centred in depth. */}
        <div className="ps-pivot" style={pivot}>
          <Covers />
          {/* Sheets, each a plane through the front-to-back axis */}
          {items.map((item, i) => {
            const isDivider = item.kind === "divider";
            const active = i === current;
            const lift = active ? 46 : hovered === i ? 16 : 0;
            const len = (isDivider ? DIVIDER_R : CARD_R) - INSET;
            // Light from the upper left: sheets leaning right fall into shade
            const shade = 0.02 + 0.14 * ((angles[i] + SWEEP / 2) / SWEEP);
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
                className="ps-sheet ps-fan-sheet"
                style={{
                  width: DEPTH,
                  height: len,
                  left: -DEPTH / 2,
                  top: -INSET - len,
                  transformOrigin: `50% ${len + INSET}px`,
                  transform: `rotateZ(${angles[i]}deg) translateY(${-lift}px) rotateY(90deg)`,
                  background: isDivider ? "var(--ps-paper)" : sheetColor(i),
                }}
              >
                {item.kind === "divider" ? (
                  <span
                    className="ps-tab ps-tab-top"
                    style={{ left: item.section.index % 2 ? 72 : 6, background: item.section.color }}
                  >
                    <span>{tabText(item.section)}</span>
                  </span>
                ) : (
                  <span aria-hidden className="ps-fan-print" />
                )}
                <span
                  aria-hidden
                  className="ps-shade"
                  style={{
                    background: `linear-gradient(0deg, rgba(0,0,0,${shade + 0.15}), rgba(0,0,0,${shade}))`,
                  }}
                />
              </button>
            );
          })}
        </div>

        {/* Pleated gusset: stacked layers give it thickness. It is always frontmost, so it
            gets its own 3D context; sharing one lets edge-on sheets bleed through it. */}
        <div aria-hidden className="ps-pivot ps-gusset" style={pivot}>
          {Array.from({ length: PLEAT_THICKNESS }, (_, k) => (
            <div
              key={k}
              style={{
                width: PLEAT_R * 2,
                height: PLEAT_R,
                left: -PLEAT_R,
                top: -PLEAT_R,
                clipPath: clip,
                transform: `translateZ(${DEPTH / 2 + 6 + k}px)`,
                background:
                  k === PLEAT_THICKNESS - 1
                    ? `repeating-conic-gradient(from ${-COVER_ANGLE}deg at 50% 100%,
                        var(--ps-pleat) 0deg ${pleat}deg, var(--ps-pleat-fold) ${pleat}deg ${pleat * 2}deg)`
                    : "var(--ps-pleat-edge)",
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
