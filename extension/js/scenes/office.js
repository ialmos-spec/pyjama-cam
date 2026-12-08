// "Bright office" scene: a light room in daytime, window onto greenery, shelves and plants.

(() => {
  const K = SceneKit;
  const { W, H, rng, shade, Layer, applyLighting, vgrad, frame, leafy, px, makeCanvas } = K;
  const bayer = K.bayer;

  function build() {
    const rand = rng(23);
    const far = new Layer();
    const mid = new Layer();
    const glass = new Uint8Array(W * H);

    const BW = { x0: 46, x1: 274, top: 12 };
    const leftTop = (x) => Math.round(((BW.x0 - x) * 0) + (x * BW.top) / BW.x0);
    const rightTop = (x) => Math.round(((W - 1 - x) * BW.top) / (W - 1 - BW.x1));
    // window in perspective on the left wall (taller near the camera)
    const WIN = {
      x0: 6, x1: 40,
      top: (x) => Math.round(20 - (40 - x) * 0.22),
      bot: (x) => Math.round(96 + (40 - x) * 0.25),
    };

    function buildFar(L) {
      // ceiling, walls
      L.R(0, 0, W, H, "#efe8de");
      vgrad(L, BW.x0, BW.top, BW.x1 - BW.x0, H - BW.top, ["#efe8dc", "#e9e0d2", "#e0d6c6"]);
      for (let x = 0; x < BW.x0; x++) {
        const t = leftTop(x);
        L.R(x, t, 1, H - t, shade("#dcd2c2", 0.9 + 0.1 * (x / BW.x0)));
      }
      for (let x = BW.x1; x < W; x++) {
        const t = rightTop(x);
        L.R(x, t, 1, H - t, shade("#dcd2c2", 0.9 + 0.1 * ((W - 1 - x) / (W - 1 - BW.x1))));
      }
      L.R(BW.x0, BW.top, BW.x1 - BW.x0, 2, "#faf6f0");
      L.R(BW.x0, BW.top + 2, BW.x1 - BW.x0, 1, "#d2c8b8");
      for (let x = 0; x < BW.x0; x++) L.R(x, leftTop(x), 1, 2, "#f6f2ea");
      for (let x = BW.x1; x < W; x++) L.R(x, rightTop(x), 1, 2, "#f6f2ea");
      L.R(BW.x0 - 1, BW.top, 1, H, "#c4b8a6");
      L.R(BW.x1, BW.top, 1, H, "#c4b8a6");
      // baseboard
      L.R(0, 172, W, 8, "#f4f0ea");
      L.R(0, 172, W, 1, "#d8cebe");

      // ---- Window: sky, trees, roofs ----
      for (let x = WIN.x0 - 2; x <= WIN.x1 + 1; x++) L.R(x, WIN.top(x) - 2, 1, WIN.bot(x) - WIN.top(x) + 4, "#f6f2ec");
      const SKY = ["#7fb8e6", "#9ccaee", "#bcdcf4", "#d6eaf8"];
      for (let x = WIN.x0; x < WIN.x1; x++)
        for (let y = WIN.top(x); y < WIN.bot(x); y++) {
          const v = ((y - 14) / 90) * 3 + (bayer(x, y) - 0.5);
          L.E(x, y, 1, 1, SKY[Math.max(0, Math.min(3, Math.round(v)))]);
          glass[y * W + x] = 2;
        }
      // distant roofs then trees
      for (let x = WIN.x0; x < WIN.x1; x++) {
        const roof = Math.round(80 + 3 * Math.sin(x * 0.7));
        for (let y = Math.max(roof, WIN.top(x)); y < WIN.bot(x); y++) { L.E(x, y, 1, 1, "#b8a8a0"); glass[y * W + x] = 1; }
      }
      for (const [cx, cy, r] of [[10, 84, 7], [20, 80, 8], [31, 86, 7], [38, 82, 6], [14, 92, 6], [27, 94, 7]])
        for (let y = cy - r; y <= cy + r; y++)
          for (let x = cx - r; x <= cx + r; x++) {
            if (x < WIN.x0 || x >= WIN.x1 || y < WIN.top(x) || y >= WIN.bot(x)) continue;
            const d = ((x - cx) ** 2 + (y - cy) ** 2) / (r * r);
            if (d > 1) continue;
            const v = d + (y - cy) / r * 0.5 + bayer(x, y) * 0.4;
            L.E(x, y, 1, 1, v < 0.3 ? "#8cc06a" : v < 0.8 ? "#6aa050" : "#4f8040");
            glass[y * W + x] = 1;
          }
      // window bars
      L.R(23, WIN.top(23), 2, WIN.bot(23) - WIN.top(23), "#f6f2ec");
      for (let y = 0; y < H; y++) glass[y * W + 23] = glass[y * W + 24] = 0;
      for (let x = WIN.x0; x < WIN.x1; x++) {
        const m = Math.round((WIN.top(x) + WIN.bot(x)) / 2) - 6;
        L.R(x, m, 1, 2, "#f6f2ec");
        glass[m * W + x] = glass[(m + 1) * W + x] = 0;
      }
      for (let x = WIN.x0 - 3; x <= WIN.x1 + 2; x++) {
        L.R(x, WIN.bot(x) + 2, 1, 2, "#ffffff");
        L.R(x, WIN.bot(x) + 4, 1, 1, "#cfc4b2");
      }
      // sheer curtain
      for (let x = 0; x < 5; x++) L.R(x, leftTop(x) + 1, 1, 130, x % 2 ? "#f2ece2" : "#e4dccf");
      // trailing plant on the sill
      L.R(30, 98, 8, 6, "#d8d0c4");
      L.R(30, 98, 8, 1, "#ece6dc");
      leafy(L, rand, [[32, 95, 3, 3], [36, 94, 3, 3], [34, 91, 2, 3], [29, 101, 2, 3], [38, 101, 2, 4]], ["#3f7a3a", "#4f8a44"]);

      // ---- Floating shelves (left) ----
      let f = frame(L, 56, 16, 30, 24, "#2a2422", "#f6f2ea", "#cfc4b2");
      L.R(f.x, f.y, f.w, f.h, "#f2e6d4");
      for (const [r, col] of [[10, "#e0a070"], [7, "#c86a4a"], [4, "#6a8a9a"]]) {
        const cx = f.x + f.w / 2, cy = f.y + f.h;
        for (let y = f.y; y < f.y + f.h; y++)
          for (let x = f.x; x < f.x + f.w; x++) {
            const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
            if (d <= r && d > r - 3) L.R(x, y, 1, 1, col);
          }
      }
      for (const sy of [52, 80]) {
        L.R(50, sy, 54, 3, "#c8a47a");
        L.R(50, sy, 54, 1, "#dcbc94");
        L.R(52, sy + 3, 50, 1, "#cfc2ae");
      }
      const BOOKS = ["#d88a6a", "#7aa0b8", "#e8c87a", "#9ab890", "#c8a0b8", "#f0e6d4", "#5a7a8a"];
      for (let i = 0, x = 52; i < 9; i++) {
        const w = 2 + (i % 2), h = 9 + Math.floor(rand() * 5);
        L.R(x, 52 - h, w, h, BOOKS[i % BOOKS.length]);
        L.R(x, 52 - h, 1, h, shade(BOOKS[i % BOOKS.length], 1.15));
        x += w;
      }
      L.R(80, 45, 9, 7, "#f4f0ea");
      L.R(80, 45, 9, 1, "#ffffff");
      leafy(L, rand, [[82, 42, 3, 3], [86, 41, 3, 3], [84, 38, 2, 3]], ["#3f7a3a", "#4f8a44"]);
      L.line(80, 50, 78, 62, "#3f7a3a");
      L.line(88, 50, 91, 66, "#3f7a3a");
      for (const [x, y] of [[78, 56], [77, 61], [90, 58], [91, 63]]) L.ellipse(x, y, 1.6, 1.4, "#4f8a44");
      // second shelf: vase, stacked books, small clock
      L.ellipse(58, 75, 4, 5, "#c86a4a");
      L.R(56, 69, 4, 2, "#c86a4a");
      L.line(58, 69, 55, 60, "#7a8a5a");
      L.line(58, 69, 61, 58, "#7a8a5a");
      L.R(66, 76, 18, 4, "#7aa0b8");
      L.R(67, 73, 16, 3, "#e8c87a");
      L.R(68, 70, 14, 3, "#f0e6d4");
      L.ellipse(92, 75, 4, 4, "#f4f0ea");
      L.ellipse(92, 75, 3, 3, "#ffffff");
      L.R(92, 73, 1, 2, "#2a2422");
      L.R(92, 75, 2, 1, "#2a2422");

      // ---- Large poster: mountains at sunrise (right) ----
      f = frame(L, 210, 20, 52, 44, "#2a2422", "#fbf8f2", "#cfc4b2");
      vgrad(L, f.x, f.y, f.w, f.h, ["#f4c8a0", "#f6dcc0", "#e8eef0"]);
      L.ellipse(f.x + 30, f.y + 20, 5, 5, "#fff2d0");
      for (let x = f.x; x < f.x + f.w; x++) {
        const m1 = Math.round(f.y + 22 + 7 * Math.sin((x - f.x) * 0.18) + 3 * Math.sin((x - f.x) * 0.5));
        L.R(x, m1, 1, f.y + f.h - m1, "#8a9ab8");
        const m2 = Math.round(f.y + 30 + 4 * Math.sin((x - f.x) * 0.25 + 2));
        L.R(x, m2, 1, f.y + f.h - m2, "#5a6a8a");
        const m3 = Math.round(f.y + 35 + 2 * Math.sin((x - f.x) * 0.4 + 1));
        L.R(x, m3, 1, f.y + f.h - m3, "#3a4a6a");
      }

      // ---- Rattan pendant lamp ----
      L.line(244, 0, 244, 6, "#6a5a4a");
      for (let y = 6; y < 20; y++)
        for (let x = 232; x <= 256; x++) {
          const dx = (x + 0.5 - 244) / 12, dy = (y + 0.5 - 20) / 14;
          if (dx * dx + dy * dy > 1) continue;
          L.R(x, y, 1, 1, (x + y) % 3 === 0 ? "#a07a48" : (x - y) % 3 === 0 ? "#b88e58" : "#d0a870");
        }
      L.R(233, 19, 23, 1, "#7a5a34");

      // ---- Oak sideboard against the wall ----
      L.R(BW.x0 + 4, 118, BW.x1 - BW.x0 - 8, 3, "#d4b088");
      L.R(BW.x0 + 4, 118, BW.x1 - BW.x0 - 8, 1, "#e6c8a0");
      L.R(BW.x0 + 6, 121, BW.x1 - BW.x0 - 12, 40, "#c09868");
      for (let x = BW.x0 + 6 + 45; x < BW.x1 - 6; x += 45) L.R(x, 123, 1, 36, "#9a7448");
      for (let x = BW.x0 + 6 + 22; x < BW.x1 - 6; x += 45) L.R(x, 139, 6, 1, "#5a4a3a");
      L.R(BW.x0 + 6, 161, BW.x1 - BW.x0 - 12, 2, "#8a6a44");
      for (const lx of [BW.x0 + 10, BW.x1 - 12]) L.R(lx, 163, 2, 9, "#5a4a3a");
      // objects on the sideboard
      L.R(56, 108, 4, 10, "#e8e0d2");
      L.ellipse(58, 106, 6, 4, "#2a2a2a");
      L.R(52, 105, 12, 1, "#3a3a3a");
      L.R(66, 112, 16, 3, "#d88a6a");
      L.R(67, 109, 14, 3, "#7aa0b8");
      L.R(70, 106, 10, 3, "#f0e6d4");
      L.ellipse(222, 112, 4, 6, "#f4f0ea");
      L.line(222, 106, 218, 94, "#7a9a6a");
      L.line(222, 106, 226, 92, "#7a9a6a");
      L.line(222, 106, 222, 90, "#7a9a6a");
      for (const [x, y] of [[219, 97], [217, 94], [225, 95], [227, 92], [222, 93], [221, 90]]) L.ellipse(x, y, 1.6, 1.2, "#9ab890");
      L.R(234, 106, 14, 12, "#3a3a3e");
      L.R(234, 106, 14, 1, "#5a5a60");
      L.ellipse(241, 112, 4, 4, "#2a2a2e");
      L.ellipse(241, 112, 1.5, 1.5, "#6a6a70");
      L.R(254, 110, 10, 8, "#d8d0c4");
      leafy(L, rand, [[256, 106, 3, 4], [261, 105, 3, 4], [259, 101, 2, 3]], ["#3f7a3a", "#4f8a44"]);
    }

    function buildMid(L) {
      // large fiddle-leaf fig in a basket (right, near the camera)
      L.line(300, 150, 298, 40, "#5a4a32");
      L.line(299, 110, 288, 80, "#5a4a32");
      L.line(299, 90, 312, 60, "#5a4a32");
      leafy(L, rand, [[296, 34, 7, 9], [307, 44, 7, 8], [287, 50, 7, 8], [314, 62, 6, 8], [291, 70, 7, 8],
        [305, 80, 7, 8], [284, 88, 6, 7], [312, 98, 6, 8], [293, 106, 7, 8], [306, 120, 6, 7]],
        ["#2f5a2e", "#3b6a36", "#467a3e"], "#24401f");
      for (let y = 140; y < 180; y++) {
        const half = 16 - Math.max(0, (y - 150) * 0.1);
        for (let x = Math.round(300 - half); x < 300 + half; x++)
          L.R(x, y, 1, 1, (x + (y >> 1)) % 4 < 2 ? "#c8a06a" : "#b08850");
      }
      L.R(284, 140, 32, 2, "#d8b07a");

      // monstera in a white pot (bottom left)
      L.line(20, 150, 16, 110, "#3a5a2e");
      L.line(20, 150, 34, 116, "#3a5a2e");
      L.line(20, 150, 6, 124, "#3a5a2e");
      leafy(L, rand, [[14, 108, 9, 7], [34, 114, 9, 7], [5, 124, 8, 6], [24, 126, 8, 6], [38, 132, 6, 5]],
        ["#2f5a2e", "#3b6a36"], "#24401f");
      L.R(6, 148, 30, 32, "#f4f0ea");
      L.R(6, 148, 30, 2, "#ffffff");
      L.R(32, 150, 4, 30, "#d8d0c4");
    }

    buildFar(far);
    buildMid(mid);

    const lights = [
      { x: 18, y: 60, r: 240, s: 0.5, c: [1.0, 0.93, 0.8] },   // sun through the window
      { x: 240, y: 30, r: 160, s: 0.18, c: [0.9, 0.95, 1.0] }, // soft fill light
    ];
    const ambient = [0.8, 0.79, 0.8];
    applyLighting(far, lights, ambient, 0.16);
    applyLighting(mid, lights, ambient, 0.16);

    // Sunbeam on the back wall
    {
      const img = far.g.getImageData(0, 0, W, H);
      const d = img.data;
      const poly = [[46, 22], [118, 60], [118, 150], [46, 104]];
      const inside = (x, y) => {
        let c = false;
        for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
          const [xi, yi] = poly[i], [xj, yj] = poly[j];
          if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
        }
        return c;
      };
      for (let y = 0; y < H; y++)
        for (let x = 46; x < 120; x++) {
          const i = y * W + x;
          if (far.emissive[i] || !inside(x, y)) continue;
          if (bayer(x, y) > 0.85) continue; // dithered edge, softer
          d[i * 4] = Math.min(255, d[i * 4] * 1.08 + 6);
          d[i * 4 + 1] = Math.min(255, d[i * 4 + 1] * 1.06 + 4);
          d[i * 4 + 2] = Math.min(255, d[i * 4 + 2] * 1.02);
        }
      far.g.putImageData(img, 0, 0);
    }

    // ---- Animations: drifting clouds, an occasional bird, dust in the sunbeam ----
    const clouds = Array.from({ length: 4 }, (_, k) => ({ x: WIN.x0 + k * 14 + rand() * 10, y: 22 + rand() * 30, w: 6 + rand() * 6, v: 0.8 + rand() * 0.8 }));
    const dust = Array.from({ length: 22 }, () => ({ x: 46 + rand() * 70, y: 30 + rand() * 100, ph: rand() * 6.28 }));
    let lastT = 0;

    function drawFarFx(g, t) {
      const dt = Math.min(0.1, Math.max(0, t - lastT));
      lastT = t;
      g.clearRect(0, 0, W, H);
      for (const c of clouds) {
        c.x += c.v * dt;
        if (c.x - c.w > WIN.x1) { c.x = WIN.x0 - c.w; c.y = 22 + rand() * 30; }
        for (let y = Math.floor(c.y - 3); y <= c.y + 3; y++)
          for (let x = Math.floor(c.x - c.w); x <= c.x + c.w; x++) {
            const dx = (x - c.x) / c.w, dy = (y - c.y) / 3;
            if (dx * dx + dy * dy > 1 || x < 0 || x >= W || glass[y * W + x] !== 2) continue;
            px(g, x, y, dy > 0.3 ? "rgba(225,235,245,0.9)" : "rgba(255,255,255,0.92)");
          }
      }
      const bt = t % 23;
      if (bt < 4) {
        const x = Math.round(WIN.x1 - bt * 9), y = Math.round(34 + Math.sin(bt * 3) * 2);
        const wing = Math.floor(t * 8) % 2;
        for (const [dx, dy] of [[0, 0], [-1, -wing], [1, -wing]])
          if (x + dx >= 0 && glass[(y + dy) * W + x + dx] === 2) px(g, x + dx, y + dy, "#3a3a44");
      }
      for (const p of dust) {
        p.y -= dt * 1.2;
        p.x += Math.sin(t * 0.6 + p.ph) * dt;
        if (p.y < 30) { p.y = 130; p.x = 46 + rand() * 70; }
        const a = 0.25 + 0.2 * Math.sin(t * 1.5 + p.ph);
        px(g, Math.round(p.x), Math.round(p.y), `rgba(255,250,230,${a.toFixed(2)})`);
      }
    }

    return { far: far.c, mid: mid.c, drawFarFx, drawMidFx: () => {} };
  }

  K.scenes.office = { name: "Office (day)", tint: [1, 0.98, 0.96], options: [], build };
})();
