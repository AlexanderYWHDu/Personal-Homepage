import { slugOf, today } from '../fresh.ts';
import type { Pictures } from '../store.ts';
import { sendPicture } from './api.ts';

const LONG = { covers: 1200, posts: 1600 } as const;
const base64 = (b: Blob) => new Promise<string>((done, fail) => { const r = new FileReader(); r.onload = () => done(String(r.result).replace(/^.*?,/, '')); r.onerror = () => fail(new Error('读不出这张图')); r.readAsDataURL(b); });

/** Makes a picture as small as the site needs it and hands it over. Gives the name it got. */
export async function takePicture(kind: Pictures, file: File, called?: string): Promise<string> {
  const stem = called ?? (slugOf(file.name.replace(/\.[^.]*$/, '')) || `picture-${today()}`), moves = file.type === 'image/gif';
  if (moves && file.size > 20 * 1024 * 1024) throw new Error('这张动图太大了，网页上会很慢。压到 20 MB 以内再试');
  if (moves && kind === 'posts') return sendPicture(kind, `${stem}.gif`, await base64(file));                    // drawing it would stop it
  let shot: ImageBitmap;
  try { shot = await createImageBitmap(file); } catch { throw new Error('这个文件不是图片，或者浏览器读不出来。换成 JPG 或 PNG 再试'); }
  const by = Math.min(1, LONG[kind] / Math.max(shot.width, shot.height)), canvas = document.createElement('canvas');
  canvas.width = Math.round(shot.width * by); canvas.height = Math.round(shot.height * by);
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = '#fff'; pen.fillRect(0, 0, canvas.width, canvas.height); pen.imageSmoothingQuality = 'high'; pen.drawImage(shot, 0, 0, canvas.width, canvas.height);
  const jpg = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.87));
  if (!jpg) throw new Error('这张图转不了，换一张再试');
  return sendPicture(kind, `${stem}.jpg`, await base64(jpg));
}
