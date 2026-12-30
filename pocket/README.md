# NizBot Pocket

A shelf and a free touch pad for playing your own older games (`.gb`, `.gbc`, `.gba`, `.nes`, `.sms`, `.md`, `.gen`) in a phone's browser.
By **NizBot**. Source: <https://github.com/NotYourAverageAutomaton/nizbot-pocket>

It is a layer, not an emulator: a front door and a touch pad that sit on top of
[EmulatorJS](https://github.com/EmulatorJS/EmulatorJS) 4.2.3 and replace its phone controls. What you get:

- Keys you can hit: every one is at least 44 px, none sits on the picture, upright or on its side.
- Slide your thumb: left to right on the cross, or from B to A, without lifting. Between B and A both are held.
- No stuck keys when you turn the phone, open the menu or switch apps.
- The page does not zoom or scroll while you play, and the menu stays open until you are done with it.
- Your games stay on a shelf, each with a picture of the place where you stopped. **Continue** goes on right there.
- Hold a game to rename or delete it, or to start over. A deleted game keeps its save and its place: add it again and go on.
- **Fast** and **Slow** stay on after a short tap (Fast: twice, four times, off), or work while you hold them. Keys come in three sizes.
- **Picture**: Plain, Lines or CRT, behind the small key. Plain keeps every dot of the game flat and equally wide; Lines and CRT look like an old
  screen. The game is drawn in the real dots of your screen. Where a game is shown too small for lines, it stays plain, and a phone that cannot
  keep a look at full speed goes back to the simple picture by itself and says so (`nizbot-looks.js`).
- **Save a copy** puts all your saves and the place where **Continue** goes on into one plain `.zip`, also those of games you deleted, and brings them back. The games are not in it.
- Opens a `.zip` too: the browser unpacks it by itself. Several games inside? You choose which.
- Four handhelds to choose from, all our own: Robot, Glass, Brass, Walnut.

**There is no game and no BIOS in this repository.** Two cores are in it, because nobody else builds them this way: SMS Plus GX for
`.sms` and ClownMDEmu for `.md` and `.gen`, each with its recipe and our changes, in `core-sms` and `core-md`. The other parts are fetched. And the example page talks only to the server it came from.

## Try it (about 5 minutes)

You need a computer with Python 3. In the folder of this read me:

```sh
python3 make_app.py
python3 -m http.server 8000 --directory app
```

The first line fetches EmulatorJS 4.2.3 and its cores mGBA and Nestopia from npm, checks all three, and writes the folder `app`.
Open `http://localhost:8000` on that computer, or `http://<the computer's address>:8000` on a phone in the same Wi-Fi.
(This small server is for trying things at home. Do not put it on the internet.)
The browser may report two missing files, `emulator.min.js` and `emulator.min.css`; EmulatorJS then loads its readable
files instead. That is fine.

## On your phone's home screen

Put the folder `app` on any web server with **https**. Then:

- **Android:** open the page in Chrome and tap the small key at the top, then **Put Pocket on the home screen**, or use *Add to Home screen* in Chrome's menu.
- **iPhone:** open it in Safari, tap *Share*, then *Add to Home Screen*.

It then starts like an app, also without a network. The engines for the other kinds of games
follow in the background; until one is here, the first game that needs it loads it, and without a network
that game says so instead of starting. A new version loads only what changed, goes on after a
cut, and is used from the next opening or when you tap "A new version is ready". There is no store, no account and no tracking. Over plain `http` the
player works too, but the phone cannot keep it for offline use.

## Add your own game

Tap **Add your first game** (later the **+**), choose one or more `.gb`, `.gbc`, `.gba`, `.nes`, `.sms`, `.md` or `.gen` files, or a `.zip` with some inside,
then tap **Play**. The files are kept inside your browser and sent nowhere. Use only games you own and are allowed to copy where you live, or games whose makers give them
away. We do not supply games, do not link to any, and cannot help you find one. Please do not attach any to a report.

No game at hand? `python3 test/make_test_rom.py test.gb` writes a small home-made test cartridge: the cross moves a
square, A beeps, B inverts the screen. `make_test_gba.py`, `make_test_nes.py`, `make_test_sms.py` and `make_test_md.py` do the same for the others.

Your progress is kept in this browser in three ways: the game's own save; **Save State** and **Load State** in the menu, one per game;
and the last moment, taken when the game itself has saved (within about a second), when you leave the game, the phone hides it or the page is closed or loaded again, and every half minute. A game is known by its checksum, not by its name.
Deleting a game leaves its saves: add it again and you go on. Clearing the browser's data for the page deletes everything, so **save a copy** now and then.

**Coming from version 0.5 or older?** Add your games again. The page finds the saves of that name and asks whether to use them; the old ones are copied, never changed.

## Put it on your own page

If you already have a page with EmulatorJS 4.2.3 and `EJS_core = "gb"`, `"gba"` or `"nes"`, add these two lines above it:

```html
<link rel="stylesheet" href="nizbot-touch.css">
<script src="nizbot-touch.js"></script>
```

Without a touch screen nothing looks different. For other colors, set `data-nizbot-skin="candy"` or `"neon"` on `<html>`.
For one of the handhelds, add `nizbot-case.css` and one `nizbot-look-NAME.css` below the first line, and set `data-nizbot-skin="case-NAME"` (robot, glass, brass, walnut).
To keep Save State in the browser and not as a download, also set
`EJS_defaultOptions = { "save-state-location": "browser", "virtual-gamepad": "enabled" }` (the second one shows the keys on
tablets too) and give each game an `EJS_gameName`.

(The shelf, `nizbot-door.js` with `-store`, `-words`, `-keep` and `-open`, belongs to this page and is not needed for that.)

## Build the `.sms` and `.md` cores yourself

The `.data` files in `core-sms` and `core-md` are the only finished programs in this repository. With Docker, in
the folder of this read me (about 5 minutes, about 2 GB for the tools):

```sh
docker build -t nizbot-sms-core core-sms
mkdir out && chmod 777 out
docker run --rm --cap-drop ALL -v "$PWD/out:/out" nizbot-sms-core
```

The two files in `out` must be the same, byte for byte, as the two in `core-sms`; ours were built twice and came out equal.
`core-sms/sms-free-sound.patch` shows everything we changed. For `.md` do the same with `core-md` in place of `core-sms`;
there `md-loop.patch` is our change: it moves one loop, which makes the game run two and a half times as fast in a browser.

## Notes for the makers of the game

`nizbot-replay.js` can note which key was pressed at which picture, so that a game can be watched again later. It only ever asks for the
cartridges whose SHA-256 stands in its list `BUILDS`. One stands there: a test build of our own game NizBot Stars. With every other game it does nothing. Before
every single game of that build Pocket asks first; a red dot shows that it is noting, and a tap on the dot ends it. The notes stay on the phone until the player gives them away; no name, time or device is in them.

## Good to know

- Made for EmulatorJS **4.2.3** and its `gb`, `gba` and `nes` systems, plus `.sms`, `.md` and `.gen` files on this page. Other versions and systems are not tested.
- Tested in Chrome's phone mode at 360x640, 390x844 and 844x390. Needs a browser from 2023 or later
  (Chrome 105, Safari 16.4, Firefox 121). Reports from real phones are welcome.
- Loading an older state or rewinding never puts an old save over a newer one, with one limit on `.nes`, `.sms`, `.md` and `.gen`: if the game saves within the four
  pictures right after a load or a rewind, that save is taken for the old one until the game saves again.
- A `.zip` may be 64 MB, a game 32 MB. Zips with a password and packed files inside a zip are refused, in plain words.

## Something is wrong?

Open an issue in this repository and tell us: the phone and browser with their versions, upright or on its side, what you
did, what you expected, what happened, and a screenshot of the test cartridge if it shows there too. Please leave out
game files, names of people and anything private. For a security problem, use the repository's private
"Report a vulnerability" button, not an open issue.

## License

Copyright (C) 2026 NizBot. This layer is free software under the **GNU General Public License, version 3 or later**
([LICENSE](LICENSE)), with no warranty. You may use, change and share it; if you share it, changed or not, pass on the
source, this notice and the same license.

The parts `make_app.py` adds have their own licenses: see [THIRD-PARTY.md](THIRD-PARTY.md), and keep that file with the
folder if you put it on a server. We use the mGBA core because its license allows passing it on together with the rest.

All product names belong to their owners. This project is not connected with any maker of consoles or games.
