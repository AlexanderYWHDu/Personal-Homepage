# OFFSHORE / 离岸

[中文](README.md) | **English**

Alexander Du’s homepage: an island you can walk around. You wake up on it without remembering who you are, and piece yourself together from the records, books and films in its rooms. In Chinese and English.

One site, two ways in:

- **Just browse** (`/ashore/`, in English at `/ashore/en/`): ordinary web pages, nothing to play. The front page is a desk, and each thing on it leads to a section: records, books, films, anime, games, projects, essays and my music. There’s also writing, a “now” block, an about page and RSS. **For people who haven’t played, share this address: <https://alexanderywhdu.github.io/Personal-Homepage/ashore/>.**
- **The game** (the root address, `/`): playable from waking up to the ending. The title page, the menu, the message shown when 3D can’t be drawn and the note shown without JavaScript all link to “Just browse”.

**What follows, and the files in `content/`, give the ending away. If you haven’t played yet, stop here.**

- On the island: the title, the opening, the shore and the bottles on its beach, plus the record shop (Jazzy), the bookshop (Index), the screening room (Twenty-Four) and the workshop (Draft).
- Below ground: each of those four rooms hides a hatch in its floor, in the same wood as the boards, with only a line of light round it. Lift it and climb down the ladder. The arcade (Coin), the contemplation room (Whether), the anime room (Cel) and the composition room (Rest), with a corridor between them.
- At the ends of the corridor: once every key is found, the south door opens on the engine room (Ballast). The ninth key is in there. It opens the iron door to the north; up a flight of stairs is the captain’s room. Read the log to its last page and that’s the ending. Afterwards the register, the map and the shore change a little, and one more bottle washes up.
- Always at hand: the map, the character sheet, items and bottles.

Design documents, in Chinese: [the game](docs/superpowers/specs/2026-12-28-offshore-design.md) and [the pages](docs/superpowers/specs/2026-12-30-desk-design.md) ([an earlier version](docs/superpowers/specs/2026-12-29-ashore-design.md)).

## Running it

```
npm install
npm run dev        # http://localhost:5190, the pages at http://localhost:5190/ashore/
npm run build      # checks types and content, writes to dist/
npm run preview    # serves the build at http://localhost:5191
```

**The language picks itself**: first whether the reader has ever clicked “中文 / English”; if not, whether the browser’s languages include Chinese; then whether the computer’s time zone is in China. If none of these, English. All of it is decided in the browser: no IP lookup, and no other site is asked. Someone who arrives at the front page from elsewhere is taken straight to their language. Other pages don’t switch; a line at the top says the page also exists in the other language.

`?lang=zh` and `?lang=en` set the language of the game. `?place=` skips the title and goes straight to a room: `record-shop`, `bookshop`, `screening-room`, `workshop`, `shore`; below ground, `arcade`, `contemplation`, `anime-room`, `composition-room`, `corridor`, `aft` (the engine room) and `fore` (the captain’s room). The last two only open if the saved game already has the keys.

## Changing the content

### Edit it on a page

Double-click `改内容.cmd` or run `npm run edit`, and <http://localhost:5190/edit/> opens in the browser. The page is in Chinese. It exists only on your own computer and is never published.

1. **Find the place**: type half a sentence you saw on the site or in the game into the search box, or pick it from the list on the left.
2. **Change it**: Chinese on the left, English on the right. English can stay empty and be filled in by Claude later. Conversations can get new lines, new answers and whole new passages; you can also add works, change covers, and write posts and bottles.
3. **Save** (Ctrl+S): it goes into `content/`. Closing the page without saving loses nothing; it’s all there next time.
4. **Look at it**: “看效果” at the top right opens the page, or plays the conversation, in a new window. Each passage of a conversation also has “从这里演” to play it from there.
5. **If you don’t know how to change something**, leave a note for Claude at the bottom of that page.
6. When you’re done, tell Claude “看一下我改的” (“have a look at what I changed”). It follows the notes, fills in the English, runs the tests, and asks before publishing.

“我改了什么” (“what have I changed”) lists everything that differs from the last commit, and each change can be put back on its own. To take away a whole new work, post or bottle, leave a note for Claude on its page.

### Edit the files

All the words are in `content/`. Edit, save, done; no code to touch. Every entry needs both `zh` and `en`. If something is missing, an id is wrong or a conversation leads nowhere, the build names the file and the place.

| File | What’s in it |
|---|---|
| `me.yaml` | The name, shown on the title page, in page titles, with the contacts and on the log’s last page; the repository address `repo`, which the description on the title page links to; the place the voyage left from (`from`) and the day it left (`date`), see below |
| `stats.yaml`, `skills.yaml` | The values of the four attributes; the 24 skills with their names, values, what they care about and how they introduce themselves (`intro`) |
| `works/*.yaml` | The works, one file each, in order of file name. Both ways in share them; which lines go where is explained below |
| `talks/<place>.yaml` | The conversations in a room |
| `bottles/*.yaml` | The bottles, one file each, in order of file name |
| `papers/<id>.zh.md`, `.en.md` | The full text of the essays |
| `thoughts/*.yaml` | The short pieces in the contemplation room’s drawer, one file each, in order of file name |
| `tracks.yaml` | The pieces on the composition room’s computer |
| `shelves/<place>.yaml` | Things in the display cases that are only a picture and a name |
| `keys.yaml`, `items.yaml` | The keys, the things you remember, and the memories they bring back; an item’s `plain` is its description on the pages |
| `places.yaml`, `keepers.yaml` | The places and the robots |
| `contact.yaml` | Contacts; for now only GitHub |
| `ui.yaml` | Buttons and messages; the description on the title page is `about` |
| `about.yaml` | The introduction on the about page; `who` is one line on what you do, and once written it appears under the name on the front page |
| `now.yaml` | The “now” block on the front page, as many entries as you like; with none, the block is gone. When you change it, change `updated` too |
| `posts/<id>.zh.md`, `.en.md` | Long pieces, only on the pages |
| `ashore.yaml` | The pages’ own buttons, section names and messages; the last paragraph of the about page is `siteText` |

The ids of bottles, short pieces, essays and posts are their addresses (`/ashore/writing/<id>/`). No two of the four kinds may share one, and once published they shouldn’t change.

**One work, two ways of talking about it**: title, author, year, cover and links are shared. What the robots and skills say (`talk`) is only in the game. The pages use the plain lines below. All of them are optional; leave one out and its block doesn’t appear.

```yaml
added: "2027-01-15"        # the day it was put up; without it the work isn’t in “Recently added” or RSS
plain: { zh: …, en: … }    # stands in for note; only when note makes no sense outside the game
about:                     # what it’s about, a sentence each. Films and games show them one at a time
  - { zh: …, en: … }
how: [ … ]                 # projects only: how it works
state: [ … ]               # projects only: how far it’s got
facts:                     # facts, one per line
  - { label: { zh: 片长, en: Length }, text: { zh: 109 分钟, en: 109 minutes } }
mine: { zh: …, en: … }     # in your own words: one thing you want to say about it
```

`talk` can be left out too; the game then just says the `note`.

**When the car first drives itself**, change these together: `state` in `works/project-1-learning-ros2.yaml` and the `state` part of its conversation, `now.yaml`, the `memory` of `ros-car` in `items.yaml`, and `bottles/10-car.yaml` and `bottles/15-rest.yaml`.

**Where the voyage left from, and when**: the log’s last page has a line for each, and for now both say “Washed out”. To fill them in, add them to `me.yaml`; one alone is fine. Both need quotes: a comma in a place name or a dot in a date is misread without them:

```yaml
from: { zh: "某个地方", en: "Somewhere, Far Away" }
date: "2026.10"
```

**Why the voyage began**: the whole story mentions the reason in one place only, the `torn` part of `log` in `content/talks/fore.yaml`. For now it says the reason is on the page before, and the page before has been torn out. Once you’ve decided, change that part and nothing else. The voices that cut in call the writer of the log “he”; “he is you” is kept for the last page. Anyone who has already reached the ending can choose to read the log again from the start and see the new version.

**Positions on the map**: `x` and `y` of each place in `places.yaml`. Rooms above and below each other must have the same position (the hatch is right over the room beneath); a test reports it if they don’t.

**Lettering inside pictures is English only**: covers, blueprints, dials and drawer labels. The names that appear when you point at something follow the language, and are in `ui.yaml`.

**The name**: write `{name}` in conversations and bottles, and it’s replaced by the name in `me.yaml`.

**Adding a work**: copy a file of the same kind and change `id`, the title, the links, `added` and the lines above. Rewrite the conversation or delete all of it, and set `featured` to `false`. The pages need nothing more: a book gets another spine, a film another ticket, a project another sheet.

| Kind | Copy this file | Where it can be found | Places on the wall |
|---|---|---|---|
| Album | `1-koibito-e.yaml` | Record bins | 3 |
| Book | `book-1-the-trial.yaml` | Bookshelf | 4 |
| Film | `film-2-yi-yi.yaml` | Poster chest | 5, with 2 hung for now |
| Project | `project-1-learning-ros2.yaml` | Plan chest | 3 |
| Visual novel | `game-1-seabed.yaml` | Box case | 3 |
| Other game | `game-4-disco-elysium.yaml` | Cartridge case | 3 |
| Anime | `anime-1-tatami-galaxy.yaml` | Tape chest | 3 |
| Essay | `paper-1-failure-of-the-form.yaml` | Folder case | 4, with 3 hung for now |

The arcade has two walls, so a game needs one more line: `wall: novels` for a visual novel, `wall: games` for any other.

**Putting other things in the display cases**: a picture and a name are enough. Write them in `content/shelves/<place>.yaml` and put the pictures in `public/shelves/`; the format is in [public/shelves/README.txt](public/shelves/README.txt) (in Chinese). Works that aren’t on the wall are listed before them automatically.

To put a different work on the wall, set `featured` to `false` in one that’s there now, then to `true` in the new one. The bookshop’s key is tucked into *Tractatus Logico-Philosophicus*, so that has to stay on the wall; to replace it, first move the key into another conversation. For a work without links, write `links: []` and delete the choice that has `links: true`.

Projects and essays may leave out the author, and anything may leave out the year. The author, `by`, can be written two ways: one line if it’s the same in both languages, `by: Black Country, New Road`, or separate `zh` and `en` if not.

**Adding an essay**: in `works/`, write the title, the `note` (one sentence about it) and the `abstract` (optional). `talk` is optional; the choices to read the abstract and the whole thing appear by themselves. The full text goes in `content/papers/<id>.en.md` or `.zh.md`, where the id is the essay’s `id`. One language is enough; in the other, a note says which language the essay is in. A blank line starts a new paragraph, `## ` a heading, `*…*` is italic; any other mark is shown as it is. Anyone can read the full text, so take out the teacher’s name, the course number and your student number first.

**Adding a short piece**: put a file in `content/thoughts/`, written like a bottle but without `needs`.

**Adding a piece of music**: put an mp3 or m4a in `public/songs/` and add an entry to `content/tracks.yaml`; tracks are listed in the order they have in that file. Your own music only; link to other people’s.

```yaml
- id: rain
  title: { zh: 雨, en: Rain }
  file: rain.mp3
  length: "1:05"           # optional; needs quotes
```

**Writing a post**: add `content/posts/<id>.zh.md` or `.en.md`, or both. If there’s only one, the page in the other language says which language it’s in. It’s Markdown: headings, lists, links, pictures, code, quotes and tables all work, and HTML is shown as text. Pictures go in `public/posts/`, with only the file name in the text. If something’s wrong, the build names the file.

```markdown
---
title: { zh: 标题, en: Title }   # if both languages exist, these lines must be the same in both
date: "2027-01-15"
image: cover.jpg                # optional
---
The text.

![caption](photo.jpg)
```

In the list of writing, dated pieces come first, newest on top. Bottles and short pieces without a date (the pages call both “notes”) come after. Three bottles, `introduction`, `rest` and `finder`, are only in the game. Pages marked `draft` can be read, but ask search engines not to list them and stay out of RSS.

**RSS**: `/ashore/feed.xml` and `/ashore/en/feed.xml`, made automatically from works that have `added` and from notes and posts with a full date (year, month and day), thirty at most.

**Drawing the pages’ pictures again**: the desk, the backgrounds of the sections and the pictures of the four items are made with the game’s own models and kept in `public/ashore/img/`. Draw them again after changing how a room looks, adding an item, replacing either of the first two records or giving them covers (those two are the ones leaning on the wall behind the desk). No need to build first:

```
node scripts/ashore-pictures.mjs            # all of them, about a minute
node scripts/ashore-pictures.mjs desk       # only the desk; or rooms (the backgrounds), or items (the four things)
```

Where a click counts as hitting a thing on the desk is worked out at the same time and written to `src/ashore/desk.json`. Don’t edit that by hand.

**Covers**: put the picture in `public/covers/` under the file name the work gives as `image`. Records are square, books and games 2:3, posters 27:40, about 1200 pixels on the long side. Other proportions are cropped from the middle, never stretched. Without a picture, a plain cover with the title stands in. All the file names are in [public/covers/README.txt](public/covers/README.txt) (in Chinese).

**Bottles**: put a file in `content/bottles/`. The number at the start of its name decides the order.

```yaml
id: rainy-day              # must differ from every other bottle
draft: true                # a draft. The build lists these as a reminder; delete the line when it’s finished. Visitors can’t tell
needs: { wall: bookshop }  # when it washes up, see the conditions below; without it, it’s on the beach from the start
title: { zh: 下雨天, en: A rainy day }
date: 2026 年冬天           # optional; something like 2026.10 needs quotes
image: rain.jpg            # optional, the picture goes in public/bottles/
soot: true                 # optional; says there’s a ring of soot round the bottle’s neck
body:                      # at least one of the two languages; the other says it’s missing
  en: |
    The first paragraph.

    A blank line starts the next one,
    a line break is only a line break.
```

All 15 bottles and 3 short pieces are drafts for now, waiting to be rewritten.

**Conditions on choices**: a choice in a conversation can have `needs`, and appears only when all of them are met. Every part needs at least one choice without conditions.

| Condition | When it’s met |
|---|---|
| `anyWork: place` | Any one work in that room has been looked at |
| `stuck: place` | Three things have been looked at, and that room’s key hasn’t been found |
| `hasKey: key`, `lacksKey: key` | The key is held, or isn’t |
| `seen: conversation` | That conversation has been seen, e.g. `screening-room:can` |
| `wall: place` | Every work on that room’s walls has been looked at |
| `hasItem: item` | The item has been remembered, e.g. `ros-car` |
| `been: place` | The place has been visited, e.g. `corridor` |
| `allKeys: true` | The key of every open room has been found |
| `ended: true` | The log has been read to its last page |

To have the same part said differently as things move on, add `instead` to it: when the condition is met, another part is heard. A robot speaking for the second time works this way, and so does the film can once its key is gone.

```yaml
instead:
  - needs: { hasKey: screening-room-key }
    go: empty
```

`browse` in `places.yaml` is the thing to click to look through the works that aren’t on the wall; in the record shop it’s `bins`.

A place can have `needs` too, and can’t be entered until they’re met. `before` is what it’s called until then, and when its real name takes over. The doors at the ends of the corridor are written like this:

```yaml
needs: { allKeys: true }
before:
  name: { zh: 锁着的门, en: A locked door }
  until: { been: aft }
```

A contact is written like this:

```yaml
- name: { zh: 邮箱, en: Email }
  url: mailto:you@example.com
```

## Publishing

The site is on GitHub Pages: <https://alexanderywhdu.github.io/Personal-Homepage/>.

- **The first time**: in the repository’s Settings → Pages, set Source to GitHub Actions.
- **From then on**: pushing to `main` checks, builds and updates the site by itself, within a few minutes. The steps are in [.github/workflows/pages.yml](.github/workflows/pages.yml). If the content has a mistake the check fails and the site stays as it was.
- **Another domain**: change `SITE` in `vite.config.ts`, then fill in the domain under Settings → Pages.
- **Link previews**: the picture is `public/share.jpg` (1200×630); the title and description are in `index.html`.

Once published, anyone can read the full essays, hear the music and read every bottle, drafts included. The browser tests need a graphics card and don’t run by themselves, so run `npm run e2e` on your own computer before pushing.

## Tests

```
npm test                          # rules, content, scenes
npm run e2e                       # a walk through the site in a browser, the local Edge by default
node scripts/check-size.mjs       # size of what loads first, and that nothing of the editing page got in; build first
node scripts/measure.mjs bookshop # frame times; builds first, then opens a window. Also takes another room, shore, aft, fore, items or all
node scripts/measure.mjs --entry  # the longest the picture stands still for somebody who comes for the first time
```

Adding, replacing and removing works, essays, music and short pieces, and rewriting the bottles or the reason for the voyage, needs no change to `npm test`. For the conversations in the rooms, some tests guard the story (that a key can be got, that nothing is given away early). When one fails it names the line; if you do mean the change, change that test with it. `npm run e2e` names a few things that are there now (such as 恋人へ, the two tracks called Plato and Nietzsche, the essay on self-control and the titles of some bottles). If you remove or rename one, change its name in `tests/e2e/`.

`measure.mjs` records every direction three times and takes the middle one. Going over the limits below, or an error on the page, counts as a failure. `--seconds 2` records two seconds at a time, `--large` measures only the larger window, and `--dist folder` measures a build you already have. Close other programs while it runs.

Without Edge, run `npx playwright install chromium` first and set the environment variable `PW_CHANNEL` to an empty string.

## Performance

2027-01-01, a laptop with Intel integrated graphics, a 3200×2000 screen, Edge, frame rate cap off, every lamp lit. Each direction is recorded three times for a second, and the average per frame of the middle one counts; the table gives the fastest and the slowest direction:

| View | 1280×720 | 1600×1000 at 2× scaling (full screen on this display) |
|---|---|---|
| Record shop | 8.2–10.0 ms | 11.5–14.2 ms |
| Bookshop | 8.3–10.7 ms | 11.5–14.3 ms |
| Screening room | 8.3–9.6 ms | 11.4–13.4 ms |
| Workshop | 8.6–9.2 ms | 12.1–12.6 ms |
| Shore | 7.9–8.2 ms | 10.8–11.0 ms |
| Arcade | 8.6–9.3 ms | 12.3–13.7 ms |
| Contemplation room | 8.9–9.2 ms | 12.6–13.1 ms |
| Anime room | 8.5–10.3 ms | 11.9–13.9 ms |
| Composition room | 8.8–9.9 ms | 11.7–13.4 ms |
| Corridor | 8.0–9.3 ms | 11.4–13.0 ms |
| Engine room | 9.1–10.3 ms | 12.5–14.3 ms |
| Captain’s room | 8.7–10.0 ms | 11.9–13.5 ms |
| Items, nine keys and four things | 7.0 ms | 9.6 ms |

While a panel is open the room behind it is only drawn every other frame, which is why items is faster. The limits are 12 ms in the small window and 18 ms in the large one. With other programs running in the background, some views measure around 20 ms.

In the past the browser page crashed a few times during long runs of measuring, only with the frame rate cap off and the graphics card at full load. The cause was never found. Since then, 30 minutes at the normal frame rate with 299 room changes went by without a crash, and what the page holds on the graphics card did not keep growing. While the page was being opened over and over, Edge’s own graphics process did crash (it is in the Windows log) and came back a few seconds later. When that happens the game waits up to four seconds for it and then opens as usual.

On a first visit the browser has to compile the programs that draw the picture. That starts on the title page, while there is something to read. Opening a link straight into a room takes about two or three seconds longer. On the laptop above, with nothing compiled beforehand, the picture stands still for about 0.3 seconds at most on the way from the title page to the shore, and about the same when a room is opened directly. The limit is 0.5 seconds.

**When you change or add a room**, breaking either of these makes the picture freeze at the door, and `npm test` says so:

- **The number of lamps is fixed**, in `src/rooms/rig.ts`: indoors 4 point lights and 5 spots, one of each casting shadows. One more is an error; missing ones are filled in with lamps that stay dark. Lighting a lamp changes its brightness, never the number.
- **Every material has to be on the list in `src/stage/palette.ts`**, so that it is compiled ahead of time. If one is missing, add it or use another.

Scripts and styles loaded at the start are 179 KB (gzip), against a limit of 500 KB. At 4 Mbps with 150 ms of delay and nothing cached: the title page has readable words after 1 second and goes on downloading behind them, 1 MB in all; the shore adds 0.3 MB; opening the record shop directly takes 4 to 5 seconds and 1.2 MB.

**Phones: not measured.** The requirement is at least 30 frames a second on a mid-range phone from the last three years. It hasn’t been checked on a real one.
