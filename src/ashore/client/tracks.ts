import { effect } from '@preact/signals';
import { clockTime, createPlayer } from '../../audio/player.ts';

/** Brings every list of tracks on the page to life. One plays at a time, whichever list it is in. */
export function startTracks(root: HTMLElement): void {
  const rows = [...root.querySelectorAll<HTMLElement>('[data-track]')];
  if (!rows.length) return;
  let now: HTMLElement | null = null, on = false;
  const part = (li: HTMLElement) => ({ button: li.querySelector('button')!, far: li.querySelector<HTMLElement>('.far')!, bar: li.querySelector('input')!, time: li.querySelector('.far span')!, status: li.querySelector('[role=status]')!, words: li.closest<HTMLElement>('[data-tracks]')!.dataset });
  const draw = () => {
    const heard = player.sounding.value;          // read every time, or the effect below would not hear of it
    for (const li of rows) {
      const { button, far, words } = part(li), playing = li === now && on;
      li.classList.toggle('playing', playing); li.classList.toggle('sounding', playing && heard); button.setAttribute('aria-label', `${playing ? words.pause : words.play} ${li.querySelector('b')!.textContent}`);
      if (li !== now) far.hidden = true;
    }
  };
  const player = createPlayer({
    done(ok) { on = false; if (!ok && now) { const { status, words, far } = part(now); status.textContent = words.failed!; far.hidden = true; now = null; } draw(); },
    outside(yes) { on = yes; draw(); },
  });
  effect(draw);                 // whenever the sound itself starts or stops
  effect(() => {
    const { at, length } = player.clock.value;
    if (!now || !length) return;
    const { far, bar, time, status, words } = part(now), whole = Math.round(length);
    far.hidden = false; status.textContent = ''; bar.max = String(whole); bar.value = String(Math.min(Math.floor(at), whole)); time.textContent = clockTime(at);
    bar.setAttribute('aria-valuetext', words.span!.replace('{at}', clockTime(at)).replace('{length}', clockTime(length)));
  });
  for (const li of rows) {
    const { button, bar, status, words } = part(li);
    button.addEventListener('click', () => {
      if (li === now) on = !on;
      else { if (now) part(now).status.textContent = ''; now = li; on = true; status.textContent = words.loading!; player.load(li.dataset.src!); }
      player.run(on); draw();
    });
    bar.addEventListener('input', () => { if (li === now) player.seek(Number(bar.value)); });
  }
}
