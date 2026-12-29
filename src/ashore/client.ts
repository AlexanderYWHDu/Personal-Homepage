import '@fontsource-variable/noto-serif-sc';
import '@fontsource-variable/source-serif-4';
import '@fontsource-variable/source-serif-4/wght-italic.css';
import './styles/base.css';
import './styles/room.css';
import { startMenu } from './client/menu.ts';
import { startPicker } from './client/picker.ts';
import { startTracks } from './client/tracks.ts';

const main = document.getElementById('main')!;
startMenu(document.querySelector('details.menu'));
startPicker(main);
startTracks(main);
