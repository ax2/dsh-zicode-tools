# Changelog

## 0.5.1 — 2026-12-17

### Fixed

- Value-row labels in CIDR, JWT and hash results no longer overlap their
  values (the label column is wide enough for longer names).

### Promotion / metadata

- Added `screenshots.json` and five UI previews under `docs/screenshots/`
  (JSON, JWT verification, CIDR, QR, Settings).
- Added npm / downloads / CI / license badges and a hero preview to the README.
- Marketplace listings: see the “Marketplace listings” section in the README.

## 0.5.0 — 2026-12-17

### Fixed

- Esc / Tab focus trap now keep working after clicking non-focusable text inside the dialog.
- “All tools…” from the About page no longer leaves the dialog on the About tab.
- JSON key sorting keeps an own `__proto__` key.
- Cron computation now reports “no match in the next 4 years” instead of looking like it did nothing.
- Timestamp input has an explicit auto / seconds / milliseconds unit; invalid `datetime-local` values are reported.
- Preference order is de-duplicated; keyboard tab navigation no longer inflates usage counts.
- The panel stays mounted while closed, so typed input is kept for the page lifetime.
- Every tool panel is wrapped in an error boundary.
- Declared `engines.dsh` (`^0.3.0-rc.3`), re-verified against DSH 0.3.0-rc.3, and pinned `VERSION` to `package.json` in tests.

### DSH integrations

- New `settings.section` + `settings.section.icon` page (Settings → Developer toolbox).
- New `conversation.chat.selection-actions` entry: “Open in toolbox” auto-detects JSON / JWT / URL and forwards the selection to that tool.
- New `conversation.input.left` composer button.
- New Host tool `zicode_toolbox` (read-only, deterministic): `transform`, `hash`, `cron_next`, `cidr`, `jwt_decode`, `token_estimate`.

### Existing tools deepened

- JSON: YAML / TOML / CSV export and import, TypeScript type generation, JSONPath queries, JSON Schema subset validation.
- Encoding: form-url encoding and file → Base64 data URL.
- Hash: HMAC, file hashing, digest comparison.
- JWT: local HS/RS/ES signature verification with secret / PEM / JWK; shows `alg`.
- Cron: 5/6 fields, month/weekday names, `?`, UTC toggle, next 10 runs, no-match hint.
- Timestamp: explicit unit selector.
- Color: OKLCH and WCAG contrast ratios.
- UUID: UUID v7, ULID, NanoID.
- Regex: y/d flags and a 200,000-character live-match guard.
- Password: exclude characters and offline crack-time estimate.
- Text: line sort/dedupe/trim, escape/unescape, top words.
- Diff: ignore blank lines, swap sides, copy unified diff.
- Settings: favorite / pin tools to the top of the menu.

### New tools (6)

- CIDR / subnet calculator (IPv4).
- cURL → fetch / axios / Python requests.
- Markdown table ↔ JSON / CSV.
- .env / dotenv parser.
- Token estimate (heuristic, not a tokenizer).
- QR code: local SVG generation and image decoding (bundled qrcode-generator and jsQR; licenses in `vendor/`).

### Tests

- `test/smoke.mjs` now covers 20 tools, 6 slots, the new panes, and pure-function checks; `test/host.mjs` covers `zicode_toolbox`.
