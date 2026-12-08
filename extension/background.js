// Toolbar icon click (or first install): opens the PyjamaCam assistant.
// Works in Chrome (service worker) and Firefox (background script).
const api = globalThis.browser || globalThis.chrome;
const APP = api.runtime.getURL("index.html");

async function openApp() {
  let tab = null;
  try {
    [tab] = await api.tabs.query({ url: APP });
  } catch {
    // Firefox without the "tabs" permission: just open a new tab
  }
  if (tab) {
    await api.tabs.update(tab.id, { active: true });
    await api.windows.update(tab.windowId, { focused: true });
  } else {
    await api.tabs.create({ url: APP });
  }
}

api.action.onClicked.addListener(openApp);
api.runtime.onInstalled.addListener(async (d) => {
  if (d.reason === "install") return openApp();
  // reloaded by the assistant to switch to a new version: reopen it
  const { justUpdated } = await api.storage.local.get("justUpdated");
  if (justUpdated) openApp();
});
