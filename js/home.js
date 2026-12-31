import { thicket } from "./thicket.js";
import { storymap } from "./storymap.js";

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const typo = (s) => s.replace(/(^|[\s([{“‘—-])"/g, "$1“").replace(/"/g, "”").replace(/(^|[\s([{“—-])'/g, "$1‘").replace(/'/g, "’"); // straight quotes have no place on a book cover
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/* ---------- one switch for everything that moves by itself ---------- */
const root = document.documentElement, onHold = [];
let held = still; try { held ||= localStorage.getItem("bramble-motion") === "off"; } catch {}
function hold(v, save) {
  held = v; root.classList.toggle("held", v); $$("[data-motion] span").forEach((t) => { t.textContent = v ? "Play motion" : "Pause motion"; }); onHold.forEach((f) => f(v));
  if (save) try { localStorage.setItem("bramble-motion", v ? "off" : "on"); } catch {}
}
$$("[data-motion]").forEach((b) => b.addEventListener("click", () => hold(!held, true)));

/* ---------- previously on: a second visit starts where the last one stopped. Kept in this browser, sent nowhere.
   Never kept where the cookie banner asks first (the EEA, the UK, Switzerland and Quebec), or after "Decline", so it needs no consent of its own. The privacy page says so: keep the two in step.
   bramble-geo comes from middleware.js; the time zone is the fallback, as in the consent banner. ---------- */
const geo = document.cookie.match(/(?:^|;\s*)bramble-geo=(eea|row)/)?.[1] ?? (/^(Europe\/|Atlantic\/(Reykjavik|Azores|Madeira|Canary)$|America\/(Toronto|Montreal)$)/.test(Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/") ? "eea" : "row");
let remembers = false; try { remembers = geo === "row" && localStorage.getItem("bramble-consent") !== "denied"; if (!remembers) localStorage.removeItem("bramble-last"); } catch {}
const LAST = "bramble-last", PLACES = { bible: "you were counting the places your story lives", easier: "you were getting back to the fun part", rename: "you were renaming a boy with no boots", map: "you were looking for the subplot you forgot", revise: "you were hunting adverbs", desks: "you were rearranging the desk instead of writing", make: "you were making the book before finishing the draft", who: "you were working out which kind of writer you are", love: "you were reading other people’s reviews", yours: "you were keeping dry under a dragon’s wing", switch: "you were giving your spreadsheets a long look", pricing: "you were doing the math", faq: "you were asking fair questions" };
let left = null;
if (remembers) try { if (!sessionStorage.getItem(LAST)) left = JSON.parse(localStorage.getItem(LAST)); sessionStorage.setItem(LAST, "1"); } catch {}
if (left && Object.hasOwn(PLACES, left.at)) {
  const named = left.at === "make" && typeof left.title === "string" && left.title;
  $("#prevsay").textContent = `Previously on this page: ${named ? `you were making a book called “${typo(named.slice(0, 60))}”` : PLACES[left.at]}.`;
  $("#prevgo").href = `#${left.at}`; $("#prev").hidden = false;
  $("#prevgo").addEventListener("click", () => { if (left.title && !F.title.value) { F.title.value = String(left.title).slice(0, 60); typeset(); } });
}
addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "hidden" || !remembers) return;
  const at = Object.keys(PLACES).find((id) => { const r = $(`#${id}`).getBoundingClientRect(); return r.top <= innerHeight / 2 && r.bottom > innerHeight / 2; });
  if (at) try { localStorage.setItem(LAST, JSON.stringify({ at, title: F.title.value.trim() })); } catch {}
});

/* ---------- hero: bramble and trailer ---------- */
const FEW = ["no", "one", "two", "three", "four", "five", "six"], picked = (n, more) => { $("#haul").textContent = more ? `Also, you picked ${FEW[n] || n} ${n === 1 ? "berry" : "berries"}. Your draft doesn’t need to know.` : "Also, you picked every last berry. Your draft doesn’t need to know."; };
const hero = $("#top"), film = $("#film"), loop = $("#loop"), trailer = $("#trailer"), after = $("#after");
let bramble = null;
try { bramble = thicket($("#thicket"), $(".screen", film), { still, picked, words: $$(".hero-text > h1, .hero-text > .lede, .hero-text > .cta, .hero-text > .micro, .hero-text > .prev, #filmbar > .motion, #astext", hero) }); } catch (e) { console.warn("The hero bramble could not start:", e.message); $("#thicket").remove(); }
document.fonts.ready.then(() => bramble?.measure());

onHold.push((v) => bramble?.hold(v));
let filmSeen = false;
const thrifty = navigator.connection?.saveData; // someone on a data saver gets the still pictures, not the loops
const runLoop = () => { if (still || thrifty) return; if (filmSeen && !held && !hero.classList.contains("playing")) { if (!loop.src) loop.src = "/media/film-loop-v4.mp4"; loop.play().catch(() => {}); } else loop.pause(); };
loop.addEventListener("canplay", () => loop.classList.add("on"), { once: true });
new IntersectionObserver(([e]) => { filmSeen = e.isIntersecting; runLoop(); }).observe(film); onHold.push(runLoop);
function play() {
  if (!trailer.src) trailer.src = "/media/trailer-v4.mp4";
  hero.classList.add("playing"); after.hidden = true; trailer.hidden = false; trailer.controls = true; $("#shut").hidden = false; runLoop();
  bramble?.part(true);
  film.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
  trailer.currentTime = 0;
  trailer.play().catch(() => {}); trailer.focus({ preventScroll: true });
}
function shut() { trailer.pause(); trailer.hidden = after.hidden = $("#shut").hidden = true; hero.classList.remove("playing"); bramble?.part(false); runLoop(); $(".play").focus({ preventScroll: true }); }
$$("[data-play]").forEach((b) => b.addEventListener("click", play));
$("#shut").addEventListener("click", shut);
// scrolled away: stop, so nobody has to hunt for the sound
new IntersectionObserver(([e]) => { if (!e.isIntersecting && !document.fullscreenElement && document.pictureInPictureElement !== trailer) trailer.pause(); }, { threshold: 0.15 }).observe($(".screen", film));
film.addEventListener("keydown", (e) => { if (e.key === "Escape" && hero.classList.contains("playing") && !document.fullscreenElement) shut(); });
trailer.addEventListener("ended", () => {
  const here = document.activeElement === trailer || document.activeElement === document.body; if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  trailer.controls = false; after.hidden = false; if (here) $("a", after).focus({ preventScroll: true });
});
trailer.addEventListener("play", () => { after.hidden = true; trailer.controls = true; bramble?.part(true); });
$("#astext").addEventListener("toggle", () => bramble?.measure());

/* ---------- away from a Mac, the trial button sends the link instead of a download that can't open ---------- */
if (root.classList.contains("away")) {
  const send = $("#send"), sent = $("#sent"), mail = $("#mailme"), ours = document.referrer.startsWith(location.origin + "/"); let from = null;
  // The link carries where this visitor came from, so opening it on the Mac isn't a visit from nowhere. It reads this page's address, or the page of ours they just came from, and stores nothing: no label there, and it says "phone".
  // Anyone can write those labels, so one with anything but letters, digits, dots, hyphens and underscores is dropped whole.
  const here = new URLSearchParams(ours && !/[?&]utm_source=/.test(location.search) ? new URL(document.referrer).search : location.search);
  const label = (k) => here.get(k)?.match(/^[\w.-]{1,60}$/)?.[0];
  const link = (how) => { const p = new URLSearchParams({ utm_source: label("utm_source") ?? "phone", utm_medium: "send_to_mac" }), c = label("utm_campaign"); if (c) p.set("utm_campaign", c); p.set("utm_content", how); return `https://trybramble.app/?${p}`; };
  const count = (how) => window.gtag?.("event", "send_to_mac", { cta_location: how }); // the email button counts its own tap, through data-evt
  mail.href = mail.href.replace(encodeURIComponent("https://trybramble.app"), encodeURIComponent(link("email")));
  $$("[data-get]").forEach((a) => { a.setAttribute("aria-haspopup", "dialog"); a.addEventListener("click", (e) => { e.preventDefault(); from = a; menu(false); sent.textContent = "trybramble.app"; send.showModal(); }); });
  if (navigator.share) { const s = $("#share"); s.hidden = false; mail.classList.add("ghost"); s.addEventListener("click", () => navigator.share({ title: "Bramble, novel writing software for the Mac", url: link("share") }).then(() => count("share"), (e) => { if (e.name !== "AbortError") sent.textContent = "Sharing didn’t open here. Email it, or copy trybramble.app."; })); }
  $("#copy").addEventListener("click", async () => { try { await navigator.clipboard.writeText(link("copy")); sent.textContent = "Copied. Paste it somewhere your Mac will find it."; count("copy"); } catch { sent.textContent = "Copying is blocked here. The address is trybramble.app."; } });
  $("#unsend").addEventListener("click", () => send.close()); send.addEventListener("click", (e) => { if (e.target === send) send.close(); });
  send.addEventListener("close", () => from?.focus({ preventScroll: true }));
  if (location.hash === "#send") { history.replaceState(null, "", location.pathname + location.search); send.showModal(); } // the same button on every other page points here
}

/* ---------- nav ---------- */
const nav = $("#nav"), burger = $("#burger");
const menu = (v) => { nav.classList.toggle("menu", v); burger.setAttribute("aria-expanded", v); burger.textContent = v ? "Close" : "Menu"; };
burger.addEventListener("click", () => menu(!nav.classList.contains("menu")));
addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("menu")) { menu(false); burger.focus(); } });

/* ---------- scroll scenes ---------- */
const scenes = [];
const progress = (el) => { const r = el.getBoundingClientRect(); return { p: clamp(-r.top / (r.height - innerHeight)), near: r.top < innerHeight * 1.2 && r.bottom > -innerHeight * 0.2 }; };
let queued = false;
function onScroll() { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; nav.classList.toggle("on", scrollY > 24); for (const s of scenes) { const { p, near } = progress(s.el); if (near && !s.flat) s.draw(p); } }); } }
addEventListener("scroll", onScroll, { passive: true });
// A scene is pinned only while all of it fits on screen. Zoomed in, or with large text, it becomes an ordinary section you can scroll.
const roomy = () => parseFloat(getComputedStyle(root).fontSize) <= 20;
function fitScenes() { for (const s of scenes) { root.classList.remove(s.off); const ok = s.size() && roomy(); s.flat = !ok; if (!ok) { root.classList.add(s.off); s.clear(); } } onScroll(); }
let seenW = innerWidth, seenH = innerHeight;
addEventListener("resize", () => { // a phone's address bar sliding away is not a new layout
  if (innerWidth !== seenW || Math.abs(innerHeight - seenH) >= 120) { seenW = innerWidth; seenH = innerHeight; return fitScenes(); }
  for (const s of scenes) if (!s.flat) s.size(); onScroll();
});

// Your head will definitely remember this. Give it a moment.
const thought = $("#chips .head > span").lastChild, forget = () => { thought.data = "Remember what?"; $("#chips .head").classList.add("blank"); };
{ const head = $("#chips .head"); let t = 0; head.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") t = setTimeout(forget, 900); }); head.addEventListener("pointerleave", () => clearTimeout(t)); head.addEventListener("click", forget); }
// Anyone reading this after midnight gets their own time on the 2 am note.
{ const d = new Date(), h = d.getHours(); if (h < 5) $$("#chips b").find((b) => b.textContent.startsWith("Phone")).textContent = `Phone, ${h || 12}:${String(d.getMinutes()).padStart(2, "0")} am`; }

// The Story Map: js/storymap.js draws it. Someone who asked for no motion gets the finished map, sharp and at the size of their screen.
const map = $("#map"), mapframe = $("#mapframe"), beats = $$("#beats li"); let pinned = true, ridden = still, ride = null;
try { ride = storymap(mapframe, { step: (p) => { const on = p < 0.15 ? 0 : p < 0.64 ? 1 : 2; beats.forEach((li, k) => li.classList.toggle("on", k === on)); } }); } catch (e) { console.warn("The Story Map could not start:", e.message); mapframe.classList.remove("live"); $$("canvas,.mapbar", mapframe).forEach((n) => n.remove()); }
if (ride) {
  ride.hold(held); if (still) ride.set(1);
  onHold.push((v) => { ride.hold(v); if (v && !pinned) { ridden = true; ride.set(1); } });
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !pinned && !ridden && !held) { ridden = true; ride.play(); } }, { threshold: 0.7 }).observe(mapframe);
}

// Seventeen notes fly into the card they belong on.
if (!still) {
  const el = $("#bible"), stage = $(".stage", el), card = $("#card"), gaps = $$("i", card), rest = $("#chips .rest");
  const chips = $$("#chips li:not(.rest)").map((li, i) => ({ li, i, more: li.classList.contains("x"), words: $(".brain + span", li), to: li.dataset.to ? gaps[+li.dataset.to] : null, lg: li.dataset.at.split(",").map(Number) }));
  const brain = chips[chips.length - 1]; let sway = 40;
  const size = () => { // false when the scene doesn't fit
    const s = stage.getBoundingClientRect(), small = innerWidth <= 820, phone = innerWidth <= 600, c = card.getBoundingClientRect();
    const words = $(".scatter-text", stage), h2 = $("h2", words), done = $(".resolve", words), top = 84;
    sway = small ? 8 : 24; let fits = true, lean = false, list = chips.slice(0, -1), cols = 4, step = 0, first = 0, rows = 0;
    const gap = phone ? 10 : 16, tall = (a) => Math.max(...a.map((k) => k.li.offsetHeight));
    if (small) { // even rows, nothing on top of anything. If all sixteen can't sit side by side, show the six that land on the card.
      const under = words.offsetTop + h2.offsetTop + h2.offsetHeight; first = under + brain.li.offsetHeight + 16;
      const lay = (n) => { cols = n; rows = Math.ceil(list.length / cols); const h = tall(list), foot = lean ? rest.offsetHeight + 14 : 0; step = Math.min((s.height - 20 - foot - h - first) / (rows - 1), h + 34); return step >= h + 8; };
      if (phone || !lay(4)) { lean = true; el.classList.add("lean"); list = list.filter((k) => !k.more); fits = lay(phone ? 2 : 3); }
      brain.y = under + 4 + brain.li.offsetHeight / 2; rest.style.transform = `translate(${((s.width - rest.offsetWidth) / 2).toFixed(1)}px,${(first + (rows - 1) * step + tall(list) + 14).toFixed(1)}px)`;
      fits &&= words.offsetTop + done.offsetTop + done.offsetHeight + 16 <= card.offsetTop && c.height >= 240;
    } else fits = s.height >= 520 && Math.max(h2.offsetHeight, done.offsetHeight) <= s.height - top - 24;
    el.classList.toggle("lean", lean);
    const cast = [...list, brain];
    for (const k of chips) {
      const [x, y, r] = k.lg, w = k.li.offsetWidth, h = k.li.offsetHeight, j = cast.indexOf(k);
      k.skip = j < 0; k.start = 0.1 + (0.608 * j) / (cast.length - 1); k.w = w; k.h = h; k.r = r; k.li.style.zIndex = chips.length - k.i; // first to leave sits on top
      if (small) {
        const col = j % cols, row = Math.floor(j / cols), edge = (s.width - cols * w - (cols - 1) * gap) / 2;
        k.x = k === brain ? 24 + w / 2 : edge + w / 2 + col * (w + gap); if (k !== brain) k.y = first + row * step + tall(list) / 2; k.r = r * 0.4;
      } else { k.x = clamp((x / 100) * s.width, w / 2 + 16, s.width - w / 2 - 16); k.y = clamp((y / 100) * s.height, top + h / 2, s.height - h / 2 - 20); }
      const g = k.to?.getBoundingClientRect();
      k.tx = (g ? g.left + Math.min(g.width, 160) / 2 : c.left + c.width * (0.2 + 0.6 * ((k.i * 0.37) % 1))) - s.left;
      k.ty = (g ? g.top + g.height / 2 : c.top + c.height * (0.3 + 0.55 * ((k.i * 0.61) % 1))) - s.top;
    }
    return fits;
  };
  const draw = (p) => {
    for (const k of chips) {
      if (k.skip) { k.li.style.opacity = 0; continue; }
      const t = clamp((p - k.start) / 0.17), e = smooth(t), lift = Math.sin(Math.PI * t);
      const drift = (1 - e) * (0.5 - p) * sway * (0.4 + ((k.i * 0.43) % 1));
      const x = lerp(k.x, k.tx, e) - k.w / 2, y = lerp(k.y, k.ty, e) - k.h / 2 + drift - lift * 46;
      k.li.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${(k.r * (1 - e) + lift * 5).toFixed(2)}deg) scale(${lerp(1, 0.42, e).toFixed(3)})`;
      k.li.style.opacity = clamp((1 - t) * 6).toFixed(2);
      if (k.words) k.words.style.opacity = clamp(1 - t * 3.4).toFixed(2); // the words go first, so they never cross the card
      if (k.to) k.to.style.setProperty("--o", clamp((1 - t) * 8).toFixed(2));
    }
    rest.style.opacity = clamp(1 - (p - 0.1) * 12).toFixed(2);
    card.style.opacity = clamp((p - 0.17) / 0.09).toFixed(2); // the card stays away until the first note is about to land on it
    el.classList.toggle("filed", p > 0.87); if (p > 0.87) forget();
  };
  const clear = () => { for (const k of chips) { k.li.style.cssText = ""; if (k.words) k.words.style.opacity = ""; k.to?.style.removeProperty("--o"); } rest.style.cssText = ""; card.style.opacity = ""; el.classList.remove("filed", "lean"); };
  scenes.push({ el, draw, size, clear, off: "flat-notes" });
  $("img", card).addEventListener("load", () => { if (!scenes[0].flat) { size(); onScroll(); } });

  // One subplot, ridden from one event to the next, then the whole plot. Pinned, the scroll drives it; when it doesn't fit, it plays once by itself.
  const mapStage = $(".stage", map);
  scenes.push({ el: map, off: "flat-map", size: () => { map.classList.add("measure"); const fits = mapStage.scrollHeight <= mapStage.clientHeight + 1; map.classList.remove("measure"); if (fits) pinned = true; return fits; }, clear() { if (pinned) { pinned = false; if (!ridden) ride?.set(held ? 1 : 0); } }, draw(p) { ride?.go(p); } });
  fitScenes(); document.fonts.ready.then(fitScenes);
}

/* ---------- tag a name, link the rest, rename them all ---------- */
const CAST = { wren: "Wren", mara: "Mara" };
const series = $("#series"), at = $("#at"), atbox = $("#atbox"), atlist = $("#atlist"), opts = $$("[data-pick]", atlist), slot = $("#slot"), names = $$("#series .n");
const bcard = $("#bcard"), av = $("#av"), cardname = $("#cardname"), meta = $("#meta"), say = $("#say"), linkBtn = $("#link"), ren = $("#ren"), nameIn = $("#name"), undo = $("#undo"), again = $("#again");
let who = null, linked = false, current = "", active = null, timers = [];
const land = (el) => (matchMedia("(pointer:coarse)").matches ? bcard : el).focus({ preventScroll: true });
const stacked = () => getComputedStyle(series).display === "flex";
const show = (block) => bcard.scrollIntoView({ block, behavior: still ? "auto" : "smooth" });
const tell = (t) => { if (say.textContent !== t) say.textContent = t; };
const times = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const bookOf = (n) => +n.closest("article").dataset.book;
// book four first, then back through the series
const mine = () => names.filter((n) => n.dataset.who === who).sort((a, b) => bookOf(b) - bookOf(a));
const across = (list) => new Set(list.map(bookOf)).size;
const flash = (n) => { if (held) return; n.classList.remove("hit"); void n.offsetWidth; n.classList.add("hit"); };
const later = new IntersectionObserver((all) => all.forEach((e) => { if (e.isIntersecting) { later.unobserve(e.target); flash(e.target); } }), { rootMargin: "-20% 0px -8%" }); // a name that changed off screen shows its change when you reach it
const ripple = (list, fn) => { timers.forEach(clearTimeout); timers = list.map((n, i) => setTimeout(() => { fn(n); const r = n.getBoundingClientRect(); r.top > nav.offsetHeight && r.bottom < innerHeight ? flash(n) : later.observe(n); }, still ? 0 : 60 + i * 75)); };
const title = (name) => { cardname.textContent = name; av.textContent = [...name][0].toUpperCase(); };
const count = () => { meta.textContent = `Cast, in ${times(across(mine().filter((n) => n.classList.contains("on"))), "scene")}`; };

function place() { if (atbox.hidden) return; const page = atbox.closest("article").getBoundingClientRect(); atlist.style.left = `${Math.min(0, page.right - 12 - atlist.offsetWidth - atbox.getBoundingClientRect().left)}px`; }
function mark(o) { active = o; opts.forEach((x) => x.setAttribute("aria-selected", x === o)); o ? at.setAttribute("aria-activedescendant", o.id) : at.removeAttribute("aria-activedescendant"); }
function narrow(open = at.value.startsWith("@")) {
  const q = at.value.replace(/^@/, "").trim().toLowerCase();
  opts.forEach((o) => { o.hidden = !CAST[o.dataset.pick].toLowerCase().startsWith(q); });
  const hits = opts.filter((o) => !o.hidden);
  atlist.hidden = !open; at.setAttribute("aria-expanded", open); place(); $("#atnone").hidden = hits.length > 0;
  mark(!open ? null : hits.includes(active) ? active : hits[0] || null);
  tell(at.value.startsWith("@") ? "Book 4 is waiting on a name. Pick one, or keep typing after the @." : "Start with @ and the list opens.");
}
function tag(id, quiet) {
  who = id; current = CAST[id]; linked = false;
  slot.dataset.who = id; slot.textContent = current; slot.classList.add("on"); slot.hidden = false; atbox.hidden = true; series.classList.remove("picking");
  const loose = mine().filter((n) => n !== slot); loose.forEach((n) => n.classList.add("loose"));
  bcard.classList.remove("empty"); title(current); count(); again.hidden = false;
  tell(`Linked. ${current} turns up ${times(loose.length, "more time")} in the series, still plain text.`);
  linkBtn.textContent = `Link ${times(loose.length, "mention")}`; linkBtn.hidden = false;
  if (!quiet) { flash(slot); land(linkBtn); show(stacked() ? "center" : "nearest"); }
}
function linkAll(quiet) {
  const list = mine(); linked = true; linkBtn.hidden = true; ren.hidden = false;
  $("#namelabel").textContent = `${current} is now`; nameIn.placeholder = current;
  ripple(list.filter((n) => n !== slot), (n) => { n.classList.replace("loose", "on"); count(); });
  tell(`${times(list.length, "mention")} across ${times(across(list), "book")}, all on one card. Go on, ${current} could use a new name.`);
  if (!quiet) { land(nameIn); if (getComputedStyle(bcard).position === "sticky") bring(bcard, $("#series .b1"), true); } // on phones the card stays put and the other books come up beside it
}
const remark = (name, other) => {
  const n = name.toLowerCase(), o = other.toLowerCase();
  if (n === o) return `That makes two ${other}s. Good luck to your readers.`;
  if (n === "tiffany") return "Tiffany is a real medieval name. Nobody will believe you.";
  if (/^(bob|kevin|steve|dave|gary|craig)$/.test(n)) return `Every realm needs a ${name}.`;
  if (/^\p{L}+['’]\p{L}/u.test(name)) return "The apostrophe is how you know it’s fantasy.";
  if (n.length > 1 && n[0] === o[0]) return `${name} and ${other} in one scene, though. Brave.`;
};
function rename(to) {
  clearTimeout(nameIn.quip); const old = CAST[who], next = to.trim() || old, list = mine(); undo.disabled = next === old;
  if (next === current) return;
  current = next; title(next); list.forEach((n) => { n.classList.remove("loose"); n.classList.add("on"); }); count();
  ripple(list, (n) => { n.textContent = next; });
  tell(next === old ? "One undo, and every book is back the way it was." : `${times(list.length, "mention")} changed across ${times(across(list), "book")}, as one undo.`);
  // once the typing stops
  const line = next !== old && remark(typo(next), CAST[who === "wren" ? "mara" : "wren"]); if (line) nameIn.quip = setTimeout(() => tell(`${say.textContent} ${line}`), 1100);
}
function restart() {
  timers.forEach(clearTimeout); clearTimeout(nameIn.t); clearTimeout(nameIn.quip); who = null; linked = false; current = "";
  names.forEach((n) => { n.classList.remove("on", "loose", "hit"); if (n !== slot) n.textContent = CAST[n.dataset.who]; });
  slot.hidden = true; atbox.hidden = false; series.classList.add("picking"); at.value = "@"; active = null;
  bcard.classList.add("empty"); cardname.textContent = "Nobody tagged yet"; av.textContent = "@"; meta.textContent = "Series Bible";
  linkBtn.hidden = ren.hidden = again.hidden = true; nameIn.value = ""; undo.disabled = true; narrow();
}
series.addEventListener("animationend", (e) => e.target.classList.remove("hit"));
at.addEventListener("input", () => narrow());
at.addEventListener("click", () => { if (atlist.hidden) narrow(); });
at.addEventListener("keydown", (e) => {
  const shown = opts.filter((o) => !o.hidden), n = shown.length;
  if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (atlist.hidden) narrow(true); else if (n) mark(shown[(shown.indexOf(active) + (e.key === "ArrowDown" ? 1 : n - 1)) % n]); }
  else if (e.key === "Enter" && active) { e.preventDefault(); tag(active.dataset.pick); }
  else if (e.key === "Escape" && !atlist.hidden) { e.preventDefault(); narrow(false); }
});
opts.forEach((o) => { o.addEventListener("mousedown", (e) => e.preventDefault()); o.addEventListener("mousemove", () => { if (active !== o) mark(o); }); o.addEventListener("click", () => tag(o.dataset.pick)); });
linkBtn.addEventListener("click", () => linkAll());
nameIn.addEventListener("input", () => { clearTimeout(nameIn.t); nameIn.t = setTimeout(() => rename(nameIn.value), 260); });
undo.addEventListener("click", () => { clearTimeout(nameIn.t); nameIn.value = ""; rename(""); land(nameIn); });
addEventListener("resize", place); document.fonts.ready.then(place);
// keep the whole list on screen while someone is choosing
const inView = () => { if (atlist.hidden || atbox.hidden) return; const by = atlist.getBoundingClientRect().bottom + 20 - innerHeight; if (by > 0) scrollBy({ top: by, behavior: still ? "auto" : "smooth" }); };
at.addEventListener("focus", () => setTimeout(inView, 60)); at.addEventListener("click", inView);
again.addEventListener("click", () => { restart(); land(at); at.setSelectionRange(1, 1); inView(); });
restart();

/* ---------- a control and the thing it changes stay on screen together: scroll the change into view, but never the control out of it ---------- */
function bring(ctl, view, lead) { // lead: put the top of the view first, whatever is already showing
  const a = ctl.getBoundingClientRect(), v = view.getBoundingClientRect(), stuck = getComputedStyle(ctl).position === "sticky", low = (visualViewport?.height ?? innerHeight) - 12, high = nav.offsetHeight + 12 + (stuck && a.left < v.right && a.right > v.left ? a.height + 12 : 0);
  let by = lead ? v.top - high : v.bottom > low ? Math.max(0, Math.min(v.bottom - low, v.top - high)) : Math.min(0, v.top - high);
  if (!stuck) by = by > 0 ? Math.min(by, Math.max(0, a.top - nav.offsetHeight - 12)) : Math.max(by, Math.min(0, a.bottom - low));
  if (Math.abs(by) > 16) scrollBy({ top: by, behavior: still ? "auto" : "smooth" });
}

/* ---------- radio groups ---------- */
function radios(box, items, pick) {
  box.innerHTML = items.map(([id, label], i) => `<button type="button" class="pick" role="radio" id="r-${id}" data-id="${id}" aria-checked="${!i}" tabindex="${i ? -1 : 0}">${label}</button>`).join("");
  const all = $$("button", box);
  const set = (b, ev) => { all.forEach((x) => { x.setAttribute("aria-checked", x === b); x.tabIndex = x === b ? 0 : -1; }); if (box.scrollWidth > box.clientWidth) box.scrollTo({ left: b.offsetLeft - (box.clientWidth - b.offsetWidth) / 2, behavior: still ? "auto" : "smooth" }); pick(b.dataset.id, b, ev); };
  all.forEach((b, i) => {
    b.addEventListener("click", (e) => set(b, e));
    b.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const n = all[(i + d + all.length) % all.length]; n.focus(); set(n, e); } });
  });
  return (id) => { const b = all.find((x) => x.dataset.id === id); if (b) set(b); };
}

/* ---------- lens lamp ---------- */
const LENSES = [["adverbs", "Adverbs", "adverb"], ["filler", "Filler words", "filler word"], ["filter", "Filter words", "filter word"], ["echoes", "Echoes", "echo", "echoes"], ["cliches", "Clichés", "cliché"], ["long", "Long sentences", "long sentence"], ["sticky", "Sticky sentences", "sticky sentence"], ["passive", "Passive voice", "passive phrase"], ["dialogue", "Dialogue", "line of dialogue", "lines of dialogue"], ["dtags", "Dialogue tags", "dialogue tag"], ["placeholders", "Placeholders", "placeholder"]];
const ms = $("#ms"), txt = $("#txt"), found = $("#found");
const lit = txt.cloneNode(true); lit.removeAttribute("id"); lit.classList.add("lit"); lit.setAttribute("aria-hidden", "true"); if (!still) txt.after(lit);
let lens = "adverbs", sweep = 0; const tried = new Set();
const spots = () => $$(`[data-l=${lens}]`, txt), twins = () => $$(`[data-l=${lens}]`, lit);
function tally() {
  const s = spots(), n = s.filter((x) => x.classList.contains("got")).length, [, , one, many] = LENSES.find((l) => l[0] === lens), word = s.length === 1 ? one : many || one + "s";
  found.textContent = n < s.length ? `${n} of ${s.length} ${word} found` : s.length === 1 ? `Found it. One ${word}, and it’s your call.` : `Found ${s.length === 2 ? "both" : `all ${s.length}`} ${word}. What happens to them is your call.`;
  if (n === s.length) { const fresh = !tried.has(lens); tried.add(lens); if (fresh && tried.size === LENSES.length) found.textContent += " That’s all eleven. Kael has been through enough."; }
}
function lamp(x, y) { // page-relative to .ms
  ms.style.setProperty("--x", `${x}px`); ms.style.setProperty("--y", `${y}px`);
  const o = ms.getBoundingClientRect(), tw = twins(); let hit = false;
  spots().forEach((s, i) => { if (s.classList.contains("got")) return; for (const r of s.getClientRects()) { const dx = Math.max(r.left - o.left - x, 0, x - (r.right - o.left)), dy = Math.max(r.top - o.top - y, 0, y - (r.bottom - o.top)); if (dx * dx + dy * dy < 1600) { s.classList.add("got"); tw[i]?.classList.add("got"); hit = true; break; } } });
  if (hit) tally();
}
function choose(id, go = true) {
  cancelAnimationFrame(sweep); $$(".got", ms).forEach((x) => x.classList.remove("got")); lens = id;
  if (still) { spots().forEach((s) => s.classList.add("got")); tally(); return; }
  if (held && go) { [...spots(), ...twins()].forEach((s) => s.classList.add("got")); tally(); return; } // motion is paused: no sweep, just the answer
  tally(); if (!go) return;
  const o = ms.getBoundingClientRect(), cs = getComputedStyle(ms), from = [parseFloat(cs.getPropertyValue("--x")) || o.width * 0.3, parseFloat(cs.getPropertyValue("--y")) || o.height * 0.3];
  const stops = [from, ...spots().map((s) => { const r = s.getClientRects()[0]; return [r.left - o.left + r.width / 2, r.top - o.top + r.height / 2]; })], t0 = performance.now(), leg = 620; let reached = 1;
  const step = (now) => { const f = Math.max(0, now - t0) / leg, i = Math.min(stops.length - 2, Math.floor(f)), t = smooth(clamp(f - i)); while (reached < stops.length && reached <= f) lamp(...stops[reached++]); lamp(lerp(stops[i][0], stops[i + 1][0], t), lerp(stops[i][1], stops[i + 1][1], t)); if (f < stops.length - 1) sweep = requestAnimationFrame(step); };
  if (stops.length > 1) sweep = requestAnimationFrame(step);
}
const lenses = $("#lenses"), setLens = radios(lenses, LENSES, (id, b) => { choose(id); bring(getComputedStyle(lenses).position === "sticky" ? lenses : b, ms); });
choose("adverbs", false);
// the first time the page is in view, the lamp shows how it works
if (!still) new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { ob.disconnect(); if (!held && !$(".got", txt)) choose(lens); } }, { threshold: 0.55 }).observe(ms);
const point = (e) => { cancelAnimationFrame(sweep); const o = ms.getBoundingClientRect(); lamp(e.clientX - o.left, e.clientY - o.top); };
if (!still) { ms.addEventListener("pointermove", point); ms.addEventListener("pointerdown", point); }

/* ---------- desks ---------- */
const ROOMS = [["romantasy", "Romantasy"], ["dark", "Dark"], ["scifi", "Sci-fi"], ["gothic", "Gothic"], ["gan", "Great American Novel"], ["classic", "Classic"]];
const room = $("#room"), amb = $("#amb"), squire = $("#squire"), rooms = $("#rooms"), scene = $("#scene"); let desk = "romantasy";
const load = async (src) => { const im = new Image(); im.alt = ""; im.src = src; await im.decode().catch(() => {}); return im; };
async function enter(id) { // the country outside changes, and Osric changes to match
  const [land, him] = await Promise.all([load(`/img/story/moor-${id}.webp`), load(`/img/story/knight-${id}.webp`)]);
  if (desk !== id) return;
  const old = [...amb.children]; land.className = "in"; amb.append(land); setTimeout(() => old.forEach((o) => o.remove()), still ? 0 : 1150);
  squire.src = him.src; squire.width = him.naturalWidth;
  if (!still && !held) squire.animate([{ transform: "scale(1.06,.9)" }, { transform: "translateY(-9%) scale(.97,1.04)", offset: 0.4 }, { transform: "scale(1.04,.95)", offset: 0.78 }, { transform: "none" }], { duration: 520, easing: "ease-out" });
}
const setDesk = radios(rooms, ROOMS, (id, b) => {
  bring(rooms, room); if (id === desk) return; desk = id; $("#desks").dataset.desk = id;
  enter(id); const [, name] = ROOMS.find((r) => r[0] === id); const r = room.getBoundingClientRect(), k = b.getBoundingClientRect(), im = new Image();
  im.alt = `Bramble's ${name} desk theme, showing a manuscript page.`; im.src = `/img/home/desk-${id}.webp`;
  const cx = k.left + k.width / 2 - r.left, cy = k.top - r.top; // the circle opens from the button until it covers the corner farthest from it
  for (const [v, px] of [["--cx", cx], ["--cy", cy], ["--reach", Math.hypot(Math.max(Math.abs(cx), Math.abs(r.width - cx)), Math.max(Math.abs(cy), Math.abs(r.height - cy))) + 8]]) im.style.setProperty(v, `${px}px`);
  im.decode().catch(() => {}).then(() => { if (desk !== id) return; const old = $$("img", room); im.className = "in"; room.append(im); setTimeout(() => old.forEach((o) => o.remove()), still ? 0 : 1150); });
});
new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { ob.disconnect(); ROOMS.forEach(([id]) => { new Image().src = `/img/home/desk-${id}.webp`; new Image().src = `/img/story/moor-${id}.webp`; new Image().src = `/img/story/knight-${id}.webp`; }); } }, { rootMargin: "600px" }).observe(room);

// on a touch screen, a swipe across the scene goes to the next desk
{ let x = 0, y = 0; scene.addEventListener("touchstart", (e) => { [x, y] = e.touches.length > 1 ? [NaN, 0] : [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
  scene.addEventListener("touchend", (e) => { const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y, i = ROOMS.findIndex((r) => r[0] === desk); if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.6) setDesk(ROOMS[(i + (dx < 0 ? 1 : ROOMS.length - 1)) % ROOMS.length][0]); }, { passive: true }); }

/* ---------- icons draw themselves in ---------- */
if (!still) {
  const ink = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { ink.unobserve(e.target); e.target.classList.add("ink"); } }), { threshold: 0.35 });
  $$(".ic").forEach((s) => { s.classList.add("dry"); ink.observe(s); });
  // the vine grows across first, and its berries follow
  const vine = $(".onvine"); vine.classList.add("furled"); new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { ob.disconnect(); vine.classList.add("grown"); } }, { rootMargin: "0px 0px -18% 0px" }).observe(vine);
}

/* ---------- the book ---------- */
const TRIMS = { "5 × 8": [5, 8], "5.06 × 7.81": [5.06, 7.81], "5.25 × 8": [5.25, 8], "5.5 × 8.5": [5.5, 8.5], "6 × 9": [6, 9], "6.14 × 9.21": [6.14, 9.21], "7 × 10": [7, 10] };
const FACE = { "Literata": 0.92, "EB Garamond": 1.06, "Cormorant": 1.12, "Spectral": 0.96, "Vollkorn": 0.96, "Courier Prime": 0.86, "Atkinson Hyperlegible": 0.92 };
const book = $("#book"), stand = $("#stand"), bench = $("#bench"), controls = $("#controls"), F = { title: $("#title"), author: $("#author"), trim: $("#trim"), face: $("#face"), drop: $("#drop"), orn: $("#orn") };
const copy = () => { const b = book.cloneNode(true); b.removeAttribute("id"); b.setAttribute("aria-hidden", "true"); return b; };
const last = copy(); $(".b-page.l", last).remove(); $("#finalbook").append(last);
// On a wide screen the cover and the open pages stand side by side, so nothing you change is ever on the far side of the book. Anywhere smaller there is one book, and it turns.
const pair = matchMedia("(min-width:1100px) and (min-height:600px)"), twin = copy(); twin.classList.add("open", "twin");

// Six sample covers, each with an empty sky for the title. The first two would suit any kind of book.
// picture, sky, spine, the ink the title and the author are set in, then its name
const BINDINGS = [["hills", "#93BCA5", "#7FA892", "#1A1F1C", "#1F4030", "Hills"], ["flowers", "#C77A4E", "#AD683F", "#1A1F1C", "#1A1F1C", "Flowers"], ["bells", "#20343A", "#16262B", "#EFE8D6", "#DDAE56", "Bells"], ["bramble", "#DDAE56", "#C39345", "#5E1F27", "#1A1F1C", "Bramble"], ["dragon", "#A23C40", "#7E2B30", "#EFE8D6", "#EFE8D6", "Dragon"], ["road", "#EFE8D6", "#D5CBB2", "#1A1F1C", "#8E3337", "Road"]];
let binding = 0, open = false, touched = false;
function dress(b, k, trim) {
  const [w, h] = trim, title = typo(F.title.value.trim()) || "Your Title Here", author = typo(F.author.value.trim()) || "Your Name Here";
  const s = b.style, face = F.face.value, u = k;
  s.setProperty("--pw", `${(w * k).toFixed(1)}px`); s.setProperty("--ph", `${(h * k).toFixed(1)}px`); s.setProperty("--u", `${u.toFixed(2)}px`); s.setProperty("--t", `${(k * 0.72).toFixed(1)}px`);
  s.setProperty("--face", `"${face}"`); s.setProperty("--fs", FACE[face]);
  const longest = Math.max(...title.split(/\s+/).map((x) => x.length)); const size = clamp(Math.min(6.4 / longest, 3.6 / Math.sqrt(title.length + 4)) * (w / 6), 0.26, 0.9);
  b.classList.toggle("drop", F.drop.checked); b.classList.toggle("no-orn", !F.orn.checked);
  $$("[data-title]", b).forEach((e) => (e.textContent = title)); $$("[data-author]", b).forEach((e) => (e.textContent = author));
  const line = u * 0.215 * FACE[face] * 1.42;
  $$(".b-page", b).forEach((p) => { const top = $(".flow", p).offsetTop; p.style.setProperty("--rows", Math.max(4, Math.floor((h * k - top - u * 0.78) / line))); });
  const [art, sky, spine, ink, by] = BINDINGS[binding], long = Math.max(...author.split(/\s+/).map((x) => x.length));
  s.setProperty("--as", clamp(0.84 * w / (long * 0.6), 0.13, 0.27).toFixed(3)); // a long surname shrinks to fit the cover instead of breaking
  const im = $(".b-cover img", b), src = `/img/story/cover-${art}.webp`;
  s.setProperty("--ts", (size * 1.1).toFixed(3)); [["--sky", sky], ["--spine", spine], ["--title", ink], ["--by", by]].forEach(([p, v]) => s.setProperty(p, v)); if (im.getAttribute("src") !== src) im.src = src;
}
function typeset() {
  const trim = TRIMS[F.trim.value] || [6, 9], W = stand.clientWidth, H = stand.clientHeight, wide = pair.matches, solo = !wide && W < 560;
  if (wide !== twin.isConnected) { if (wide) stand.append(twin); else twin.remove(); }
  if (wide && open) { open = false; book.classList.remove("open"); }
  stand.classList.toggle("solo", solo);
  // The style sheet decides how tall the stand is. The tallest trim is 10 inches, and a standing book leans a little toward you, so 10.6 leaves it room. Every size keeps its true scale beside the others.
  const shut = clamp(wide ? H / 10.6 : Math.min(H / 10.6, W / (solo ? 7.6 : 14.6)), 14, 62);
  dress(book, solo && open ? Math.min(W / Math.max(trim[0] + 0.35, 6.5), H / Math.max(trim[1], 9.21) / 1.03) : shut, trim); // on a phone, opening the book brings one page close enough to read
  if (wide) dress(twin, shut, trim);
  dress(last, Math.min($("#finalbook").clientWidth / 8.6, 56), trim);
  const t = typo(F.title.value.trim()); $("#finalt").textContent = t || "Your story";
}
const turn = (v) => { if (pair.matches || v === open) return; open = v; if (stand.classList.contains("solo")) typeset(); book.classList.toggle("open", v); };

// The bar shows one tray of controls at a time. The first two change the outside of the book, the rest the inside, and the book turns to match.
const trays = $$(".tray", controls), tabs = $("#tabs"), INSIDE = 2; let tray = trays.findIndex((t) => t.classList.contains("up"));
tabs.innerHTML = trays.map((t, i) => `<button type="button" class="pick" id="tab-${i}" role="tab" aria-controls="${t.id}">${t.dataset.tab}</button>`).join("");
function pull(i, quiet) {
  tray = i; trays.forEach((t, n) => t.classList.toggle("up", n === i));
  $$("button", tabs).forEach((b, n) => { b.setAttribute("aria-selected", n === i); b.tabIndex = n === i ? 0 : -1; });
  if (!quiet) { touched = true; turn(i >= INSIDE); keep(); }
}
$$("button", tabs).forEach((b, i, all) => {
  b.addEventListener("click", () => pull(i));
  b.addEventListener("keydown", (e) => { const n = { ArrowRight: (i + 1) % all.length, ArrowLeft: (i + all.length - 1) % all.length, Home: 0, End: all.length - 1 }[e.key]; if (n !== undefined) { e.preventDefault(); all[n].focus(); pull(n); } });
});
stand.addEventListener("click", () => { if (!pair.matches) pull(open ? 0 : INSIDE); });
const roles = () => trays.forEach((t, i) => { if (pair.matches) { t.removeAttribute("role"); t.removeAttribute("aria-labelledby"); } else { t.setAttribute("role", "tabpanel"); t.setAttribute("aria-labelledby", `tab-${i}`); } });
tabs.setAttribute("role", "tablist"); tabs.setAttribute("aria-label", "What to change"); pull(tray, true); roles(); pair.addEventListener("change", () => { roles(); typeset(); });
radios($("#covers"), BINDINGS.map(([art, , , , , name]) => [`cover-${art}`, `<img src="/img/story/cover-${art}.webp" alt="" width="900" height="1350" loading="lazy"><span>${name}</span>`]), (id) => { touched = true; binding = BINDINGS.findIndex(([art]) => `cover-${art}` === id); typeset(); turn(false); keep(); });
// In the bar, a menu becomes a row of buttons: a choice is one tap, and nothing drops down over the book. The menu still holds the value.
for (const sel of [F.face, F.trim]) {
  const row = document.createElement("div"), names = [...sel.options].map((o) => o.value);
  row.className = "strip"; row.setAttribute("role", "radiogroup"); row.setAttribute("aria-label", sel.labels[0].textContent); sel.after(row);
  const set = radios(row, names.map((n, i) => [`${sel.id}-${i}`, n]), (id, b, tap) => { const v = names[id.split("-")[1]]; if (sel.value !== v) { sel.value = v; sel.dispatchEvent(new Event("change")); } else if (tap) { turn(true); keep(); } });
  set(`${sel.id}-${sel.selectedIndex}`); sel.addEventListener("change", () => set(`${sel.id}-${sel.selectedIndex}`));
}
new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { ob.disconnect(); BINDINGS.forEach(([a]) => { new Image().src = `/img/story/cover-${a}.webp`; }); $$("#tray-face .pick").forEach((b) => (b.style.cssText = `font-family:"${b.textContent}",var(--body);font-size:calc(var(--fs-s)*${FACE[b.textContent]})`)); } }, { rootMargin: "800px" }).observe(stand);
controls.addEventListener("submit", (e) => e.preventDefault());
for (const [k, el] of Object.entries(F)) {
  el.addEventListener(el.type === "text" ? "input" : "change", () => { touched = true; if (el.maxLength > 0) $(`#${k}cap`).textContent = el.value.length >= el.maxLength ? `${el.maxLength} letters max` : k !== "title" ? "" : /^(untitled|tbd|tba|tk|title|working title|my (first )?(book|novel)|book)( \d+)?$/i.test(el.value.trim()) ? "Strong start" : /^final$|\bfinal[\s_-]*(v?\d|draft|final)|_final/i.test(el.value.trim()) ? "It never is" : ""; typeset(); });
  if (el.type === "text") { // on a phone the keyboard takes half the screen: the book shrinks to fit what is left, so the title is seen as it is typed
    el.addEventListener("focus", () => { touched = true; turn(false); setTimeout(fit, 350); });
    el.addEventListener("input", keep);
    el.addEventListener("blur", () => setTimeout(fit, 60));
  } else el.addEventListener("change", () => { turn(true); keep(); });
}
const vv = window.visualViewport;
const BAR = 44; // Safari floats its address over the bottom of the page while you type
function fit() {
  const typing = document.activeElement === F.title || document.activeElement === F.author, left = vv && typing && !pair.matches && vv.height < innerHeight - 120 ? `${Math.round(vv.height - BAR)}px` : "";
  root.classList.toggle("typing", !!left);
  if (left !== bench.style.getPropertyValue("--seen")) { bench.style.setProperty("--seen", left); typeset(); }
  if (typing) keep();
}
vv?.addEventListener("resize", fit);
// The book and its bar fit one screen together. If part of either is out of sight when something changes, the page moves just enough to show both.
function keep() {
  const typing = root.classList.contains("typing"), off = vv?.offsetTop ?? 0, high = off + (typing ? 0 : nav.offsetHeight), low = off + (vv?.height ?? innerHeight) - (typing ? BAR : 0);
  const top = stand.getBoundingClientRect().top - high - 8, end = Math.max(stand.getBoundingClientRect().bottom - 8, ...trays.map((t) => t.getBoundingClientRect().bottom)) + (typing ? 4 : 16) - low;
  const by = top < 0 ? top : end > 0 ? Math.min(end, top) : 0;
  if (Math.abs(by) > 4) scrollBy({ top: by, behavior: still ? "auto" : "smooth" });
}
typeset(); document.fonts.ready.then(typeset);
let rs; addEventListener("resize", () => { clearTimeout(rs); rs = setTimeout(typeset, 120); });
new IntersectionObserver(([e], ob) => { if (e.isIntersecting) { ob.disconnect(); setTimeout(() => { if (!touched && (still || !held)) turn(true); }, still ? 0 : 1400); } }, { threshold: 0.6 }).observe(book);
if (!still) stand.addEventListener("pointermove", (e) => { if (e.pointerType === "touch" || held) return; const r = stand.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5; book.style.setProperty("--ry", `${(x * (open ? 7 : -22)).toFixed(1)}deg`); twin.style.setProperty("--ry", `${(x * 7).toFixed(1)}deg`); });

addEventListener("hashchange", () => menu(false)); $("#links").addEventListener("click", () => menu(false));
onScroll();
if (held && !still) hold(true);
