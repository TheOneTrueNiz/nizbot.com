# What the finished player contains

This repository holds only our own files. `make_app.py` adds the parts below, unchanged, straight from npm (version
4.2.3, checked by SHA-256). If you put the finished folder on a server, you pass these parts on: keep this file, the
license texts and the links with it.

| Part | License | Source |
|---|---|---|
| EmulatorJS | GPL-3.0 | https://github.com/EmulatorJS/EmulatorJS/tree/v4.2.3 |
| RetroArch, built into the core file | GPL-3.0 | https://github.com/EmulatorJS/RetroArch |
| mGBA, the core | MPL-2.0 ([text](LICENSE-MPL-2.0)) | https://github.com/EmulatorJS/mgba |
| nipplejs, inside EmulatorJS | MIT ([text](LICENSE-MIT)) | https://github.com/yoannmoinet/nipplejs |
| Socket.IO client, inside EmulatorJS | MIT ([text](LICENSE-MIT)) | https://github.com/socketio/socket.io |
| 7z reader, inside EmulatorJS | GPL-3.0 as part of EmulatorJS; the file itself names no other license | https://github.com/EmulatorJS/EmulatorJS/tree/v4.2.3/data/compression |

Left out: the unrar reader that comes with EmulatorJS, because its license is not a free one, and the zip reader, because
nothing here needs it.
