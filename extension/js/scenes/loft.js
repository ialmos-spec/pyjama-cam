// "Loft" scene: a large industrial window over the rainy city, velvet sofa.

(() => {
  const K = SceneKit;
  const { W, H, rng, rgba, Layer, applyLighting, makeCanvas, px, makeRain } = K;
  const bayer = K.bayer;

  function build() {
  const rand = rng(7);
  const back = new Layer();
  const glass = new Uint8Array(W * H); // glass pixels (for the rain)
  const stars = [];
  const bulbs = [];
  let antenna = null;

  const BULB_COLORS = ["#ffcf7a", "#ff9a5a", "#ffe6a8", "#ff7a6a"];

  // Large industrial window
  const WIN = { x: 6, y: 10, w: 308, h: 104 };
  const MULLIONS_X = [6, 83, 160, 237, 312];
  const MULLIONS_Y = [44, 80];

  // Glowing lampshade (emissive trapezoid)
  function lampShade(L, cx, top, h, wTop, wBottom) {
    for (let j = 0; j < h; j++) {
      const w = Math.round(wTop + ((wBottom - wTop) * j) / (h - 1));
      const x0 = Math.round(cx - w / 2);
      const k = j / (h - 1);
      L.E(x0, top + j, w, 1, k < 0.35 ? "#b8743e" : k < 0.75 ? "#d89458" : "#efb676");
      L.E(x0, top + j, 1, 1, "#9a5e32");
    }
    L.E(Math.round(cx - wBottom / 2), top + h, wBottom, 1, "#fff0c8");
  }

  function buildBack(L) {
    // Wall and ceiling
    L.R(0, 0, W, H, "#5e4448");
    L.R(0, 0, W, 4, "#4a3438");

    // ---- Glass: night sky ----
    const SKY = ["#0a0e20", "#121833", "#1c2346", "#2a2a4e"];
    for (let y = WIN.y; y < WIN.y + WIN.h; y++)
      for (let x = WIN.x; x < WIN.x + WIN.w; x++) {
        const v = ((y - WIN.y) / WIN.h) * 3.2 + (bayer(x, y) - 0.5);
        L.E(x, y, 1, 1, SKY[Math.max(0, Math.min(3, Math.round(v)))]);
        glass[y * W + x] = 2; // 2 = open sky
      }
    // Moon
    L.ellipse(262, 26, 6, 6, "#efe6c4", true);
    L.E(259, 24, 2, 1, "#d6cba4");
    L.E(263, 28, 2, 2, "#d6cba4");
    for (let y = 18; y < 34; y++) for (let x = 254; x < 271; x++) glass[y * W + x] = 1;

    // Distant city (successive layers)
    const skyline = (minTop, maxTop, minW, maxW, col, lit, dim, prob) => {
      for (let x = WIN.x; x < WIN.x + WIN.w; ) {
        const bw = minW + Math.floor(rand() * (maxW - minW));
        const top = minTop + Math.floor(rand() * (maxTop - minTop));
        const x1 = Math.min(x + bw, WIN.x + WIN.w);
        for (let j = top; j < WIN.y + WIN.h; j++)
          for (let i = x; i < x1; i++) {
            L.E(i, j, 1, 1, col);
            glass[j * W + i] = 1;
          }
        for (let j = top + 2; j < WIN.y + WIN.h - 1; j += 2)
          for (let i = x + 1; i < x1 - 1; i += 2)
            if (rand() < prob) L.E(i, j, 1, 1, rand() < 0.7 ? lit : dim);
        if (!antenna && top < minTop + 4 && bw > 10) {
          antenna = { x: x + (bw >> 1), y: top - 4 };
          L.E(antenna.x, top - 3, 1, 3, col);
        }
        x += bw;
      }
    };
    skyline(52, 72, 8, 18, "#171c32", "#7a6a8a", "#3a3450", 0.18);
    skyline(66, 96, 10, 22, "#0b0d18", "#e9b75e", "#5a4a30", 0.28);

    // Stars
    while (stars.length < 30) {
      const x = WIN.x + Math.floor(rand() * WIN.w);
      const y = WIN.y + 2 + Math.floor(rand() * 36);
      if (glass[y * W + x] === 2) stars.push({ x, y, ph: rand() * 6.28, sp: 0.8 + rand() * 2 });
    }

    // Black steel frame
    const FRAME = "#2a2426";
    for (const x of MULLIONS_X) {
      L.R(x - 1, WIN.y, 3, WIN.h, FRAME);
      L.R(x - 1, WIN.y, 1, WIN.h, "#3c3437");
    }
    for (const y of MULLIONS_Y) {
      L.R(WIN.x, y, WIN.w, 2, FRAME);
      L.R(WIN.x, y, WIN.w, 1, "#3c3437");
    }
    L.R(WIN.x - 2, WIN.y - 2, WIN.w + 4, 3, FRAME);
    L.R(WIN.x - 2, WIN.y + WIN.h - 1, WIN.w + 4, 4, FRAME);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (glass[i] && !back.emissive[i]) glass[i] = 0;
      }

    // Sheer curtains
    L.R(0, 4, W, 2, "#1e1618");
    for (const cx of [0, 306]) {
      L.R(cx, 6, 14, 122, "#8e7058");
      for (let x = cx + 1; x < cx + 14; x += 3) L.R(x, 6, 1, 122, "#735842");
      for (let x = cx + 2; x < cx + 14; x += 3) L.R(x, 6, 1, 122, "#a6866a");
    }

    // Hanging plant
    L.line(70, 4, 70, 20, "#2a2020");
    L.ellipse(70, 24, 6, 4, "#a8603a");
    L.R(64, 21, 13, 1, "#c0744a");
    const trail = [[63, 30], [61, 36], [62, 42], [66, 33], [76, 30], [78, 37], [77, 44], [74, 34], [70, 29], [60, 47], [79, 50]];
    for (const [x, y] of trail) L.ellipse(x, y, 2.6, 2, rand() < 0.5 ? "#3f6b40" : "#2e5233");
    L.line(64, 26, 60, 48, "#24402a");
    L.line(76, 26, 79, 50, "#24402a");
    L.ellipse(66, 21, 3, 2, "#4f7f48");
    L.ellipse(74, 20, 3, 2, "#3f6b40");

    // ---- Velvet sofa ----
    const SOFA = "#8c4a38", SOFA_D = "#6e3828", SOFA_L = "#a65a44", SEAT = "#7a3f2f";
    L.R(26, 108, 256, 1, SOFA_L);
    L.R(24, 109, 260, 36, SOFA);
    L.R(24, 109, 260, 1, SOFA_L);
    for (const x of [110, 196]) L.R(x, 112, 1, 32, SOFA_D);
    L.R(24, 144, 260, 36, SEAT);
    L.R(24, 144, 260, 1, "#9a5440");
    L.R(24, 152, 260, 1, SOFA_D);
    for (const x of [110, 196]) L.R(x, 145, 1, 7, SOFA_D);
    // armrests
    for (const ax of [14, 274]) {
      L.R(ax + 1, 122, 18, 1, SOFA_L);
      L.R(ax, 123, 20, 57, SOFA);
      L.R(ax, 123, 20, 2, SOFA_L);
      L.R(ax + (ax < 100 ? 19 : 0), 125, 1, 55, SOFA_D);
    }
    // cushions
    L.R(38, 116, 28, 26, "#a07830");
    L.R(39, 117, 26, 24, "#c09040");
    L.R(39, 117, 26, 1, "#d4a858");
    L.R(51, 128, 2, 2, "#a07830");
    L.R(240, 116, 28, 26, "#2f5050");
    L.R(241, 117, 26, 24, "#3f6a6a");
    L.R(241, 117, 26, 1, "#548282");
    // checkered throw on the backrest
    for (let y = 106; y < 150; y++)
      for (let x = 212; x < 236; x++) {
        const stripe = ((x - 212) >> 2) % 3 === 0 || ((y - 106) >> 2) % 3 === 0;
        L.R(x, y, 1, 1, stripe ? "#a04a3a" : "#d8c8a8");
      }
    for (let x = 212; x < 236; x += 2) L.R(x, 150, 1, 2, "#d8c8a8");

    // ---- Floor lamp on the left ----
    L.R(10, 76, 2, 104, "#2a2420");
    L.R(10, 76, 1, 104, "#3a322c");
    lampShade(L, 11, 58, 17, 10, 18);

    // ---- Side table + bedside lamp on the right ----
    L.R(298, 140, 22, 40, "#5e3a24");
    L.R(298, 140, 22, 2, "#8a5a38");
    L.R(298, 142, 22, 1, "#4a2c1a");
    L.ellipse(310, 134, 5, 6, "#c8b090");
    L.R(307, 129, 1, 8, "#e0ccae");
    L.R(309, 122, 2, 7, "#8a6a40");
    lampShade(L, 310, 108, 14, 12, 20);
    L.R(299, 136, 7, 2, "#3e5a6a");
    L.R(300, 134, 6, 2, "#7a3b2e");

    // ---- String lights along the window ----
    const hooks = [0, 64, 128, 192, 256, 320];
    const wireY = (x) => {
      const s = Math.min(hooks.length - 2, Math.floor(x / 64));
      const u = (x - hooks[s]) / 64;
      return 7 + 7 * (1 - Math.pow((u - 0.5) * 2, 2));
    };
    for (let x = 0; x < W; x++) {
      const y = Math.round(wireY(x));
      L.R(x, y, 1, 1, "#141012");
      glass[y * W + x] = 0;
    }
    for (let x = 4, k = 0; x < W; x += 8, k++) {
      const y = Math.round(wireY(x));
      bulbs.push({ x, y: y + 1, col: BULB_COLORS[k % BULB_COLORS.length], ph: k * 0.9 });
    }
  }

  buildBack(back);

  const lights = [
    { x: 11, y: 74, r: 130, s: 1.15, c: [1.0, 0.7, 0.42] },   // floor lamp
    { x: 310, y: 122, r: 120, s: 1.1, c: [1.0, 0.7, 0.42] },  // bedside lamp
    { x: 160, y: 60, r: 230, s: 0.22, c: [0.5, 0.6, 1.0] },   // cold city light
    ...bulbs.map((b) => ({ x: b.x, y: b.y, r: 22, s: 0.14, c: [1.0, 0.75, 0.45] })),
  ];
  applyLighting(back, lights, [0.36, 0.29, 0.34]);


  const rain = makeRain(rand, 170, { x: WIN.x, y: WIN.y, w: WIN.w, h: WIN.h }, glass);
  let lastT = 0;

  function drawFarFx(g, t) {
    const dt = Math.min(0.1, Math.max(0, t - lastT));
    lastT = t;
    g.clearRect(0, 0, W, H);
    for (const s of stars) {
      const a = 0.3 + 0.7 * Math.max(0, Math.sin(t * s.sp + s.ph));
      px(g, s.x, s.y, `rgba(255,248,220,${a.toFixed(2)})`);
    }
    if (antenna && Math.floor(t * 1.2) % 2 === 0) px(g, antenna.x, antenna.y, "#ff4a3a");
    rain(g, dt);
    for (const b of bulbs) {
      const a = 0.7 + 0.3 * Math.sin(t * 1.4 + b.ph);
      g.fillStyle = rgba(b.col, (0.22 * a).toFixed(3));
      g.fillRect(b.x - 1, b.y - 1, 3, 4);
      g.fillStyle = rgba(b.col, a.toFixed(3));
      g.fillRect(b.x, b.y, 1, 2);
    }
  }

  return { far: back.c, mid: makeCanvas(W, H), drawFarFx, drawMidFx: () => {} };
  }

  K.scenes.loft = { name: "Loft (night)", tint: [0.93, 0.92, 0.97], options: [], build };
})();
