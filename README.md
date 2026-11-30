# Neural

Neural is a browser-based learning and AI workspace hosted at **https://neural.qzz.io**.

This repository contains the website, browser client, public frontend configuration, Cloudflare Worker backends, Firebase rules, and the source for the Wisp WebSocket origin.

## Architecture

| Component | Source in this repository | Purpose |
|---|---|---|
| Website | Root HTML/CSS/JS files | Static frontend, deployed with GitHub Pages |
| Public browser config | `backend/neural-config.js` | Browser-safe service URLs and Firebase web-app settings |
| AI Worker | `backend/cloudflare/ai-worker/` | Handles secured AI chat requests |
| Gatekeeper Worker | `backend/cloudflare/gatekeeper-worker/` | Passcodes, Turnstile, Developer Mode, and protected account operations |
| Wisp proxy Worker | `backend/cloudflare/wisp-proxy/` | Proxies HTTP and WebSocket requests from `wisp.neural.qzz.io` to the Wisp origin |
| Wisp origin | `backend/render-wisp/` | Node service that runs the Wisp protocol endpoint |
| User data | `backend/firebase/` | Firebase Realtime Database security rules |
| Browser runtime CDN | `neural-assets-cdn` branch | Generated, pinned static Scramjet/BareMux/transport assets |

The browser connects to **`wss://wisp.neural.qzz.io/wisp/`**. Cloudflare's `wisp-proxy` Worker forwards the request to the existing Render-hosted Wisp origin. Render remains the origin service; the browser should not use its Render hostname directly.

## Documentation

- [Backend setup and Cloudflare Worker deployment](backend/README.md)
- [Web Unblocker setup and runtime architecture](UNBLOCKER-SETUP.md)
- [Scramjet implementation context](SCRAMJET-AI-CONTEXT.md)
- [Third-party notices and package licences](THIRD-PARTY-UNBLOCKER-NOTICES.md)
- [55GMS-derived UI notices](THIRD-PARTY-55GMS.md)

## Deployment

- GitHub Actions builds and deploys the static website to GitHub Pages.
- The Pages build publishes only `backend/neural-config.js` from the backend folder. Cloudflare Worker source and the Render origin source stay in the repository but are not copied into the public static site.
- Cloudflare Workers are deployed separately from their individual backend folders.
- The static browser assets are published from the `neural-assets-cdn` branch to Cloudflare Pages.

## Security

Do not commit API keys, Worker secrets, Firebase service-account private keys, passphrases, or token-signing secrets. Put private values in Cloudflare Worker Secrets. The frontend configuration contains public values only.

See the backend guide for the required bindings, secrets, DNS records, and deployment settings.
