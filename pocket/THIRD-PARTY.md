# What the finished player contains

This repository holds our own files and two cores that we built ourselves and changed a little: SMS Plus GX and ClownMDEmu, with
their recipes and our changes in `core-sms` and `core-md`. `make_app.py` adds the other parts straight from npm (version
4.2.3, checked by SHA-256), unchanged but for two files of EmulatorJS that say so
in their first line: `shaders.js`, see "Left out", and `emulator.js`, where five signs of the menu are our own drawings. If you put the finished folder on a server, you pass these parts on: keep this file, the
license texts and the links with it.

| Part | License | Source |
|---|---|---|
| EmulatorJS | GPL-3.0 | https://github.com/EmulatorJS/EmulatorJS/tree/v4.2.3 |
| RetroArch, built into the core file | GPL-3.0 | https://github.com/EmulatorJS/RetroArch |
| mGBA, the core for `.gb`, `.gbc`, `.gba` | MPL-2.0 ([text](LICENSE-MPL-2.0)) | https://github.com/EmulatorJS/mgba |
| Nestopia, the core for `.nes` | GPL-2.0-or-later, handed on here under GPL-3.0 ([text](LICENSE)); its TV picture filter LGPL-2.1-or-later ([text](LICENSE-LGPL-2.1)) | https://github.com/EmulatorJS/nestopia |
| The other signs in EmulatorJS's menu: Font Awesome Free 6.5.1 by Fonticons, Inc. (one says so itself, the rest by their shape) | CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/), unchanged | https://fontawesome.com |
| nipplejs, inside EmulatorJS | MIT ([text](LICENSE-MIT)) | https://github.com/yoannmoinet/nipplejs |
| Socket.IO client, inside EmulatorJS | MIT ([text](LICENSE-MIT)) | https://github.com/socketio/socket.io |
| 7z reader, inside EmulatorJS | GPL-3.0 as part of EmulatorJS; the file itself names no other license | https://github.com/EmulatorJS/EmulatorJS/tree/v4.2.3/data/compression |
| SMS Plus GX, the core for `.sms`, built by us: [core-sms](https://github.com/NotYourAverageAutomaton/nizbot-pocket/tree/main/core-sms) | GPL-2.0-or-later, handed on here under GPL-3.0 ([text](LICENSE)); its processor and sound chip parts BSD-3-Clause ([text](LICENSE-BSD-3-Clause)); its TV picture filter LGPL-2.1-or-later | https://github.com/EmulatorJS/smsplus-gx |
| ClownMDEmu, the core for `.md` and `.gen`, built by us: [core-md](https://github.com/NotYourAverageAutomaton/nizbot-pocket/tree/main/core-md) | AGPL-3.0 (ClownMDEmu itself "or any later version", its parts clown68000 and clownz80 version 3); other parts ISC, BSD-3-Clause, MIT and public domain, each text in [LICENSES-CLOWNMDEMU.txt](LICENSES-CLOWNMDEMU.txt) (in this repository: `core-md/LICENSES.txt`) | https://github.com/Clownacy/clownmdemu-libretro, our recipe and `md-loop.patch` in core-md |

**Which source the cores come from.** SMS Plus GX: commit `c642bbd0680b5959180a420036108893d0aec961` with our changes
(`core-sms/sms-free-sound.patch`), and the player around it, RetroArch, commit `6dd4353937ef48b6ec0bfbdbb15d1c5992d86927`; that is what
our recipe builds. We changed it on 2026-12-27: another sound chip file, because the usual one asks to be told about every copy, and
repairs to it. Two of its files carry no license line of their own, `source/sound/fmintf.c` and
`source/ports/libretro/smsplus_libretro.c`; for them the project's read me counts: "This emulator is free software under the
GPLv2 or later." ClownMDEmu: commit `a4e557c73258e890fd94542d88c6249d8d98ed75`,
its parts at the commits in `core-md/submodules.txt`, changed on 2026-12-27 by `core-md/md-loop.patch`, and the same RetroArch around it. It is under the
AGPL: whoever uses it over a network must be offered its source; the links here and in the page do that. mGBA: commit `1d9dbb1dc8d51ed744fe6be82183f7f5076e549d`, Nestopia: commit
`6b08ec9148bd4cedc893ed0c97bc64061d044399`: the finished cores name these commits themselves
("mGBA 0.11-dev 1d9dbb1" and "Nestopia 1.53.1 6b08ec9"), read out of the running player on 2026-12-27.

The picture on the empty shelf, `first.png`, is our own drawing, made dot by dot by a script of ours. The four handhelds and their pictures, `look-*.webp`, are our own drawings too.

Left out: the unrar reader that comes with EmulatorJS, because its license is not a free one, and its zip reader, because
our own `nizbot-open.js` does that. So are the 14 picture filters in
`shaders.js`: several name no license. The three looks here are our own (`nizbot-looks.js`). Other cores are left out too; the menu offers only those that are here.
