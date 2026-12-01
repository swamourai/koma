import { useState } from "react";
export function useHistory<T>(initial: T) {
  const [h, set] = useState({
    past: [] as T[],
    current: initial,
    future: [] as T[],
  });
  return {
    value: h.current,
    canUndo: !!h.past.length,
    canRedo: !!h.future.length,
    change: (next: T, group = false) =>
      set((s) => ({
        past: group ? s.past : [...s.past.slice(-59), s.current],
        current: next,
        future: [],
      })),
    reset: (next: T) => set({ past: [], current: next, future: [] }),
    undo: () =>
      set((s) =>
        s.past.length
          ? {
              past: s.past.slice(0, -1),
              current: s.past.at(-1)!,
              future: [s.current, ...s.future],
            }
          : s,
      ),
    redo: () =>
      set((s) =>
        s.future.length
          ? {
              past: [...s.past, s.current],
              current: s.future[0],
              future: s.future.slice(1),
            }
          : s,
      ),
  };
}
