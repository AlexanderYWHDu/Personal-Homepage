export interface Quality { scale: number; samples: 4 | 3; relief: boolean }

export const LEVELS: Quality[] = [
  { scale: 1, samples: 4, relief: true },
  { scale: 0.8, samples: 4, relief: true },
  { scale: 0.8, samples: 3, relief: true },
  { scale: 0.65, samples: 3, relief: false },
];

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
