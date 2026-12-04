# Snap Web Unblocker

A Firefox extension that makes Snapchat Web load in Firefox.

Snapchat Web shows a "browser not supported" screen in Firefox. This extension
presents Firefox as Chrome, **but only on Snapchat's own sites**
(`snapchat.com`, plus its content servers `sc-cdn.net` and `sc-static.net`).
Every other website sees normal Firefox.

## What it does and doesn't do

- Changes the browser identity that Snapchat's servers and Snapchat's page code see.
- Makes no network requests of its own, sends no data anywhere, and has no tracking.
- Can't see or change any other website, your history, or your passwords.
- The "Fix and reload" button clears Snapchat's saved offline copy of its site
  (its service worker). It does **not** clear cookies, so you stay logged in.

## Install

1. Download this folder (or the ZIP) and unzip it.
2. In Firefox, go to `about:debugging` → **This Firefox** → **Load Temporary Add-on…**
3. Select `manifest.json` inside the folder.
4. Open https://web.snapchat.com.

Firefox removes temporary add-ons when it restarts, so repeat steps 2–3 after
each restart. For a permanent install, you can sign it for free as a private
("unlisted") add-on at https://addons.mozilla.org/developers/.

## If it doesn't work

Open Snapchat Web, then click the extension's icon. The panel checks what
Snapchat's page actually sees:

- **Red marks on the first three lines** mean the disguise didn't load on the
  page. Click **Fix and reload**, or reload the extension in `about:debugging`.
- **Green first three lines but "not supported" is shown** means Snapchat is
  detecting Firefox some other way. Please open an issue and include what the
  panel shows.

## How it works

| File | Job |
| --- | --- |
| `profile.js` | Builds the Chrome identity. The Chrome version is calculated from today's date, so it never claims to be an outdated Chrome. It matches your real OS (Windows, macOS, or Linux). |
| `background.js` | Rewrites the `User-Agent` header and adds Chrome's `Sec-CH-UA-*` headers on requests to Snapchat. Automatically clears a stale "not supported" page once. |
| `spoof.js` | Runs before Snapchat's code. Sets `navigator.userAgent`, `platform`, `vendor`, `userAgentData` and `window.chrome` to Chrome's values, and removes Firefox-only values (`oscpu`, `buildID`). Uses Firefox's `exportFunction`/`cloneInto`, which page security policies can't block. |
| `diag.js` | Used by the popup to check what the page sees. |
| `popup/` | The panel with the checks and the Fix and reload / Open Snapchat Web button. |

## Limits

Snapchat can change how it detects browsers at any time. Code running inside
web workers still sees the real Firefox values (Firefox gives extensions no way
to reach into workers), so if Snapchat checks from a worker, it may still block.

## License

MIT
