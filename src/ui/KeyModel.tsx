import { useEffect, useRef } from 'preact/hooks';

/** The outline of a key: an empty slot, or a stand-in until the model has been drawn. */
export const KeyShape = () => (
  <svg viewBox="0 0 24 60" aria-hidden="true">
    <circle cx="12" cy="13" r="9.5" /><circle cx="12" cy="13" r="5.5" /><circle cx="12" cy="13" r="1.8" />
    <path d="M12 22.5V56M12 45h7M12 53h6" />
  </svg>
);

export function KeyModel({ painted }: { painted: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let live = true, view: { dispose(): void } | null = null;
    import('../stage/keyview.ts').then(({ createKeyView }) => {
      if (live) view = createKeyView(canvas.current!, { calm: matchMedia('(prefers-reduced-motion: reduce)').matches, painted });
    }).catch((e: unknown) => console.warn(e));                    // the outline stays
    return () => { live = false; view?.dispose(); };
  }, []);
  return <span class="model"><KeyShape /><canvas ref={canvas} aria-hidden="true" /></span>;
}
