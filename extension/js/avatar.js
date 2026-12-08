// Avatar preparation (size, background removal, pixel-art detection, mouth) and mouth drawing.

(() => {
  const makeCanvas = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });
  const lum = (d, i) => 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2];

  // Pixel art (or flat colors) = very few dominant colors. Count the colors (quantized to
  // 4 bits per channel) covering 95% of the image: ~10-20 for pixel art, 100+ for a photo.
  function looksLikePixelArt(canvas) {
    const { width: w, height: h } = canvas;
    const d = canvas.getContext("2d").getImageData(0, 0, w, h).data;
    const counts = new Map();
    const step = Math.max(1, Math.floor(Math.max(w, h) / 300));
    let total = 0;
    for (let y = 0; y < h; y += step)
      for (let x = 0; x < w; x += step) {
        const i = (y * w + x) * 4;
        const key = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4);
        counts.set(key, (counts.get(key) || 0) + 1);
        total++;
      }
    const sorted = [...counts.values()].sort((a, b) => b - a);
    let acc = 0, n = 0;
    for (const v of sorted) {
      acc += v;
      n++;
      if (acc >= total * 0.95) break;
    }
    return n <= 40;
  }

  // Bring the image to a comfortable size: tiny pixel art (e.g. 24x24) is upscaled
  // without blur, large photos are downscaled.
  function normalize(bitmap, isPixel) {
    let w = bitmap.width, h = bitmap.height;
    const max = Math.max(w, h);
    let scale = 1;
    if (isPixel && max < 600) scale = Math.ceil(600 / max);
    else if (max > 1400) scale = 1400 / max;
    const c = makeCanvas(Math.round(w * scale), Math.round(h * scale));
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = !isPixel || scale < 1;
    g.imageSmoothingQuality = "high";
    g.drawImage(bitmap, 0, 0, c.width, c.height);
    return c;
  }

  // Remove a plain background: flood fill from the corners with the background color.
  function cutOut(source, tolerance) {
    const W = source.width, H = source.height;
    const c = makeCanvas(W, H);
    const g = c.getContext("2d");
    g.drawImage(source, 0, 0);
    const data = g.getImageData(0, 0, W, H);
    const px = data.data;
    const corners = [0, W - 1, (H - 1) * W, H * W - 1];
    const col = (p) => [px[p * 4], px[p * 4 + 1], px[p * 4 + 2]];
    const dist = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
    // background color = the corner color that matches the most other corners
    let bg = null, best = 0;
    for (const p of corners) {
      const c0 = col(p);
      const n = corners.filter((q) => dist(c0, col(q)) < tolerance).length;
      if (n > best) { best = n; bg = c0; }
    }
    if (best < 2) return { canvas: c, removed: 0 };

    const seen = new Uint8Array(W * H);
    const stack = corners.filter((p) => dist(col(p), bg) < tolerance);
    let removed = 0;
    while (stack.length) {
      const p = stack.pop();
      if (seen[p]) continue;
      seen[p] = 1;
      const i = p * 4;
      if (Math.abs(px[i] - bg[0]) + Math.abs(px[i + 1] - bg[1]) + Math.abs(px[i + 2] - bg[2]) >= tolerance) continue;
      px[i + 3] = 0;
      removed++;
      const x = p % W, y = (p / W) | 0;
      if (x > 0) stack.push(p - 1);
      if (x < W - 1) stack.push(p + 1);
      if (y > 0) stack.push(p - W);
      if (y < H - 1) stack.push(p + W);
    }
    // Bottom of the image (bust): if clothing is close to the background color, the fill can
    // leak into it; make everything between the left and right edges opaque.
    for (let y = Math.floor(H * 0.8); y < H; y++) {
      let xl = -1, xr = -1;
      for (let x = 0; x < W; x++) if (px[(y * W + x) * 4 + 3]) { xl = x; break; }
      for (let x = W - 1; x >= 0; x--) if (px[(y * W + x) * 4 + 3]) { xr = x; break; }
      for (let x = xl; xl >= 0 && x <= xr; x++) px[(y * W + x) * 4 + 3] = 255;
    }
    g.putImageData(data, 0, 0);
    return { canvas: c, removed: removed / (W * H) };
  }

  function opaqueBounds(canvas) {
    const { width: W, height: H } = canvas;
    const d = canvas.getContext("2d").getImageData(0, 0, W, H).data;
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (d[(y * W + x) * 4 + 3] > 20) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
    if (x1 < 0) return { x: 0, y: 0, w: W, h: H };
    return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }

  // Find the mouth line: a dark horizontal run framed by lighter pixels,
  // rather in the lower part of the face. Works well on pixel-art avatars.
  function detectMouth(av) {
    const { source, bbox: b } = av;
    const W = source.width;
    const d = av.cut.getContext("2d").getImageData(0, 0, W, source.height).data;
    const dark = (x, y) => {
      const i = (y * W + x) * 4;
      return d[i + 3] > 0 && lum(d, i) < 100;
    };
    const bright = (x, y) => {
      const i = (y * W + x) * 4;
      return d[i + 3] > 0 && lum(d, i) > 115;
    };
    const gap = Math.max(2, Math.round(b.h * 0.008));
    let best = null;
    const xStart = Math.round(b.x + b.w * 0.12), xEnd = Math.round(b.x + b.w * 0.95);
    for (let y = Math.round(b.y + b.h * 0.4); y < b.y + b.h * 0.88; y++) {
      let x = xStart;
      while (x < xEnd) {
        if (!dark(x, y) || dark(x, y - 1)) { x++; continue; }
        let x2 = x;
        while (x2 < xEnd && dark(x2, y) && !dark(x2, y - 1)) x2++;
        const len = x2 - x;
        if (len >= b.w * 0.05 && len <= b.w * 0.4) {
          const mid = (x + x2) >> 1;
          let hgt = 0;
          while (dark(mid, y + hgt) && hgt < len) hgt++;
          let okAbove = 0, okBelow = 0;
          for (let k = x; k < x2; k++) {
            if (bright(k, y - gap)) okAbove++;
            if (bright(k, y + hgt + gap)) okBelow++;
          }
          if (hgt >= 1 && hgt <= len * 0.6 && okAbove > len * 0.7 && okBelow > len * 0.7) {
            const score = len * (0.6 + (y - b.y) / b.h);
            if (!best || score > best.score) best = { x, y, w: len, h: hgt, score };
          }
        }
        x = x2 + 1;
      }
    }
    if (best) return { x: best.x, y: best.y, w: best.w, h: best.h, auto: true };
    return {
      x: Math.round(b.x + b.w * 0.4), y: Math.round(b.y + b.h * 0.62),
      w: Math.round(b.w * 0.2), h: Math.max(4, Math.round(b.h * 0.035)), auto: false,
    };
  }

  async function prepare(blob, { cutout = true, tolerance = 40 } = {}) {
    const bitmap = await createImageBitmap(blob);
    const probe = makeCanvas(bitmap.width, bitmap.height);
    probe.getContext("2d").drawImage(bitmap, 0, 0);
    const isPixel = looksLikePixelArt(probe);
    const source = normalize(bitmap, isPixel);
    let cut = source, removed = 0;
    if (cutout) {
      const r = cutOut(source, tolerance);
      if (r.removed > 0.2) { cut = r.canvas; removed = r.removed; } // otherwise the background was not really plain
    }
    const hasCutout = cut !== source;
    const bbox = hasCutout ? opaqueBounds(cut) : { x: 0, y: 0, w: source.width, h: source.height };
    return { source, cut, isPixel, hasCutout, removed, bbox };
  }

  function applyTint(canvas, tint) {
    const c = makeCanvas(canvas.width, canvas.height);
    const g = c.getContext("2d");
    g.drawImage(canvas, 0, 0);
    if (tint.every((v) => v === 1)) return c;
    const data = g.getImageData(0, 0, c.width, c.height);
    const p = data.data;
    for (let i = 0; i < p.length; i += 4) {
      p[i] *= tint[0];
      p[i + 1] *= tint[1];
      p[i + 2] *= tint[2];
    }
    g.putImageData(data, 0, 0);
    return c;
  }

  // Mouth colors, sampled from the (already tinted) avatar itself
  function mouthColors(canvas, box, tint) {
    const g = canvas.getContext("2d");
    const sample = (x, y) => {
      const d = g.getImageData(Math.max(0, Math.round(x)), Math.max(0, Math.round(y)), 1, 1).data;
      return [d[0], d[1], d[2]];
    };
    const above = Math.max(3, box.h * 0.6);
    const pts = [0.25, 0.5, 0.75].map((f) => sample(box.x + box.w * f, box.y - above));
    pts.sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]));
    const skin = pts[1];
    const line = sample(box.x + box.w / 2, box.y + box.h / 2);
    const t = (rgb) => `rgb(${rgb.map((v, i) => Math.round(v * tint[i])).join(",")})`;
    const css = (rgb) => `rgb(${rgb.join(",")})`;
    return {
      skin: css(skin),
      d: css(line),
      i: t([Math.round(line[0] * 0.5 + 60), Math.round(line[1] * 0.4 + 14), Math.round(line[2] * 0.4 + 16)]),
      t: t([196, 84, 78]),
      w: t([242, 238, 228]),
    };
  }

  // ---- Pixel-art mouth: cell-based shapes, generated for a mouth n cells wide ----
  function pixelShape(name, n) {
    const row = (l, m, r, w) => l + m.repeat(Math.max(0, w - 2)) + r;
    const full = (c, w) => c.repeat(w);
    const rounded = (w) => (w >= 4 ? row(".", "d", ".", w) : full("d", w));
    switch (name) {
      case "small": return { rows: [full("d", n), full("d", n)], offset: 0 };
      case "mid": return { rows: [full("d", n), row("d", "i", "d", n), rounded(n)], offset: 0 };
      case "wide": return { rows: [rounded(n), row("d", "w", "d", n), row("d", "t", "d", n), rounded(n)], offset: 0 };
      case "E": return { rows: [full("d", n + 2), row("d", "w", "d", n + 2), full("d", n + 2)], offset: -1 };
      case "O": {
        const w = Math.max(2, n - 1);
        return { rows: [full("d", w), row("d", "i", "d", w), full("d", w)], offset: Math.floor((n - w) / 2 + 0.5) };
      }
      case "O2": {
        const w = Math.max(2, n - 1);
        return { rows: [full("d", w), row("d", "i", "d", w), row("d", "i", "d", w), full("d", w)], offset: Math.floor((n - w) / 2 + 0.5) };
      }
      default: return null;
    }
  }

  function drawPixelMouth(g, box, shapeName, colors) {
    if (shapeName === "closed") return;
    const cell = box.h;
    const n = Math.max(2, Math.round(box.w / cell));
    const shape = pixelShape(shapeName, n);
    if (!shape) return;
    const cw = box.w / n;
    const pad = Math.max(2, Math.round(cell * 0.15));
    g.fillStyle = colors.skin; // erase the original line (and its halo)
    g.fillRect(box.x - pad, box.y - pad, box.w + 2 * pad, box.h + 2 * pad);
    // vertically centered on the line: the upper lip goes up, the lower lip goes down
    const y0 = box.y - Math.min(cell, Math.round(((shape.rows.length - 1) / 2) * cell));
    shape.rows.forEach((r, j) =>
      [...r].forEach((c, i) => {
        if (!colors[c] || c === ".") return;
        const x = Math.round(box.x + (i + shape.offset) * cw);
        const x2 = Math.round(box.x + (i + shape.offset + 1) * cw);
        g.fillStyle = colors[c];
        g.fillRect(x, Math.round(y0 + j * cell), x2 - x, Math.round(cell));
      })
    );
  }

  // ---- "Smooth" mouth (photos, drawings): the jaw drops, the upper lip rises ----
  function makeSmoothMouth() {
    const jaw = makeCanvas(1, 1), lip = makeCanvas(1, 1);
    const region = (cv, src, sx, sy, w, h, cx, cy, rx, ry) => {
      cv.width = Math.max(1, Math.round(w));
      cv.height = Math.max(1, Math.round(h));
      const g = cv.getContext("2d");
      g.drawImage(src, sx, sy, cv.width, cv.height, 0, 0, cv.width, cv.height);
      g.globalCompositeOperation = "destination-in";
      g.save();
      g.translate(cx, cy);
      g.scale(1, ry / rx);
      const grad = g.createRadialGradient(0, 0, 0, 0, 0, rx);
      grad.addColorStop(0, "rgba(0,0,0,1)");
      grad.addColorStop(0.55, "rgba(0,0,0,1)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = grad;
      g.fillRect(-rx, -rx, rx * 2, rx * 2);
      g.restore();
      g.globalCompositeOperation = "source-over";
    };

    return function draw(g, src, box, height, widthF, colors) {
      const o = height * box.w * 0.5;
      if (o < 1) return;
      const mx = box.x + box.w / 2, my = box.y + box.h / 2;
      const down = o * 0.7, up = o * 0.3;
      const hw = (box.w / 2) * widthF;
      // inside
      g.save();
      g.beginPath();
      g.ellipse(mx, my + (down - up) / 2, hw, o / 2 + box.h * 0.35, 0, 0, Math.PI * 2);
      g.fillStyle = colors.i;
      g.fill();
      g.clip();
      if (o > box.h * 1.2) {
        g.fillStyle = colors.w;
        g.fillRect(mx - hw, my - up - box.h * 0.4, hw * 2, o * 0.28);
      }
      g.beginPath();
      g.ellipse(mx, my + down + box.h * 0.2, hw * 0.65, o * 0.3, 0, 0, Math.PI * 2);
      g.fillStyle = colors.t;
      g.fill();
      g.restore();
      // upper lip and jaw, moved with feathered edges
      const uw = box.w * 2, uh = box.w * 0.7;
      region(lip, src, mx - uw / 2, my - uh, uw, uh, uw / 2, uh, uw / 2, uh);
      g.drawImage(lip, mx - uw / 2, my - uh - up);
      const jw = box.w * 2.2, jh = box.w * 1.3;
      region(jaw, src, mx - jw / 2, my, jw, jh, jw / 2, 0, jw / 2, jh);
      g.drawImage(jaw, mx - jw / 2, my + down);
    };
  }

  window.AvatarKit = { prepare, detectMouth, applyTint, mouthColors, drawPixelMouth, makeSmoothMouth, pixelShape };
})();
