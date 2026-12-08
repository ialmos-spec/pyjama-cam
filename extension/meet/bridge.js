// Isolated world of the Meet page: reads the extension settings and forwards them
// to the page script (camera.js), on request and whenever they change.
(() => {
  const api = globalThis.browser || globalThis.chrome;
  const toBlob = (url) => {
    const [head, body] = url.split(",");
    const bin = atob(body);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: head.slice(5).split(";")[0] });
  };

  async function send() {
    const d = await api.storage.local.get(["settings", "avatar", "background"]);
    let avatar = d.avatar ? toBlob(d.avatar) : null;
    if (!avatar) avatar = await (await fetch(api.runtime.getURL("assets/example-avatar.png"))).blob();
    window.postMessage({
      __pyjamacam: "config",
      settings: d.settings || null,
      avatar,
      background: d.background ? toBlob(d.background) : null,
    }, location.origin);
  }

  window.addEventListener("message", (e) => {
    if (e.source === window && e.data && e.data.__pyjamacam === "hello") send();
  });
  api.storage.onChanged.addListener((changes, area) => { if (area === "local") send(); });
  send();
})();
