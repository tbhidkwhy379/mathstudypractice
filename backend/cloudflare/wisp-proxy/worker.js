// Transparent HTTP and WebSocket relay for Neural's Wisp service.
// The browser uses wisp.neural.qzz.io; Render remains the upstream origin.
export default {
  async fetch(request) {
    const url = new URL(request.url);
    url.hostname = "proxy-scramjet-8xz5.onrender.com";
    url.protocol = "https:";
    return fetch(new Request(url.toString(), request));
  }
};
