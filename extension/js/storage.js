// Local storage. In the extension: chrome.storage (also readable from the Meet tab).
// Outside the extension (plain web page): localStorage + IndexedDB. Nothing leaves the computer.

(() => {
  const DEFAULTS = {
    mouth: null,      // { x, y, w, h } in pixels of the normalized image (auto-detected)
    style: null,      // "pixel" | "smooth" (auto-detected)
    cutout: true,     // remove the image's plain background
    tolerance: 40,
    scene: "cozy",
    neonText: "HELLO",
    bgColor: "#1d1e24",
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    dof: 2.5,
    gate: 0.03,
    gain: 6,
    motion: 1,
    mirror: false,    // flipped output (to see yourself the right way round in Meet)
    hasAvatar: false, // the user dropped their own image
    eyes: null,       // optional eye boxes [{ x, y, w, h }] for blinking (personal/settings.json)
  };

  // Firefox exposes "browser", Chrome "chrome" (inside the Meet page, neither: local fallback)
  const webext = globalThis.browser || globalThis.chrome;
  const ext = webext && webext.storage && webext.storage.local ? webext.storage.local : null;

  const blobToDataUrl = (blob) =>
    new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(r.error);
      r.readAsDataURL(blob);
    });

  function dataUrlToBlob(url) {
    const [head, body] = url.split(",");
    const bin = atob(body);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: head.slice(5).split(";")[0] });
  }

  // ---- fallback outside the extension
  const SETTINGS_KEY = "pyjamacam:settings";
  function idb(mode, fn) {
    return new Promise((resolve, reject) => {
      const open = indexedDB.open("pyjamacam", 1);
      open.onupgradeneeded = () => open.result.createObjectStore("files");
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const t = open.result.transaction("files", mode);
        const req = fn(t.objectStore("files"));
        t.oncomplete = () => resolve(req && req.result);
        t.onerror = () => reject(t.error);
      };
    });
  }

  window.Store = {
    DEFAULTS,
    isExtension: !!ext,
    dataUrlToBlob,

    async loadSettings() {
      try {
        const saved = ext
          ? (await ext.get("settings")).settings
          : JSON.parse(localStorage.getItem(SETTINGS_KEY) || "null");
        return { ...DEFAULTS, ...(saved || {}) };
      } catch {
        return { ...DEFAULTS };
      }
    },
    async saveSettings(settings) {
      if (ext) await ext.set({ settings });
      else localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    },

    async saveFile(key, blob) {
      if (ext) return blob ? ext.set({ [key]: await blobToDataUrl(blob) }) : ext.remove(key);
      return idb("readwrite", (s) => (blob ? s.put(blob, key) : s.delete(key)));
    },
    async loadFile(key) {
      try {
        if (ext) {
          const url = (await ext.get(key))[key];
          return url ? dataUrlToBlob(url) : null;
        }
        return (await idb("readonly", (s) => s.get(key))) || null;
      } catch {
        return null;
      }
    },
  };
})();
