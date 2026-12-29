export type Point = [number, number];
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
/** The island's outline and its parts, and the soundings around it, widest first. */
export const COAST = {
  land: `${line(coast)}Z`, south: line(coast.slice(EAST, EAST + SOUTH + 1)),
  starboard: line(coast.slice(0, EAST + 1)), port: line([...coast.slice(EAST + SOUTH), coast[0]!]),
  depths: [3.4, 7.4, 12.4, 18.6].map((d, i) => `${line(ring(d, 2.6 + i * 0.7, 2 + i * 0.5))}Z`).reverse(),
  /** What the island leaves behind it: pairs of lines opening out from the south edge, the outermost first. */
  wake: [21, 13.5, 6].map((x, i) => [-1, 1].map((s) => `M${50 + s * x} ${94 - i * 0.4}C${50 + s * (x + 4 - i)} 98 ${50 + s * (x + 11 - i * 3.4)} 105 ${50 + s * (x + 25 - i * 7)} 113`).join('')),
};
/** Where the island is just now: due north at four knots, up a stretch of the South Pacific with no land in it (55° to 5° S, between 115° and 122° W),
 *  and at the top round to the bottom again on another meridian. Four knots is 4′ of latitude an hour. */
export function fixAt(ms: number): { lat: string; lon: string } {
  const RUN = 50 * 60, gone = ms / 3_600_000 * 4, lap = Math.floor(gone / RUN);
  const write = (minutes: number) => { const k = Math.round(minutes * 1000), m = k % 60_000; return `${(k - m) / 60_000}°${(m / 1000).toFixed(3).padStart(6, '0')}′`; };
  return { lat: write(55 * 60 - (gone - lap * RUN)), lon: write((115 + lap * 0.618034 % 1 * 7) * 60) };
}
/** The footpath from the shore to a house. */
export const pathTo = ([sx, sy]: Point, [x, y]: Point): string => `M${sx} ${sy - 3.5}C${50 + (x - 50) * 0.1} ${(sy + y) / 2 + 9} ${x} ${y + 17} ${x} ${y + 9.5}`;

/** The corridor below, and the short way from it to the lamp (or the name) of a door. */
export const HALL = { x: 46.5, y: 24, w: 7, h: 54 };
export function doorTo([x, y]: Point): string {
  if (x === 50) return `M50 ${y < 50 ? HALL.y : HALL.y + HALL.h}V${y < 50 ? y + 8 : y - 2.6}`;
  return `M${x < 50 ? HALL.x : HALL.x + HALL.w} ${y}H${x < 50 ? x + 2.2 : x - 2.2}`;
}
