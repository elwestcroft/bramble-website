// The Story Map ride: close on one plot point, down its line to the next, then back until the whole book is on the page.
// Everything is drawn on one canvas from the map itself, so the words stay sharp and the last picture fits any frame.
// The storylines, events, beats and colors are the ones in the real screenshot (img/home/story-map.webp), less one storyline to
// keep the last picture calm. The screenshot stays in the page for anyone without JavaScript and for screen readers. The paintings are single pieces: each one stands upright at its own spot beside the
// line, so its size, its place and how sharp it is all come from how far away it is. They are gone before the camera lifts.
// Units are the screenshot's, at 2576 wide. x runs along the book, y down the lanes, z up off the map.

const ART = {clayC: [24, 24, 292, 466, 0.452, 0.47, 88.2], sageC: [364, 24, 288, 461, 0.542, 0.48, 87.1], flag: [700, 24, 274, 459, 0.666, 0.49, 86.9], captain: [24, 538, 421, 459, 0.443, 0.66, 86.9], torch: [493, 538, 205, 433, 0.495, 0.67, 81.8], spear: [746, 538, 198, 431, 0.53, 0.67, 81.6], guard: [992, 538, 200, 428, 0.537, 0.67, 80.9], haven: [24, 1045, 1068, 420, 0.5, 1], sageB: [1140, 1045, 258, 407, 0.453, 0.65, 76.9], clayB: [24, 1513, 238, 407, 0.586, 0.7, 76.9], drum: [310, 1513, 209, 333, 0.471, 0.62, 62.9], sageA: [567, 1513, 377, 323, 0.33, 0.41, 61], clayA: [992, 1513, 377, 323, 0.668, 0.4, 61.2], pine: [24, 1968, 163, 300, 0.503, 0.15], pines: [235, 1968, 274, 300, 0.502, 0.6], bare: [557, 1968, 214, 280, 0.481, 0.21], fir: [819, 1968, 200, 270, 0.5, 0.16], tower: [1067, 1968, 160, 260, 0.5, 0.96], stones: [24, 2316, 203, 210, 0.498, 1], rock: [275, 2316, 190, 130, 0.5, 0.92], camp: [513, 2316, 316, 110, 0.497, 0.13]}; // x y w h, where the feet are across it, how wide they stand, and a figure's height on the map; printed by redesign/build-ride.mjs
const SHEET = [1440, 2552];
const X0 = 287, X1 = 2545, COL = (X1 - X0) / 8, NOW = 3;
const BEATS = ["Hook", "Inciting Incident", "Debate", "First Plot Point", "Reaction", "Midpoint", "Dark Night", "Climax"], RANK = [7, 2, 1, 8, 3, 6, 4, 9];
// name, color, [x, event, written yet?, how much its label matters when there isn't room for all of them]
const LANES = [
  ["Main plot", "#8CB49D", [[376, "The bells ring", 1, 9], [535, "The sealed letter", 1, 1], [738, "Mara takes the North Road", 1, 3], [1145, "First waystation", 0, 5], [1416, "The Wraith Queen’s offer", 0, 6], [1912, "Betrayal revealed", 0, 7], [2319, "Duskhaven burns", 0, 9]]],
  ["Mara’s arc", "#C18E7B", [[376, "Wants to disappear", 1, 9], [783, "Chooses exile", 1, 6], [1416, "Tempted: bargain", 0, 7], [1957, "Chooses to be seen", 0, 5], [2364, "Claims the hollow crown", 0, 9]]],
  ["War of the North", "#C8BA82", [[467, "Regent seals the gates", 1, 7], [964, "Levies raised", 0, 6], [1529, "First skirmish", 0, 9], [2206, "March on Duskhaven", 0, 9]]],
];
const WAR = LANES.length - 1, FROM = 1529, TO = 2206, NEAR = 14;
const BG = [21, 23, 20], GROUND = [24, 34, 31], SKY = "#20343A", PALE = "#F3F2EC", CREAM = "#EFE8D6", MOON = "#DDAE56", SOFT = "#A9B2AA";
const A = 0.12, B = 0.46, C = 0.62, D = 0.9; // the ride starts, arrives, the camera lifts, and the whole map is there. From B to C it walks with the army
const FIGHT = [["sageA", -2, -62], ["sageB", -34, -92], ["sageC", -52, -60], ["sageA", -84, -90], ["sageB", -102, -62], ["clayA", 88, -64], ["clayB", 114, -94], ["clayC", 138, -62], ["clayA", 168, -92], ["clayB", 188, -62]];
const MARCH = ["captain", "drum", "flag", "spear", "torch", "guard", "spear"], ROW = -64, STEP = 46;
const TOWN = [3095, -300, 190], LIGHTS = [[0.06, 0.8], [0.15, 0.82], [0.21, 0.56], [0.33, 0.53], [0.41, 0.24], [0.47, 0.54], [0.53, 0.54], [0.36, 0.83], [0.6, 0.8], [0.67, 0.63], [0.76, 0.6], [0.72, 0.81], [0.85, 0.83]]; // where it stands and how tall, and its lit windows

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ease = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); }, step = (a, b, v) => ease((v - a) / (b - a));
const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t))).join()})`, rgba = (hex, a) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join()},${a.toFixed(3)})`;
const track = (p, keys) => { let i = 0; while (i < keys.length - 2 && p > keys[i + 1][0]) i++; const [a, b] = [keys[i], keys[i + 1]]; return lerp(a[1], b[1], ease((p - a[0]) / (b[0] - a[0]))); };
const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const RAD = Math.PI / 180;

export function storymap(frame, { step: onstep = () => {} } = {}) {
  const cv = document.createElement("canvas"); let g = cv.getContext("2d"); if (!g) return null;
  cv.setAttribute("aria-hidden", "true"); frame.append(cv);
  const bar = document.createElement("div"); bar.className = "mapbar"; bar.setAttribute("aria-hidden", "true");
  bar.innerHTML = `<b>Story Map</b><span>${["Arcs", "Grid", "Board", "Cast", "Places", "Items"].map((t, i) => `<i${i ? "" : ' class="on"'}>${t}</i>`).join("")}</span><span class="order"><i class="on">Narrative</i><i>Chronological</i></span>`;
  frame.append(bar); frame.classList.add("live");

  let W = 0, H = 0, F = 0, L = null, held = false, seen = false, raf = 0, last = 0, clock = 0, P = 0, T = 0, timed = null, was = null;
  const art = new Image(), soft = new Image(); let want = false, lay = null;
  const load = () => { if (want) return; want = true; for (const [im, src] of [[art, "/img/story/ride.webp"], [soft, "/img/story/ride-soft.webp"]]) { im.onload = () => wake(true); im.src = src; } };
  const drawn = (im) => im.complete && im.naturalWidth > 0;
  const font = (px, w = 500, f = '"Instrument Sans",system-ui,sans-serif') => { g.font = `${w} ${px.toFixed(2)}px ${f}`; };

  /* ---------- the last picture: where everything sits once the map lies flat in this frame ---------- */
  function fit(again) {
    const k = Math.min(devicePixelRatio || 1, 2), w = frame.clientWidth, h = frame.clientHeight; if (!w || !h || (!again && L && w === W && h === H && cv.width === Math.round(w * k))) return; W = w; H = h;
    cv.width = Math.round(W * k); cv.height = Math.round(H * k); g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingQuality = "high"; lay = null;
    F = 0.9 * Math.sqrt(W * H);
    const slim = innerWidth <= 820, phone = innerWidth <= 520, /* the same steps as .mapbar in home.css */ top = slim ? 58 : 76, left = slim ? 12 : 158, right = slim ? 10 : 18, s = (W - right - left) / (X1 - X0), lh = (H - top - (slim ? 15 : 40)) / LANES.length;
    const px = phone ? 10.5 : slim ? 11 : clamp(W / 98, 11.5, 13.5), dot = Math.max(slim ? 4.6 : 5.6, 13 * s), drop = slim ? clamp(lh / 2 - 9, 18, 46) : lh * 0.38, line = top + drop, most = clamp(Math.floor((lh - drop - dot - px * 0.72) / (px * 1.2)), 1, 3), sx = (x) => left + (x - X0) * s;
    font(px, 500); const cap = most < 2 ? 170 : slim ? 84 : 150;
    const labels = LANES.map(([, , ev]) => { // wrap each label into the room it has, and drop the least important ones when there is none
      let on = ev.map((e, i) => i); const wrap = (text, w) => { const out = []; for (const word of text.split(" ")) { const t = out.length ? `${out.at(-1)} ${word}` : word; if (out.length && g.measureText(t).width <= w) out[out.length - 1] = t; else out.push(word); } return out; };
      const even = (text, w) => { let rows = wrap(text, w); if (rows.length > 1) for (let t = w - 4; t > 24; t -= 4) { const r = wrap(text, t); if (r.length > rows.length) break; rows = r; } return rows; }; // no word left alone on the last line
      for (;;) {
        const fits = on.map((i, k) => { const x = sx(ev[i][0]), l = k ? (sx(ev[on[k - 1]][0]) + x) / 2 : 4, r = k < on.length - 1 ? (sx(ev[on[k + 1]][0]) + x) / 2 : W - 4; let w = 2 * Math.min(x - l, r - x) - 6, cx = x; if (!k || k === on.length - 1) { w = Math.min(r - l - 6, cap); cx = clamp(x, l + w / 2 + 3, r - w / 2 - 3); } w = Math.min(w, cap); const rows = even(ev[i][1], w), wide = Math.max(...rows.map((t) => g.measureText(t).width)); if (w >= wide) cx = clamp(x, l + wide / 2 + 3, r - wide / 2 - 3); return { i, rows, cx: cx - x, wide, ok: wide <= w + 0.5 && rows.length <= Math.min(most, slim ? 2 : 3) }; });
        const bad = fits.findIndex((f) => !f.ok); if (bad < 0) return Object.fromEntries(fits.map((f) => [f.i, f]));
        const near = [bad - 1, bad, bad + 1].filter((k) => k >= 0 && k < on.length).sort((a, b) => ev[on[a]][3] - ev[on[b]][3]); on = on.filter((_, k) => k !== near[0]);
      }
    });
    font(slim ? 9.5 : 11, 600); const heads = new Set(), taken = [];
    for (const i of BEATS.map((_, i) => i).sort((a, b) => RANK[b] - RANK[a])) { const x = sx(X0 + i * COL) + (slim ? 4 : 9), w = g.measureText(BEATS[i].toUpperCase()).width * 1.09 + 8; if (x + w <= W - 2 && taken.every(([a, b]) => x + w < a || x > b)) { heads.add(i); taken.push([x, x + w]); } }
    L = { slim, phone, top, left, s, lh, line, px, labels, heads, gap: lh / s, home: [sx(TO), line + WAR * lh], dot, k };
    L.poses = poses(); if (!L.props) L.props = plant(); was = null;
  }

  /* ---------- the camera ---------- */
  function poses() { // two close-ups and the ride between them, for this frame's shape
    const tilt = (sy, hy) => 90 - Math.atan(((sy - hy) * H) / F) / RAD, turn = clamp(56.5 - Math.atan((0.54 * W) / F) / RAD, 6, 28), slender = (L.slender = clamp((1.95 - W / H) / 0.95)), close = F / (L.phone ? 2.25 : clamp(H / 149, 2.45, 3.4)), run = F / (L.phone ? 2.4 : clamp(H / 130, 2.6, 3.6)); L.walk = (0.22 * W * close) / (F * 0.84);
    return {
      sx: [[0, 0.46], [A, 0.46], [0.27, 0.43], [0.35, 0.43], [B + 0.02, 0.5], [C, 0.5]], sy: [[0, 0.57], [A, 0.57], [0.27, 0.71], [0.35, 0.71], [B + 0.02, 0.56], [C, 0.51]],
      dist: [[0, close * 1.08], [A, close], [0.27, run], [0.35, run * 0.95], [B + 0.02, close], [C, close]], yaw: [[0, turn - 3], [0.07, turn - 2], [0.31, 72], [0.35, 72], [B + 0.04, lerp(34, 51, slender)], [C, lerp(33, 50, slender)]],
      pitch: [[0, tilt(0.57, 0.23)], [A, tilt(0.57, 0.23)], [0.27, tilt(0.71, 0.31)], [0.35, tilt(0.71, 0.31)], [B + 0.02, tilt(0.56, 0.23)], [C, tilt(0.51, 0.23)]],
      focus: [[0, 1.16], [A, 1.16], [0.27, 1.8], [0.34, 1.8], [B, 1.2], [C, 1.2]], lens: [[0, 1], [A, 1], [0.24, 0.35], [0.35, 0.35], [B, 1], [C, 1]], // what is sharp, and how soft the rest is
    };
  }
  const walk = (p) => { const t = clamp((p - B + 0.05) / (C + 0.04 - B)); return t * t * (3 - 2 * t); }; // the camera and the army, side by side
  function camera(p) {
    const k = L.poses, e = ease((p - C) / (D - C)), q = Math.min(p, C), s = ease((p - A) / (B - A)), z = 5 * (1 - e), step = L.walk * walk(p);
    const at = [lerp(lerp(FROM, TO, s) + step, TO, e), 0, z], yaw = track(q, k.yaw) * (1 - e) * RAD, pitch = track(q, k.pitch) * (1 - e) * RAD, near = track(q, k.dist), dist = Math.exp(lerp(Math.log(near), Math.log(F / L.s), e));
    const sx = lerp(track(q, k.sx) * W, L.home[0], e), sy = lerp(track(q, k.sy) * H, L.home[1], e);
    const [cy, sn, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)], f = [sp * sn, -sp * cy, -cp], u = [cp * sn, -cp * cy, sp], r = [cy, sn, 0], o = at.map((v, i) => v - f[i] * dist);
    return { p, e, s, z, o, f, u, r, sx, sy, pitch, yaw, step, focus: near * track(q, k.focus), lens: track(q, k.lens) * clamp(H * 0.0075, 2.2, 4), gap: lerp(130, L.gap, e), horizon: pitch < 0.02 ? -1e6 : sy - F * Math.tan(Math.PI / 2 - pitch) };
  }
  const view = (c, x, y, z) => { const [a, b, d] = [x - c.o[0], y - c.o[1], z - c.o[2]]; return [a * c.r[0] + b * c.r[1], a * c.u[0] + b * c.u[1] + d * c.u[2], a * c.f[0] + b * c.f[1] + d * c.f[2]]; };
  const flat = (c, v) => [c.sx + (F * v[0]) / v[2], c.sy - (F * v[1]) / v[2], F / v[2]];
  const cut = (a, b) => { const t = (NEAR - a[2]) / (b[2] - a[2]); return a.map((v, i) => lerp(v, b[i], t)); };

  /* ---------- the country along the line ---------- */
  const piece = (n, x, y, h = ART[n][6]) => ({ n, x, y, h });
  const fight = FIGHT.map(([n, x, y]) => piece(n, FROM + x, y));
  // the army is on the road from the first frame, just past the edge of the opening view (`turn`), so the camera finds it there
  const army = (c) => { const lead = TO + lerp(88, 62, L.slender) + c.step - 30 * (1 - step(0.28, C + 0.03, c.p)); return MARCH.map((n, i) => piece(n, lead - i * STEP - (i ? 14 : 0), ROW)); };
  const box = (c, o) => { const v = view(c, o.x, o.y, 0); if (v[2] < 40) return null; const [x, y, k] = flat(c, v), a = ART[o.n], h = o.h * k, w = (h * a[2]) / a[3]; return [x - w * a[4], y - h, x + w * (1 - a[4]), y]; };
  function plant() { // trees and stones: never in the camera's way, and never behind or in front of a soldier where the picture rests
    const R = rng(12), path = []; for (let p = 0; p <= C; p += 0.01) { const c = camera(p); path.push([c.o, [lerp(FROM, TO, c.s) + c.step, 0]]); }
    const clear = (x, y, w) => path.every(([o, t]) => { const [dx, dy] = [t[0] - o[0], t[1] - o[1]], k = clamp(((x - o[0]) * dx + (y - o[1]) * dy) / (dx * dx + dy * dy)); return Math.hypot(x - o[0] - dx * k, y - o[1] - dy * k) > w; });
    const town = { n: "haven", x: TOWN[0], y: TOWN[1], h: TOWN[2] }, rests = [0, A, B, (B + C) / 2, C].map((p) => { const c = camera(p); return [c, [...(p < 0.2 ? fight : []), ...army(c), town].map((o) => box(c, o)).filter((b) => b && b[2] > 0 && b[0] < W)]; });
    const hides = (o) => rests.some(([c, all]) => { const b = box(c, o); return b && b[2] > 0 && b[0] < W && ((o.y > 0 && (c.p > 0.2 || b[3] - b[1] > H * 0.3)) || all.some((a) => b[0] < a[2] + 5 && b[2] > a[0] - 5 && b[1] < a[3] && b[3] > a[1])); });
    const out = [town, piece("camp", 1356, -150, 26)]; for (let x = 1980; x > 1640; x -= 20) { const o = piece("tower", x, 175, 92); if (!hides(o) && clear(x, 175, 90)) { out.push(o); break; } }
    const kinds = [["pine", 62], ["fir", 52], ["pines", 68], ["pine", 54], ["bare", 46], ["rock", 17], ["fir", 44], ["stones", 32], ["pines", 60]], bands = [[-150, -58, 24], [-420, -170, 30], [-900, -440, 44], [64, 160, 26], [170, 430, 40]];
    for (const [y0, y1, gap] of bands) for (let x = 1180; x < 2900; x += gap) { const [n, h] = kinds[Math.floor(R() * kinds.length)], o = piece(n, x + R() * gap, lerp(y0, y1, R()), h * (0.85 + R() * 0.35)); if (R() < 0.3 || (o.y < 0 && o.y > (o.x > 1745 && o.x < 1890 ? -88 : -118) && o.x > 1340) || hides(o) || !clear(o.x, o.y, 54 + o.h * 0.3)) continue; if (out.every((q) => q === town || Math.hypot(q.x - o.x, q.y - o.y) > 34 + (q.h + o.h) * 0.3)) out.push(o); }
    return out;
  }
  const rough = (seed, edge) => { const R = rng(seed), a = [], b = []; for (const [x, y, w, j = 5] of edge) { a.push([x, y - w - R() * j, 0]); b.unshift([x, y + w + R() * j, 0]); } return [...a, ...b]; };
  const TRACK = (() => { const e = []; for (let x = 1780; x <= TOWN[0]; x += 24) { const t = clamp((x - 2420) / (TOWN[0] - 2420)); e.push([x, lerp(ROW, TOWN[1] + 4, t * t * (3 - 2 * t)), 13 * clamp((x - 1768) / 120), 5 * (1 - clamp((x - 2200) / 220))]); } return rough(8, e); })(); // the snow the army has trodden, all the way to the gate
  const TRAMPLED = rough(3, Array.from({ length: 19 }, (_, i) => { const t = i / 18; return [FROM - 142 + t * 376, -77, 32 * Math.sqrt(Math.sin(Math.PI * clamp(t, 0.01, 0.99)))]; }));
  const snow = (() => { const R = rng(5); return Array.from({ length: 170 }, () => [R() * 520, R() * 520, R() * 190, 0.6 + R() * 0.8]); })(), stars = (() => { const R = rng(31); return Array.from({ length: 34 }, () => [R() * 2.6 - 0.4, R() * 0.9, 0.5 + R() * 0.9]); })();

  /* ---------- drawing ---------- */
  function wire(c, x0, x1, y, z, w, least, fill, w0 = w) { // a line on the map, thicker where it is nearer
    let a = view(c, x0, y, z), b = view(c, x1, y, z); if (a[2] < NEAR && b[2] < NEAR) return; if (a[2] < NEAR) a = cut(a, b); else if (b[2] < NEAR) b = cut(b, a);
    const [ax, ay, ak] = flat(c, a), [bx, by, bk] = flat(c, b), len = Math.hypot(bx - ax, by - ay) || 1, [nx, ny] = [-(by - ay) / len / 2, (bx - ax) / len / 2], wa = Math.max(w0 * ak, w0 && least), wb = Math.max(w * bk, least);
    g.fillStyle = fill; g.beginPath(); g.moveTo(ax + nx * wa, ay + ny * wa); g.lineTo(bx + nx * wb, by + ny * wb); g.lineTo(bx - nx * wb, by - ny * wb); g.lineTo(ax - nx * wa, ay - ny * wa); g.fill();
  }
  function hair(c, a, b, style, w = 1) { let u = view(c, ...a), v = view(c, ...b); if (u[2] < NEAR && v[2] < NEAR) return; if (u[2] < NEAR) u = cut(u, v); else if (v[2] < NEAR) v = cut(v, u); const [ax, ay] = flat(c, u), [bx, by] = flat(c, v); g.strokeStyle = style; g.lineWidth = w; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); }
  function sheet(c, pts, fill) { const v = pts.map((q) => view(c, ...q)), out = []; v.forEach((a, i) => { const b = v[(i + 1) % v.length]; if (a[2] >= NEAR) out.push(a); if ((a[2] < NEAR) !== (b[2] < NEAR)) out.push(cut(a, b)); }); if (out.length < 3) return; g.fillStyle = fill; g.beginPath(); out.forEach((q, i) => { const [x, y] = flat(c, q); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.fill(); }
  const PADDED = 24, COPIES = [null, [0, 0, 2], [SHEET[0] / 2 + 8, 0, 4], [SHEET[0] / 2 + 8, SHEET[1] / 4 + 8, 8]], HILLS = [0, SHEET[1] / 2 + 8, 1040, 184];
  const haze = (c, d) => clamp((Math.abs(d - c.focus) / d - 0.22) / 0.55); // how far out of focus something this far away is
  function stand(t, c, o, d) { // one painted piece, upright, its feet on the map
    if (d < 40) return; const [x, y, k] = flat(c, view(c, o.x, o.y, 0)), [ix, iy, iw, ih, foot] = ART[o.n], up = o.h * k, z = up / ih, w = iw * z, l = x - w * foot; if (up < 2 || l > W + 30 || l + w < -30) return;
    const blur = (haze(c, d) * c.lens) / z, f = clamp(Math.max(blur < 3 ? blur / 3 : 1 + Math.log2(blur / 3), -Math.log2(z * L.k) - 1.3), 0, 3), n = Math.floor(f), m = f - n, near = clamp((d - 40) / 26);
    const one = (i, a) => { t.globalAlpha = a * near; if (!i) t.drawImage(art, ix, iy, iw, ih, l, y - up, w, up); else { const [sx, sy, q] = COPIES[i], b = PADDED * z; t.drawImage(soft, sx + (ix - PADDED) / q, sy + (iy - PADDED) / q, (iw + PADDED * 2) / q, (ih + PADDED * 2) / q, l - b, y - up - b, w + b * 2, up + b * 2); } };
    if (m > 0.04 && n < 3) one(n + 1, 1); if (m < 0.96 || n === 3) one(n, m > 0.04 ? 1 - m : 1); t.globalAlpha = 1;
    if (o.n === "haven" && c.lens > 1) { const h = haze(c, d) * c.lens, r = h * 1.25; t.fillStyle = "#F0C878"; t.globalAlpha = 0.5 * clamp(h / 2 - 0.3); for (const [u, v] of LIGHTS) { t.beginPath(); t.arc(l + w * u, y - up + up * v, r, 0, 7); t.fill(); } t.globalAlpha = 1; } // lit windows open into soft round lights
  }
  function shade(t, c, o, d) { // the dark where it meets the ground
    if (d < 40 || o.n === "haven") return; const [x, y, k] = flat(c, view(c, o.x, o.y, 0)), a = ART[o.n], r = (a[6] ? 0.62 : a[5] > 0.4 ? 0.56 : 1.7) * a[5] * ((o.h * k * a[2]) / a[3]); if (x + r < 0 || x - r > W || r < 1.5) return;
    t.fillStyle = `rgba(6,10,9,${(0.42 * (1 - 0.6 * haze(c, d)) * clamp((d - 40) / 26)).toFixed(3)})`; t.beginPath(); t.ellipse(x, y, r, r * Math.cos(c.pitch), 0, 0, 7); t.fill();
  }
  function scenery(c, list, alpha, ground) { // all of it fades as one picture, so nothing shows through anything else
    if (alpha < 0.01) return; let t = g; if (alpha < 0.995) { if (!lay) { lay = document.createElement("canvas"); lay.width = cv.width; lay.height = cv.height; const q = lay.getContext("2d"); q.setTransform(L.k, 0, 0, L.k, 0, 0); q.imageSmoothingQuality = "high"; } t = lay.getContext("2d"); t.clearRect(0, 0, W, H); }
    const keep = g; g = t; if (ground) { sheet(c, TRACK, "#4C5E57"); sheet(c, TRAMPLED, "#4C5E57"); } g = keep;
    const far = list.map((o) => [o, view(c, o.x, o.y, 0)[2]]).filter((q) => q[1] > 40).sort((a, b) => b[1] - a[1]); for (const [o, d] of far) shade(t, c, o, d); for (const [o, d] of far) stand(t, c, o, d);
    if (t !== g) { g.globalAlpha = alpha; g.drawImage(lay, 0, 0, W, H); g.globalAlpha = 1; }
  }
  const pill = (x, y, w, h, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.fill(); };

  function paint(c, prev) {
    const { e, p } = c, air = 1 - e, out = (a, b) => 1 - step(a, b, p), show = step(0.69, 0.95, p), ground = mix(GROUND, BG, step(C, 0.82, p));
    const hy = c.horizon;
    g.fillStyle = hy > 0 ? SKY : ground; g.fillRect(0, 0, W, H);
    if (hy > 0) {
      g.fillStyle = CREAM; for (const [a, h, r] of stars) { const x = c.sx + F * (a - c.yaw), y = hy - h * F * 0.75; if (x > 0 && x < W && y > 0) { g.globalAlpha = 0.75; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } } g.globalAlpha = 1;
      { const x = c.sx + F * (97 * RAD - c.yaw), r = Math.min(H * 0.26, W * 0.17), edge = g.createRadialGradient(x, hy - r * 0.55, r - 2, x, hy - r * 0.55, r + 2); edge.addColorStop(0, MOON); edge.addColorStop(1, rgba(MOON, 0)); g.fillStyle = edge; g.beginPath(); g.arc(x, hy - r * 0.55, r + 2, 0, 7); g.fill(); }
      if (drawn(soft)) { const [ix, iy, iw, ih] = HILLS, h = Math.min(H * 0.3, 118), w = (h * iw) / ih, from = c.sx - F * c.yaw; let n = Math.floor(-from / w), x = from + n * w; for (; x < W; x += w, n++) { g.save(); g.translate(n % 2 ? x + w : x, 0); if (n % 2) g.scale(-1, 1); g.drawImage(soft, ix + 8, iy, iw - 16, ih, -1, hy - h * 0.62, w + 2, h); g.restore(); } }
      g.fillStyle = ground; g.fillRect(0, hy, W, H);
    }
    const y = (i) => (i - WAR) * c.gap, half = c.gap * 0.5, edge = X0 - (L.left - (L.slim ? 6 : 10)) / L.s, off = L.line - L.top, up = (off / L.lh) * c.gap, others = step(C + 0.03, 0.8, p), rush = step(A + 0.03, A + 0.1, p) * out(B - 0.12, B - 0.03);
    // the main plot's band, the columns and the rows
    sheet(c, [[edge, y(0) - up, 0], [X1 + 40, y(0) - up, 0], [X1 + 40, y(0) - up + c.gap, 0], [edge, y(0) - up + c.gap, 0]], `rgba(140,180,157,${(0.1 * others).toFixed(3)})`);
    const ink = (a) => `rgba(214,226,216,${a.toFixed(3)})`;
    for (let i = 0; i <= 8; i++) hair(c, [X0 + i * COL, y(0) - up, 0], [X0 + i * COL, y(WAR) - up + c.gap, 0], ink(0.05 * others));
    if (rush > 0.01) for (let x = X0 + COL / 12; x < X1 + 500; x += COL / 12) sheet(c, [[x - 1, -24, 0], [x + 1, -24, 0], [x + 1, 24, 0], [x - 1, 24, 0]], ink(0.13 * rush)); // marks to race past
    for (let i = 1; i <= LANES.length; i++) hair(c, [edge, y(i) - up, 0], [X1, y(i) - up, 0], ink(0.07 * others));

    const scene = drawn(art) && drawn(soft) ? out(C - 0.01, C + 0.06) : 0, all = scene ? [...L.props, ...(p < 0.4 ? fight : []), ...army(c)] : []; scenery(c, all.filter((o) => o.y <= 0), scene, true);
    LANES.forEach(([, color, ev], i) => {
      const war = i === WAR, vis = war ? 1 : others, main = !i;
      if (air > 0.02) wire(c, X0, X1, y(i), 0, main ? 8 : 4, 0, `rgba(8,12,11,${(0.4 * air * vis).toFixed(3)})`); // its shadow
      if (war && air > 0.02) for (let n = 0; n < 8; n++) wire(c, X1 + n * 60, X1 + (n + 1) * 60, 0, c.z, 3.6, 0.6, rgba(color, 0.5 * air * out(C, C + 0.1) * (1 - (n + 0.5) / 8))); // and on into the dark
      wire(c, X0, X1, y(i), c.z, main ? 7 : 3.6, main ? 3 : 1.4, rgba(color, vis * (main ? lerp(0.6, 0.92, e) : war ? lerp(0.5, 0.34, show) : lerp(0.55, 0.34, show))));
      if (war && c.s > 0) { // the road just taken stays lit, so the quiet stretch still shows once the map is flat
        const x = lerp(FROM, TO, c.s), v = clamp(4 * c.s * (1 - c.s)); wire(c, FROM, x, 0, c.z, 5, 2, rgba(color, lerp(1, 0.75, show)));
        if (c.s < 0.999) { wire(c, x - 14 - 120 * v, x, 0, c.z, 10, 2.5, CREAM, 0); }
      }
      const beads = ev.map((n) => ({ n, v: view(c, n[0], y(i), c.z) })).filter((q) => q.v[2] > NEAR + 4).sort((a, b) => b.v[2] - a.v[2]);
      for (const { n: [x, , done], v } of beads) {
        const [px, py, k] = flat(c, v), star = war && (x === FROM || x === TO), wave = 0.5 + (0.34 * Math.abs(x - TO)) / 1900, pop = clamp((show - wave * 0.8) / 0.3), r = Math.max(13 * k, L.dot * Math.max(e, 0.5)) * (1 + 0.34 * Math.sin(Math.PI * pop)), al = star ? clamp((v[2] - 30) / 30) : clamp((v[2] - 30) / 30) * Math.max(vis * 0.75, pop); if (al < 0.01 || px < -r || px > W + r) continue;
        const hit = x === TO ? Math.max(0, 1 - Math.abs(p - B + 0.004) / 0.03) : x === FROM ? Math.max(0, 1 - Math.abs(p - A - 0.02) / 0.03) : 0, rr = r * (1 + 0.28 * hit);
        if (star && air > 0.05) { // rings on the ground, where the line lands
          const ring = (u, a) => { const q = view(c, x, y(i), 0); if (q[2] < NEAR + 6) return; const [qx, qy, qk] = flat(c, q), R = lerp(14, 84, u) * qk; g.strokeStyle = rgba(color, a * (1 - u) * air * clamp((u - 0.14) / 0.2)); // it shows once it is clear of the dot
            g.lineWidth = Math.max(1, 2.4 * qk * (1 - u)); g.beginPath(); g.ellipse(qx, qy, R, R * Math.max(0.02, Math.cos(c.pitch)), 0, 0, 7); g.stroke(); };
          const u = (p - (x === TO ? B - 0.02 : A - 0.01)) / 0.09; if (u > 0 && u < 1) ring(ease(u), 1);
        }
        g.globalAlpha = al; g.beginPath(); g.arc(px, py, rr, 0, 7); g.fillStyle = done ? color : hit ? mix(BG, [239, 232, 214], hit) : mix(BG, BG, 0); g.fill(); g.lineWidth = rr * 0.3; g.strokeStyle = color; g.beginPath(); g.arc(px, py, rr * 0.86, 0, 7); g.stroke();
        if (!i && x === 738 && e > 0.5) { g.globalAlpha = al * step(0.7, 1, e); g.lineWidth = 1.2; g.beginPath(); g.arc(px, py, rr + 2.6, 0, 7); g.stroke(); } // the event that is open in the screenshot
        g.globalAlpha = 1;
      }
      if (war && c.s > 0.001 && c.s < 0.985) { const [qx, qy, qk] = flat(c, view(c, lerp(FROM, TO, c.s), 0, c.z)); g.fillStyle = CREAM; g.beginPath(); g.arc(qx, qy, 6.4 * qk, 0, 7); g.fill(); }
    });
    scenery(c, all.filter((o) => o.y > 0), scene);

    // the beats, over their columns
    if ("letterSpacing" in g) g.letterSpacing = L.slim ? "0.05em" : "0.07em"; g.textBaseline = "middle"; g.textAlign = "left";
    BEATS.forEach((b, i) => {
      const a = L.heads.has(i) ? step(0.55, 0.95, e) : 0; if (a < 0.01) return; const v = view(c, X0 + i * COL, y(0) - up, 0); if (v[2] < NEAR + 4) return; const [px, py] = flat(c, v);
      font(L.slim ? 9.5 : 11, 600); g.fillStyle = i === NOW ? rgba("#D9B65A", a) : rgba(SOFT, a); g.fillText(b.toUpperCase(), px + (L.slim ? 4 : 9), py - (L.slim ? 10 : 14));
    });
    if ("letterSpacing" in g) g.letterSpacing = "0px";

    // snow, drawn as long as the camera is fast
    if (air > 0.02) {
      const back = prev && Math.abs(prev.p - p) < 0.05 ? prev : c; g.lineCap = "round"; g.strokeStyle = CREAM; const m = (v, n) => ((v % n) + n) % n;
      for (const [a, b, d, r] of snow) {
        const x = c.o[0] - 260 + m(a - c.o[0] + clock * 0.004 * r, 520), yy = c.o[1] - 260 + m(b - c.o[1], 520), z = m(d - clock * 0.011 * r, 190), rim = clamp((260 - Math.max(Math.abs(x - c.o[0]), Math.abs(yy - c.o[1]))) / 70) * clamp(z / 24) * clamp((190 - z) / 24), v = view(c, x, yy, z); if (v[2] < 26) continue; const [px, py, k] = flat(c, v); if (px < -20 || px > W + 20 || py < -20 || py > H + 20) continue;
        const q = view(back, x, yy, z); let [qx, qy] = q[2] > NEAR ? flat(back, q) : [px, py]; const far = Math.hypot(qx - px, qy - py), max = Math.min(64, W * 0.09); if (far > max) { qx = px + ((qx - px) * max) / far; qy = py + ((qy - py) * max) / far; }
        const big = haze(c, v[2]) * (v[2] < c.focus ? 1 : 0) * c.lens * 1.7; g.globalAlpha = (0.72 * air * air * rim * clamp((v[2] - 26) / 40) * (far > 8 ? 0.6 : 1)) / (1 + big * 0.55); if (g.globalAlpha < 0.02) continue; g.lineWidth = clamp(1.1 * r * k * 0.6, 0.8, 4.4) + big; g.beginPath(); g.moveTo(px, py); g.lineTo(qx + 0.01, qy); g.stroke();
      }
      g.globalAlpha = 1; g.lineCap = "butt";
    }

    // the words
    g.textAlign = "center";
    LANES.forEach(([lane, color, ev], i) => ev.forEach(([x, text, done], j) => {
      const v = view(c, x, y(i), c.z); if (v[2] < NEAR + 10) return; const [px, py, k] = flat(c, v), r = Math.max(13 * k, L.dot * Math.max(e, 0.5)), star = i === WAR && (x === FROM || x === TO);
      if (star) { // the plot point, large
        const a = x === FROM ? out(A + 0.03, A + 0.09) : step(B - 0.045, B + 0.005, p) * out(0.68, 0.76); if (a > 0.01) {
          const big = Math.min(L.phone ? 21 : clamp(Math.min(W / 36, H / 17), 21, 31), 40), size = lerp(big, L.px, step(C, 0.76, p)), sub = size * 0.52 < 10.5 ? 10.5 : size * 0.52, beat = BEATS[Math.floor((x - X0) / COL)], s = out(C + 0.01, C + 0.07);
          font(size, 600); const w1 = g.measureText(text).width; font(sub, 500); const w2 = g.measureText(`${lane} · ${beat}`).width + sub * 1.1, w = Math.max(w1, w2 * s) + size * 1.1, h = size * 1.75 + sub * 1.55 * s, tx = clamp(px, w / 2 + 8, W - w / 2 - 8), ty = py + r * 1.3 + size * 0.42 + (1 - a) * 8;
          g.globalAlpha = a; pill(tx - w / 2, ty, w, h, size * 0.36, "rgba(24,29,26,.94)"); font(size, 600); g.fillStyle = PALE; g.fillText(text, tx, ty + size * 0.92);
          if (s > 0.02) { g.globalAlpha = a * s; font(sub, 500); g.fillStyle = "#C3CBC3"; const yy = ty + size * 1.62 + sub * 0.62; g.fillText(`${lane} · ${beat}`, tx + sub * 0.55, yy); g.fillStyle = color; g.beginPath(); g.arc(tx - w2 / 2 + sub * 0.34, yy, sub * 0.34, 0, 7); g.fill(); } g.globalAlpha = 1;
        }
      }
      const f = L.labels[i][j], a = clamp((show - 0.34 - (0.3 * Math.abs(x - TO)) / 1900) / 0.3); if (f && a > 0.01) { const lh = L.px * 1.2, top = py + r + L.px * 0.42, w = f.wide + L.px * 0.8; g.globalAlpha = a; pill(px + f.cx - w / 2, top, w, f.rows.length * lh + L.px * 0.36, L.px * 0.4, i ? "rgba(21,23,20,.94)" : "rgba(33,39,34,.94)"); font(L.px, 500); g.fillStyle = done ? PALE : "#B9C0B9"; f.rows.forEach((t, n) => g.fillText(t, px + f.cx, top + L.px * 0.22 + lh * (n + 0.5))); g.globalAlpha = 1; }
    }));
    // each storyline's name
    g.textAlign = "left"; LANES.forEach(([lane, color], i) => {
      const a = clamp((show - 0.5 - (WAR - i) * 0.06) / 0.28); if (a < 0.01) return; const py = flat(c, view(c, TO, y(i), 0))[1], size = L.slim ? (L.phone ? 10.5 : 11.5) : 13.5, x = L.slim ? 8 : 18, yy = L.slim ? py - Math.min(L.line - L.top - size * 0.86, 21) : py; g.globalAlpha = a; g.fillStyle = color; g.beginPath(); g.arc(x + size * 0.32, yy, size * 0.32, 0, 7); g.fill();
      font(size, 600); g.fillStyle = i ? "#C3CBC3" : PALE; g.fillText(lane, x + size * 1.05, yy + 0.5); if (!i && !L.phone) { const w = g.measureText(lane).width, m = size * 0.68; font(m, 600); const t = "MAIN", tw = g.measureText(t).width; g.strokeStyle = color; g.lineWidth = 1; g.beginPath(); const bx = x + size * 1.05 + w + size * 0.6; g.roundRect ? g.roundRect(bx, yy - m * 0.85, tw + m * 1.2, m * 1.7, m) : g.rect(bx, yy - m * 0.85, tw + m * 1.2, m * 1.7); g.stroke(); g.fillStyle = color; g.fillText(t, bx + m * 0.6, yy + 0.5); } g.globalAlpha = 1;
    });
  }

  /* ---------- time ---------- */
  function tick(now) {
    raf = 0; const dt = Math.min(50, now - (last || now)); last = now; if (!L) fit(); if (!L) return;
    if (timed !== null) { timed += dt; T = clamp(timed / 11000); if (T >= 1) timed = null; P = T; }
    else if (held) P = T; else { const d = (T - P) * (1 - Math.exp(-dt / 130)), max = dt * 0.00062; P += clamp(d, -max, max); if (Math.abs(T - P) < 0.0004) P = T; } // a flick of the wheel is still a ride, not a jump
    if (!held) clock += dt; const c = camera(P); paint(c, held ? null : was); was = c;
    frame.classList.toggle("open", P > 0.74); onstep(P);
    if (seen && !document.hidden && (timed !== null || P !== T || (!held && P < D))) raf = requestAnimationFrame(tick); else last = 0;
  }
  const wake = (now) => { if (!raf && (seen || now === true)) raf = requestAnimationFrame(tick); };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }, { rootMargin: "60px" }).observe(frame);
  new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { ob.disconnect(); load(); } }, { rootMargin: "1400px" }).observe(frame);
  new ResizeObserver(() => { fit(); wake(true); }).observe(frame);
  addEventListener("visibilitychange", () => wake());
  document.fonts?.load('600 20px "Instrument Sans"').then(() => { if (L) { fit(true); wake(true); } });
  return {
    go(p) { timed = null; T = clamp(p); wake(); },                       // follow the scroll
    set(p) { timed = null; P = T = clamp(p); wake(true); },              // be there at once
    play() { if (timed === null) { timed = 0; P = T = 0; wake(true); } }, // run it by the clock
    stop() { if (timed !== null) this.set(1); },
    hold(v) { held = v; wake(true); },
    get at() { return P; },
  };
}
