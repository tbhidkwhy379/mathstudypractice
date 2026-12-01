import express from "express";
import { createRequire } from "node:module";
import { dirname, join, basename, extname } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const root = dirname(fileURLToPath(import.meta.url));
const staticRoot = join(root, "static");
const epoxyDirectory = dirname(require.resolve("@mercuryworkshop/epoxy-transport"));
const app = express();

app.disable("x-powered-by");

// Permit embedding only on Neural. Keep the browser assets same-origin.
app.use((req, res, next) => {
  res.setHeader("Content-Security-Policy", "frame-ancestors 'self' https://neural.qzz.io");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Permissions-Policy", "fullscreen=(self), clipboard-read=(self), clipboard-write=(self)");
  next();
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "neural-55gms-browser" });
});

const browserPage = join(staticRoot, "browser.html");
const embedPage = join(staticRoot, "embed.html");
app.get(["/", "/b", "/browser"], (_req, res) => res.sendFile(browserPage));
app.get(["/embed", "/embed.html"], (_req, res) => res.sendFile(embedPage));
app.get("/LICENSE", (_req, res) => res.sendFile(join(root, "LICENSE")));

// Serve only the Epoxy browser bundle, not the rest of node_modules.
app.get("/assets/lib/vendor-net.js", (_req, res, next) => {
  res.sendFile(join(epoxyDirectory, "index.js"), (error) => error && next(error));
});

// Optional address-bar suggestions; browser navigation still works if the
// upstream suggestion provider is unavailable.
app.get("/api/autocomplete", async (req, res) => {
  const query = String(req.query.q || "").trim().slice(0, 120);
  if (!query) return res.json([]);
  try {
    const endpoint = new URL("https://duckduckgo.com/ac/");
    endpoint.searchParams.set("q", query);
    endpoint.searchParams.set("type", "list");
    const response = await fetch(endpoint, {
      headers: { "User-Agent": "NeuralBrowser/1.0" },
      signal: AbortSignal.timeout(4500)
    });
    if (!response.ok) return res.json([]);
    const data = await response.json();
    return res.json(Array.isArray(data)
      ? data.map((item) => ({ phrase: item.phrase })).filter((item) => item.phrase)
      : []);
  } catch {
    return res.json([]);
  }
});

app.use(express.static(staticRoot, {
  setHeaders(res, filePath) {
    if (basename(filePath) === "sw.js") {
      res.setHeader("Cache-Control", "no-cache");
    } else if ([".html", ".json"].includes(extname(filePath).toLowerCase())) {
      res.setHeader("Cache-Control", "no-cache");
    } else {
      res.setHeader("Cache-Control", "public, max-age=86400, stale-while-revalidate=604800");
    }
  }
}));

app.use((_req, res) => res.status(404).type("text").send("Not found"));

const port = Number(process.env.PORT || 10000);
const host = "0.0.0.0";
const server = app.listen(port, host, () => {
  console.log(`Neural 55GMS browser listening on http://${host}:${port}`);
});

function shutdown(signal) {
  console.log(`Received ${signal}; closing browser server.`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
