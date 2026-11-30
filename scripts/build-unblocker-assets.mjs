import { cpSync, existsSync, mkdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { scramjetPath } from "@mercuryworkshop/scramjet/path";
import { baremuxPath } from "@mercuryworkshop/bare-mux/node";
import { libcurlPath } from "@mercuryworkshop/libcurl-transport";
import { epoxyPath } from "@mercuryworkshop/epoxy-transport";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(scriptDir, "..");
const publicDir = path.join(rootDir, "public");

function copyPackage(sourceDir, targetDir, label) {
  if (!sourceDir || !existsSync(sourceDir)) {
    throw new Error(label + " package files were not found at " + sourceDir);
  }
  rmSync(targetDir, { recursive: true, force: true });
  mkdirSync(path.dirname(targetDir), { recursive: true });
  cpSync(sourceDir, targetDir, { recursive: true });
  console.log("Copied " + label + " → " + path.relative(rootDir, targetDir));
}

function requireFiles(directory, files, label) {
  const missing = files.filter(file => {
    const fullPath = path.join(directory, file);
    return !existsSync(fullPath) || !statSync(fullPath).isFile() || statSync(fullPath).size === 0;
  });
  if (missing.length) throw new Error(label + " is missing or empty required files: " + missing.join(", "));
}

const scramjetTarget = path.join(publicDir, "scram");
const baremuxTarget = path.join(publicDir, "baremux");
const libcurlTarget = path.join(publicDir, "libcurl");
const epoxyTarget = path.join(publicDir, "epoxy");

// Remove stale Ultraviolet output so it cannot be accidentally redeployed.
rmSync(path.join(publicDir, "uv"), { recursive: true, force: true });

copyPackage(scramjetPath, scramjetTarget, "Scramjet");
copyPackage(baremuxPath, baremuxTarget, "BareMux");
copyPackage(libcurlPath, libcurlTarget, "Libcurl transport");
copyPackage(epoxyPath, epoxyTarget, "Epoxy transport");

// Publish neutral public filenames for the browser runtime. Keep the original
// package files in public/scram for build provenance, but serve the aliases
// requested by the app and service worker from public/runtime.
const runtimeTarget = path.join(publicDir, "runtime");
rmSync(runtimeTarget, { recursive: true, force: true });
mkdirSync(runtimeTarget, { recursive: true });
const runtimeAliases = [
  ["scramjet.all.js", "core.js"],
  ["scramjet.all.js.map", "core.js.map"],
  ["scramjet.bundle.js", "bundle.js"],
  ["scramjet.bundle.js.map", "bundle.js.map"],
  ["scramjet.sync.js", "sync.js"],
  ["scramjet.sync.js.map", "sync.js.map"],
  ["scramjet.wasm.wasm", "core.wasm"]
];
for (const [sourceName, publicName] of runtimeAliases) {
  const source = path.join(scramjetTarget, sourceName);
  if (existsSync(source)) cpSync(source, path.join(runtimeTarget, publicName));
}
requireFiles(runtimeTarget, ["core.js", "core.wasm", "sync.js"], "Neutral runtime aliases");

requireFiles(scramjetTarget, ["scramjet.all.js", "scramjet.wasm.wasm", "scramjet.sync.js"], "Scramjet");
requireFiles(baremuxTarget, ["index.js", "worker.js"], "BareMux");
requireFiles(libcurlTarget, ["index.mjs"], "Libcurl transport");
requireFiles(epoxyTarget, ["index.mjs"], "Epoxy transport");

// Serve ESM source using the common .js extension as well. Some custom-domain
// proxies/CDNs mishandle .mjs MIME types even though GitHub Pages supports them.
cpSync(path.join(libcurlTarget, "index.mjs"), path.join(libcurlTarget, "index.module.js"));
cpSync(path.join(epoxyTarget, "index.mjs"), path.join(epoxyTarget, "index.module.js"));

const manifest = {
  generatedAt: new Date().toISOString(),
  packages: {
    "@mercuryworkshop/scramjet": "1.1.0",
    "@mercuryworkshop/bare-mux": "2.1.9",
    "@mercuryworkshop/libcurl-transport": "1.5.2",
    "@mercuryworkshop/epoxy-transport": "2.1.29"
  },
  paths: ["/public/runtime/", "/public/baremux/", "/public/libcurl/", "/public/epoxy/"]
};

mkdirSync(publicDir, { recursive: true });
writeFileSync(path.join(publicDir, "unblocker-assets.json"), JSON.stringify(manifest, null, 2) + "\n");
console.log("Scramjet assets built and checked.");
