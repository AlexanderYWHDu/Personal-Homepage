// A graphics card that is just starting again answers no for a few seconds. That is not a browser that can't draw.
const EVERY = 400, TIMES = 9;                        // within four seconds, as long as a lost picture is given to come back in

/** Whether the browser knows WebGL 2 at all; whether it gets to draw with it is another question. */
export const knowsWebgl = () => 'WebGL2RenderingContext' in window;

/** Asks again for a few seconds while the answer is nothing. `hope`: false when there is no point in asking twice. */
export async function patiently<T>(ask: () => T | null, hope: boolean): Promise<T | null> {
  for (let i = 0; ; i++) {
    const got = ask(); if (got !== null || !hope || i >= TIMES) return got;
    await new Promise((ok) => setTimeout(ok, EVERY));
  }
}
