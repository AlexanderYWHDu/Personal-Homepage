import { useEffect, useRef } from 'preact/hooks';
import type { KeyView } from '../stage/keyview.ts';

/** The outline of a key: an empty slot, or a stand-in until the model has been drawn. */
export const KeyShape = () => (
  <svg viewBox="0 0 24 60" aria-hidden="true">
    <circle cx="12" cy="13" r="9.5" /><circle cx="12" cy="13" r="5.5" /><circle cx="12" cy="13" r="1.8" />
    <path d="M12 22.5V56M12 45h7M12 53h6" />
  </svg>
);

/** `live`: sways by itself. In a drawer of keys only the chosen one does. */
export function KeyModel({ id, painted, live = true }: { id: string; painted: boolean; live?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null), view = useRef<KeyView | null>(null), wanted = useRef(live);
  wanted.current = live;
  useEffect(() => {
    let here = true;
    import('../stage/keyview.ts').then(({ createKeyView }) => {
      if (here) view.current = createKeyView(canvas.current!, { id, live: wanted.current, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, painted });
    }).catch((e: unknown) => console.warn(e));                    // the outline stays
    return () => { here = false; view.current?.dispose(); view.current = null; };
  }, [id]);
  useEffect(() => view.current?.setLive(live), [live]);
  return <span class="model"><KeyShape /><canvas ref={canvas} aria-hidden="true" /></span>;
}
