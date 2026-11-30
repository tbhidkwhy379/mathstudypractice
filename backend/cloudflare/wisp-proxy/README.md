# Neural Wisp proxy Worker

This Cloudflare Worker provides the public Wisp hostname used by the browser:

`wss://wisp.neural.qzz.io/wisp/`

It forwards both HTTP and WebSocket traffic to the existing Render Wisp origin. The Render service remains required and is not modified by this Worker.

## Source and deployment

- Worker name: `wisp-proxy`
- Root directory: `backend/cloudflare/wisp-proxy`
- Entrypoint: `worker.js`
- Deploy command: `npx wrangler deploy`
- Route: `wisp.neural.qzz.io/*` in zone `neural.qzz.io`

The Wrangler configuration declares the route so that future deployments from this folder can keep the route attached to the Worker.

To connect the existing Worker to GitHub:

1. In Cloudflare, open **Workers & Pages** and select `wisp-proxy`.
2. Connect it to this repository's `main` branch.
3. Set the root directory to `backend/cloudflare/wisp-proxy`.
4. Leave the build command empty and set the deploy command to `npx wrangler deploy`.

Connecting the repository is a separate Cloudflare dashboard action. Committing these files alone does not automatically connect the Worker to GitHub.

## DNS and WebSockets

The route requires a proxied DNS record for `wisp.neural.qzz.io`. The current zone uses:

- Type: `A`
- Name: `wisp`
- Address: `192.0.2.1`
- Proxy: enabled (orange cloud)

WebSockets must be enabled for the `neural.qzz.io` zone under **Network → WebSockets**.

## Origin

The upstream host is configured in `worker.js` as `proxy-scramjet-8xz5.onrender.com`. Keep the Render Wisp service running and its `/wisp/` endpoint available. Client settings must use the Cloudflare hostname, never the Render hostname.

This Worker is a transport relay, not an authentication layer. It does not prevent direct requests to a publicly reachable Render origin.
