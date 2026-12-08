// Shared helpers for the pixel-art scenes.
// Each scene is drawn on a 320x180 grid (scaled x6 to 1920x1080) with dithered lighting:
// colors are drawn "flat", then every pixel is multiplied by the light it receives.

(() => {
  const W = 320;
  const H = 180;

  // ---- Utilities ----
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
  const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];

  function rng(seed) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  const toHex = (rgb) =>
    "#" + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const shade = (hex, k) => toHex(hexToRgb(hex).map((v) => v * k));
  const mix = (a, b, t) => {
    const A = hexToRgb(a), B = hexToRgb(b);
    return toHex(A.map((v, i) => v + (B[i] - v) * t));
  };
  const rgba = (hex, a) => {
    const [r, g, b] = hexToRgb(hex);
    return `rgba(${r},${g},${b},${a})`;
  };

  function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  // A layer that knows which pixels are "emissive" (unaffected by lighting).
  class Layer {
    constructor() {
      this.c = makeCanvas(W, H);
      this.g = this.c.getContext("2d");
      this.emissive = new Uint8Array(W * H);
    }
    mark(x, y, w, h, v) {
      for (let j = Math.max(0, y); j < Math.min(H, y + h); j++)
        for (let i = Math.max(0, x); i < Math.min(W, x + w); i++) this.emissive[j * W + i] = v;
    }
    R(x, y, w, h, col) {
      this.g.fillStyle = col;
      this.g.fillRect(x, y, w, h);
      this.mark(x, y, w, h, 0);
    }
    E(x, y, w, h, col) {
      this.g.fillStyle = col;
      this.g.fillRect(x, y, w, h);
      this.mark(x, y, w, h, 1);
    }
    ellipse(cx, cy, rx, ry, col, em = false) {
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
        for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
          const dx = (x + 0.5 - cx) / rx;
          const dy = (y + 0.5 - cy) / ry;
          if (dx * dx + dy * dy <= 1) (em ? this.E : this.R).call(this, x, y, 1, 1, col);
        }
    }
    line(x0, y0, x1, y1, col) {
      const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      for (;;) {
        this.R(x0, y0, 1, 1, col);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) { err += dy; x0 += sx; }
        if (e2 <= dx) { err += dx; y0 += sy; }
      }
    }
  }

  // Dithered (Bayer) lighting: keeps a pixel-art look.
  function applyLighting(layer, lights, ambient, vignette = 0.22) {
    const img = layer.g.getImageData(0, 0, W, H);
    const d = img.data;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        const p = i * 4;
        if (d[p + 3] === 0 || layer.emissive[i]) continue;
        let r = ambient[0], g = ambient[1], b = ambient[2];
        for (const L of lights) {
          const dx = x - L.x, dy = y - L.y;
          const dd = dx * dx + dy * dy;
          if (dd >= L.r * L.r) continue;
          const f = 1 - Math.sqrt(dd) / L.r;
          const k = f * f * L.s;
          r += L.c[0] * k;
          g += L.c[1] * k;
          b += L.c[2] * k;
        }
        const vx = (x - W / 2) / (W / 2), vy = (y - H / 2) / (H / 2);
        const v = 1 - vignette * (vx * vx + vy * vy);
        const t = bayer(x, y);
        const q = (val) => Math.floor(val * v * 9 + t) / 9;
        d[p] = Math.min(255, d[p] * q(r));
        d[p + 1] = Math.min(255, d[p + 1] * q(g));
        d[p + 2] = Math.min(255, d[p + 2] * q(b));
      }
    }
    layer.g.putImageData(img, 0, 0);
  }

  // ---- 3x5 pixel font ----
  const FONT = {
    A: ["010", "101", "111", "101", "101"], B: ["110", "101", "110", "101", "110"],
    C: ["011", "100", "100", "100", "011"], D: ["110", "101", "101", "101", "110"],
    E: ["111", "100", "110", "100", "111"], F: ["111", "100", "110", "100", "100"],
    G: ["011", "100", "101", "101", "011"], H: ["101", "101", "111", "101", "101"],
    I: ["111", "010", "010", "010", "111"], J: ["001", "001", "001", "101", "010"],
    K: ["101", "101", "110", "101", "101"], L: ["100", "100", "100", "100", "111"],
    M: ["101", "111", "111", "101", "101"], N: ["110", "101", "101", "101", "101"],
    O: ["010", "101", "101", "101", "010"], P: ["110", "101", "110", "100", "100"],
    Q: ["010", "101", "101", "110", "011"], R: ["110", "101", "110", "101", "101"],
    S: ["011", "100", "010", "001", "110"], T: ["111", "010", "010", "010", "010"],
    U: ["101", "101", "101", "101", "111"], V: ["101", "101", "101", "101", "010"],
    W: ["101", "101", "111", "111", "101"], X: ["101", "101", "010", "101", "101"],
    Y: ["101", "101", "010", "010", "010"], Z: ["111", "001", "010", "100", "111"],
    0: ["111", "101", "101", "101", "111"], 1: ["010", "110", "010", "010", "111"],
    2: ["110", "001", "010", "100", "111"], 3: ["110", "001", "010", "001", "110"],
    4: ["101", "101", "111", "001", "001"], 5: ["111", "100", "110", "001", "110"],
    6: ["011", "100", "111", "101", "111"], 7: ["111", "001", "010", "010", "010"],
    8: ["111", "101", "111", "101", "111"], 9: ["111", "101", "111", "001", "110"],
    "!": ["1", "1", "1", "0", "1"], "?": ["110", "001", "010", "000", "010"],
    ".": ["0", "0", "0", "0", "1"], ",": ["00", "00", "00", "01", "10"],
    "-": ["000", "000", "111", "000", "000"], ":": ["0", "1", "0", "1", "0"],
    "'": ["1", "1", "0", "0", "0"], '"': ["101", "101", "000", "000", "000"],
    "#": ["101", "111", "101", "111", "101"], "(": ["01", "10", "10", "10", "01"],
    ")": ["10", "01", "01", "01", "10"], "&": ["010", "101", "010", "101", "011"],
    "+": ["000", "010", "111", "010", "000"], "/": ["001", "001", "010", "100", "100"],
    "*": ["000", "101", "010", "101", "000"], "@": ["111", "101", "111", "100", "011"],
    " ": ["00", "00", "00", "00", "00"],
  };
  const glyph = (ch) => FONT[ch] || FONT[" "];
  // Uppercase without accents, unknown characters removed
  const cleanText = (str) =>
    (str || "")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toUpperCase()
      .split("")
      .filter((c) => FONT[c])
      .join("")
      .replace(/\s+/g, " ")
      .trim();
  function textWidth(str, s = 1) {
    let w = 0;
    for (const ch of str) w += (glyph(ch)[0].length + 1) * s;
    return Math.max(0, w - s);
  }
  function text(L, str, x, y, s, col, em = false, collect = null) {
    for (const ch of str) {
      const g = glyph(ch);
      g.forEach((row, j) =>
        [...row].forEach((b, i) => {
          if (b !== "1") return;
          const px = x + i * s, py = y + j * s;
          (em ? L.E : L.R).call(L, px, py, s, s, col);
          if (collect) collect.push([px, py, s]);
        })
      );
      x += (g[0].length + 1) * s;
    }
    return x;
  }
  // Wrap text into lines that fit in maxW pixels (at scale s)
  function wrapText(str, maxW, s) {
    const words = str.split(" ").filter(Boolean);
    const lines = [];
    let cur = "";
    for (const w of words) {
      const next = cur ? cur + " " + w : w;
      if (textWidth(next, s) <= maxW) cur = next;
      else {
        if (cur) lines.push(cur);
        cur = w;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  // ---- Drawing building blocks ----
  function vgrad(L, x, y, w, h, cols) {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const v = (j / Math.max(1, h - 1)) * (cols.length - 1) + bayer(x + i, y + j) - 0.5;
        L.R(x + i, y + j, 1, 1, cols[Math.max(0, Math.min(cols.length - 1, Math.round(v)))]);
      }
  }

  // Cushion: pattern + volume (darker edges, light from the top left) + rounded corners
  function cushion(L, x, y, w, h, colorAt, round = 3, contact = "#33331f") {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const ci = Math.min(i, w - 1 - i), cj = Math.min(j, h - 1 - j);
        if (ci + cj < round) continue;
        const nx = (i / (w - 1)) * 2 - 1, ny = (j / (h - 1)) * 2 - 1;
        const edge = Math.pow(Math.max(Math.abs(nx), Math.abs(ny)), 3);
        const k = 1.1 - 0.34 * edge - 0.12 * ny - 0.06 * nx;
        L.R(x + i, y + j, 1, 1, shade(colorAt(i, j), k));
      }
    if (contact) L.R(x + 2, y + h, w - 4, 1, contact);
  }

  // Frame with bevel and drop shadow; returns the inner area
  function frame(L, x, y, w, h, border, mat = null, shadow = "#3a2620") {
    L.R(x + 2, y + 2, w, h, shadow);
    L.R(x, y, w, h, border);
    L.R(x, y, w, 1, shade(border, 1.4));
    L.R(x, y, 1, h, shade(border, 1.2));
    L.R(x, y + h - 1, w, 1, shade(border, 0.65));
    L.R(x + w - 1, y, 1, h, shade(border, 0.7));
    let inner = { x: x + 1, y: y + 1, w: w - 2, h: h - 2 };
    if (mat) {
      L.R(inner.x, inner.y, inner.w, inner.h, mat);
      L.R(inner.x, inner.y, inner.w, 1, shade(mat, 0.78));
      L.R(inner.x, inner.y, 1, inner.h, shade(mat, 0.85));
      inner = { x: x + 3, y: y + 3, w: w - 6, h: h - 6 };
      L.R(inner.x, inner.y, inner.w, 1, shade(mat, 0.7));
    }
    return inner;
  }

  function candle(L, list, rand, x, y, h, col = "#efe4cc") {
    L.R(x, y, 3, h, col);
    L.R(x, y, 1, h, "#fff6e4");
    L.R(x + 2, y, 1, h, shade(col, 0.8));
    L.R(x + 1, y - 1, 1, 1, "#2a1a10");
    list.push({ x: x + 1, y: y - 2, ph: rand() * 10 });
  }

  function mushroomLamp(L, cx, baseY, stemH, rx, ry) {
    L.R(cx - 2, baseY - stemH, 4, stemH, "#d8c09a");
    L.R(cx - 2, baseY - stemH, 1, stemH, "#ecd8b4");
    L.R(cx + 1, baseY - stemH, 1, stemH, "#b8a07a");
    L.R(cx - 4, baseY - 1, 8, 1, "#c8ac84");
    const top = baseY - stemH;
    for (let y = Math.floor(top - ry); y < top; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - top) / ry;
        if (dx * dx + dy * dy <= 1) L.E(x, y, 1, 1, dy > -0.35 ? "#ffe2b8" : dy > -0.75 ? "#ffcf98" : "#f0b478");
      }
    L.E(Math.round(cx - rx), top, Math.round(rx * 2) + 1, 1, "#fff2d8");
  }

  function leafy(L, rand, list, palette = ["#2e5233", "#3a6238"], vein = "#1e3422") {
    for (const [cx, cy, rx, ry] of list) {
      const base = palette[Math.floor(rand() * palette.length)];
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
        for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
          const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
          const d = dx * dx + dy * dy;
          if (d > 1) continue;
          L.R(x, y, 1, 1, shade(base, 1.15 - 0.3 * d - 0.15 * dy));
        }
      L.line(cx, Math.round(cy - ry + 2), cx, Math.round(cy + ry - 2), vein);
    }
  }

  // Precomputed glow around a list of pixels (neon signs)
  function glowCanvas(pixels, color) {
    const c = makeCanvas(W, H);
    const g = c.getContext("2d");
    g.fillStyle = color;
    for (const [x, y, s = 1] of pixels) g.fillRect(x - 2, y - 2, s + 4, s + 4);
    return c;
  }

  function px(g, x, y, style) {
    g.fillStyle = style;
    g.fillRect(x, y, 1, 1);
  }

  function drawCandles(g, list, t) {
    for (const c of list) {
      const fl = Math.sin(t * 13 + c.ph) + Math.sin(t * 7.3 + c.ph * 2);
      g.fillStyle = "rgba(255,170,80,0.14)";
      g.fillRect(c.x - 2, c.y - 3, 5, 5);
      px(g, c.x, c.y, "#fff4c8");
      px(g, c.x, c.y - 1, "#ffc864");
      if (fl > 0.4) px(g, c.x, c.y - 2, "#ff9a40");
    }
  }

  // Rain running down a window (mask: 1 = glass pixel)
  function makeRain(rand, count, area, mask) {
    const drops = Array.from({ length: count }, () => ({
      x: area.x + rand() * area.w,
      y: area.y + rand() * area.h,
      v: 45 + rand() * 45,
    }));
    return (g, dt) => {
      for (const d of drops) {
        d.y += d.v * dt;
        d.x -= d.v * dt * 0.12;
        if (d.y > area.y + area.h) { d.y = area.y; d.x = area.x + rand() * (area.w + 8); }
        for (let k = 0; k < 3; k++) {
          const x = Math.round(d.x + k * 0.12), y = Math.round(d.y - k);
          if (x >= 0 && x < W && y >= 0 && y < H && mask[y * W + x])
            px(g, x, y, `rgba(160,180,230,${(0.42 - k * 0.12).toFixed(2)})`);
        }
      }
    };
  }

  window.SceneKit = {
    W, H, bayer, rng, hexToRgb, toHex, shade, mix, rgba, makeCanvas, Layer, applyLighting,
    FONT, cleanText, textWidth, text, wrapText,
    vgrad, cushion, frame, candle, mushroomLamp, leafy, glowCanvas, px, drawCandles, makeRain,
    scenes: {}, // each scene registers here: { name, tint, build(options) }
  };
})();
