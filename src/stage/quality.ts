export interface Quality { scale: number; samples: 4 | 3; relief: boolean }

export const LEVELS: Quality[] = [
  { scale: 1, samples: 4, relief: true },
  { scale: 0.8, samples: 4, relief: true },
  { scale: 0.8, samples: 3, relief: true },
  { scale: 0.65, samples: 3, relief: false },
];

const BUDGET = 1_000_000;   // pixels the oil filter paints at most; the canvas itself stays sharp-sized

/** How large to paint a w×h picture before it is stretched to the canvas. */
export function renderSize(w: number, h: number, dpr: number, scale: number): [number, number] {
  const r = Math.min(dpr, 1, Math.sqrt(BUDGET / (w * h))) * scale;
  return [Math.max(1, Math.floor(w * r)), Math.max(1, Math.floor(h * r))];
}

const WINDOW = 90;     // frames averaged before deciding
const PATIENCE = 2;    // slow windows in a row before stepping down: one hitch should not cost the picture
const STALLED = 250;   // a gap this long is a throttled or sleeping tab, not a slow GPU

export interface Governor { frame(ms: number, visible: boolean): void; readonly level: number }

/** Steps quality down, never up, when frames stay over target. */
export function createGovernor(targetMs: number, onDrop: (level: number) => void): Governor {
  let level = 0, sum = 0, count = 0, late = 0;
  return {
    get level() { return level; },
    frame(ms, visible) {
      if (!visible || ms > STALLED) { sum = 0; count = 0; late = 0; return; }
      sum += ms; count++;
      if (count < WINDOW) return;
      late = sum / count > targetMs ? late + 1 : 0;
      sum = 0; count = 0;
      if (late < PATIENCE) return;
      late = 0;
      if (level < LEVELS.length - 1) onDrop(++level);
    },
  };
}
