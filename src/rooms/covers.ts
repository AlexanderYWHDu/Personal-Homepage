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
  let y = 60;
  /** Sets `parts` in lines no wider than the paper; `gap` goes between them. */
  const set = (parts: string[], gap: string, size: number, weight: number) => {
    g.font = `${weight} ${size}px ${SERIF}`;
    const widest = Math.max(...parts.map((p) => g.measureText(p).width));
    if (widest > 416) { size *= 416 / widest; g.font = `${weight} ${size}px ${SERIF}`; }   // one very long word
    let line = '';
    for (const part of parts) {
      if (g.measureText(line + part).width > 380) { g.fillText(line, LEFT, y); y += size * 1.15; line = ''; }
      line += part + gap;
    }
    g.fillText(line, LEFT, y); y += size * 1.15;
  };
  const { zh } = w.title, en = w.title.en.replaceAll('’', "'");          // the Chinese font gives a curly one the width of a whole character
  if (zh === w.title.en) set(en.split(' '), ' ', en.length > 10 ? 54 : 92, 700);
  else {
    set([...zh], '', zh.length > 6 ? 68 : zh.length === 5 ? 74 : 92, 700);
    y += 22; set(en.split(' '), ' ', 46, 600);
  }
  sketch?.(g, width, height);
  if (!w.by) return;
  g.fillStyle = ink; g.textBaseline = 'top';
  const two = w.by.zh !== w.by.en;
  g.font = `${two ? '600 34px' : '30px'} "Noto Serif SC Variable", SimSun, serif`;
  if (two) g.fillText(w.by.zh, LEFT, height - 140);
  g.fillText(w.by.en, LEFT, height - 92);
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
