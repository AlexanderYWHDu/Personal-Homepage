export interface Quality {
  scale: number; samples: 3 | 2; relief: boolean;
  /** The smallest strokes. */
  fine: boolean;
  /** Darkness where things meet, worked out from the picture. */
  contact: boolean;
  /** The last set of waves. */
  waves: boolean;
}

export const LEVELS: Quality[] = [
  { scale: 1, samples: 3, relief: true, fine: true, contact: true, waves: true },
  { scale: 0.8, samples: 3, relief: true, fine: true, contact: true, waves: true },
  { scale: 0.8, samples: 2, relief: true, fine: false, contact: false, waves: false },
  { scale: 0.65, samples: 2, relief: false, fine: false, contact: false, waves: false },
];
/** The same picture on a small screen that runs on a battery. */
export const forPhone = (q: Quality): Quality => ({ ...q, fine: false, contact: false, waves: false });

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

/** Milliseconds a frame may take. A steady 30 fps is 33.3, so phones get a little more than that. */
export const TARGET = { desktop: 18, mobile: 36 };
const WORTH = 0.9;     // the lowest level must save at least a tenth of the time to be kept

/**
 * Steps quality down when frames stay over target. If even the lowest level is no faster, painting was never
 * the problem (a battery saver holding the browser at 30 fps, say), so the full picture comes back for good.
 */
export function createGovernor(targetMs: number, onChange: (level: number) => void): Governor {
  let level = 0, sum = 0, count = 0, late = 0, before = 0, settled = false;
  const go = (to: number) => { level = to; onChange(to); };
  return {
    get level() { return level; },
    frame(ms, visible) {
      if (settled) return;
      if (!visible || ms > STALLED) { sum = 0; count = 0; late = 0; return; }
      sum += ms; count++;
      if (count < WINDOW) return;
      const mean = sum / count;
      late = mean > targetMs ? late + 1 : 0;
      sum = 0; count = 0;
      if (late < PATIENCE) return;
      late = 0;
      if (level === 0) before = mean;
      if (level < LEVELS.length - 1) { go(level + 1); return; }
      settled = true;
      if (mean > before * WORTH) go(0);
    },
  };
}
