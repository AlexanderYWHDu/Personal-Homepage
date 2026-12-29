import '@fontsource-variable/noto-serif-sc';
import '@fontsource-variable/source-serif-4';
import '@fontsource-variable/source-serif-4/wght-italic.css';
import './styles/base.css';
import './styles/room.css';
import './styles/home.css';
import './styles/record-shop.css';
import { startHome } from './client/home.ts';
import { startMenu } from './client/menu.ts';
import { startPicker } from './client/picker.ts';
import { startTabs } from './client/tabs.ts';
import { startTracks } from './client/tracks.ts';

const main = document.getElementById('main')!;
startMenu(document.querySelector('details.menu'));
if (main.matches('.island')) startHome(main);
const bringUp = startTabs(main);
startPicker(main, (id) => bringUp(main.querySelector(`[data-pick="${id}"]`)));
startTracks(main);
