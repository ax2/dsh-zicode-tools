# Screenshots

These PNG files are previews of the plugin UI used by `screenshots.json` for
marketplaces. They were rendered from the real `client.js` React components
with React 18 in a headless Chromium harness, using DSH's own light-theme
tokens (plus a promotional background/wordmark around the dialog). They are
not captures of an entire DSH window.

- `toolbox-json.png` — JSON formatting
- `toolbox-jwt.png` — JWT decode and local signature verification
- `toolbox-cidr.png` — CIDR / subnet calculator
- `toolbox-qr.png` — QR code generation
- `settings.png` — Settings → Developer toolbox
- `demo-json.gif` — JSON typing → format → result animation
- `demo-jwt.gif` — JWT token → local key entry → "signature valid" animation

The harness lives outside the plugin runtime and is not shipped.

## Real DSH 0.3.0-rc.3 desktop screenshots

These four images are cropped from the actual DSH window (dark theme):

- `dsh-entry-menu.png` — bottom-left Developer toolbox menu
- `dsh-entry-settings.png` — Settings → 菜单设置 (the plugin's settings section)
- `dsh-entry-button.png` — the bottom-left entry in the sidebar
- `dsh-entry-composer.png` — the toolbox button in the composer toolbar
