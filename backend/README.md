# Neural backend setup

This folder contains the backend pieces needed to deploy Neural with your own accounts. The frontend stays on GitHub Pages. Cloudflare runs the server-side code, Firebase stores chat/auth data, and Groq generates AI replies.

## Folder map

```
backend/
├── neural-config.js
├── README.md
├── .gitignore
├── cloudflare/
│   ├── ai-worker/
│   │   ├── worker.js
│   │   ├── wrangler.toml
│   │   └── .dev.vars.example
│   ├── gatekeeper-worker/
│   │   ├── worker.js
│   │   ├── wrangler.toml
│   │   └── .dev.vars.example
│   └── wisp-proxy/
│       ├── worker.js
│       ├── wrangler.toml
│       └── README.md
├── firebase/
│   └── database.rules.json
├── render-wisp/
│   ├── src/index.js
│   ├── package.json
│   ├── Dockerfile
│   └── README.md
└── 55gms-browser/
    ├── server.mjs
    ├── package.json
    ├── LICENSE
    └── static/                 # 55GMS browser shell and proxy runtime
```

There are **three separate Cloudflare Workers**, each with its own source folder and Wrangler configuration. They can all use the same GitHub repository, but each Cloudflare Git integration must use its own root directory.

- **AI Worker** (`backend/cloudflare/ai-worker`): receives chat messages and calls Groq.
- **Gatekeeper Worker** (`backend/cloudflare/gatekeeper-worker`): checks website and Developer Mode passcodes, verifies Turnstile, creates Hyperbeam sessions, and handles protected Firebase operations.
- **Wisp proxy Worker** (`backend/cloudflare/wisp-proxy`): forwards browser HTTP and WebSocket requests for `wisp.neural.qzz.io` to the existing Render Wisp origin.

The Node Wisp origin remains a separate service under `render-wisp/`. The browser connects to the Cloudflare Worker hostname, not directly to Render.

---

## 1. Create your Firebase account and project

1. Open [Firebase Console](https://console.firebase.google.com/) and sign in with a Google account.
2. Choose **Add project** and create a Firebase project.
3. In Project settings, add a **Web app**. Firebase will show a configuration object.
4. Open `backend/neural-config.js` and replace the values under `firebase` with your Web app config.
5. In Firebase, open **Authentication → Sign-in method** and enable:
   - Email/Password
   - Anonymous
6. In **Authentication → Settings → Authorized domains**, add the domain where your frontend is hosted (for example, `neural.qzz.io`).
7. Open **Realtime Database**, create a database, and choose its region.
8. Copy the database's root URL. You must use this same URL in **both** places:
   - `firebase.databaseURL` in `backend/neural-config.js` (the frontend Firebase connection).
   - `FIREBASE_DATABASE_URL` in `backend/cloudflare/gatekeeper-worker/wrangler.toml` under `[vars]` (the Gatekeeper server connection).
9. In `backend/cloudflare/gatekeeper-worker/wrangler.toml`, also change `FIREBASE_PROJECT_ID` to your Firebase **Project ID** (Firebase Console → Project settings → General → Your project → Project ID). These two Wrangler values must belong to the same Firebase project as the Web app config.
10. Open **Realtime Database → Rules** and publish the full contents of `backend/firebase/database.rules.json`.

The rules keep messages tied to the signed-in UID. Direct-message reads and writes require a friendship entry, and a user cannot create an arbitrary friend entry without the matching friend-request flow. Do not replace these rules with public read/write access.

### Firebase service account for the Gatekeeper Worker

The Gatekeeper Worker needs server-side access to read/write the Realtime Database and manage Firebase Authentication users for the Developer dashboard and guest cleanup.

1. Open the Firebase project's **Project settings → Service accounts** (or its linked Google Cloud project).
2. Create or select a service account and give it the permissions required to read/write this project's Realtime Database and list/delete Firebase Authentication users.
3. Generate a private key JSON file.
4. Keep that JSON file on your computer only. **Never upload it to GitHub or put it in `neural-config.js`.**
5. In Cloudflare, copy the service-account `client_email` and `private_key` values into the Gatekeeper Worker secrets listed below. The private key may be entered with real newlines or escaped `\\n` newlines.

The Firebase Web app `apiKey` in `neural-config.js` is public client configuration, not a server-admin key. The service-account private key is secret.

---

## 2. Create a Groq account and API key

1. Open [Groq Console](https://console.groq.com/).
2. Create/sign in to your account.
3. Open the API Keys area and create a key.
4. Copy it somewhere safe. Do not paste it into frontend code or this repository.

The AI Worker uses the model configured at the top of `backend/cloudflare/ai-worker/worker.js`:

```js
const CONFIG = Object.freeze({
  ALLOWED_ORIGIN: "https://neural.qzz.io",
  GROQ_CHAT_COMPLETIONS_URL: "https://api.groq.com/openai/v1/chat/completions",
  GROQ_MODEL: "openai/gpt-oss-20b",
  // ...
});
```

Change the origin, API URL, model, or token limits there. Put the actual API key into Cloudflare as the secret `GROQ_API_KEY`.

---

## 3. Connect the AI Worker to GitHub (Worker 1 of 3)

These are **two separate Cloudflare Workers**, not one Worker with two routes. Both can connect to the same GitHub repository, but each Worker must use its own root directory and its own `wrangler.toml`.

For the AI Worker:

1. In Cloudflare, open **Workers & Pages → Create application → Connect to Git**.
2. Select this GitHub repository and the `main` branch.
3. Set the **Worker name** to exactly `neural-ai` (it must match the `name` field in its Wrangler file).
4. Set **Root directory** to `backend/cloudflare/ai-worker`.
5. Leave the build command empty. Use `npx wrangler deploy` as the deploy command.
6. Save and deploy. Cloudflare should detect `wrangler.toml` and deploy `worker.js`.
7. Open this Worker → **Settings → Variables and Secrets** and add a **Secret**:
   - Name: `GROQ_API_KEY`
   - Value: your Groq API key
8. Redeploy after adding the secret.
9. Copy the Worker URL (it usually ends in `.workers.dev`).

Open `backend/neural-config.js` and set `aiApiUrl` to that URL, including the trailing slash.

The AI Worker's `wrangler.toml` also declares the `AI_RATE_LIMITER` binding. Use a unique `namespace_id` for this Worker if you change it.

---

## 4. Create the Cloudflare Turnstile widget

1. In Cloudflare, open **Turnstile** and create a widget.
2. Add the exact frontend hostname (for example, `neural.qzz.io`) to the widget.
3. Copy its **site key** into `turnstileSiteKey` in `backend/neural-config.js`.
4. Copy its **secret key**. This goes into the Gatekeeper Worker as `TURNSTILE_SECRET_KEY`, never into the frontend.
5. The site key is public. The secret key is private.

The Gatekeeper checks the hostname and the action names `website_access` and `developer_auth`. Keep the client widget action names in the frontend in sync if you change them.

---

## 5. Connect the Gatekeeper Worker to GitHub (Worker 2 of 3)

Create a **second, separate Worker**. Do not reuse the AI Worker's Cloudflare project.

1. In Cloudflare, open **Workers & Pages → Create application → Connect to Git** again.
2. Select the same GitHub repository and the `main` branch.
3. Set the **Worker name** to exactly `gatekeeper` (it must match `name = "gatekeeper"` in `backend/cloudflare/gatekeeper-worker/wrangler.toml`).
4. Set **Root directory** to `backend/cloudflare/gatekeeper-worker`.
5. Leave the build command empty. Use `npx wrangler deploy` as the deploy command.
6. Save and deploy.

The Gatekeeper Worker's `wrangler.toml` contains the public Firebase server settings in its `[vars]` section. If you use a different Firebase project, edit **both** values to match that project:

```toml
[vars]
FIREBASE_DATABASE_URL = "https://YOUR-DATABASE-NAME.REGION.firebasedatabase.app/"
FIREBASE_PROJECT_ID = "YOUR-FIREBASE-PROJECT-ID"
```

- `FIREBASE_DATABASE_URL`: your Realtime Database URL. Copy it from Firebase Console → Realtime Database. Use the exact URL shown there, including `https://` and the trailing slash.
- `FIREBASE_PROJECT_ID`: your Firebase Project ID from Project settings → General. Do not use the display name or the Web API key.
- These are configuration values, **not secrets**. Keep the service-account private key and other credentials out of `[vars]`.
- The database URL and project ID must refer to the same Firebase project configured in `backend/neural-config.js`.

7. In this Worker's **Settings → Variables and Secrets**, add these as **Secrets**:

| Secret name | What to enter |
|---|---|
| `PASSPHRASE` | The passcode for the website access gate |
| `DEV_PASSPHRASE` | The separate Developer Mode passphrase |
| `DEV_TOKEN_SECRET` | A long random secret used to sign Developer Mode session tokens |
| `TURNSTILE_SECRET_KEY` | The Turnstile secret key from step 4 |
| `FIREBASE_CLIENT_EMAIL` | The service account's client email |
| `FIREBASE_PRIVATE_KEY` | The service account's private key |
| `HYPERBEAM_API_KEY` | Your Hyperbeam API key |

8. Under **Settings → Bindings**, add a **Rate Limiting** binding if Cloudflare did not create it from Wrangler:
   - Binding name: `PASSWORD_RATE_LIMITER`
   - Limit: `5`
   - Period: `60` seconds
   - The `wrangler.toml` already has a namespace ID. It must be a unique positive integer string in your Cloudflare account. If you change it in Cloudflare, update `namespace_id` in the Wrangler file to the same value.

9. Under **Settings → Triggers → Cron Triggers**, confirm the `0 13,14 * * 5` trigger is present. It performs the weekly guest cleanup at Friday midnight Melbourne time.

10. Copy this Worker's URL and set `gatekeeperUrl` in `backend/neural-config.js`, including the trailing slash.

The Gatekeeper's other editable server options are in its top `CONFIG` block. Change `ALLOWED_ORIGIN` and `TURNSTILE_HOSTNAME` when deploying to another domain.

---

## 6. Connect the Wisp proxy Worker to GitHub (Worker 3 of 3)

The browser's public Wisp address is `wss://wisp.neural.qzz.io/wisp/`. This Worker forwards that traffic to the existing Render Wisp origin. It does not replace the origin service.

1. In Cloudflare, open **Workers & Pages → Create application → Connect to Git** (or connect the existing `wisp-proxy` Worker to Git).
2. Select this GitHub repository and the `main` branch.
3. Set the **Worker name** to `wisp-proxy`.
4. Set **Root directory** to `backend/cloudflare/wisp-proxy`.
5. Leave the build command empty and use `npx wrangler deploy` as the deploy command.
6. The `wrangler.toml` file declares the route `wisp.neural.qzz.io/*` for zone `neural.qzz.io`. Keep that route pointed to `wisp-proxy`.
7. In Cloudflare DNS, `wisp.neural.qzz.io` must have a proxied (orange-cloud) DNS record. The current setup uses an `A` record to `192.0.2.1` with proxying enabled.
8. In **Network → WebSockets**, confirm WebSockets are enabled for the zone.

The Worker source is `worker.js`. It preserves the incoming path, query string, method, body, and headers while changing the destination hostname to the Render Wisp origin. The Worker has no secrets or environment variables.

The GitHub folder is the maintainable source for future deployments. Adding or editing the files in GitHub does not automatically connect the existing Worker to the repository; Cloudflare Git integration must be configured for this Worker.

---

## 7. Keep the Render Wisp origin deployed

The Node service remains the upstream Wisp origin. Its source is in `backend/render-wisp/`; this is not a Cloudflare Worker.

1. Keep the existing Render service deployed with root directory `backend/render-wisp`.
2. Keep its Docker runtime and existing start/health-check configuration.
3. Check the origin health endpoint at `https://YOUR-RENDER-HOST/health`. It should return JSON with `"status":"ok"`.
4. The Worker forwards requests to the origin hostname configured in `backend/cloudflare/wisp-proxy/worker.js`.

Do **not** set `wispUrl` in the frontend to the Render hostname. Clients should use `wss://wisp.neural.qzz.io/wisp/`; Render remains the upstream service. No Render settings or custom domains need to change for this arrangement.

## 8. Change all public frontend settings in one place

For a new deployment, most frontend-specific changes belong in **`backend/neural-config.js`**:

| Setting | What it controls |
|---|---|
| `aiApiUrl` | AI Worker URL |
| `gatekeeperUrl` | Passcode, Turnstile, Developer Mode and Hyperbeam Worker URL |
| `wispUrl` | Cloudflare Wisp proxy URL; currently `wss://wisp.neural.qzz.io/wisp/` |
| `scramjetPrefix` | Scramjet route prefix on the frontend |
| `turnstileSiteKey` | Public Turnstile site key |
| `firebase` | Firebase Web app configuration, including `apiKey`, `authDomain`, `databaseURL`, and `projectId` |
| `emailActionUrl` | Where Firebase email verification/password-reset links return the user |
| `aiName` | Name shown for the API assistant |
| `aiModel` | Model label sent by the frontend (the Worker enforces its own model) |

When switching Firebase projects, update the Firebase Web app values in `backend/neural-config.js` **and** update `FIREBASE_DATABASE_URL` and `FIREBASE_PROJECT_ID` in `backend/cloudflare/gatekeeper-worker/wrangler.toml`. All of them must point to the same Firebase project. Also make sure the Gatekeeper's Cloudflare service-account secrets belong to that project.

For the Firebase email link, change `emailActionUrl` to your own site URL, then make sure that hostname is listed in Firebase Authentication's **Authorized domains**.

The secret API keys are deliberately **not** in this file. They belong in Cloudflare Worker secrets:

- AI Worker: `GROQ_API_KEY`
- Gatekeeper Worker: the secrets in step 5

---

## 9. Optional local development

The `.dev.vars.example` files show the names expected by each Worker. Copy the relevant file to `.dev.vars` for local Wrangler development and fill in the values. The actual `.dev.vars` files are ignored by Git.

From each Worker folder you can use:

```sh
npx wrangler dev
npx wrangler deploy
```

The `wisp-proxy` Worker only needs `npx wrangler deploy`; it has no secret values or bindings. The other `wrangler.toml` files document the AI/Gatekeeper bindings and scheduled cleanup trigger. For production, configure secrets and bindings in Cloudflare or with Wrangler.

---

## Important notes

- This repository contains the public Groq-only AI Worker. Private provider integrations should be kept in a separate local/private copy and must not be committed here.
- Do not put Groq keys, Hyperbeam keys, Turnstile secret keys, Firebase service-account private keys, passphrases, or `DEV_TOKEN_SECRET` in frontend files, public config, or GitHub.
- Firebase's web app config is public by design. Database rules and Firebase Authentication are what protect user data.
- GitHub Pages publishes only `backend/neural-config.js` from the backend directory. Worker source remains in GitHub for Cloudflare deployment and is not copied into the public static site.
- A Cloudflare rate-limit binding is an approximate per-location limit, not an exact global lock. Keep Turnstile and server-side checks enabled as well.
- The Wisp proxy is a transport relay, not an authentication layer. The Render origin remains reachable directly unless origin-side controls are configured separately.

## Useful official setup pages

- [Firebase Console](https://console.firebase.google.com/)
- [Groq Console](https://console.groq.com/)
- [Cloudflare Dashboard](https://dash.cloudflare.com/)
- [Cloudflare Workers secrets](https://developers.cloudflare.com/workers/configuration/secrets/)
- [Cloudflare Worker rate limiting bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)
- [Cloudflare Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/)
- [Cloudflare Worker routes](https://developers.cloudflare.com/workers/configuration/routing/routes/)
- [Cloudflare WebSockets](https://developers.cloudflare.com/network/websockets/)


## 10. Neural Browser (55GMS-based)

The browser-only adaptation of 55GMS lives in `backend/55gms-browser/`. It is hosted as a separate Render **Node Web Service**, not a static site, because it needs an Express host for the browser assets and Epoxy transport bundle.

The browser and embed pages connect to Neural's existing Wisp endpoint, `wss://wisp.neural.qzz.io/wisp/`. This service does not create or replace Wisp. Keep the `proxy-scramjet` service and Cloudflare `wisp-proxy` Worker unchanged.

Render settings:

- Repository: `https://github.com/tbhidkwhy379/mathstudypractice`
- Branch: `main`
- Build command: `npm install --prefix backend/55gms-browser`
- Start command: `npm start --prefix backend/55gms-browser`
- Health endpoint: `/health`
- Region: Virginia

The service sends a Content Security Policy that allows embedding by `https://neural.qzz.io`. The modified browser source and the AGPL-3.0 licence are included in the folder. The browser page provides links to both.
