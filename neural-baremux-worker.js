// Same-origin SharedWorker entrypoint required by BareMux 2.x.
// The actual, version-pinned worker implementation is maintained in the
// Neural browser assets branch and imported from jsDelivr.
try {
  importScripts("https://cdn.jsdelivr.net/gh/tbhidkwhy379/mathstudypractice@9a214d5848f9d91a39aa692091bd9904a15e7bb4/baremux/worker.js");
} catch (cdnError) {
  console.warn("[Neural BareMux] CDN worker unavailable; trying the same-origin build.", cdnError);
  importScripts(new URL("public/baremux/worker.js", self.location.href).href);
}
