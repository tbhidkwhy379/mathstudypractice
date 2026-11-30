# Neural Browser

A browser-only, ad-free edition derived from the browser interface in [55GMS](https://github.com/55gms/55GMS).

## Included

- Multi-tab browser shell, session restore, bookmarks, and keyboard shortcuts
- Search/address bar and quick links
- The 55GMS embedded proxy runtime and service worker
- Neural branding and separate local-storage keys
- No 55GMS ad injection, games, apps, accounts, chat, billing, or site navigation

Neural does not inject ads into its own interface. Websites opened inside the browser may still display ads of their own.

## Neural proxy connection

The browser uses Neural's existing Wisp endpoint:

`wss://wisp.neural.qzz.io/wisp/`

It does not create a second Wisp service.

## Render deployment

The root-level `render.yaml` Blueprint builds this folder and publishes `neural-browser/static` as a Render Static Site.

Manual settings:

- Repository: `https://github.com/tbhidkwhy379/mathstudypractice`
- Branch: `neural-browser`
- Build command: `cd neural-browser && npm install && npm run build`
- Publish directory: `neural-browser/static`

A custom domain such as `browser.neural.qzz.io` can be attached later so the browser and Neural website are same-site when embedded.

## Attribution and license

The browser shell, browser controller, and embedded proxy runtime are modified from [55GMS](https://github.com/55gms/55GMS). The original GNU Affero General Public License v3.0 is preserved in [LICENSE](./LICENSE).

The embedded runtime also loads pinned bundles from [55GMS Assets](https://github.com/55gms/assets). The browser transport bundle is built from [Epoxy Transport](https://github.com/MercuryWorkshop/epoxy-tls) by MercuryWorkshop.

Neural-specific changes remove 55GMS site-wide ad injection, replace shortcut image assets with text icons, separate local storage keys, switch transport to Neural's Wisp endpoint, and apply Neural branding. The complete corresponding source is available in this repository.
