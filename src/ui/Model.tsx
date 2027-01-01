import type { JSX } from 'preact';
import { useEffect, useRef } from 'preact/hooks';
import type { ModelView } from '../stage/modelview.ts';

/** The outline of a key: an empty slot, or a stand-in until the model has been drawn. */
export const KeyShape = () => (
  <svg viewBox="0 0 24 60" aria-hidden="true">
    <circle cx="12" cy="13" r="9.5" /><circle cx="12" cy="13" r="5.5" /><circle cx="12" cy="13" r="1.8" />
    <path d="M12 22.5V56M12 45h7M12 53h6" />
  </svg>
);
/** And of a thing: a small parcel, whatever is in it. */
export const ThingShape = () => (
  <svg viewBox="0 0 24 60" aria-hidden="true"><path d="M2 24 12 19l10 5v13l-10 5-10-5zM2 24l10 5 10-5M12 29v13" /></svg>
);

/** `live`: sways by itself. In a drawer only the chosen one does. */
export function Model({ id, painted, live = true, outline }: { id: string; painted: boolean; live?: boolean; outline: JSX.Element }) {
  const canvas = useRef<HTMLCanvasElement>(null), view = useRef<ModelView | null>(null), wanted = useRef(live);
  wanted.current = live;
  useEffect(() => {
    let here = true;
    import('../stage/modelview.ts').then(async ({ createModelView }) => {
      const made = await createModelView(canvas.current!, { id, live: wanted.current, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, painted, wanted: () => here });
      if (here) { view.current = made; made?.setLive(wanted.current); } else made?.dispose();
    }).catch((e: unknown) => console.warn(e));                    // the outline stays
    return () => { here = false; view.current?.dispose(); view.current = null; };
  }, [id]);
  useEffect(() => view.current?.setLive(live), [live]);
  return <span class="model">{outline}<canvas ref={canvas} aria-hidden="true" /></span>;
}
