// PyjamaCam setup assistant: 4 steps (avatar, background, microphone, Google Meet) and live preview.

(() => {
  const $ = (id) => document.getElementById(id);
  const { t } = I18N;

  // Prompt to paste into ChatGPT along with a photo: it produces an avatar in the format the app
  // animates best (front-facing, plain background, clear closed mouth), with nothing to adjust.
  const AVATAR_PROMPT = t("prompt");

  const SCENES = [
    { id: "cozy", label: t("sceneCozy") },
    { id: "loft", label: t("sceneLoft") },
    { id: "office", label: t("sceneOffice") },
    { id: "custom", label: t("sceneCustom"), icon: "🖼️" },
    { id: "solid", label: t("sceneSolid"), icon: "🎨" },
    { id: "green", label: t("sceneGreen"), color: "#00ff00" },
  ];

  let settings;
  let renderer;
  let step = 1;
  const outCtx = $("out").getContext("2d");
  const closedVoice = { level: 0, active: 0, open: 0, shape: "closed" };

  // ---------------------------------------------------------------- saving
  let saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => Store.saveSettings(settings), 150);
  }

  function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => (t.hidden = true), msg.length > 60 ? 6000 : 2600);
  }

  // ---------------------------------------------------------------- avatar
  const exampleBlob = async () => (await fetch("assets/example-avatar.png")).blob();

  async function loadAvatar({ fresh = false } = {}) {
    const blob = (await Store.loadFile("avatar")) || (await exampleBlob());
    const av = await renderer.setAvatar(blob, { fresh });
    $("thumb").src = URL.createObjectURL(blob);
    const status = $("avatarStatus");
    status.className = "note";
    if (settings.mouth.auto === false) {
      status.textContent = t("statusNoMouth");
      status.classList.add("warn");
    } else if (settings.cutout && !av.hasCutout) {
      status.textContent = t("statusNoCutout");
      status.classList.add("warn");
    } else if (settings.hasAvatar) {
      status.textContent = t("statusReady");
      status.classList.add("ok");
    } else {
      status.textContent = t("statusExample");
    }
    save();
  }

  async function useFile(file) {
    if (!file || !file.type.startsWith("image/")) return toast(t("notImage"));
    await Store.saveFile("avatar", file);
    settings.hasAvatar = true;
    await loadAvatar({ fresh: true });
    syncControls();
    if (settings.mouth.auto !== false) toast(t("avatarAdded"));
  }

  // ---------------------------------------------------------------- background
  function buildSceneCards() {
    const box = $("scenes");
    for (const sc of SCENES) {
      const b = document.createElement("button");
      b.className = "scene";
      b.dataset.scene = sc.id;
      const def = SceneKit.scenes[sc.id];
      if (def) {
        const thumb = def.build({ neonText: "HELLO" }).far; // 320x180 preview of the scene
        thumb.removeAttribute("style");
        b.append(thumb);
      } else {
        const sw = document.createElement("span");
        sw.className = "swatch";
        sw.style.background = sc.color || "#2a2c33";
        sw.textContent = sc.icon || "";
        b.append(sw);
      }
      b.append(sc.label);
      b.addEventListener("click", () => {
        settings.scene = sc.id;
        renderer.setSettings(settings);
        syncControls();
        save();
      });
      box.append(b);
    }
  }

  // ---------------------------------------------------------------- controls
  const SLIDERS = {
    tolerance: (v) => v,
    zoom: (v) => `${Math.round(v * 100)} %`,
    offsetY: null,
    gain: (v) => `x${v}`,
  };

  function syncControls() {
    for (const [id, fmt] of Object.entries(SLIDERS)) {
      $(id).value = settings[id];
      if (fmt) $(`${id}Val`).textContent = fmt(settings[id]);
    }
    $("cutout").checked = settings.cutout;
    $("toleranceRow").hidden = !settings.cutout;
    $("neonText").value = settings.neonText;
    $("mirror").checked = settings.mirror;
    $("bgColor").value = settings.bgColor;
    $("neonRow").hidden = settings.scene !== "cozy";
    $("bgFileRow").hidden = settings.scene !== "custom";
    $("colorRow").hidden = settings.scene !== "solid";
    for (const b of document.querySelectorAll(".scene")) b.classList.toggle("selected", b.dataset.scene === settings.scene);
  }

  function goTo(n) {
    step = Math.max(1, Math.min(4, n));
    for (const el of document.querySelectorAll(".step")) el.hidden = Number(el.dataset.step) !== step;
    for (const b of document.querySelectorAll(".stepper button")) {
      const k = Number(b.dataset.step);
      b.classList.toggle("current", k === step);
      b.classList.toggle("done", k < step);
    }
    $("prevBtn").style.visibility = step === 1 ? "hidden" : "visible";
    $("nextBtn").textContent = step === 4 ? t("done") : t("next");
  }

  function bindUi() {
    $("promptText").value = AVATAR_PROMPT;
    $("copyPrompt").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(AVATAR_PROMPT);
      } catch {
        $("promptText").closest("details").open = true;
        $("promptText").select();
        document.execCommand("copy");
      }
      $("copyPrompt").textContent = t("copied");
      setTimeout(() => ($("copyPrompt").textContent = t("copyPrompt")), 2500);
    });

    $("fileInput").addEventListener("change", () => useFile($("fileInput").files[0]));
    $("exampleBtn").addEventListener("click", async () => {
      await Store.saveFile("avatar", null);
      settings.hasAvatar = false;
      await loadAvatar({ fresh: true });
      syncControls();
    });

    let dragDepth = 0;
    window.addEventListener("dragenter", (e) => { e.preventDefault(); dragDepth++; document.body.classList.add("dragging"); });
    window.addEventListener("dragleave", () => { if (--dragDepth <= 0) { dragDepth = 0; document.body.classList.remove("dragging"); } });
    window.addEventListener("dragover", (e) => e.preventDefault());
    window.addEventListener("drop", (e) => {
      e.preventDefault();
      dragDepth = 0;
      document.body.classList.remove("dragging");
      if (step !== 1) goTo(1);
      useFile(e.dataTransfer.files[0]);
    });

    let rebuild = null;
    for (const id of Object.keys(SLIDERS)) {
      $(id).addEventListener("input", () => {
        settings[id] = parseFloat($(id).value);
        if (SLIDERS[id]) $(`${id}Val`).textContent = SLIDERS[id](settings[id]);
        if (id === "tolerance") {
          clearTimeout(rebuild);
          rebuild = setTimeout(() => loadAvatar(), 250);
        } else save();
      });
    }
    $("cutout").addEventListener("change", async () => {
      settings.cutout = $("cutout").checked;
      Object.assign(settings, { zoom: 1, offsetX: 0, offsetY: 0 });
      await loadAvatar();
      syncControls();
    });

    $("mirror").addEventListener("change", () => {
      settings.mirror = $("mirror").checked;
      save();
    });
    $("neonText").addEventListener("input", () => {
      settings.neonText = $("neonText").value;
      save();
    });
    $("bgColor").addEventListener("input", () => { settings.bgColor = $("bgColor").value; save(); });
    $("bgFile").addEventListener("change", async () => {
      const f = $("bgFile").files[0];
      if (!f) return;
      await Store.saveFile("background", f);
      await renderer.setBackground(f);
    });

    $("micBtn").addEventListener("click", async () => {
      if (Voice.running) return;
      try {
        await Voice.start();
        $("micBtn").hidden = true;
        $("micOn").hidden = false;
        $("previewNote").textContent = t("previewLive");
      } catch (err) {
        console.error(err);
        $("micBtn").textContent = t("micDenied");
      }
    });

    for (const b of document.querySelectorAll(".stepper button")) b.addEventListener("click", () => goTo(Number(b.dataset.step)));
    $("prevBtn").addEventListener("click", () => goTo(step - 1));
    $("nextBtn").addEventListener("click", () => {
      if (step === 4) return toast(t("allSet"));
      goTo(step + 1);
    });
    $("noExtension").hidden = Store.isExtension;
    if (!Store.isExtension) bindInstallGuide();
  }

  // Shown when the page runs outside the extension: pick a browser, get its install steps.
  function bindInstallGuide() {
    const box = $("noExtension");
    const choose = (browser) => {
      for (const b of box.querySelectorAll("[data-browser]")) b.setAttribute("aria-checked", String(b.dataset.browser === browser));
      for (const ol of box.querySelectorAll(".install-steps")) ol.hidden = ol.dataset.for !== browser;
    };
    for (const b of box.querySelectorAll("[data-browser]")) b.addEventListener("click", () => choose(b.dataset.browser));
    for (const b of box.querySelectorAll("[data-copy]")) {
      b.addEventListener("click", async () => {
        await navigator.clipboard.writeText(b.dataset.copy);
        b.textContent = t("copied");
        setTimeout(() => (b.textContent = t("copy")), 1600);
      });
    }
    choose(/firefox\//i.test(navigator.userAgent) ? "firefox" : "chrome");
  }

  // ---------------------------------------------------------------- rendering
  function frame(now) {
    const voice = Voice.running ? Voice.update(now, settings.gate, settings.gain) : closedVoice;
    renderer.render(now, voice);
    outCtx.drawImage(renderer.canvas, 0, 0);
    if (Voice.running) {
      $("meterFill").style.transform = `scaleX(${voice.level.toFixed(3)})`;
      $("shapeText").textContent = t("mouthLabel", { shape: t(`shape.${voice.shape}`) });
    }
    requestAnimationFrame(frame);
  }

  // Optional personal preset: if a personal/ folder sits next to the app (git-ignored),
  // its avatar.png and settings.json are imported on first launch.
  async function importPerso() {
    try {
      const extraText = await fetch("personal/settings.json").then((r) => (r.ok ? r.text() : "{}")).catch(() => "{}");
      if (!settings.persoImported) {
        const res = await fetch("personal/avatar.png");
        if (!res.ok) return;
        await Store.saveFile("avatar", await res.blob());
        Object.assign(settings, { hasAvatar: true, persoImported: true, mouth: null, style: null });
      }
      // settings.json is (re)applied whenever its content changes
      if (settings.persoSettings === extraText) return;
      Object.assign(settings, JSON.parse(extraText), { persoSettings: extraText });
      await Store.saveSettings(settings);
    } catch {
      // no personal folder: regular setup
    }
  }

  // Extension loaded from a folder: if the files on disk changed (new version), reload the
  // extension automatically instead of asking for a click in chrome://extensions.
  async function selfUpdate() {
    const api = globalThis.browser || globalThis.chrome;
    if (!Store.isExtension || !api.runtime || !api.runtime.reload) return false;
    try {
      const disk = await (await fetch("manifest.json", { cache: "no-store" })).json();
      if (disk.version === api.runtime.getManifest().version) return false;
      await api.storage.local.set({ justUpdated: disk.version });
      api.runtime.reload(); // the assistant reopens right after
      return true;
    } catch {
      return false;
    }
  }

  async function showUpdateNotice() {
    const api = globalThis.browser || globalThis.chrome;
    if (!Store.isExtension) return;
    const { justUpdated } = await api.storage.local.get("justUpdated");
    if (!justUpdated) return;
    await api.storage.local.remove("justUpdated");
    toast(t("updated", { version: justUpdated }));
  }

  async function init() {
    I18N.apply();
    const webext = globalThis.browser || globalThis.chrome;
    if (webext && webext.runtime && webext.runtime.getManifest) $("version").textContent = `v${webext.runtime.getManifest().version}`;
    if (await selfUpdate()) return;
    settings = await Store.loadSettings();
    await importPerso();
    renderer = AvatarRenderer.create({ width: 1920, height: 1080, settings });
    buildSceneCards();
    bindUi();
    await renderer.setBackground(await Store.loadFile("background"));
    await loadAvatar();
    syncControls();
    goTo(settings.hasAvatar ? 4 : 1); // already set up: go straight to the Meet step
    requestAnimationFrame(frame);
    showUpdateNotice();
    document.body.dataset.ready = "1";
    window.dispatchEvent(new Event("pyjamacam-ready"));
  }

  init();
})();
