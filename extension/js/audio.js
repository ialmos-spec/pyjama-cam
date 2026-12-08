// Microphone → mouth shape. Volume (RMS) drives how open it is, timbre (spectral centroid)
// tells O (low), A (mid) and E/I (high) apart, high-frequency energy catches sibilants.

(() => {
  let analyser = null;
  let samples = null;
  let freqData = null;
  let stream = null;

  const state = {
    level: 0,        // smoothed volume, for the level meter (0..1)
    active: 0,       // speech above the gate (0..1), drives body motion
    open: 0,         // fast mouth opening (0..1)
    shape: "closed",
    shapeSince: 0,
    env: 0,
    centroidMean: 1300,
  };

  // relative width and height of each shape, for the "smooth" mouth
  const SMOOTH = { closed: [1, 0], small: [0.85, 0.22], mid: [0.9, 0.5], wide: [1, 0.95], E: [1.15, 0.32], O: [0.62, 0.55], O2: [0.68, 0.9] };

  // stream: an already open microphone (in Meet, the extension opens it itself)
  async function start(existing) {
    stream = existing || (await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false },
      video: false,
    }));
    const ctx = new AudioContext();
    // the browser may require a click before audio can start
    if (ctx.state !== "running") {
      ctx.resume().catch(() => {});
      const resume = () => ctx.resume();
      for (const ev of ["pointerdown", "keydown"]) window.addEventListener(ev, resume, { once: true, capture: true });
    }
    const src = ctx.createMediaStreamSource(stream);
    analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.5;
    samples = new Float32Array(analyser.fftSize);
    freqData = new Float32Array(analyser.frequencyBinCount);
    src.connect(analyser);
    api.context = ctx;
  }

  function stop() {
    if (stream) stream.getTracks().forEach((t) => t.stop());
    if (api.context) api.context.close().catch(() => {});
    stream = analyser = null;
  }

  function readVolume(gain) {
    if (!analyser) return 0;
    analyser.getFloatTimeDomainData(samples);
    let sum = 0;
    for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
    return Math.min(1, Math.sqrt(sum / samples.length) * gain);
  }

  function readTimbre() {
    if (!analyser) return { centroid: state.centroidMean, sib: 0 };
    analyser.getFloatFrequencyData(freqData);
    const binHz = analyser.context.sampleRate / analyser.fftSize;
    let num = 0, den = 0, hi = 0;
    for (let i = 1; i < freqData.length; i++) {
      const f = i * binHz;
      if (f < 150) continue;
      const p = Math.pow(10, freqData[i] / 10);
      if (f < 5000) { num += f * p; den += p; }
      else if (f < 10000) hi += p;
    }
    return { centroid: den > 0 ? num / den : state.centroidMean, sib: den > 0 ? hi / den : 0 };
  }

  function chooseShape(open, rel, sib) {
    if (open <= 0) return "closed";
    if (sib > 0.6 && open < 0.5) return "E";
    if (open < 0.1) return "small";
    if (rel > 1.22) return "E";
    if (rel < 0.82) return open > 0.45 ? "O2" : "O";
    return open < 0.35 ? "mid" : "wide";
  }

  function update(now, gate, gain) {
    const vol = readVolume(gain);
    state.level += (vol - state.level) * (vol > state.level ? 0.5 : 0.15);
    state.active = Math.max(0, (state.level - gate) / (1 - gate));
    // fast envelope: the mouth follows syllables and closes between them
    state.env += (vol - state.env) * (vol > state.env ? 0.7 : 0.35);
    state.open = Math.max(0, (state.env - gate) / (1 - gate));
    const { centroid, sib } = readTimbre();
    if (state.open > 0.05) state.centroidMean += (centroid - state.centroidMean) * 0.02;
    const next = chooseShape(state.open, centroid / state.centroidMean, sib);
    const hold = next === "closed" ? 50 : 75; // avoids flicker
    if (next !== state.shape && now - state.shapeSince > hold) {
      state.shape = next;
      state.shapeSince = now;
    }
    return state;
  }

  const api = {
    start,
    stop,
    update,
    context: null,
    get running() { return !!analyser; },
    state,
    SMOOTH,
  };
  window.Voice = api;
})();
