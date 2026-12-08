// "Cozy living room" scene: a warm living room at night, in perspective, with a custom neon sign.

(() => {
  const K = SceneKit;
  const { W, H, rng, shade, mix, Layer, applyLighting, cleanText, textWidth, text, wrapText,
    vgrad, cushion, frame, candle, mushroomLamp, leafy, glowCanvas, px, drawCandles, makeRain } = K;
  const bayer = K.bayer;

  function build(opts = {}) {
  const rand = rng(11);
  const far = new Layer();
  const mid = new Layer();
  const glass = new Uint8Array(W * H); // glass pixels (for the rain)
  const candles = { far: [], mid: [] };
  const neonPixels = [];
  let neonGlitchFrom = 999;
  let antenna = null;
  let codeCursor = null;

  // ---- Room geometry ----
  const BW = { x0: 46, x1: 274, top: 12 }; // back wall
  const leftTop = (x) => Math.round((x * BW.top) / BW.x0);
  const rightTop = (x) => Math.round(((W - 1 - x) * BW.top) / (W - 1 - BW.x1));
  const WIN = {
    x0: 280, x1: 312,
    top: (x) => Math.round(20 - (x - 280) * 0.22),
    bot: (x) => Math.round(94 + (x - 280) * 0.25),
  };

  function buildFar(L) {
    // Ceiling
    L.R(0, 0, W, H, "#2c1e1c");
    // Back wall
    vgrad(L, BW.x0, BW.top, BW.x1 - BW.x0, H - BW.top, ["#704e44", "#6a4a40", "#5e4238"]);
    // Side walls, slightly darker: that is what creates the perspective
    for (let x = 0; x < BW.x0; x++) {
      const t = leftTop(x);
      L.R(x, t, 1, H - t, shade("#5c3f37", 0.82 + 0.18 * (x / BW.x0)));
    }
    for (let x = BW.x1; x < W; x++) {
      const t = rightTop(x);
      L.R(x, t, 1, H - t, shade("#5c3f37", 0.82 + 0.18 * ((W - 1 - x) / (W - 1 - BW.x1))));
    }
    // Moldings (receding on the sides)
    L.R(BW.x0, BW.top, BW.x1 - BW.x0, 2, "#86604e");
    L.R(BW.x0, BW.top + 2, BW.x1 - BW.x0, 1, "#4e342c");
    for (let x = 0; x < BW.x0; x++) L.R(x, leftTop(x), 1, 2, "#74523f");
    for (let x = BW.x1; x < W; x++) L.R(x, rightTop(x), 1, 2, "#74523f");
    // Corner edges (ambient occlusion)
    L.R(BW.x0 - 1, BW.top, 1, H, "#3a2620");
    L.R(BW.x0, BW.top, 2, H, "#5a3e34");
    L.R(BW.x1, BW.top, 1, H, "#3a2620");
    L.R(BW.x1 - 2, BW.top, 2, H, "#5a3e34");

    // ---- Window in perspective on the right wall ----
    for (let x = WIN.x0 - 2; x <= WIN.x1 + 1; x++) L.R(x, WIN.top(x) - 2, 1, WIN.bot(x) - WIN.top(x) + 4, "#3a2418");
    const SKY = ["#0a0e20", "#141a36", "#22284c"];
    for (let x = WIN.x0; x < WIN.x1; x++)
      for (let y = WIN.top(x); y < WIN.bot(x); y++) {
        const v = ((y - 18) / 80) * 2 + (bayer(x, y) - 0.5);
        L.E(x, y, 1, 1, SKY[Math.max(0, Math.min(2, Math.round(v)))]);
        glass[y * W + x] = 1;
      }
    for (let x = WIN.x0; x < WIN.x1; ) {
      const bw = 3 + Math.floor(rand() * 5);
      const top = 52 + Math.floor(rand() * 28);
      for (let i = x; i < Math.min(x + bw, WIN.x1); i++) {
        for (let j = Math.max(top, WIN.top(i)); j < WIN.bot(i); j++) L.E(i, j, 1, 1, "#0b0d18");
        for (let j = top + 2; j < WIN.bot(i) - 1; j += 2)
          if ((i - x) % 2 === 1 && rand() < 0.3) L.E(i, j, 1, 1, "#e9b75e");
      }
      if (!antenna && top < 58) {
        antenna = { x: x + 1, y: top - 3 };
        L.E(x + 1, top - 2, 1, 2, "#0b0d18");
      }
      x += bw;
    }
    for (let k = 0; k < 6; k++) {
      const x = WIN.x0 + 1 + Math.floor(rand() * 30), y = WIN.top(x) + 2 + Math.floor(rand() * 20);
      L.E(x, y, 1, 1, "#d8d0b8");
    }
    for (let x = WIN.x0; x < WIN.x1; x++) {
      const m = Math.round((WIN.top(x) + WIN.bot(x)) / 2);
      L.R(x, m, 1, 2, "#3a2418");
      glass[m * W + x] = glass[(m + 1) * W + x] = 0;
    }
    for (let y = 0; y < H; y++) { L.R(296, WIN.top(296), 2, WIN.bot(296) - WIN.top(296), "#3a2418"); glass[y * W + 296] = glass[y * W + 297] = 0; }
    for (let x = WIN.x0 - 3; x <= WIN.x1 + 2; x++) {
      L.R(x, WIN.bot(x) + 2, 1, 2, "#9a6844");
      L.R(x, WIN.bot(x) + 4, 1, 1, "#3a2418");
    }
    // sheer curtain
    for (let x = 313; x < W; x++) L.R(x, rightTop(x) + 1, 1, 124, (x % 2 ? "#a68a6a" : "#8a6e52"));
    // bird of paradise plant in front of the window
    L.line(300, 120, 294, 70, "#2e4a2a");
    L.line(304, 120, 310, 64, "#2e4a2a");
    L.line(302, 120, 286, 80, "#2e4a2a");
    leafy(L, rand, [[293, 62, 4, 10], [310, 58, 4, 10], [285, 74, 4, 9], [304, 80, 3, 9], [316, 76, 4, 8]]);

    // ---- Trophy: deer skull on a wooden plaque (left wall) ----
    const BONE = "#e8dcc4", BONE_S = "#c4b392", BONE_D = "#9a8a6e", HOLE = "#2e2018";
    const ANT = "#d6c6a2", ANT_S = "#a89674";
    // spotlight
    L.R(22, 2, 5, 2, "#2a2420");
    L.E(23, 4, 3, 1, "#fff0c8");
    // plaque
    for (let y = 22; y < 48; y++) {
      const half = y < 40 ? 8 : 8 - (y - 40);
      if (half <= 0) continue;
      L.R(24 - half, y, half * 2, 1, y === 22 ? "#8a5a38" : "#5e3a24");
      L.R(24 - half, y, 1, 1, "#7a4e30");
      L.R(24 + half - 1, y, 1, 1, "#3e2616");
    }
    L.R(18, 49, 13, 1, "#3a2620");
    // antlers, symmetrical
    const antler = (pts, tines, mirror) => {
      const X = (x) => (mirror ? 48 - x : x);
      for (let k = 0; k < pts.length - 1; k++) {
        L.line(X(pts[k][0]), pts[k][1], X(pts[k + 1][0]), pts[k + 1][1], ANT);
        L.line(X(pts[k][0]) + (mirror ? -1 : 1), pts[k][1], X(pts[k + 1][0]) + (mirror ? -1 : 1), pts[k + 1][1], ANT_S);
      }
      for (const [a, b] of tines) L.line(X(a[0]), a[1], X(b[0]), b[1], ANT);
    };
    const beam = [[20, 20], [15, 17], [11, 12], [8, 7], [7, 3]];
    const tines = [[[18, 19], [17, 13]], [[13, 15], [14, 8]], [[10, 10], [4, 7]], [[8, 7], [11, 3]]];
    antler(beam, tines, false);
    antler(beam, tines, true);
    // skull
    L.ellipse(24, 23, 6, 4.5, BONE);
    for (let j = 0; j < 17; j++) {
      const w = Math.max(3, Math.round(10 - j * 0.42));
      const x0 = Math.round(24 - w / 2);
      L.R(x0, 25 + j, w, 1, BONE);
      L.R(x0, 25 + j, 1, 1, BONE_S);
      L.R(x0 + w - 1, 25 + j, 1, 1, BONE_D);
    }
    L.R(19, 25, 3, 3, HOLE);
    L.R(26, 25, 3, 3, HOLE);
    L.R(19, 25, 3, 1, BONE_D);
    L.R(26, 25, 3, 1, BONE_D);
    L.R(23, 33, 2, 6, HOLE);
    L.R(22, 30, 4, 1, BONE_S);
    L.R(22, 40, 4, 1, BONE_S);
    L.R(21, 20, 2, 1, "#f6eedc");

    // ---- Neon sign (custom text) ----
    L.R(48, 15, 46, 40, "#644640");
    L.R(48, 15, 46, 1, "#7e5c50");
    L.R(48, 54, 46, 1, "#4a302a");
    const neonText = cleanText(opts.neonText) || "HELLO";
    // large font if it fits on 3 lines, otherwise small font on 5 lines
    let s = 2, lines = wrapText(neonText, 42, 2);
    if (lines.length > 3 || lines.some((l) => textWidth(l, 2) > 42)) { s = 1; lines = wrapText(neonText, 42, 1).slice(0, 5); }
    const lh = 6 * s;
    const top = Math.round(35 - (lines.length * lh - s) / 2);
    lines.forEach((line, k) => {
      const w = textWidth(line, s);
      text(L, line, Math.round(71 - w / 2), top + k * lh, s, "#ff6a84", true, neonPixels);
    });
    neonGlitchFrom = top + (lines.length - 1) * lh; // the last line flickers

    // ---- Bitcoin frame ----
    let f = frame(L, 53, 58, 32, 30, "#1a1414");
    L.R(f.x, f.y, f.w, f.h, "#151820");
    const bx = f.x + f.w / 2, by = f.y + 12;
    L.ellipse(bx, by, 10, 10, "#b8650e");
    L.ellipse(bx - 0.5, by - 0.5, 9, 9, "#f7931a");
    L.ellipse(bx - 3, by - 4, 3.5, 2, "#ffad45");
    const bX = Math.round(bx - 3), bY = Math.round(by - 5);
    text(L, "B", bX, bY, 2, "#ffffff");
    L.R(bX + 1, bY - 2, 1, 2, "#ffffff");
    L.R(bX + 3, bY - 2, 1, 2, "#ffffff");
    L.R(bX + 1, bY + 10, 1, 2, "#ffffff");
    L.R(bX + 3, bY + 10, 1, 2, "#ffffff");
    text(L, "BTC", Math.round(bx - textWidth("BTC") / 2), f.y + f.h - 6, 1, "#f7931a");

    // ---- Brass picture light ----
    L.R(238, 13, 2, 3, "#7a5a32");
    L.R(222, 15, 34, 2, "#b08a4a");
    L.R(222, 15, 34, 1, "#d8b068");
    L.E(223, 17, 32, 1, "#fff0c8");

    // ---- "hello world" frame ----
    const codeLines = [
      [["# MAIN.PY", "#7a8090"]],
      [["PRINT", "#6ab0e0"], ["(", "#d8d8d8"]],
      [['"HELLO WORLD"', "#a6d06a"], [")", "#d8d8d8"]],
    ];
    const codeW = Math.max(...codeLines.map((l) => l.reduce((s, [t]) => s + textWidth(t) + 1, -1)));
    f = frame(L, 208, 20, codeW + 8, 34, "#1e1a1a");
    L.R(f.x, f.y, f.w, f.h, "#141a22");
    L.R(f.x, f.y, f.w, 4, "#222a38");
    L.R(f.x + 2, f.y + 1, 2, 2, "#e06a5a");
    L.R(f.x + 5, f.y + 1, 2, 2, "#e0b85a");
    L.R(f.x + 8, f.y + 1, 2, 2, "#6ac06a");
    codeLines.forEach((parts, k) => {
      let x = f.x + 3;
      for (const [t, col] of parts) x = text(L, t, x, f.y + 7 + k * 7, 1, col) + 1;
    });
    codeCursor = { x: f.x + 3, y: f.y + 28 };

    // ---- Wall Street bull frame ----
    f = frame(L, 212, 58, 46, 33, "#c8a060", "#efe6d6");
    const ix = f.x, iy = f.y, iw = f.w, ih = f.h;
    vgrad(L, ix, iy + 1, iw, ih - 1, ["#dfe6ea", "#ece6d8", "#f4ead8"]);
    // rising stock chart
    let cy = iy + ih - 6;
    for (let x = ix + 1; x < ix + iw - 1; x++) {
      cy += rand() < 0.62 ? -1 : 1;
      cy = Math.max(iy + 3, Math.min(iy + ih - 4, cy));
      L.R(x, cy, 1, 1, "#2f9a58");
      L.R(x, cy + 1, 1, 1, "#7ac08a");
    }
    // charging bronze bull
    const BR = "#7a4a1e", BRL = "#c88a46", BRD = "#3e240e";
    L.R(ix + 6, iy + ih - 3, 30, 3, "#5a5048");
    L.R(ix + 6, iy + ih - 3, 30, 1, "#7a7068");
    L.ellipse(ix + 32, iy + 12, 6, 6, BR);
    L.ellipse(ix + 24, iy + 14, 11, 6, BR);
    L.ellipse(ix + 17, iy + 12, 7, 6, BR);
    L.ellipse(ix + 9, iy + 16, 4, 3.5, BR);
    L.R(ix + 4, iy + 17, 4, 3, BRD);
    L.line(ix + 10, iy + 13, ix + 6, iy + 8, "#d8c8a0");
    L.line(ix + 12, iy + 13, ix + 9, iy + 7, "#d8c8a0");
    L.R(ix + 13, iy + 19, 2, 6, BRD);
    L.R(ix + 18, iy + 19, 2, 5, BR);
    L.R(ix + 29, iy + 17, 2, 7, BRD);
    L.R(ix + 34, iy + 16, 2, 8, BR);
    L.line(ix + 37, iy + 9, ix + 39, iy + 4, BR);
    L.R(ix + 13, iy + 6, 8, 1, BRL);
    L.R(ix + 22, iy + 8, 10, 1, BRL);
    L.R(ix + 30, iy + 6, 4, 1, BRL);

    // ---- Console table against the wall ----
    L.R(BW.x0, 100, BW.x1 - BW.x0, 3, "#8a5a38");
    L.R(BW.x0, 100, BW.x1 - BW.x0, 1, "#aa7048");
    L.R(BW.x0, 103, BW.x1 - BW.x0, 10, "#5e3a24");
    L.R(BW.x0, 103, BW.x1 - BW.x0, 1, "#3a2416");
    mushroomLamp(L, 58, 100, 5, 8, 6);
    candle(L, candles.far, rand, 72, 95, 5);
    candle(L, candles.far, rand, 77, 93, 7);
    candle(L, candles.far, rand, 82, 96, 4, "#d89a8a");
    L.ellipse(213, 96, 3, 4, "#c8b8a0");
    L.line(213, 92, 211, 86, "#a08860");
    L.line(213, 92, 216, 85, "#a08860");
    const BOOKS = ["#7a3b2e", "#2f4a5a", "#c8a050", "#4a5a3a", "#8a4a6a", "#e8d8b8"];
    for (let i = 0, x = 220; i < 7; i++) {
      const w = 2 + (i % 2), h = 6 + Math.floor(rand() * 4);
      L.R(x, 100 - h, w, h, BOOKS[i % BOOKS.length]);
      L.R(x, 100 - h, 1, h, shade(BOOKS[i % BOOKS.length], 1.25));
      x += w;
    }
    candle(L, candles.far, rand, 240, 94, 6);
    L.R(246, 92, 16, 8, "#3a2e28");
    L.R(246, 92, 16, 1, "#5a4a40");
    L.R(247, 93, 8, 6, "#5a4a3e");
    for (let y = 94; y < 99; y += 2) L.R(248, y, 6, 1, "#2a201c");
    L.ellipse(258, 96, 2, 2, "#c8a050");
    mushroomLamp(L, 268, 100, 7, 6, 5);
  }

  function buildMid(L) {
    // ---- Paper lantern, close to the camera (top right) ----
    for (let y = 0; y <= 26; y++)
      for (let x = 282; x <= 318; x++) {
        const dx = (x + 0.5 - 300) / 16, dy = (y + 0.5 - 9) / 16;
        const d = dx * dx + dy * dy;
        if (d > 1) continue;
        const rib = (y + 1) % 3 === 0;
        const c = mix("#fff4dc", "#e09a5a", Math.pow(d, 1.4));
        L.E(x, y, 1, 1, rib ? shade(c, 0.9) : c);
      }

    // ---- Large plant in the corner ----
    L.line(12, 130, 13, 58, "#3a2a1a");
    L.line(13, 104, 24, 78, "#3a2a1a");
    leafy(L, rand, [[8, 58, 6, 7], [20, 64, 6, 7], [5, 74, 6, 7], [26, 78, 5, 6], [12, 86, 6, 8],
      [4, 98, 6, 7], [21, 98, 6, 7], [9, 110, 6, 7], [27, 112, 5, 6]]);

    // ---- Sage velvet corner sofa ----
    const S = ["#44482c", "#585c3a", "#6a7046", "#7e8456", "#92986a"];
    L.R(18, 108, 284, 44, S[0]);
    for (const [x, w] of [[22, 88], [112, 88], [202, 98]]) cushion(L, x, 105, w, 44, () => S[2], 5, null);
    // seat
    vgrad(L, 14, 149, 290, 31, [S[3], S[2], S[1], S[1], S[0]]);
    for (const [x, w] of [[20, 90], [112, 88], [202, 100]]) cushion(L, x, 147, w, 14, () => S[3], 3, S[0]);
    // left armrest
    vgrad(L, 6, 126, 18, 54, [S[3], S[2], S[1], S[0]]);
    L.R(23, 126, 1, 54, S[0]);
    L.ellipse(15, 126, 9, 5, S[3]);
    L.ellipse(13, 124, 5, 2, S[4]);
    // chaise section coming toward the camera (perspective)
    for (let y = 152; y < 168; y++) {
      const xl = Math.round(238 - (y - 152) * 1.0);
      for (let x = xl; x < W; x++) {
        const v = ((y - 152) / 16) * 1.5 + bayer(x, y) - 0.5;
        L.R(x, y, 1, 1, v < 0.5 ? S[4] : v < 1.5 ? S[3] : S[2]);
      }
      L.R(xl, y, 1, 1, S[1]);
    }
    L.R(222, 168, W - 222, 1, S[4]);
    vgrad(L, 222, 169, W - 222, 11, [S[2], S[1], S[0]]);

    // ---- Cushions ----
    cushion(L, 26, 114, 26, 26, (i, j) => (((i >> 2) + (j >> 2)) % 2 ? "#2a2420" : "#efe6d4"));
    cushion(L, 55, 116, 26, 25, (i, j) => (Math.round(3 * Math.sin(i * 0.6) + j) % 5 === 0 ? "#2a2420" : "#e8dcc6"));
    cushion(L, 214, 116, 25, 25, () => "#e09a94");
    for (let y = 117; y <= 139; y++)
      for (let x = 240; x <= 262; x++) {
        const dx = (x + 0.5 - 251) / 11, dy = (y + 0.5 - 128) / 11;
        const d = dx * dx + dy * dy;
        if (d > 1) continue;
        const ring = Math.abs(Math.sqrt(d) - 0.55) < 0.06;
        L.R(x, y, 1, 1, shade(ring ? "#b8862e" : "#d4a040", 1.12 - 0.35 * d - 0.14 * dy - 0.06 * dx));
      }
    L.R(250, 127, 2, 2, "#8a6420");
    L.R(242, 140, 18, 1, "#33331f");
    // chunky knit throw on the chaise
    cushion(L, 266, 104, 28, 76, (i, j) => {
      const c = i % 6;
      if (c === 0 || c === 5) return "#c8b494";
      return (j + (c < 3 ? 0 : 2)) % 4 < 2 ? "#efe2c8" : "#ddcdb0";
    }, 2, null);

    // ---- Side table + mushroom lamp (left, foreground) ----
    L.R(0, 142, 24, 38, "#7a4e30");
    for (let x = 2; x < 24; x += 3) L.R(x, 145, 1, 35, "#6a422a");
    L.R(23, 142, 1, 38, "#5a3820");
    L.R(0, 140, 25, 3, "#a06c46");
    L.R(0, 140, 25, 1, "#c08a5a");
    mushroomLamp(L, 11, 140, 10, 9, 7);
    candle(L, candles.mid, rand, 19, 135, 5);
  }


  buildFar(far);
  buildMid(mid);

  const lights = [
    { x: 300, y: 10, r: 140, s: 1.0, c: [1.0, 0.72, 0.45] },   // paper lantern
    { x: 24, y: 10, r: 55, s: 1.3, c: [1.0, 0.82, 0.62] },     // spotlight on the trophy
    { x: 71, y: 34, r: 70, s: 0.65, c: [1.0, 0.35, 0.45] },    // neon sign
    { x: 58, y: 94, r: 80, s: 0.9, c: [1.0, 0.62, 0.35] },     // mushroom lamp on the console
    { x: 11, y: 132, r: 80, s: 0.9, c: [1.0, 0.62, 0.35] },    // mushroom lamp on the side table
    { x: 239, y: 24, r: 62, s: 0.95, c: [1.0, 0.82, 0.58] },   // picture light
    { x: 268, y: 94, r: 60, s: 0.8, c: [1.0, 0.62, 0.35] },    // small console lamp
    { x: 296, y: 56, r: 50, s: 0.3, c: [0.5, 0.6, 1.0] },      // window
    ...[...candles.far, ...candles.mid].map((c) => ({ x: c.x, y: c.y, r: 26, s: 0.45, c: [1.0, 0.6, 0.3] })),
  ];
  const ambient = [0.3, 0.22, 0.22];
  applyLighting(far, lights, ambient);
  applyLighting(mid, lights, ambient);

  const neonGlow = glowCanvas(neonPixels, "rgba(255,90,120,0.07)");
  const rain = makeRain(rand, 34, { x: WIN.x0, y: 12, w: 34, h: 92 }, glass);
  const dust = Array.from({ length: 36 }, () => ({ x: 40 + rand() * 240, y: 10 + rand() * 100, ph: rand() * 6.28, v: 0.6 + rand() }));
  let lastT = 0;

  function drawFarFx(g, t) {
    const dt = Math.min(0.1, Math.max(0, t - lastT));
    lastT = t;
    g.clearRect(0, 0, W, H);

    // neon: breathing glow, with an occasional flicker
    const glitch = t % 9 > 8.7 && Math.sin(t * 60) > 0;
    if (glitch) {
      g.fillStyle = "rgba(90,40,50,0.75)";
      for (const [x, y, s] of neonPixels) if (y >= neonGlitchFrom) g.fillRect(x, y, s, s);
    } else {
      g.globalAlpha = 0.85 + 0.15 * Math.sin(t * 2);
      g.drawImage(neonGlow, 0, 0);
      g.globalAlpha = 1;
    }

    drawCandles(g, candles.far, t);
    if (antenna && Math.floor(t * 1.2) % 2 === 0) px(g, antenna.x, antenna.y, "#ff4a3a");
    if (codeCursor && Math.floor(t * 2) % 2 === 0) {
      g.fillStyle = "#a6d06a";
      g.fillRect(codeCursor.x, codeCursor.y, 3, 2);
    }
    rain(g, dt);

    // dust floating in the light
    for (const p of dust) {
      p.y -= p.v * dt * 1.5;
      p.x += Math.sin(t * 0.5 + p.ph) * dt * 1.2;
      if (p.y < 10) { p.y = 110; p.x = 40 + rand() * 240; }
      const a = 0.18 + 0.14 * Math.sin(t * 1.3 + p.ph);
      px(g, Math.round(p.x), Math.round(p.y), `rgba(255,224,180,${a.toFixed(2)})`);
    }
  }

  function drawMidFx(g, t) {
    drawCandles(g, candles.mid, t);
  }

  return { far: far.c, mid: mid.c, drawFarFx, drawMidFx };
  }

  K.scenes.cozy = { name: "Living room (night)", tint: [0.95, 0.9, 0.9], options: ["neonText"], build };
})();
