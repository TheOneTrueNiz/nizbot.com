# What the finished player contains

This repository holds only our own files. `make_app.py` adds the parts below, unchanged, straight from npm (version
4.2.3, checked by SHA-256). If you put the finished folder on a server, you pass these parts on: keep this file, the
license texts and the links with it.

| Part | License | Source |
|---|---|---|
| EmulatorJS | GPL-3.0 | https://github.com/EmulatorJS/EmulatorJS/tree/v4.2.3 |
| RetroArch, built into the core file | GPL-3.0 | https://github.com/EmulatorJS/RetroArch |
| mGBA, the core for `.gb`, `.gbc`, `.gba` | MPL-2.0 ([text](LICENSE-MPL-2.0)) | https://github.com/EmulatorJS/mgba |
| Nestopia, the core for `.nes` | GPL-2.0-or-later, handed on here under GPL-3.0 ([text](LICENSE)); its TV picture filter LGPL-2.1-or-later | https://github.com/EmulatorJS/nestopia |
| nipplejs, inside EmulatorJS | MIT ([text](LICENSE-MIT)) | https://github.com/yoannmoinet/nipplejs |
| Socket.IO client, inside EmulatorJS | MIT ([text](LICENSE-MIT)) | https://github.com/socketio/socket.io |
| 7z reader, inside EmulatorJS | GPL-3.0 as part of EmulatorJS; the file itself names no other license | https://github.com/EmulatorJS/EmulatorJS/tree/v4.2.3/data/compression |

**Which source the cores come from:** mGBA commit `1d9dbb1dc8d51ed744fe6be82183f7f5076e549d`, Nestopia commit
`6b08ec9148bd4cedc893ed0c97bc64061d044399`: most likely, not proven. They are the last ones before EmulatorJS built its 4.2.3
packages; the packages do not say it.

Left out: the unrar reader that comes with EmulatorJS, because its license is not a free one, and its zip reader, because
our own `nizbot-open.js` does that. Other cores are left out too; the menu offers only the two that are here.
