import { useEffect, useMemo, useState } from "react";
import { loadPapers } from "./load";
import { normalizePapers } from "./normalize";
import type { PaperSection, PaperSource } from "./types";

export interface PapersState {
  sections: PaperSection[];
  loading: boolean;
  error: Error | null;
}

const NONE: PaperSection[] = [];

/** Loads a source and keeps it in state. A list is ready on the first render, so it also works in SSR. */
export function usePapers(source: PaperSource): PapersState {
  // Sources are plain data: comparing them as text lets callers write them inline
  const id = JSON.stringify(source);
  const local = useMemo<PapersState | null>(() => {
    const parsed = JSON.parse(id) as PaperSource;
    if (!Array.isArray(parsed)) return null;
    try {
      return { sections: normalizePapers(parsed), loading: false, error: null };
    } catch (error) {
      return { sections: NONE, loading: false, error: error as Error };
    }
  }, [id]);

  const [remote, setRemote] = useState<PapersState & { id: string }>();
  useEffect(() => {
    if (local) return;
    const controller = new AbortController();
    loadPapers(JSON.parse(id), controller.signal).then(
      (sections) => {
        if (!controller.signal.aborted) setRemote({ id, sections, loading: false, error: null });
      },
      (error) => {
        if (!controller.signal.aborted) setRemote({ id, sections: NONE, loading: false, error });
      },
    );
    return () => controller.abort();
  }, [id, local]);

  if (local) return local;
  return remote?.id === id ? remote : { sections: NONE, loading: true, error: null };
}
