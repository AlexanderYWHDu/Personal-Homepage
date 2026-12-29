// What hangs on a featured wall: the real cover when there is one, a plain paper one with the title on it until then.
import * as THREE from 'three';
import type { Work } from '../content/types.ts';
import type { Draw, Kit } from './kit.ts';

/** `grid` rules the paper in squares of that colour; `sketch` is drawn below the title. */
export interface Paper { paper: string; tint: string; ink: string; grid?: string; sketch?: Draw }

/** Which part of an image to show so that it fills a frame of this width/height ratio: centred, cropped, never stretched. */
export function fit(imageW: number, imageH: number, aspect: number): { repeat: [number, number]; offset: [number, number] } {
  const wide = imageW / imageH, x = Math.min(1, aspect / wide), y = Math.min(1, wide / aspect);
  return { repeat: [x, y], offset: [(1 - x) / 2, (1 - y) / 2] };
}

const SERIF = '"Noto Serif SC Variable", "Songti SC", SimSun, serif';
const LEFT = 48;

const plain = (kit: Kit, w: Work, { paper, tint, ink, grid, sketch }: Paper): Draw => (g, width, height) => {
  kit.strokes(paper, [tint, paper], 40, 260)(g, width, height);
  if (grid) {
    g.strokeStyle = grid; g.lineWidth = 1.5; g.beginPath();
    for (let x = 32; x < width; x += 32) { g.moveTo(x, 0); g.lineTo(x, height); }
    for (let y = 32; y < height; y += 32) { g.moveTo(0, y); g.lineTo(width, y); }
    g.stroke();
  }
  g.fillStyle = ink; g.textBaseline = 'top';
  /** Breaks `words` into lines of at most `most`, at the size the pen is set to. */
  const wrap = (words: string[], most: number) => words.reduce<string[]>((lines, word) => {
    const last = lines.at(-1), longer = last === undefined ? word : `${last} ${word}`;
    return last !== undefined && g.measureText(longer).width <= most ? [...lines.slice(0, -1), longer] : [...lines, word];
  }, []);
  // The lettering is English whatever language the visitor reads: the tag under the mouse says it in theirs.
  const words = w.title.en.replaceAll('’', "'").split(' ');               // the Chinese font gives a curly one the width of a whole character
  let lines: string[] = [], size = 0;
  for (size of [96, 80, 66, 54, 44, 38]) {                                   // as large as goes in three lines
    g.font = `700 ${size}px ${SERIF}`; lines = wrap(words, 416);
    if (lines.length <= 3 && words.every((o) => g.measureText(o).width <= 416)) break;
  }
  lines.forEach((line, k) => g.fillText(line, LEFT, 60 + k * size * 1.12));
  sketch?.(g, width, height);
  if (!w.by) return;
  g.fillStyle = ink; g.textBaseline = 'bottom'; g.font = `600 32px ${SERIF}`;
  const by = wrap(w.by.en.replaceAll('’', "'").split(' '), 416);
  by.forEach((line, k) => g.fillText(line, LEFT, height - 48 - (by.length - 1 - k) * 40));
};

/** One cover, facing +z. `edge` is the material of its sides and back. */
export function cover(kit: Kit, parent: THREE.Object3D, w: Work, size: { w: number; h: number }, paper: Paper, edge: THREE.Material): THREE.Mesh {
  // alpha .5 with NoBlending = "keep this sharp" for the paint filter
  const face = kit.mat('#ffffff', {
    map: kit.texture(512, Math.round(512 * size.h / size.w), plain(kit, w, paper)),
    transparent: true, opacity: 0.5, blending: THREE.NoBlending, roughness: 0.7,
  });
  if (w.image) kit.picture(`${import.meta.env.BASE_URL}covers/${w.image}`, face, size.w / size.h);
  return kit.add(parent, new THREE.BoxGeometry(size.w, size.h, 0.025), [edge, edge, edge, edge, face, edge], 0, 0, 0);
}
