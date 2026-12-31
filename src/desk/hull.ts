export type Point = [number, number];

/** The smallest outline that goes round all the points, anticlockwise when y points up, from the leftmost; no corner on a straight side. */
export function hull(points: readonly Point[]): Point[] {
  const all = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o: Point, a: Point, b: Point) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (from: readonly Point[]) => from.reduce<Point[]>((out, p) => {
    while (out.length > 1 && turn(out.at(-2)!, out.at(-1)!, p) <= 0) out.pop();
    return out.push(p), out;
  }, []);
  const one = all.filter((p, i) => !i || p[0] !== all[i - 1]![0] || p[1] !== all[i - 1]![1]);
  if (one.length < 3) return one;
  return [...half(one).slice(0, -1), ...half(one.reverse()).slice(0, -1)];
}

/** Whether a point lies within such an outline, its edge included, whichever way round it goes. */
export function within([x, y]: Point, ring: readonly Point[]): boolean {
  let left = false, right = false;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]!, t = (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]);
    if (t > 1e-9) left = true; if (t < -1e-9) right = true;
  });
  return ring.length > 2 && !(left && right);
}

/** Leaves out the corners that move the outline least, until there are at most `most`. */
export function fewer(ring: readonly Point[], most: number): Point[] {
  const out = [...ring];
  while (out.length > Math.max(3, most)) {
    let least = Infinity, at = 0;
    out.forEach((p, i) => {
      const a = out.at(i - 1)!, b = out[(i + 1) % out.length]!, area = Math.abs((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0]));
      if (area < least) [least, at] = [area, i];
    });
    out.splice(at, 1);
  }
  return out;
}
