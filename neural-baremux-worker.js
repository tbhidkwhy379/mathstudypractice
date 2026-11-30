// Same-origin SharedWorker entrypoint required by BareMux 2.x.
// The actual, version-pinned worker implementation is maintained in the
// Neural browser assets branch and imported from jsDelivr.
try {
  importScripts("https://cdn.jsdelivr.net/gh/tbhidkwhy379/mathstudypractice@1b1867e5c6036a56734e68a32808dbf820ec0d8c/baremux/worker.js");
} catch (cdnError) {
  console.warn("[Neural BareMux] CDN worker unavailable; trying the same-origin build.", cdnError);
  importScripts(new URL("public/baremux/worker.js", self.location.href).href);
}
