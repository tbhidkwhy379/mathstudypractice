# Neural Browser (55GMS-based)

This folder contains the actual browser interface and proxy runtime adapted from [55GMS](https://github.com/55gms/55GMS), kept inside Neural's backend code area and hosted as a separate Render Node web service.

## Included

- The 55GMS multi-tab browser shell, navigation controls, bookmarks, and browser shortcuts
- The 55GMS frame runtime, embed page, and service worker
- The Epoxy transport browser bundle, served from the installed npm package
- A small Express host that serves only browser assets, the browser shell, the embed page, a health endpoint, and optional search suggestions
- Neural branding and separate browser storage keys

The 55GMS games, site accounts, chat, billing, partner scripts, analytics, and ad-serving backend are not included. The browser interface does not inject ads. Websites opened inside the browser may still display their own ads.

## Wisp connection

The embed page uses Neural's existing endpoint:

`wss://wisp.neural.qzz.io/wisp/`

This Render service does **not** run a Wisp server. Keep the existing `proxy-scramjet` Render service and Cloudflare `wisp-proxy` Worker unchanged.

## Render

- Service type: Node Web Service
- Repository: `https://github.com/tbhidkwhy379/mathstudypractice`
- Branch: `main`
- Build command: `npm install --prefix backend/55gms-browser`
- Start command: `npm start --prefix backend/55gms-browser`
- Health endpoint: `/health`
- Region: Virginia

## Source and licence

This is a modified version of 55GMS, with Neural-specific changes made on 1 December 2026. It is distributed under the **GNU Affero General Public License v3.0 (AGPL-3.0)**. See [LICENSE](./LICENSE).

The browser shell, browser controller, frame runtime, embed page, and service worker are derived from [55gms/55GMS](https://github.com/55gms/55GMS). Remote proxy-runtime bundles are loaded from [55gms/assets](https://github.com/55gms/assets), pinned to commit `bfac352da7d391bcb68e867ca5e55f20ea2b0fb7`.

The browser's new-tab page links to this source and licence. This folder is the corresponding source for the modified version hosted on Render.
