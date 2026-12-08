// Inside the Google Meet page: adds a "PyjamaCam" camera to the camera list.
// When Meet picks it, it gets the avatar video (a canvas driven by your voice)
// instead of the webcam. Other cameras are left untouched.

(() => {
  const md = navigator.mediaDevices;
  if (!md || window.__pyjamacamCamera) return;
  window.__pyjamacamCamera = true;

  const DEVICE_ID = "pyjamacam-virtual-camera";
  const LABEL = "PyjamaCam";
  // Until the site has been granted camera access, browsers (Firefox especially) list the real
  // webcam with an empty id and label, so Meet hides it. Since Meet only ever opens PyjamaCam,
  // that access is never granted. This placeholder lets the user pick the real webcam anyway:
  // selecting it triggers the browser's permission prompt, after which the real device shows up.
  const REAL_ID = "pyjamacam-system-webcam";
  const REAL_LABEL = (navigator.language || "").toLowerCase().startsWith("fr") ? "Webcam de l'ordinateur" : "Computer webcam";
  const FPS = 30;
  const origGetUserMedia = md.getUserMedia.bind(md);
  const origEnumerate = md.enumerateDevices.bind(md);

  // ---------------------------------------------------------------- settings from the extension
  let config = null;
  let configReady;
  const configPromise = new Promise((r) => (configReady = r));
  window.addEventListener("message", (e) => {
    if (e.source !== window || !e.data || e.data.__pyjamacam !== "config") return;
    config = e.data;
    configReady();
    if (engine) applyConfig();
  });
  window.postMessage({ __pyjamacam: "hello" }, location.origin);

  // ---------------------------------------------------------------- engine (created on first request)
  let engine = null; // { renderer, settings, avatarKey, bgKey }
  let loopTimer = null;
  let liveTracks = 0;
  let stopTimer = null;

  async function applyConfig() {
    const settings = { ...Store.DEFAULTS, ...(config.settings || {}) };
    engine.renderer.setSettings(settings);
    const avatarKey = `${config.avatar.size}|${settings.cutout}|${settings.tolerance}`;
    if (avatarKey !== engine.avatarKey) {
      engine.avatarKey = avatarKey;
      await engine.renderer.setAvatar(config.avatar);
    }
    const bgKey = config.background ? config.background.size : 0;
    if (bgKey !== engine.bgKey) {
      engine.bgKey = bgKey;
      await engine.renderer.setBackground(config.background);
    }
    engine.settings = settings;
  }

  async function ensureEngine() {
    await configPromise;
    if (!engine) {
      const settings = { ...Store.DEFAULTS, ...(config.settings || {}) };
      engine = { renderer: AvatarRenderer.create({ width: 1280, height: 720, settings }), settings, avatarKey: "", bgKey: -1 };
      await applyConfig();
    }
    if (!Voice.running) {
      try {
        const mic = await origGetUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false } });
        await Voice.start(mic);
      } catch (err) {
        console.warn("[PyjamaCam] microphone unavailable, the mouth will stay closed", err);
      }
    }
    if (!loopTimer) loop();
  }

  // setTimeout rather than requestAnimationFrame: keeps running when the Meet tab is in the background
  function loop() {
    const now = performance.now();
    const s = engine.settings;
    const voice = Voice.running && !meetMicOff() ? Voice.update(now, s.gate, s.gain) : { level: 0, active: 0, open: 0, shape: "closed" };
    engine.renderer.render(now, voice);
    loopTimer = setTimeout(loop, 1000 / FPS);
  }

  function release() {
    liveTracks = Math.max(0, liveTracks - 1);
    if (liveTracks > 0) return;
    clearTimeout(stopTimer);
    stopTimer = setTimeout(() => {
      if (liveTracks > 0) return;
      clearTimeout(loopTimer);
      loopTimer = null;
      Voice.stop();
    }, 1500);
  }

  async function avatarTrack() {
    await ensureEngine();
    clearTimeout(stopTimer);
    const track = engine.renderer.canvas.captureStream(FPS).getVideoTracks()[0];
    liveTracks++;
    // Meet recognizes the selected camera from these values
    const settings = track.getSettings.bind(track);
    track.getSettings = () => ({ ...settings(), deviceId: DEVICE_ID, groupId: DEVICE_ID, width: 1280, height: 720, frameRate: FPS });
    track.getCapabilities = () => ({ deviceId: DEVICE_ID, groupId: DEVICE_ID, width: { min: 1, max: 1280 }, height: { min: 1, max: 720 }, frameRate: { min: 1, max: FPS } });
    track.applyConstraints = async () => {};
    Object.defineProperty(track, "label", { value: LABEL });
    const stop = track.stop.bind(track);
    let stopped = false;
    track.stop = () => {
      if (!stopped) { stopped = true; release(); }
      stop();
    };
    return track;
  }

  // ---------------------------------------------------------------- follow Meet's mute button
  // PyjamaCam listens to its own copy of the microphone, so without this the avatar would keep
  // talking while you are muted in Meet. Meet mutes by disabling or stopping the microphone
  // tracks it got from getUserMedia: track those (and their clones) and keep the mouth closed
  // when none of them is live and enabled. Until Meet has opened a microphone, nothing changes.
  const meetMics = new Set();
  let sawMeetMic = false;
  function watchMeetAudio(stream) {
    for (const t of stream.getAudioTracks()) { meetMics.add(t); sawMeetMic = true; }
    return stream;
  }
  const origClone = MediaStreamTrack.prototype.clone;
  MediaStreamTrack.prototype.clone = function () {
    const copy = origClone.call(this);
    if (meetMics.has(this)) meetMics.add(copy);
    return copy;
  };
  function meetMicOff() {
    if (!sawMeetMic) return false;
    for (const t of meetMics) {
      if (t.readyState === "ended") meetMics.delete(t);
      else if (t.enabled) return false;
    }
    return true;
  }

  // ---------------------------------------------------------------- interception
  function requestedIds(video) {
    if (!video || typeof video !== "object" || !video.deviceId) return [];
    const d = video.deviceId;
    if (typeof d === "string") return [d];
    if (Array.isArray(d)) return d;
    const out = [];
    for (const k of ["exact", "ideal"]) {
      if (typeof d[k] === "string") out.push(d[k]);
      else if (Array.isArray(d[k])) out.push(...d[k]);
    }
    return out;
  }

  function withoutDeviceId(video) {
    if (!video || typeof video !== "object") return true;
    const { deviceId, ...rest } = video;
    return Object.keys(rest).length ? rest : true;
  }

  function deviceInfo(info) {
    const d = Object.create(MediaDeviceInfo.prototype);
    for (const [k, v] of Object.entries(info)) Object.defineProperty(d, k, { value: v, enumerable: true });
    Object.defineProperty(d, "toJSON", { value: () => info });
    return d;
  }

  md.getUserMedia = async function (constraints) {
    const ids = constraints ? requestedIds(constraints.video) : [];
    if (ids.includes(REAL_ID)) {
      // placeholder for the real webcam: let the browser pick it (and ask for permission)
      return watchMeetAudio(await origGetUserMedia({ ...constraints, video: withoutDeviceId(constraints.video) }));
    }
    if (!ids.includes(DEVICE_ID)) return watchMeetAudio(await origGetUserMedia(constraints));
    const tracks = [await avatarTrack()];
    if (constraints.audio) tracks.unshift(...watchMeetAudio(await origGetUserMedia({ audio: constraints.audio })).getAudioTracks());
    return new MediaStream(tracks);
  };

  md.enumerateDevices = async function () {
    const devices = [];
    let unnamed = 0;
    for (const d of await origEnumerate()) {
      if (d.kind === "videoinput" && !d.label) {
        // real webcam hidden until permission is granted (empty label, sometimes empty id too):
        // expose it with a readable name so it can be selected, which triggers the permission prompt
        if (!d.deviceId && unnamed) continue;
        unnamed++;
        const id = d.deviceId || REAL_ID;
        devices.push(deviceInfo({ deviceId: id, groupId: d.groupId || id, kind: "videoinput", label: unnamed > 1 ? `${REAL_LABEL} ${unnamed}` : REAL_LABEL }));
      } else devices.push(d);
    }
    devices.push(deviceInfo({ deviceId: DEVICE_ID, groupId: DEVICE_ID, kind: "videoinput", label: LABEL }));
    return devices;
  };
})();
