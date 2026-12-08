// Rendering engine: background scene + animated avatar, drawn into a canvas.
// Used by the setup assistant (preview) and inside Google Meet (virtual camera).

(() => {
  const makeCanvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

  function create({ width = 1920, height = 1080, settings } = {}) {
    const W = width, H = height;
    const px = W / 1920; // settings (blur...) are expressed for 1080p
    const canvas = makeCanvas(W, H);
    const ctx = canvas.getContext("2d");

    let s = settings;
    let avatar = null, tinted = null, colors = null, neck = null, avatarLayer = null;
    let scene = null, sceneKey = "", customBg = null, cacheKey = "";
    const smoothDraw = AvatarKit.makeSmoothMouth();
    const smooth = { w: 1, h: 0 };
    let talk = 0;
    let nextBlink = 2500, blinkUntil = 0;

    const sceneCache = makeCanvas(W, H);
    const fx = makeCanvas(SceneKit.W, SceneKit.H);
    const vignette = makeCanvas(W, H);
    {
      const g = vignette.getContext("2d");
      const grad = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.62);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(1, "rgba(10,4,2,0.4)");
      g.fillStyle = grad;
      g.fillRect(0, 0, W, H);
    }

    const tint = () => (avatar && avatar.hasCutout && SceneKit.scenes[s.scene] ? SceneKit.scenes[s.scene].tint : [1, 1, 1]);

    // Recompute what depends on the scene (tint) and on the mouth (neck split).
    function refresh() {
      if (!avatar) return;
      tinted = AvatarKit.applyTint(avatar.cut, tint());
      colors = AvatarKit.mouthColors(tinted, s.mouth, tint());
      const b = avatar.bbox, m = s.mouth;
      const cut = Math.round(m.y + (b.y + b.h - m.y) * 0.35);
      const d = avatar.cut.getContext("2d").getImageData(0, Math.min(cut, avatar.cut.height - 1), avatar.cut.width, 1).data;
      let xl = -1, xr = -1;
      for (let x = 0; x < avatar.cut.width; x++) if (d[x * 4 + 3] > 20) { if (xl < 0) xl = x; xr = x; }
      neck = {
        cut,
        pivotX: xl >= 0 ? (xl + xr) / 2 : m.x + m.w / 2,
        overlap: Math.max(8, Math.round(avatar.source.height * 0.02)),
      };
    }

    // fresh = new image: mouth re-detected and framing reset
    async function setAvatar(blob, { fresh = false } = {}) {
      avatar = await AvatarKit.prepare(blob, s);
      if (fresh || !s.mouth) {
        s.mouth = AvatarKit.detectMouth(avatar);
        s.style = null;
        if (fresh) Object.assign(s, { zoom: 1, offsetX: 0, offsetY: 0 });
      }
      if (!s.style) s.style = avatar.isPixel ? "pixel" : "smooth";
      avatarLayer = makeCanvas(avatar.source.width, avatar.source.height);
      refresh();
      return avatar;
    }

    async function setBackground(blob) {
      customBg = blob ? await createImageBitmap(blob) : null;
      cacheKey = "";
    }

    function setSettings(next) {
      const sceneChanged = next.scene !== s.scene;
      s = next;
      if (sceneChanged || avatar) refresh();
    }

    // ---- static scene, blurred once then cached
    function ensureScene() {
      const def = SceneKit.scenes[s.scene];
      const key = def ? `${s.scene}|${s.neonText}` : s.scene;
      if (key !== sceneKey) {
        scene = def ? def.build({ neonText: s.neonText }) : null;
        sceneKey = key;
        cacheKey = "";
      }
      const ck = `${key}|${s.dof}|${s.bgColor}|${customBg ? customBg.width : 0}`;
      if (ck === cacheKey) return;
      cacheKey = ck;
      const g = sceneCache.getContext("2d");
      g.clearRect(0, 0, W, H);
      if (scene) {
        blurred(g, scene.far, s.dof * px, false);
        blurred(g, scene.mid, s.dof * 0.4 * px, false);
      } else if (s.scene === "custom" && customBg) {
        blurred(g, customBg, s.dof * px, true);
      } else {
        g.fillStyle = s.scene === "green" ? "#00ff00" : s.bgColor;
        g.fillRect(0, 0, W, H);
      }
    }

    function blurred(g, src, blur, cover) {
      let w = W, h = H, x = 0, y = 0;
      if (cover) {
        const k = Math.max(W / src.width, H / src.height);
        w = src.width * k;
        h = src.height * k;
        x = (W - w) / 2;
        y = (H - h) / 2;
      }
      g.imageSmoothingEnabled = cover;
      if (blur > 0) {
        const m = Math.ceil(blur * 3); // overdraw a bit to avoid dark blurred edges
        g.filter = `blur(${blur}px)`;
        g.drawImage(src, x - m, y - m, w + 2 * m, h + 2 * m);
        g.filter = "none";
      } else {
        g.drawImage(src, x, y, w, h);
      }
    }

    // ---- avatar
    function layout() {
      const src = avatar.source, b = avatar.bbox;
      if (!avatar.hasCutout) {
        const k = s.zoom * Math.max(W / src.width, H / src.height);
        return { k, x: (W - src.width * k) / 2 + s.offsetX * W, y: (H - src.height * k) / 2 + s.offsetY * H };
      }
      const k = (s.zoom * H * 0.95) / b.h; // the bust slightly overflows the bottom
      return { k, x: W * (0.5 + s.offsetX) - (b.x + b.w / 2) * k, y: H * (0.08 + s.offsetY) - b.y * k };
    }

    function drawAvatar(t, voice) {
      const g = avatarLayer.getContext("2d");
      g.clearRect(0, 0, avatarLayer.width, avatarLayer.height);
      g.drawImage(tinted, 0, 0);
      if (s.style === "pixel") {
        AvatarKit.drawPixelMouth(g, s.mouth, voice.shape, colors);
      } else {
        const [wf, hf] = Voice.SMOOTH[voice.shape];
        const target = hf * (0.7 + 0.3 * Math.min(1, voice.open * 2));
        smooth.w += (wf - smooth.w) * 0.35;
        smooth.h += (target - smooth.h) * 0.4;
        smoothDraw(g, tinted, s.mouth, smooth.h, smooth.w, colors);
      }

      // optional blinking: s.eyes lists the eye boxes (set through personal/settings.json)
      if (s.eyes && s.eyes.length) {
        if (t * 1000 > nextBlink) {
          blinkUntil = t * 1000 + 130;
          nextBlink = t * 1000 + 2500 + Math.random() * 4000;
        }
        if (t * 1000 < blinkUntil) {
          for (const e of s.eyes) {
            g.fillStyle = colors.skin; // eyelid
            g.fillRect(e.x, e.y, e.w, e.h);
            g.fillStyle = colors.d; // lash line
            g.fillRect(e.x, e.y + e.h / 2, e.w, e.h / 2);
          }
        }
      }

      // breathing, sway, and a slight nod while talking
      const { k, x, y } = layout();
      const m = avatar.hasCutout ? s.motion : 0;
      talk += (Math.min(1, voice.active * 2) - talk) * 0.04;
      const breath = Math.sin((t * 2 * Math.PI) / 4.5);
      const sway = Math.sin((t * 2 * Math.PI) / 7.5);
      const unit = H / 216;
      const bx = Math.round(x + sway * unit * m);
      const by = Math.round(y + (breath * unit - talk * unit * 0.6) * m);
      const headDY = (breath * 2 - talk * 2) * m * px;
      const nod = Math.sin(t * 3.2) * 0.45 + Math.sin(t * 1.7) * 0.25;
      const angle = ((sway * 0.5 + talk * (nod + 0.3)) * m * Math.PI) / 180;

      const AW = avatarLayer.width, AH = avatarLayer.height;
      const { cut, pivotX, overlap } = neck;
      ctx.imageSmoothingEnabled = !avatar.isPixel;
      ctx.drawImage(avatarLayer, 0, cut, AW, AH - cut, bx, by + cut * k, AW * k, (AH - cut) * k);
      ctx.save();
      ctx.translate(bx + pivotX * k, by + cut * k + headDY);
      ctx.rotate(angle);
      ctx.imageSmoothingEnabled = !avatar.isPixel || Math.abs(angle) > 0.0004;
      ctx.drawImage(avatarLayer, 0, 0, AW, cut + overlap, -pivotX * k, -cut * k, AW * k, (cut + overlap) * k);
      ctx.restore();
      ctx.imageSmoothingEnabled = false;
    }

    function render(now, voice) {
      const t = now / 1000;
      ensureScene();
      // mirror: compensates Meet mirroring your own self-view
      ctx.setTransform(s.mirror ? -1 : 1, 0, 0, 1, s.mirror ? W : 0, 0);
      ctx.drawImage(sceneCache, 0, 0);
      if (scene) {
        const g = fx.getContext("2d");
        scene.drawFarFx(g, t);
        scene.drawMidFx(g, t);
        ctx.imageSmoothingEnabled = s.dof > 0;
        ctx.drawImage(fx, 0, 0, W, H);
        ctx.imageSmoothingEnabled = false;
      }
      if (avatar) drawAvatar(t, voice);
      if (scene || s.scene === "custom") ctx.drawImage(vignette, 0, 0);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }

    return {
      canvas,
      setAvatar,
      setBackground,
      setSettings,
      refresh,
      render,
      get avatar() { return avatar; },
    };
  }

  window.AvatarRenderer = { create };
})();
