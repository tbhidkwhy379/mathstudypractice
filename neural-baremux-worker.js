// Same-origin SharedWorker entrypoint required by BareMux 2.x.
// The actual, version-pinned worker implementation is maintained in the
// Neural browser assets branch and imported from the Cloudflare Pages CDN.
try {
  importScripts("https://mathstudypractice-6t1.pages.dev/baremux/worker.js");
} catch (cdnError) {
  console.warn("[Neural BareMux] CDN worker unavailable; trying the same-origin build.", cdnError);
  importScripts(new URL("public/baremux/worker.js", self.location.href).href);
}
