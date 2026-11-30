# Neural

**A browser-based workspace for AI, chat, and web access.**

[Open Neural](https://neural.qzz.io)

Neural brings its browser tools and online services together in one place. This repository contains the website, browser runtime, public configuration, and the backend services that support it.

## What Neural includes

- **AI chat** — an AI chat interface backed by the Neural AI Worker.
- **Accounts and chat** — Firebase-backed sign-in and messaging features.
- **Neural UBG** — an in-page browser powered by Scramjet, BareMux, and its transport modules.
- **Cloud computer** — integration with Hyperbeam for remote browser sessions.
- **Protected access** — website access and Developer Mode checks, with Turnstile verification.
- **Developer tools** — a separate Developer Mode for project administration and testing.

Features and service availability depend on the current deployment and its configured backend services.

## How it is put together

| Part | Location | Role |
|---|---|---|
| Website | Root HTML, CSS, and JavaScript files | Main Neural interface, hosted on GitHub Pages |
| Public configuration | `backend/neural-config.js` | Browser-safe service URLs and Firebase web-app settings |
| AI Worker | `backend/cloudflare/ai-worker/` | Handles AI chat requests and calls the configured AI provider |
| Gatekeeper Worker | `backend/cloudflare/gatekeeper-worker/` | Handles access checks, Turnstile, Developer Mode, and protected account operations |
| Wisp proxy Worker | `backend/cloudflare/wisp-proxy/` | Relays browser HTTP and WebSocket traffic to the Wisp origin |
| Wisp origin | `backend/render-wisp/` | Node service that runs the Wisp protocol endpoint |
| Firebase | `backend/firebase/` | Realtime Database security rules |
| Browser asset CDN | `neural-assets-cdn` branch | Generated, version-pinned Scramjet and transport assets |

### Browser connection

The embedded browser uses the public Wisp endpoint:

```text
wss://wisp.neural.qzz.io/wisp/
```

Cloudflare's `wisp-proxy` Worker forwards that traffic to the Render-hosted Wisp origin. The browser should connect to the Cloudflare hostname, not directly to the Render hostname.

The Wisp proxy is a transport relay. It does not, by itself, authenticate users or protect the Render origin from direct connections.

## Repository layout

```text
.
├── app.html                         # Main application
├── index.html                       # Landing page
├── proxy.html                       # Browser / proxy interface
├── browser.js                       # Scramjet service worker
├── neural-baremux-worker.js         # BareMux SharedWorker loader
├── backend/
│   ├── neural-config.js             # Public frontend configuration
│   ├── cloudflare/
│   │   ├── ai-worker/               # AI API Worker
│   │   ├── gatekeeper-worker/       # Access and account Worker
│   │   └── wisp-proxy/              # Wisp relay Worker
│   ├── firebase/                    # Database rules
│   └── render-wisp/                 # Wisp origin service
├── public/                          # Generated browser runtime assets
├── scripts/                         # Build scripts
└── .github/workflows/               # Build and deployment workflows
```

## Development

Use Node.js 20 or a compatible newer release.

Install the project dependencies and build the pinned browser assets:

```sh
npm install
npm run build:unblocker
```

The build generates the browser assets used by Neural. The GitHub Pages workflow runs this build as part of deployment.

Cloudflare Workers are separate services. Each Worker has its own folder and `wrangler.toml`; use the setup guide for local development, required bindings, secrets, and deployment instructions.

## Deployment

The production deployment uses several services:

1. **GitHub Pages** hosts the static Neural website. The `Build and deploy GitHub Pages` workflow builds and publishes the frontend.
2. **Cloudflare Workers** run the AI, Gatekeeper, and Wisp proxy services. They are deployed separately from their respective backend folders.
3. **Cloudflare Pages** hosts the generated browser assets from the `neural-assets-cdn` branch.
4. **Render** hosts the Wisp origin used by the Cloudflare proxy.
5. **Firebase** provides account and database services.

The Pages build deliberately publishes only `backend/neural-config.js` from the backend directory. Cloudflare Worker source, Render source, and backend documentation are kept in GitHub and are not copied into the public static website.

## Configuration and security

The browser-safe settings are in `backend/neural-config.js`. This file may contain public frontend configuration, such as service URLs, a Turnstile site key, and Firebase web-app settings.

**Never commit private credentials.** Store API keys, passphrases, signing secrets, Firebase service-account private keys, and other sensitive values in the appropriate Cloudflare Worker Secrets. Do not put them in frontend JavaScript or public configuration.

For a self-hosted deployment, review the backend guide before changing service URLs, Firebase settings, Worker bindings, DNS, or secrets. Keep the Firebase database rules restrictive; do not replace them with public read/write rules.

## Documentation

- [Backend setup and Cloudflare Worker deployment](backend/README.md)
- [Browser / Unblocker setup](UNBLOCKER-SETUP.md)
- [Scramjet implementation context](SCRAMJET-AI-CONTEXT.md)
- [Third-party notices and package licences](THIRD-PARTY-UNBLOCKER-NOTICES.md)
- [55GMS-derived UI notices](THIRD-PARTY-55GMS.md)

## Credits

Neural is built and maintained through a combination of project work, community contributions, and development assistance.

- **Claude — Anthropic:** credited for AI-assisted development support.
- **ChatGPT — OpenAI:** credited for AI-assisted development support.
- **Human contributors:** thank you to everyone who has contributed code, testing, bug reports, ideas, or documentation. See the [GitHub contributors page](https://github.com/tbhidkwhy379/mathstudypractice/graphs/contributors) for the repository's commit history and contributor list.

AI tools are credited as development assistants, not as human contributors or project owners. Project direction, review, and final integration remain the responsibility of the project maintainer.

## Contributing

Suggestions, bug reports, and improvements are welcome. Open an [issue](https://github.com/tbhidkwhy379/mathstudypractice/issues) to report a problem or discuss an idea, or submit a pull request with a focused change.

When contributing, avoid committing secrets or generated build output unless the relevant workflow or documentation specifically requires it. Please include enough detail for changes to be reviewed and tested.
