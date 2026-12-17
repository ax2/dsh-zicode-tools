# Vendored libraries

The QR tool uses two MIT/Apache-licensed browser libraries. Their dist files are
checked in so the plugin stays self-contained and offline.

| Library | Version | License | Source |
| --- | --- | --- | --- |
| qrcode-generator | 2.0.4 | MIT — Copyright (c) 2009 Kazuhiko Arase | https://github.com/kazuhikoarase/qrcode-generator |
| jsQR | 1.4.0 | Apache-2.0 — Copyright (c) 2016 Cosmo Wolfe | https://github.com/cozmo/jsQR |

`qrcode-generator.js` retains its original MIT header. `jsqr-LICENSE` is the
license shipped by jsQR.

`scripts/embed-vendor.mjs` copies both dist files into `client.js` between the
`__ZCT_VENDOR_START__` / `__ZCT_VENDOR_END__` markers (client modules are
loaded as one browser file, so they cannot be imported at runtime).
