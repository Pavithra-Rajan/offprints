import { useEffect, useRef, useState } from "react";

/** Scales a fixed-size scene to the width of its container */
export function useScale(sceneWidth: number, max: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([entry]) => setScale(Math.min(max, entry.contentRect.width / sceneWidth)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [sceneWidth, max]);
  return [ref, scale] as const;
}
