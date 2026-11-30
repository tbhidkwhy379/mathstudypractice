// The service worker can be installed either at the custom-domain root or
// below the repository path on github.io project Pages.
const APP_BASE_PATH = new URL(self.registration.scope).pathname.replace(/\/$/, "");
// The service-worker entrypoint stays on Neural's origin; its version-pinned
// Scramjet runtime is loaded from the public CDN mirror.
try {
  importScripts("https://cdn.jsdelivr.net/gh/tbhidkwhy379/mathstudypractice@1b1867e5c6036a56734e68a32808dbf820ec0d8c/scram/scramjet.all.js");
} catch (cdnError) {
  console.warn("[Neural Scramjet] CDN runtime unavailable; trying the same-origin build.", cdnError);
  importScripts(APP_BASE_PATH + "/scram/scramjet.all.js");
}

const { ScramjetServiceWorker } = $scramjetLoadWorker();
const scramjet = new ScramjetServiceWorker();
const SCRAMJET_PREFIX = APP_BASE_PATH + "/scramjet/";

// Wait for the app to confirm that the controller saved its config. Force a
// fresh IndexedDB read so this worker also runs Scramjet's setConfig() and
// WASM initialization before the first proxied navigation.
self.addEventListener("message", event => {
  if (!event.data || event.data.$neuralScramjetConfigPing !== true) return;

  const task = (async () => {
    try {
      scramjet.config = undefined;
      await scramjet.loadConfig();

      const ready = Boolean(
        scramjet.config &&
        scramjet.config.prefix === SCRAMJET_PREFIX &&
        scramjet.config.files &&
        scramjet.config.files.wasm
      );

      event.ports?.[0]?.postMessage({
        ready,
        prefix: scramjet.config?.prefix || null,
        error: ready ? null : "The Scramjet config record is missing from IndexedDB."
      });
    } catch (error) {
      event.ports?.[0]?.postMessage({
        ready: false,
        error: error && error.message ? error.message : String(error)
      });
    }
  })();

  if (typeof event.waitUntil === "function") event.waitUntil(task);
});

async function handleScramjetRequest(event) {
  const requestUrl = new URL(event.request.url);

  if (!requestUrl.pathname.startsWith(SCRAMJET_PREFIX)) {
    return new Response(
      "The request reached the Scramjet handler without a valid proxy prefix: " + requestUrl.pathname,
      { status: 400, headers: { "Content-Type": "text/plain; charset=utf-8" } }
    );
  }

  await scramjet.loadConfig();

  // Never let a /scramjet/ URL fall through to GitHub Pages. A normal static
  // fetch here produces a misleading GitHub Pages 404 instead of a proxy error.
  if (
    !scramjet.config ||
    scramjet.config.prefix !== SCRAMJET_PREFIX ||
    !scramjet.config.files ||
    !scramjet.config.files.wasm
  ) {
    throw new Error(
      "Scramjet worker configuration is missing or invalid. Expected prefix " +
      SCRAMJET_PREFIX + " but received " +
      (scramjet.config && scramjet.config.prefix || "(missing)") +
      ". Reopen app.html and let Scramjet initialize before browsing."
    );
  }

  if (!scramjet.route(event)) {
    const message =
      "Scramjet did not recognise this proxy URL. URL: " +
      requestUrl.href + " | worker origin: " + self.location.origin +
      " | configured prefix: " + scramjet.config.prefix;
    console.error("[Neural Scramjet] " + message);
    return new Response(message, {
      status: 502,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }
    });
  }

  const response = await scramjet.fetch(event);
  if (!response) {
    throw new Error("Scramjet returned an empty response for " + requestUrl.href);
  }
  return response;
}

self.addEventListener("message", event => {
  if (event.data && event.data.$neuralScramjetCloseForRepair === true) {
    // Close this worker instance so any IndexedDB connection it owns is released.
    // The registration stays installed and can start again after the repair.
    event.waitUntil((async () => {
      await new Promise(resolve => setTimeout(resolve, 50));
      self.close();
    })());
    return;
  }

  if (event.data && event.data.$neuralScramjetSkipWaiting === true) {
    event.waitUntil(self.skipWaiting());
  }
});

self.addEventListener("install", event => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", event => {
  event.waitUntil(self.clients.claim());
});

async function announceBrowserRecovery(event, error, requestUrl) {
  // Only announce failed top-level navigations. Failed subresources inside a
  // proxied site must not reload the entire browser tab.
  if (event.request.mode !== "navigate") return;

  const message = error && error.message ? error.message : String(error);
  const recoverable = /VersionError|InvalidStateError|QuotaExceededError|AbortError|IndexedDB|database|config.*(missing|invalid)|Failed to fetch|NetworkError|transport|Wisp|WebAssembly|wasm|service worker/i.test(message);
  if (!recoverable) return;

  try {
    const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const payload = {
      $neuralScramjetRecoveryNeeded: true,
      proxyPath: requestUrl.pathname,
      reason: message,
      at: Date.now()
    };
    clients.forEach(client => {
      try { client.postMessage(payload); } catch (postError) {}
    });
  } catch (notifyError) {
    console.warn("[Neural Scramjet] Could not notify Neural about a recoverable browser error:", notifyError);
  }
}

self.addEventListener("fetch", event => {
  const requestUrl = new URL(event.request.url);
  // Only proxy Scramjet routes; let normal app and static-asset requests pass through.
  if (requestUrl.origin !== self.location.origin || !requestUrl.pathname.startsWith(SCRAMJET_PREFIX)) return;

  event.respondWith(
    handleScramjetRequest(event).catch(async error => {
      console.error("[Neural Scramjet] Request failed:", error);
      await announceBrowserRecovery(event, error, requestUrl);
      return new Response(
        "Scramjet could not load this website. Neural is checking whether the browser can repair it automatically.\\n" +
          (error && error.message ? error.message : String(error)),
        {
          status: 502,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Neural-Recovery": "attempted"
          }
        }
      );
    })
  );
});
