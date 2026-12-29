import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Place } from '../content/types.ts';
import type { Game } from '../game.ts';
import { canGo, goneBelow, isLit, isReady, meets } from '../state/progress.ts';
import { COAST, doorTo, fixAt, HALL, pathTo, type Point } from './chart.ts';
import { takeFocus } from './keys.ts';
import { Menu } from './Menu.tsx';
import { placeName, say } from './names.ts';

const at = (p: Place): Point => [p.map.x, p.map.y];

/** The island from above, and once there has been a below, what lies under it. Lamps are real buttons laid over the drawing. */
export function MapView({ game }: { game: Game }) {
  const { content: c } = game;
  const lang = game.lang.value, p = game.progress.value, t = (key: string) => say(c, key, lang);
  const deep = goneBelow(c, p);
  const [floor, setFloor] = useState(game.level.value ?? (deep ? c.places.find((o) => o.id === game.place.value)!.level : 'ground'));
  const [fix] = useState(() => fixAt(Date.now()));                                      // read off once, each time the map is opened
  const asked = game.level.value;
  useEffect(() => { if (asked) setFloor(asked); }, [asked]);                         // the news about a door may be opened with the map already out
  const shore = c.places.find((o) => o.id === 'shore')!, places = c.places.filter((o) => o.level === floor);
  const title = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => takeFocus(title.current), []);
  useEffect(() => () => { game.justLit.value = null; }, []);
  const shut = (o: Place) => !!o.before && !meets(c, p, o.before.until);
  /** The state of a room. The shore and the corridor have none, nor do doors nobody knows anything about, until they open. */
  const status = (o: Place) => {
    if (o === shore || o.id === 'corridor') return '';
    if (o.before) return isReady(c, p, o.id) && !p.visited.includes(o.id) ? t('ready') : '';
    if (floor === 'below' && !p.visited.includes(o.id)) return t('notBeen');
    return !o.open ? t('locked') : o.key ? t(isLit(c, p, o.id) ? 'lit' : 'unlit') : '';
  };
  return (
    <main class="map" data-testid="map">
      <header>
        <h1 ref={title} tabIndex={-1}>{t('island')}</h1>
        {deep && <div class="floors" role="group" aria-label={t('floors')}>
          {(['ground', 'below'] as const).map((f) => <button key={f} type="button" aria-pressed={floor === f} onClick={() => setFloor(f)}>{t(`floor.${f}`)}</button>)}
        </div>}
        <Menu game={game} />
      </header>
      <div class={`chart ${floor}`}>
        <svg viewBox="0 0 100 100" preserveAspectRatio={floor === 'below' ? 'none' : undefined} aria-hidden="true">
          {floor === 'ground' ? <>
            {COAST.depths.map((d, i) => <path key={i} class="depth" d={d} style={{ opacity: 0.4 + i * 0.2 }} />)}
            {p.ended && <><defs><linearGradient id="wake" gradientUnits="userSpaceOnUse" x1="0" y1="93" x2="0" y2="112"><stop stop-color="#22616b" /><stop offset="1" stop-color="#22616b" stop-opacity="0" /></linearGradient></defs>
              {COAST.wake.map((d, i) => <path key={d} class="wake" d={d} style={{ opacity: 1 - i * 0.25 }} />)}</>}
            <path class="land" d={COAST.land} /><path class="south" d={COAST.south} />
            <path class="starboard" d={COAST.starboard} /><path class="port" d={COAST.port} />
            {places.filter((o) => o !== shore).map((o) => <path key={o.id} class="path" d={pathTo(at(shore), at(o))} />)}
          </> : <>
            <path class="buried" d={COAST.land} />
            {places.filter((o) => o.id !== 'corridor').map((o) => <path key={o.id} class="hall" d={doorTo(at(o))} />)}
            <rect class="hall" x={HALL.x} y={HALL.y} width={HALL.w} height={HALL.h} />
          </>}
          <g class="north"><path d="M91 17V6M91 5l-2.2 4.6h4.4z" /><text x="91" y="22">N</text></g>
        </svg>
        {places.map((o) => {
          const lit = isLit(c, p, o.id) || isReady(c, p, o.id), state = status(o);
          return (
            <button key={o.id} type="button" disabled={!canGo(c, p, o.id)} onClick={() => game.enter(o.id)} style={{ left: `${o.map.x}%`, top: `${o.map.y}%` }}
              aria-label={shut(o) ? [t(`map.${o.id}`), state].filter(Boolean).join(' ') : undefined} class={`node${o.id === 'corridor' ? ' hallway' : ''}${lit ? ' lit' : ''}${game.justLit.value === o.id ? ' new' : ''}`}>
              {o !== shore && o.id !== 'corridor' && <i aria-hidden="true" />}<b>{placeName(c, p, o.id, lang)}</b>{state && <small>{` ${state}`}</small>}
            </button>
          );
        })}
      </div>
      {p.ended && <p class="fix">{t('voyage.fix').replace('{lat}', fix.lat).replace('{lon}', fix.lon)}</p>}
      {floor === 'below' && !p.visited.includes('corridor') && <p class="lost">{t('floorHint')}</p>}
    </main>
  );
}
