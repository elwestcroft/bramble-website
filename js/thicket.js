// The hero bramble, painted by hand: flat gouache leaves and a loaded brush, drawn on twos like cut-paper animation.
// It grows in, rustles when the pointer brushes past, and pulls back from the frame when the trailer plays.
// Canes on the "back" layer are cut out where the film sits, so the thicket still wraps around it.
// A ripe berry comes off if you pick it. An unripe one only wobbles, until the ripe ones are gone.
// Nothing is drawn over or behind the words: canes stop short of them, and leaves that would touch them turn away or stay home.

const C = { cream: "#EFE8D6", sage: "#93BCA5", moss: "#4B7A62", forest: "#2A523E", deep: "#1D3529", gold: "#DDAE56", clay: "#B26B42", bark: "#7E4F35", red: "#A23C40", ink: "#161817" };
const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const noise = (seed) => { const R = rng(seed), g = Array.from({ length: 256 }, () => R() * 2 - 1); return (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return g[i & 255] * (1 - u) + g[(i + 1) & 255] * u; }; };
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const pop = (t) => { t = clamp(t); return t < 1 ? 1 - Math.pow(1 - t, 3) * Math.cos(t * 7) : 1; }; // a small overshoot as a leaf opens
function curve(pts, n) {
  const out = [], m = pts.length - 1, at = (k) => pts[clamp(k, 0, m)];
  for (let j = 0; j <= n; j++) { const f = Math.min(j / n, 0.99999) * m, i = Math.floor(f), u = f - i, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; out.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u ** 3))); }
  return out;
}
function even(pts, n) {
  const d = [0]; for (let i = 1; i < pts.length; i++) d.push(d[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  let k = 0; return Array.from({ length: n + 1 }, (_, j) => { const at = (j / n) * d[d.length - 1]; while (k < d.length - 2 && d[k + 1] < at) k++; const f = (at - d[k]) / (d[k + 1] - d[k] || 1); return [lerp(pts[k][0], pts[k + 1][0], f), lerp(pts[k][1], pts[k + 1][1], f)]; });
}
const rough = (g, pts, amp, seed, close = true) => { const a = noise(seed), b = noise(seed + 9); let L = 0; g.beginPath(); pts.forEach(([x, y], i) => { if (i) L += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]); const X = x + a(L / 3.2) * amp + a(L / 14 + 50) * amp * 1.4, Y = y + b(L / 3.2) * amp + b(L / 14 + 50) * amp * 1.4; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); close && g.closePath(); };

export function thicket(canvas, filmEl, { still, words = [], picked }) {
  const g = canvas.getContext("2d"); if (!g) return null;
  const hero = canvas.parentElement;
  let W = 0, HT = 0, dpr = 1, film = { x: 0, y: 0, w: 1, h: 1 }, canes = [], sprites = {}, grain = null, keep = [], berry = 40, falling = [], gone = new Set();

  /* ---------- the paintbox: every leaf, berry and flower is painted once, then stamped ---------- */
  function stamp(size, paint) { const c = document.createElement("canvas"), k = Math.max(1, dpr); c.width = c.height = Math.ceil(size * k); const q = c.getContext("2d"); q.scale(k, k); q.translate(size / 2, size / 2); q.lineCap = q.lineJoin = "round"; paint(q); return { c, size }; }
  // one leaflet: a soft lopsided shape with a few lumps for teeth, a midrib and a couple of careless veins
  function leaflet(q, x, y, rot, l, fill, vein, seed, sketch) {
    q.save(); q.translate(x, y); q.rotate(rot);
    const R = rng(seed), w = l * (0.35 + R() * 0.05), side = (s) => { const o = []; for (const [u, b, d] of [[0.14, 0.62, 0], [0.3, 1.04, 0.05], [0.4, 0.86, 0], [0.55, 0.97, 0.05], [0.65, 0.68, 0], [0.8, 0.58, 0.04]]) o.push([s * w * b * (0.93 + R() * 0.16), -l * (u + d * 0.6)]); return o; };
    const shape = [...curve([[0, 0], ...side(-1), [l * 0.02, -l * 1.02]], 44), ...curve([[l * 0.02, -l * 1.02], ...side(1).reverse(), [0, 0]], 44)];
    if (sketch) { q.strokeStyle = fill; q.lineWidth = Math.max(1.6, l * 0.042); rough(q, shape, l * 0.016, seed); q.stroke(); }
    else { q.fillStyle = fill; rough(q, shape, l * 0.013, seed); q.fill(); }
    q.strokeStyle = sketch ? fill : vein; q.lineWidth = Math.max(1.5, l * 0.042); rough(q, curve([[0, l * 0.02], [l * 0.04, -l * 0.42], [-l * 0.02, -l * 0.84]], 14), l * 0.016, seed + 3, false); q.stroke();
    q.lineWidth *= 0.8; for (const [u, d] of sketch ? [] : [[0.27, 1], [0.4, -1], [0.56, 1]]) { rough(q, [[0, -l * u], [d * w * 0.34, -l * (u + 0.11)], [d * w * 0.62, -l * (u + 0.15)]], l * 0.02, seed + u * 90, false); q.stroke(); }
    q.restore();
  }
  function paintbox(px) {
    const leaf = (fill, vein, seed, sketch) => stamp(px * 2.3, (q) => { const l = px; q.strokeStyle = fill; q.lineWidth = Math.max(2, px * 0.05); rough(q, curve([[0, 0], [px * 0.03, -px * 0.2], [0, -px * 0.36]], 8), 0.6, seed, false); q.stroke(); leaflet(q, -px * 0.02, -px * 0.26, -1.12 - (seed % 3) * 0.09, l * 0.62, fill, vein, seed + 1, sketch); leaflet(q, px * 0.02, -px * 0.26, 1.06 + (seed % 4) * 0.08, l * 0.6, fill, vein, seed + 2, sketch); leaflet(q, 0, -px * 0.32, (seed % 5) * 0.05 - 0.1, l * 0.76, fill, vein, seed + 4, sketch); });
    const set = (fill, vein, s, sketch) => [1, 2, 3, 4].map((i) => leaf(fill, vein, s + i * 7, sketch));
    const berry = (fill, seed) => stamp(px * 1.3, (q) => { const r = px * 0.115; q.strokeStyle = C.moss; q.lineWidth = px * 0.05; rough(q, [[0, -px * 0.5], [px * 0.02, -px * 0.3]], 0.5, seed, false); q.stroke(); [[0, -1.75], [-1.05, -1.2], [1.05, -1.2], [-1.75, -0.1], [0, -0.3], [1.75, -0.1], [-1.2, 1.05], [1.2, 1.05], [0, 1.2], [0, 2.3]].forEach(([a, b], i) => { const x = a * r * 0.92, y = b * r * 0.92 + px * 0.03; q.fillStyle = C.ink; q.globalAlpha = 0.55; rough(q, ringPts(x + 0.8, y + 1.2, r * 1.1), px * 0.008, seed + i); q.fill(); q.globalAlpha = 1; q.fillStyle = fill; rough(q, ringPts(x, y, r), px * 0.01, seed + i * 3); q.fill(); q.fillStyle = C.cream; rough(q, ringPts(x - r * 0.3, y - r * 0.34, r * 0.2), 0.3, seed + i); q.fill(); }); q.fillStyle = C.sage; [-0.95, -0.35, 0.3, 0.9].forEach((a, i) => { q.save(); q.translate(0, -px * 0.24); q.rotate(a * 1.35); rough(q, [[-px * 0.035, 0], [0, -px * 0.17], [px * 0.04, 0]], 0.6, seed + i); q.fill(); q.restore(); }); });
    const flower = (seed) => stamp(px * 1.2, (q) => { for (let i = 0; i < 5; i++) { q.save(); q.rotate((i / 5) * Math.PI * 2 + 0.2 + (i % 2) * 0.08); q.fillStyle = C.cream; const l = px * 0.4; rough(q, curve([[0, -px * 0.03], [-l * 0.4, -l * 0.42], [-l * 0.4, -l * 0.86], [0, -l * 1.02], [l * 0.42, -l * 0.8], [l * 0.36, -l * 0.38], [0, -px * 0.03]], 30), px * 0.012, seed + i * 5); q.fill(); q.restore(); } q.fillStyle = C.gold; rough(q, ringPts(0, 0, px * 0.115), px * 0.02, seed); q.fill(); });
    return { sage: set(C.sage, C.forest, 10), moss: set(C.moss, C.ink, 40), forest: set(C.forest, C.ink, 70), deep: set(C.deep, C.ink, 100), gold: set(C.gold, C.bark, 130), line: set(C.sage, C.sage, 160, true), red: [berry(C.red, 5), berry(C.red, 25)], unripe: [berry(C.gold, 45)], flower: [flower(3), flower(33)] };
  }
  const ringPts = (x, y, r) => Array.from({ length: 16 }, (_, i) => [x + Math.cos((i / 16) * 6.283) * r, y + Math.sin((i / 16) * 6.283) * r]);
  function makeGrain() { const c = document.createElement("canvas"); c.width = c.height = 220; const q = c.getContext("2d"), d = q.createImageData(220, 220), R = rng(8); for (let i = 3; i < d.data.length; i += 4) { const v = R(); d.data[i] = v > 0.95 ? 80 : v > 0.72 ? 26 : 0; } q.putImageData(d, 0, 0); return g.createPattern(c, "repeat"); }

  /* ---------- where the canes go ---------- */
  function build() {
    const R = rng(1912), small = W < 700, u = clamp(Math.min(W, 1500) / 1440, small ? 0.4 : 0.5, 1.05) * 100, { x, y, w, h } = film, cx = x + w / 2, bot = y + h;
    const px = u * (small ? 0.96 : 0.86), lip = u * 0.3; sprites = paintbox(px); canes = []; berry = px * 0.36; let berries = 0;
    const near = ([l, t, r, b], cx, cy, d) => { const dx = Math.max(l - cx, 0, cx - r), dy = Math.max(t - cy, 0, cy - b); return dx * dx + dy * dy < d * d; };
    const inWords = (cx, cy, d) => keep.some((k) => near(k, cx, cy, d)), glass = [x + lip, y + lip, x + w - lip, y + h - lip]; // leaves may lap the edge of the film, never the picture
    const clearOf = (layer, p, ang, z, leafy) => { const d = z * px, cx = p[0] + (leafy ? Math.sin(ang) * d * 0.56 : 0), cy = p[1] - (leafy ? Math.cos(ang) * d * 0.56 : 0), rad = d * (leafy ? 0.6 : 0.48); return !inWords(cx, cy, rad) && (layer !== "front" || !near(glass, cx, cy, rad)); };
    const cane = (layer, side, pts, o) => {
      const { r = 7, at = 0, span = 0.55, leaf = 0.6, size = 1, fill = C.clay, mix = ["sage", "moss"], extra = [], out = [1, 0] } = o, N = 120; let P = even(curve(pts, 300), N); const a = noise(canes.length * 13 + 5), b = noise(canes.length * 17 + 8), e1 = noise(canes.length + 60), e2 = noise(canes.length + 90);
      P.forEach((p, i) => { p[0] += a(i / 9) * u * 0.09; p[1] += b(i / 9) * u * 0.09; });
      const stop = P.findIndex((p, i) => i > 4 && inWords(p[0], p[1], (r * u) / 100 + 14)), part = stop < 0 ? 1 : stop / N; if (stop >= 0 && stop < 12) return;
      if (stop > 0) { const Q = P.slice(0, stop); P = Array.from({ length: N + 1 }, (_, i) => { const f = (i / N) * (Q.length - 1), k = Math.min(Q.length - 2, Math.floor(f)); return [lerp(Q[k][0], Q[k + 1][0], f - k), lerp(Q[k][1], Q[k + 1][1], f - k)]; }); }
      let len = 0; P.forEach((p, i) => { if (i) len += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]); }); const leaves = Math.max(2, Math.round(len / (leaf * u)));
      const dir = (i) => { const p = P[Math.max(0, i - 1)], q = P[Math.min(N, i + 1)]; return Math.atan2(q[1] - p[1], q[0] - p[0]); };
      const edge = P.map((p, i) => { const t = dir(i) + Math.PI / 2, k = (r * u / 100) * (1 - (i / N) * 0.72) * (1 + a(i / 5 + 40) * 0.22); return [[p[0] + Math.cos(t) * (k + e1(i * 0.9) * 0.9), p[1] + Math.sin(t) * (k + e1(i * 0.9) * 0.9)], [p[0] - Math.cos(t) * (k + e2(i * 0.9) * 0.9), p[1] - Math.sin(t) * (k + e2(i * 0.9) * 0.9)]]; });
      const thorns = [], bits = [];
      for (let i = 4; i < N - 4; i += 5 + Math.floor(R() * 3)) { const s = R() > 0.5 ? 1 : -1, t = dir(i), k = (r * u / 100) * (1 - (i / N) * 0.72); thorns.push({ i, p: P[i], t, s, k, l: (0.13 + R() * 0.05) * u * (1 - (i / N) * 0.4) }); }
      for (let j = 0; j < leaves; j++) {
        const t = 0.07 + (0.93 * (j + R() * 0.5)) / leaves, i = Math.min(N, Math.round(t * N)), s = j % 2 ? 1 : -1, last = j === leaves - 1, up = dir(i) + Math.PI / 2, lean = last ? 0 : s * (0.95 + R() * 0.45), z = (0.84 + R() * 0.34) * size * (1.08 - t * 0.3), k = mix[Math.floor(R() * mix.length)], v = Math.floor(R() * 4), ph = Math.floor(R() * 3);
        const fit = [[lean, 1], [lean * 0.55, 0.86], [lean * 0.4, 0.68], [-lean, 1], [lean, 0.74], [-lean, 0.74], [lean * 1.9, 0.74], [-lean * 1.9, 0.74], [lean, 0.55], [-lean, 0.55]].find(([a, q]) => clearOf(layer, P[i], up + a, z * q, true));
        if (fit) bits.push({ i, p: P[i], a: up + fit[0], k, v, z: z * fit[1], bend: 0, ph });
      }
      for (const [[ex, ey], k, z = 1] of extra) { const i = P.reduce((m, q, j) => (Math.hypot(q[0] - ex, q[1] - ey) < Math.hypot(P[m][0] - ex, P[m][1] - ey) ? j : m), 0), p = [P[i][0], P[i][1] + (k === "flower" ? -u * 0.08 : u * 0.4 * z)]; const id = k === "flower" ? 0 : ++berries; if (!gone.has(id) && clearOf(layer, p, 0, z, false)) bits.push({ id, i, p, a: k === "flower" ? R() * 6 : (R() - 0.5) * 0.3, k, v: 0, z, bend: 0, ph: Math.floor(R() * 3), top: 1 }); }
      bits.sort((m, n) => (m.top || 0) - (n.top || 0)); canes.push({ layer, side, P, edge, thorns, bits, at, span, fill, out, N });
    };
    // Every cane grows up from the ground. Two climb the sides and turn along the top, two run along the foot, and all of them keep
    // the same small gap from the player, so the brambles fit it like a frame at any size.
    for (const s of [-1, 1]) {
      const L = s < 0, room = (L ? x : W - x - w) / u, X = (v) => { const o = Math.min(v, Math.max(room * 0.72, 0.1)); return L ? x - o * u : x + w + o * u; }, far = (v) => (L ? x - v * u : x + w + v * u), In = (f) => (L ? x + w * f : x + w * (1 - f)), soil = HT + u * 0.5;
      // behind: a thinner cane twined around each side, and a dark one along the foot
      cane("back", s, [[far(0.75), soil], [far(0.42), bot + u * 0.3], [X(0.14), y + h * 0.84], [X(0.52), y + h * 0.56], [X(0.16), y + h * 0.27], [X(0.5), y + u * 0.02], [X(0.1), y - u * 0.4], [In(0.1), y - u * 0.36], [In(L ? 0.24 : 0.2), y - u * 0.2]], { r: 5, at: 0.16, span: 0.7, leaf: 0.84, fill: C.bark, mix: ["forest", "moss", "forest"], out: [1, -0.3] });
      cane("back", s, [[far(1.5), soil], [far(0.6), bot + u * 0.62], [In(0.03), bot + u * 0.42], [In(0.16), bot + u * 0.34], [In(L ? 0.25 : 0.29), bot + u * 0.16]], { r: 5, at: 0.2, span: 0.55, leaf: 0.78, fill: C.bark, mix: ["forest", "moss"], out: [1.35, 0.2] });
      // in front: up the side, round the corner and along the top
      cane("front", s, [[far(1.35), soil], [far(0.85), bot + u * 0.3], [X(0.34), y + h * 0.76], [X(0.13), y + h * 0.46], [X(0.25), y + h * 0.18], [X(0.05), y - u * 0.13], [In(0.1), y - u * 0.19], [In(0.22), y - u * 0.1], [In(L ? 0.4 : 0.35), y - u * 0.2]], { r: 8.5, at: L ? 0.02 : 0.08, span: 0.8, leaf: 0.64, mix: ["sage", "moss", "sage", "sage", "moss", "sage", L ? "gold" : "sage"], extra: L ? [[[In(0.012), y - u * 0.12], "flower", 0.95], [[X(0.34), y + h * 0.7], "red", 1]] : [[[In(0.13), y - u * 0.18], "flower", 0.85], [[X(0.2), y + h * 0.3], "red", 0.95]], out: [1, -0.55] });
      // up to the corner, then along the foot
      cane("front", s, [[far(0.5), soil], [far(0.36), bot + u * 0.62], [In(-0.002), bot + u * 0.16], [In(0.1), bot + u * 0.2], [In(0.22), bot + u * 0.12], [In(L ? 0.34 : 0.38), bot + u * 0.2]], { r: 7.2, at: L ? 0.14 : 0.1, span: 0.6, leaf: 0.6, mix: ["moss", "sage", "sage", "moss", L ? "sage" : "gold"], extra: L ? [[[In(0.07), bot + u * 0.2], "unripe", 0.9], [[In(0.23), bot + u * 0.12], "flower", 0.9]] : [[[In(0.015), bot + u * 0.16], "flower", 1], [[In(0.12), bot + u * 0.2], "red", 1], [[In(0.19), bot + u * 0.15], "unripe", 0.8]], out: [1.35, 0.2] });
      // wide screens have ground to spare beside the player: a few low canes arch over it, away from the frame
      for (let v = 2, k = 0; v < room - 0.2 && k < 5; v += 1.5, k++) { const lift = 0.6 - k * 0.1 + (L ? 0 : 0.07); cane("back", s, [[far(v), soil], [far(v + 0.12), bot - h * lift * 0.5], [far(v + 0.75), bot - h * lift], [far(v + 1.5), bot - h * lift * 0.74]], { r: 5, at: 0.1 + k * 0.07, span: 0.6, leaf: 0.95, fill: C.bark, mix: ["forest", "deep", "moss"], out: [0.6, 0.3] }); }
    }
    ripen();
  }
  const fruit = () => canes.flatMap((c) => c.bits.filter((b) => b.id && b.p[0] > 0 && b.p[0] < W).map((b) => ({ c, b })));
  const ripen = () => { if (gone.size && !fruit().some(({ b }) => b.k === "red")) for (const { b } of fruit()) b.k = "red"; };
  const under = (x, y, slack) => part || partTo || grow < GROWN ? null : fruit().map((f) => ({ ...f, d: Math.hypot(f.b.p[0] - x, f.b.p[1] - y) })).filter((f) => f.d < Math.max(berry * f.b.z, slack)).sort((a, b) => a.d - b.d)[0];
  function pick(x, y, slack) {
    const f = under(x, y, slack); if (!f) return; const { c, b } = f; calm = performance.now();
    if (b.k !== "red") { if (!still && !held) b.bend = 0.7; return wake(); }
    c.bits.splice(c.bits.indexOf(b), 1); gone.add(b.id); if (!still && !held) falling.push({ b, t0: performance.now() });
    ripen(); wake(); picked?.(gone.size, fruit().length);
  }
  function measure() {
    const a = hero.getBoundingClientRect(), f = filmEl.getBoundingClientRect(); if (!a.width || !f.width) return;
    W = Math.round(a.width); HT = Math.round(a.height); film = { x: f.left - a.left, y: f.top - a.top, w: f.width, h: f.height };
    keep = words.map((e) => e.getBoundingClientRect()).filter((r) => r.width).map((r) => [r.left - a.left - 6, r.top - a.top - 4, r.right - a.left + 6, r.bottom - a.top + 4]);
    dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(7.5e6 / (W * HT)));
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(HT * dpr); grain = makeGrain(); build();
  }

  /* ---------- drawing ---------- */
  let grow = still ? 9 : 0, part = 0, partTo = 0, frame = 0, seen = false, on = false, timer = 0, t0 = 0, last = 0, drawn = 0, held = false, calm = 0; const ptr = { x: -999, y: -999, at: 0 };
  const GROWN = 1.35;
  function paintCane(c) {
    const G = clamp((grow - c.at) / c.span), n = Math.floor(G * c.N); if (n < 1) return;
    const k = part * film.w * 0.16 + part * 60; g.save(); g.translate(c.side * c.out[0] * k, c.out[1] * k);
    g.fillStyle = c.fill; g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(...c.edge[i][0]); g.lineTo(...c.P[Math.min(c.N, n + 1)]); for (let i = n; i >= 0; i--) g.lineTo(...c.edge[i][1]); g.closePath(); g.fill();
    for (const t of c.thorns) { if (t.i > n) break; const a = t.t + (t.s * Math.PI) / 2, bx = t.p[0] + Math.cos(a) * t.k * 0.6, by = t.p[1] + Math.sin(a) * t.k * 0.6, ux = Math.cos(t.t), uy = Math.sin(t.t), z = t.l * clamp((n - t.i) / 6); g.beginPath(); g.moveTo(bx - ux * z * 0.42, by - uy * z * 0.42); g.lineTo(bx + Math.cos(a) * z - ux * z * 0.35, by + Math.sin(a) * z - uy * z * 0.35); g.lineTo(bx + ux * z * 0.36, by + uy * z * 0.36); g.closePath(); g.fill(); }
    for (const b of c.bits) {
      const z = pop((grow - c.at - (b.i / c.N) * c.span) / 0.2) * b.z; if (z <= 0.02) continue;
      const boil = still ? 0 : [0, 0.022, -0.018][(frame + b.ph) % 3], S = sprites[b.k], s = S[b.v % S.length], q = s.size * z;
      g.save(); g.translate(b.p[0], b.p[1]); g.rotate(b.a + boil + b.bend); g.drawImage(s.c, -q / 2, -q / 2, q, q); g.restore();
    }
    g.restore();
  }
  function draw() {
    drawn++; frame++; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const c of canes) if (c.layer === "back") paintCane(c);
    g.save(); g.globalCompositeOperation = "destination-out"; g.beginPath(); g.roundRect ? g.roundRect(film.x, film.y, film.w, film.h, 14) : g.rect(film.x, film.y, film.w, film.h); g.fill(); g.restore();
    for (const c of canes) if (c.layer === "front") paintCane(c);
    for (const f of [...falling]) { const t = (performance.now() - f.t0) / 1000, S = sprites.red, z = S[0].size * f.b.z, y = f.b.p[1] + 1500 * t * t; if (t > 0.8 || y > HT + z) { falling.splice(falling.indexOf(f), 1); continue; } g.save(); g.globalAlpha = clamp((0.8 - t) * 5); g.translate(f.b.p[0] + t * 22, y); g.rotate(f.b.a + t * 2.4); g.drawImage(S[f.b.v % S.length].c, -z / 2, -z / 2, z, z); g.restore(); }
    g.save(); g.globalCompositeOperation = "destination-out"; g.fillStyle = grain; g.fillRect(0, 0, W, HT); g.restore();
  }
  function rustle(dt) { // leaves lean away from the pointer, then settle
    let busy = false; const reach = 120, live = performance.now() - ptr.at < 500;
    for (const c of canes) for (const b of c.bits) {
      let to = 0; if (live) { const dx = b.p[0] - ptr.x, dy = b.p[1] - ptr.y, d = Math.hypot(dx, dy); if (d < reach) { const lx = Math.sin(b.a), ly = -Math.cos(b.a); to = Math.sign(lx * dy - ly * dx || 1) * (1 - d / reach) * 0.62; } }
      b.bend += (to - b.bend) * (1 - Math.exp(-dt * 9)); if (Math.abs(b.bend) > 0.01) busy = true;
    }
    return busy || live || falling.length > 0;
  }
  // on twos while it grows or rustles, then it breathes for a moment and settles until someone brushes past again
  function tick() {
    timer = 0; if (!on || still || held) return; const now = performance.now(), dt = Math.min(0.2, (now - last) / 1000); last = now;
    if (grow < GROWN) { t0 ||= now; grow = Math.min(GROWN, ((now - t0) / 1000) * 0.44); }
    part += (partTo - part) * (1 - Math.exp(-dt * 4)); if (Math.abs(partTo - part) < 0.004) part = partTo;
    const moving = part !== partTo, busy = rustle(dt); draw();
    if (part === 1 && !moving) return; // the trailer is playing: hold still
    if (grow < GROWN || moving || busy) calm = now; else if (now - calm > 1600) return;
    timer = setTimeout(() => requestAnimationFrame(tick), moving ? 30 : grow < GROWN ? 70 : busy ? 60 : 240);
  }
  const wake = () => { if (still || held) { part = partTo; draw(); } else if (!timer && on) { last = performance.now(); timer = setTimeout(() => requestAnimationFrame(tick), 0); } };

  measure(); if (still) draw();
  // browsers pause animation in pages that are out of view: draw it full-grown rather than leave the hero bare
  setTimeout(() => { if (!drawn) { grow = 9; draw(); } }, 1500);
  let rz; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (canvas.offsetParent === null) return; measure(); draw(); wake(); }, 160); });
  const spot = (e) => { const a = hero.getBoundingClientRect(); return [e.clientX - a.left, e.clientY - a.top]; };
  hero.addEventListener("click", (e) => { if (!e.target.closest("a,button,video,summary,details[open]")) pick(...spot(e), e.pointerType === "touch" ? 24 : 14); });
  hero.addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; hero.style.cursor = under(...spot(e), 14)?.b.k === "red" ? "pointer" : ""; if (still || held) return; const a = hero.getBoundingClientRect(); ptr.x = e.clientX - a.left; ptr.y = e.clientY - a.top; const idle = performance.now() - ptr.at > 500; ptr.at = performance.now(); if (idle && timer && grow >= GROWN && partTo === 0) { clearTimeout(timer); timer = 0; } wake(); }, { passive: true });
  new IntersectionObserver(([e]) => { on = e.isIntersecting; on && wake(); }).observe(hero);
  return { hold: (v) => { held = v; clearTimeout(timer); timer = 0; if (v) { grow = 9; for (const c of canes) for (const b of c.bits) b.bend = 0; } else { grow = Math.min(grow, GROWN); calm = performance.now(); } wake(); }, part: (v) => { partTo = v ? 1 : 0; if (timer) { clearTimeout(timer); timer = 0; } wake(); }, measure: () => { measure(); drawn && draw(); wake(); }, stats: () => ({ canes: canes.length, berries: fruit().map(({ b }) => [b.k, Math.round(b.p[0]), Math.round(b.p[1])]), bits: canes.reduce((n, c) => n + c.bits.length, 0), drawn, dpr, size: [canvas.width, canvas.height] }) };
}
