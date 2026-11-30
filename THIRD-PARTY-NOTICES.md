# Unblocker third-party notices

The Unblocker builds these pinned packages into public static asset folders:

- `@mercuryworkshop/scramjet@1.1.0` — Scramjet browser proxy engine; AGPL-3.0-only.
- `@mercuryworkshop/bare-mux@2.1.9` — BareMux transport multiplexer; MIT. This is the BareMux generation used by the supplied Scramjet v1 browser code.
- `@mercuryworkshop/libcurl-transport@1.5.2` — Libcurl/Wisp transport for the BareMux interface; AGPL-3.0.
- `@mercuryworkshop/epoxy-transport@2.1.29` — Epoxy/Wisp fallback for the BareMux interface; AGPL-3.0.

These versions are intentionally pinned as a compatible Scramjet v1 + BareMux 2.x set. Do not upgrade transport package major versions independently or mix them with the newer Scramjet controller / proxy-transports interface.

Run `npm install` followed by `npm run build:unblocker` to copy browser assets into `public/scram`, `public/baremux`, `public/libcurl` and `public/epoxy`.

The browser connects to the Wisp endpoint through Cloudflare at `wss://wisp.neural.qzz.io/wisp/`; the `wisp-proxy` Worker forwards HTTP and WebSocket requests to the existing Render Wisp origin.

- The Neural Browser shell also adapts browser layout and interaction concepts from 55GMS (AGPL-3.0); see `THIRD-PARTY-55GMS.md`. Neural's existing Scramjet v1 + BareMux runtime and Wisp backend are retained.
