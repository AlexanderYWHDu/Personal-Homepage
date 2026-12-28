import { useEffect } from 'preact/hooks';
import type { Game } from '../game.ts';
import { isLit } from '../state/progress.ts';
import { Menu } from './Menu.tsx';
import { say } from './names.ts';

type Point = [number, number];
const COUNT = 260, TOP = 10, FOOT = 91, HALF = 26;

/** Half the island's width, from the north tip (0) to the south edge (1). */
const half = (s: number) => HALF * Math.sin(Math.min(1, s * 1.7) * Math.PI / 2) ** 0.72 * (1 - 0.13 * s ** 3);
/** A slow hand-drawn wander that closes on itself; `seed` picks another line. */
const wander = (k: number, seed: number) => {
  const a = k * Math.PI * 2;
  return Math.sin(a * 5 + seed) * 0.42 + Math.sin(a * 11 + seed * 2.3) * 0.33 + Math.sin(a * 23 + seed * 5.1) * 0.16 + Math.sin(a * 41 + seed) * 0.09;
};
// Down the east side, along the south, up the west side.
const EAST = 110, SOUTH = 40;
const plain: Point[] = Array.from({ length: COUNT }, (_, i) => {
  if (i <= EAST) { const s = (i / EAST) ** 1.35; return [50 + half(s), TOP + s * (FOOT - TOP)]; }
  if (i < EAST + SOUTH) { const k = (i - EAST) / SOUTH; return [50 + half(1) * (1 - 2 * k), FOOT]; }
  const s = ((COUNT - i) / (COUNT - EAST - SOUTH)) ** 1.35; return [50 - half(s), TOP + s * (FOOT - TOP)];
});
/** The coast pushed `d` outwards, each line wandering in its own way. */
function ring(d: number, amount: number, seed: number): Point[] {
  return plain.map(([x, y], i) => {
    const a = plain[(i + COUNT - 7) % COUNT]!, b = plain[(i + 7) % COUNT]!, len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const out = d + wander(i / COUNT, seed) * amount;
    return [x + (b[1] - a[1]) / len * out, y - (b[0] - a[0]) / len * out];
  });
}
const line = (points: Point[]) => `M${points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}`;
const coast = ring(0, 2.6, 2);
const DEPTHS = [3.4, 7.4, 12.4, 18.6].map((d, i) => `${line(ring(d, 2.6 + i * 0.7, 2 + i * 0.5))}Z`).reverse();

/** The island from above. Lamps are real buttons laid over the drawing. */
export function MapView({ game }: { game: Game }) {
  const { content: c } = game;
  const lang = game.lang.value, p = game.progress.value, t = (key: string) => say(c, key, lang);
  const shore = c.places.find((o) => o.id === 'shore')!;
  useEffect(() => () => { game.justLit.value = null; }, []);
  return (
    <main class="map" data-testid="map">
      <header><h1>{t('island')}</h1><Menu game={game} /></header>
      <div class="chart">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          {DEPTHS.map((d, i) => <path key={i} class="depth" d={d} style={{ opacity: 0.4 + i * 0.2 }} />)}
          <path class="land" d={`${line(coast)}Z`} /><path class="south" d={line(coast.slice(EAST, EAST + SOUTH + 1))} />
          <path class="starboard" d={line(coast.slice(0, EAST + 1))} /><path class="port" d={line([...coast.slice(EAST + SOUTH), coast[0]!])} />
          {c.places.filter((o) => o !== shore).map((o) => {
            const { x, y } = o.map, s = shore.map;
            return <path key={o.id} class="path" d={`M${s.x} ${s.y - 3.5}C${50 + (x - 50) * 0.1} ${(s.y + y) / 2 + 9} ${x} ${y + 17} ${x} ${y + 9.5}`} />;
          })}
          <g class="north"><path d="M91 17V6M91 5l-2.2 4.6h4.4z" /><text x="91" y="22">N</text></g>
        </svg>
        {c.places.map((o) => {
          const lit = isLit(c, p, o.id), status = o === shore ? '' : !o.open ? t('locked') : t(lit ? 'lit' : 'unlit');
          return (
            <button key={o.id} type="button" disabled={!o.open} onClick={() => game.enter(o.id)} style={{ left: `${o.map.x}%`, top: `${o.map.y}%` }}
              class={`node${lit ? ' lit' : ''}${game.justLit.value === o.id ? ' new' : ''}`}>
              {o !== shore && <i aria-hidden="true" />}<b>{o.name[lang]}</b>{status && <small>{` ${status}`}</small>}
            </button>
          );
        })}
      </div>
    </main>
  );
}
