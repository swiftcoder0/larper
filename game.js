"use strict";
const $ = (id) => document.getElementById(id),
  q = (s) => document.querySelector(s);
const paths = {
  pin: "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
  calendar: "M4 5h16q1 0 1 1v14q0 1-1 1H4q-1 0-1-1V6q0-1 1-1 M7 3v4m10-4v4M3 10h18M8 15l3 3 5-5",
  arrow: "M3 12h17m-7-7 7 7-7 7",
  back: "M21 12H4m7-7-7 7 7 7",
  chev: "m10 6 6 6-6 6",
  down: "m5 9 7 7 7-7",
  up: "m5 15 7-7 7 7",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4.5 2.6Q12 12.5 12 14M12 17h.01",
  trophy: "M6 3h12v6a6 6 0 0 1-12 0Z M6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 3v5m-5 1h10",
  expand: "M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5",
  shrink: "M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5",
  pause: "M8 5v14M16 5v14",
  sound: "M3 9h4l5-5v16l-5-5H3Z M16 8q4 4 0 8m3-11q7 7 0 14",
  mute: "M3 9h4l5-5v16l-5-5H3Z M16 9l6 6m0-6-6 6",
  close: "m6 6 12 12M18 6 6 18",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
  phone: "M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2Z M11 18h2",
  lock: "M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3m-4 4v3",
  home: "M3 10l9-8 9 8v11h-6v-7H9v7H3z",
  signal: "M4 20v-2m5 2v-6m5 6V9m5 11V4",
  zap: "M14 2 4 14h7l-1 8 10-13h-7Z",
  chats: "M21 11a9 9 0 0 1-13 8l-5 2 1.2-5a9 9 0 1 1 16.8-5M8 9h8m-8 4h5",
  call: "M6 3H3c0 10 8 18 18 18v-6l-5-1-2 2a16 16 0 0 1-6-6l2-2-1-5Z",
  maps: "M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2ZM9 3v15m6-12v15",
  wallet: "M20 9V6H5q-2 0-2 2v11q0 2 2 2h15v-6m-4-5h6v5h-6a2.5 2.5 0 0 1 0-5ZM4 6l13-4v4",
  photos: "M3 3h18v18H3zM3 18l6-6 4 4 3-3 5 5M17 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  settings:
    "M4 7h9m5 0h2M4 17h2m5 0h9M18 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M11 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0",
  bus: "M4 17V6q0-3 4-3h8q4 0 4 3v11q0 2-2 2H6q-2 0-2-2Zm0-5h16M4 7h16M7 19v2m10-2v2M8 15h.5m7 0h.5",
  ride: "M3 12l3-6h12l3 6v7H3zM3 12h18M6 19v2m12-2v2M7 15h1m8 0h1",
  gate: "M3 21V10a9 9 0 0 1 18 0v11M3 10h18M7 10v11m5-11v11m5-11v11",
  bulb: "M8 17C8 14 5 13 5 9a7 7 0 1 1 14 0c0 4-3 5-3 8ZM9 21h6",
  id: "M2 4h20v16H2zM11 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0M5 16q4-5 8 0m2-7h4m-4 5h3",
  rotate: "M7 4h12l-3-3m3 3-3 3M17 20H5l3-3m-3 3 3 3M3 7h18v10H3z",
  check: "M4 12l5 5L21 5",
  play: "M6 3v18l15-9z",
  restart: "M4 11a8 8 0 1 1 2 7M4 4v7h7",
};
function icon(name) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + paths[name] + '"/></svg>';
}
function battery(n) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 26 20"><rect x="1" y="4" height="12" width="21" rx="2"/><path d="M25 8v4"/><rect x="4" y="7" width="' +
    clamp(Math.round(n * 1.5), 1.6, 15) +
    '" height="6" stroke="none" fill="currentColor"/></svg>'
  );
}
document.querySelectorAll("[data-i]").forEach((el) => (el.outerHTML = icon(el.dataset.i)));
const ctx = $("world").getContext("2d"),
  W = 1672,
  H = 941,
  art = {};
let selected = 5,
  g = null,
  panel = "",
  screenApp = "",
  muted = true,
  audio,
  master,
  noise,
  melody = 0,
  ready = false,
  notice = 0,
  paintId = "",
  lastFrame = 0,
  nowT = 0,
  goalKey = "";
const motions = new Set(),
  taps = new Set(),
  pointers = new Map(),
  small = matchMedia("(pointer:coarse),(max-width:940px)"),
  reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
const portrait = () => matchMedia("(orientation:portrait)").matches;
const read = (k) => {
  try {
    return JSON.parse(localStorage.getItem("5left." + k));
  } catch {
    return null;
  }
};
function save(k, v) {
  try {
    localStorage.setItem("5left." + k, JSON.stringify(v));
  } catch {}
}
function dateSeed() {
  return +new Date(Date.now() + 19800000).toISOString().slice(0, 10).replaceAll("-", "");
}
function fmt(n) {
  return n > 0 && n < 0.01 ? "<0.01%" : n.toFixed(2) + "%";
}
function set(id, text) {
  if ($(id).textContent !== text) $(id).textContent = text;
}
function msg(text, s = 2.4) {
  set("snack", text);
  $("snack").hidden = false;
  notice = nowT + s;
}
function resetKeys() {
  motions.clear();
  pointers.clear();
  taps.clear();
  document.querySelectorAll(".held").forEach((el) => el.classList.remove("held"));
}
const avail = () => g && g.live && !panel && !screenApp;
const held = (key) => motions.has(key) || taps.has(key) || Array.from(pointers.values()).includes(key);
function playTone(f, d = 0.14, v = 0.045, to = f, delay = 0, type = "sine") {
  if (!audio || muted) return;
  const a = audio.createGain(),
    o = audio.createOscillator(),
    t = audio.currentTime + delay;
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(to, t + d);
  a.gain.setValueAtTime(0.0001, t);
  a.gain.exponentialRampToValueAtTime(v, t + 0.012);
  a.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(a);
  a.connect(master);
  o.start(t);
  o.stop(t + d + 0.03);
}
function success() {
  playTone(554, 0.27);
  playTone(830, 0.32, 0.035, 830, 0.1);
}
function sound() {
  if (!audio) {
    audio = new AudioContext();
    master = audio.createGain();
    master.connect(audio.destination);
    const b = audio.createBuffer(1, audio.sampleRate * 4, audio.sampleRate),
      a = b.getChannelData(0);
    for (let i = 0; i < a.length; i++) a[i] = (Math.random() - 0.5) * 0.16;
    noise = audio.createBufferSource();
    noise.buffer = b;
    noise.loop = true;
    const low = audio.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.value = 1600;
    noise.connect(low);
    low.connect(master);
    noise.start();
  }
  audio.resume();
  muted = !muted;
  master.gain.setTargetAtTime(muted ? 0 : 1, audio.currentTime, 0.04);
  $("sound").innerHTML = icon(muted ? "mute" : "sound");
  $("sound").ariaLabel = muted ? "Turn on sound" : "Mute";
  success();
}
$("sound").innerHTML = icon("mute");
function choices() {
  $("batteryChoices").innerHTML = [10, 5, 1]
    .map(
      (n) =>
        '<button title="' +
        { 10: "Relaxed", 5: "Standard", 1: "Critical" }[n] +
        '" aria-pressed="' +
        (n === selected) +
        '" data-do="level:' +
        n +
        '">' +
        battery(n) +
        n +
        "%</button>",
    )
    .join("");
}
choices();
const drops = Array.from({ length: reduced ? 14 : 195 }, () => [
  Math.random() * W,
  Math.random() * H,
  360 + Math.random() * 408,
  Math.random(),
]);
function rain(t) {
  ctx.save();
  ctx.lineWidth = 1.1;
  for (const [x, y, v, a] of drops) {
    const xx = (x + 2 * W - ((t * v * 0.105) % W)) % W,
      yy = (y + t * v) % H;
    ctx.strokeStyle = "rgba(192,227,247," + (0.035 + a * 0.26) + ")";
    ctx.beginPath();
    ctx.moveTo(xx, yy);
    ctx.lineTo(xx - 1.85, yy + v * 0.026);
    ctx.stroke();
  }
  if (g)
    for (let i = 0; i < 38; i++) {
      const [x, y, v, a] = drops[i % drops.length],
        q = (t * 1.2 + a * 7) % 1;
      ctx.strokeStyle = "rgba(220,245,249," + (1 - q) * 0.46 + ")";
      ctx.beginPath();
      ctx.ellipse(x, 685 + y * 0.26, 1 + q * 12, 0.5 + q * 2.8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  ctx.restore();
}
function glow(x, y, w, h, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w, h);
  const gr = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  gr.addColorStop(0, color);
  gr.addColorStop(1, "transparent");
  ctx.fillStyle = gr;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}
function sprite(img, crop, x, y, w, h, dir, reflection = 0.18, pivot = 0.5) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  glow(0, 1, w * 0.69, h * 0.098, "#000e");
  ctx.save();
  ctx.scale(1, -0.66);
  ctx.globalAlpha = reflection;
  ctx.drawImage(img, ...crop, -w * pivot, -h, w, h);
  ctx.restore();
  ctx.drawImage(img, ...crop, -w * pivot, -h, w, h);
  ctx.restore();
}
function drawHero() {
  const crossing = g.location === 1;
  const ht = crossing ? 114 + (g.y - 315) * 0.091 : 192 + (g.y - 684) * 0.36;
  const view = g.vertical || (!g.motion && crossing ? -1 : 0);
  const phase = Math.floor(g.stride / (ht * 0.205)) % 4;
  if (g.stop > 0 && Math.floor(g.stop * 12) % 2 === 0) return;
  if (view && !screenApp) {
    const i = g.motion ? [1, 2, 3, 2][phase] : 0;
    sprite(
      art.walk,
      [384 * i + 70, view < 0 ? 8 : 520, 248, 475],
      g.x,
      g.y,
      (ht * 248) / 475,
      ht,
      1,
      0.15,
    );
  } else {
    const r = [
      [18, 0, 348, 854, 0.48],
      [370, 0, 520, 854, 0.46],
      [904, 0, 333, 854, 0.51],
      [1250, 0, 524, 854, 0.49],
    ][g.motion && !screenApp ? [1, 2, 3, 2][phase] : 0];
    sprite(art.ayush, r.slice(0, 4), g.x, g.y, (ht * r[2]) / 854, ht, g.face, 0.17, r[4]);
  }
  if (g.light) {
    ctx.globalCompositeOperation = "lighter";
    glow(g.x + g.face * 105, g.y - 25, 227, 82, "#fdde96aa");
    ctx.globalCompositeOperation = "source-over";
  }
}
function drawVehicle(v) {
  const src = [
    [289, 0, 655, 435],
    [144, 438, 963, 422],
    [0, 864, 1254, 390],
  ][v.type];
  const h = (v.w * src[3]) / src[2];
  ctx.globalCompositeOperation = "lighter";
  glow(v.x + v.sign * v.w * 0.57, v.y, 105, 30, "#ffe29796");
  ctx.globalCompositeOperation = "source-over";
  sprite(art.traffic, src, v.x, v.y + 22, v.w, h, v.sign, 0.21);
}
function stationClock() {
  // Sync the station's clock face with the game's accelerated time.
  ctx.save();
  ctx.translate(289, 144);
  ctx.scale(1, 0.998);
  const dial = ctx.createRadialGradient(-4, -5, 0, 0, 0, 36);
  dial.addColorStop(0, "#ffecc2");
  dial.addColorStop(0.83, "#deb680");
  dial.addColorStop(1, "#916238");
  ctx.fillStyle = dial;
  ctx.beginPath();
  ctx.arc(0, 0, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#352017";
  ctx.font = "bold 8px Arial";
  for (let i = 1; i <= 12; i++) {
    let a = (i * Math.PI) / 6;
    ctx.fillText(i, Math.sin(a) * 28, -Math.cos(a) * 28);
  }
  const m = 1365 + g.minutes;
  for (const [angle, length, width] of [
    [(m * Math.PI) / 30, 23, 1.8],
    [(m * Math.PI) / 360, 17, 3],
  ]) {
    ctx.lineWidth = width;
    ctx.strokeStyle = "#1a1411";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(length * Math.sin(angle), -length * Math.cos(angle));
    ctx.stroke();
  }
  ctx.restore();
}
function draw() {
  ctx.clearRect(0, 0, W, H);
  if (!g) {
    rain(nowT);
    return;
  }
  ctx.drawImage([art.station, art.crossing, art.campus][g.location], 0, 0, W, H);
  if (g.location === 0) stationClock();
  if (g.location === 1) {
    const vs = g.director.vehicles().sort((a, b) => a.y - b.y);
    const a = nowT * 4;
    ctx.save();
    ctx.strokeStyle = "#ffe58e";
    ctx.shadowBlur = 12;
    ctx.shadowColor = "#000";
    ctx.lineWidth = 7;
    for (let i = 0; i < 2; i++) {
      let y = 312 + Math.sin(a) * 4 - i * 18;
      ctx.beginPath();
      ctx.moveTo(812, y);
      ctx.lineTo(835, y - 14);
      ctx.lineTo(858, y);
      ctx.stroke();
    }
    ctx.restore();
    vs.filter((v) => v.y < g.y).forEach(drawVehicle);
    drawHero();
    vs.filter((v) => v.y >= g.y).forEach(drawVehicle);
  } else drawHero();
  rain(g.sec);
  if (g.stop > 0 && g.location === 1) {
    ctx.fillStyle = "#ff624539";
    ctx.fillRect(0, 0, W, H);
  }
}
function showPanel(id, over, title, body, close = true) {
  resetKeys();
  panel = id;
  $("veil").hidden = false;
  $("panel").innerHTML =
    (close
      ? '<button class="round" data-do="dismiss" aria-label="Close">' + icon("close") + "</button>"
      : "") +
    '<div class="mono">' +
    over +
    '</div><h2 id="panelTitle">' +
    title +
    "</h2>" +
    body;
  $("panel").scrollTop = 0;
  $("snack").hidden = true;
}
function dismiss() {
  resetKeys();
  panel = "";
  $("veil").hidden = true;
  lastFrame = performance.now();
}
const button = (id, label, style = "gold") =>
  '<button class="' + style + '" data-do="' + id + '">' + label + "</button>";
const buttons = (...items) => '<div class="buttons">' + items.join("") + "</div>";
const line = (name, value) =>
  '<div class="line"><span>' + name + "</span><strong>" + value + "</strong></div>";
const opt = (id, ic, label, detail = "") =>
  '<button data-do="' +
  id +
  '" class="option">' +
  icon(ic) +
  "<span>" +
  label +
  "<small>" +
  detail +
  "</small></span>" +
  icon("chev") +
  "</button>";
function help(brief = false) {
  showPanel(
    "help",
    brief ? "Clock and battery paused" : "Field guide",
    brief ? "Get home by midnight" : "How to play",
    "<p>Reply to Mum, open Kabir’s pin and remember the gate. Walk, take a bus or catch an auto. Show your phone ID at the right hostel gate before midnight.</p>" +
      line("Move · Run", "WASD · Shift") +
      line("Use a landmark", "E or tap its sign") +
      line("Open or lock phone", "Tab or tap Phone") +
      line("Flashlight · Pause", "F · Esc") +
      '<p class="note">On touchscreens, hold the arrows to move. At Market Road, wait for a gap and press Space or tap Cross Lane.</p><p class="note">Your phone drains faster when unlocked. Save your ID and route, turn on battery saver and lock the screen.</p>' +
      buttons(button("dismiss", brief ? "Begin mission " + icon("arrow") : "Got it")),
  );
}
function stats() {
  let html =
    "<p>Faster trips, more cash and battery left earn more points. Charging and close calls cost points.</p>";
  for (const k of [10, 5, 1, "daily" + dateSeed()]) {
    const best = read("best" + k);
    html += line(typeof k === "string" ? "Today’s daily" : k + "% start", best ? best + " pts" : "—");
  }
  showPanel("stats", "On this device", "Best runs", html + buttons(button("dismiss", "Back")));
}
function daily() {
  showPanel(
    "daily",
    "Daily run  /  " +
      new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        timeZone: "Asia/Kolkata",
      }),
    "Same city. New odds.",
    "<p>Start with <b>3% battery</b>. Everyone gets the same gate, fares and traffic seed today. A new challenge arrives at midnight IST.</p>" +
      line("Today’s best", (read("bestdaily" + dateSeed()) || 0) + " pts") +
      buttons(button("doDaily", "Start daily " + icon("arrow"))),
  );
}
function pause() {
  if (!g || !g.live || panel) return;
  target = null;
  showPanel(
    "pause",
    "Time and battery frozen",
    "Paused",
    line(g.task, g.time) +
      opt("dismiss", "play", "Continue", "Return to the street") +
      opt("help", "help", "How to play", "Controls and mission tips") +
      opt("restart", "restart", "Retry", "Restart this difficulty") +
      opt("menu", "home", "Main menu", "Leave this run"),
  );
}
function menu() {
  dismiss();
  resetKeys();
  g = null;
  openApp("");
  $("home").hidden = false;
  $("hud").hidden = true;
  $("pause").hidden = true;
  $("app").classList.remove("play");
  $("snack").hidden = true;
  choices();
}
function start(isDaily, retry = false) {
  dismiss();
  resetKeys();
  openApp("");
  goalKey = "";
  paintId = "";
  target = null;
  g = new Run(
    isDaily ? 3 : selected,
    isDaily ? dateSeed() : Math.floor(Math.random() * 4294967296),
    isDaily,
    read("driver") || [],
  );
  $("home").hidden = true;
  $("hud").hidden = false;
  $("pause").hidden = false;
  $("app").classList.add("play");
  $("snack").hidden = true;
  updatePad();
  hud();
  draw();
  success();
  if (!retry) help(true);
}
function updatePad() {
  if (!g) return;
  $("pad").innerHTML = small.matches
    ? ["left", "up", "down", "right"]
        .map(
          (k, i) =>
            '<button data-move="' +
            k +
            '" aria-label="Move ' +
            k +
            '">' +
            icon(["back", "up", "down", "arrow"][i]) +
            "</button>",
        )
        .join("")
    : "<kbd>W A S D</kbd> Move <kbd>Shift</kbd> Run";
}
small.addEventListener("change", updatePad);
function hud() {
  const k = [
    g.location,
    g.phase,
    g.closest?.id,
    g.gps,
    g.wrong,
    g.talked,
    g.chai,
    g.kiosk,
    g.saved,
    !!screenApp,
    g.saver,
    g.light,
    g.syncing,
    g.ride,
    g.minutes > g.busLimit,
  ].join("|");
  if (k !== goalKey) {
    goalKey = k;
    $("place").innerHTML =
      icon("pin") +
      (g.daily ? "Daily · " : "") +
      g.place +
      " &nbsp;/&nbsp; 0" +
      (g.phase + 1) +
      " of 05";
    set("task", g.task);
    $("openPhone").hidden = g.location === 1;
    $("lane").hidden = g.location !== 1;
    $("guidance").hidden = g.location === 1;
    $("steps").innerHTML = Array.from(
      { length: 5 },
      (_, i) => '<i class="' + (i < g.phase ? "done" : i === g.phase ? "now" : "") + '"></i>',
    ).join("");
    $("dots").innerHTML = pads[g.location]
      .map((p) => {
        const near = p === g.closest,
          active =
            (g.phase === 2 && ["bus", "auto", "walk"].includes(p.id)) ||
            (g.phase === 4 && (g.gps || g.wrong || g.talked) && p.id == g.gate);
        const label =
          p.id === "bus" && g.minutes > g.busLimit
            ? "Departed"
            : g[p.id] && ["chai", "kiosk"].includes(p.id)
              ? "Used"
              : p.name;
        return (
          '<button class="marker ' +
          (active ? "active " : "") +
          (near ? "near" : "") +
          '" data-do="goto:' +
          p.id +
          '" style="left:' +
          (p.x / W) * 100 +
          "%;top:" +
          (p.y / H) * 100 +
          '%"><span>' +
          icon(p.icon) +
          label +
          "</span></button>"
        );
      })
      .join("");
    $("alerts").innerHTML =
      g.phase < 2
        ? messageTile(g.phase === 0 ? "mum" : "kabir")
        : g.syncing && g.location === 0
          ? '<button class="alert" data-do="backup">' +
            icon("photos") +
            "<span><strong>Photo backup running</strong>Tap to pause and save battery</span></button>"
          : "";
    $("interact").hidden = !g.closest;
    $("interact").innerHTML = "<kbd>E</kbd> " + (g.closest?.name || "Use");
    const guide =
      g.phase === 0
        ? "Tap Mum’s message to reply"
        : g.phase === 1
          ? "Open Kabir’s message"
          : g.location === 1
            ? "Wait for a gap"
            : g.phase === 4
              ? g.gps || g.wrong || g.talked
                ? "Gate " + g.gate + " · Show ID"
                : g.saved
                  ? "Check Photos for your route"
                  : "Check Kabir’s pin for the gate"
              : "Tap a sign to walk there";
    set("guidance", g.light ? "Flashlight on · F to turn off" : guide);
  }
  set("clock", g.time);
  set("cash", "₹" + g.cash);
  set("charge", fmt(g.power));
  $("power").classList.toggle("low", g.power <= 1);
  const b = Math.ceil(g.power);
  if (b !== paintId) {
    paintId = b;
    $("batteryIcon").innerHTML = battery(b);
  }
  if (screenApp) {
    set("ptime", g.time);
    set("ppower", fmt(g.power));
    if (screenApp === "home") set("phclock", g.time);
  }
}
function ending() {
  const win = g.end === "home",
    dateKey = g.daily ? "daily" + g.seed : g.level,
    prev = read("best" + dateKey) || 0;
  if (!g.daily && g.ride) save("driver", g.director.memory);
  if (win && g.score > prev) save("best" + dateKey, g.score);
  openApp("");
  $("hud").hidden = true;
  $("pause").hidden = true;
  let title = win ? "Made it home." : g.end === "time" ? "Gate closed." : "Phone died.";
  let lesson =
    g.usage["Photo backup"] > 0.7
      ? "Pause photo backup before leaving the station. It used " +
        fmt(g.usage["Photo backup"]) +
        " on this trip."
      : g.hit
        ? "A close call cost four minutes. Wait at the curb for a wider gap."
        : !g.saver
          ? "Turn on battery saver as soon as you arrive. It cuts background and travel drain."
          : !g.idSaved
            ? "Save a copy of your ID in Wallet. It costs less to open at the gate."
            : g.gps
              ? "Save a map and turn off live GPS before you travel."
              : "Keep the phone locked between decisions to conserve power.";
  const top = Object.entries(g.usage)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);
  const before = win
    ? (g.score > prev ? "New best  /  " : "Run complete  /  ") + g.score + " pts"
    : "Run over  /  " + g.place;
  const intro = win
    ? "The guard waves you through at " +
      g.time +
      ". Mum’s last message reads “Good. Now eat something.”"
    : g.end === "time"
      ? "It’s midnight. The hostel gate is locked."
      : "Security needs your digital ID. Even a fraction of a percent would have helped.";
  showPanel(
    "end",
    before,
    title,
    "<p>" +
      intro +
      "</p>" +
      line("Battery left", fmt(g.power)) +
      line("Cash left · " + (journeys[g.ride]?.label || "Station"), "₹" + g.cash) +
      line("Biggest drain · " + (top[0]?.[0] || "None"), fmt(top[0]?.[1] || 0)) +
      '<p class="note">' +
      lesson +
      "</p>" +
      buttons(button("restart", icon("restart") + " Play again"), button("menu", "Main menu", "ghost")) +
      buttons(button("report", "See battery report", "ghost")),
    false,
  );
  if (win) {
    [330, 415, 494, 660].forEach((f, i) => playTone(f, 0.7, 0.05, f, i * 0.16));
  } else playTone(320, 0.58, 0.08, 80);
}
function report() {
  showPanel(
    "report",
    "Run analysis  /  simulated",
    "Battery report",
    line("Initial charge", fmt(g.level)) +
      Object.entries(g.usage)
        .sort((a, b) => b[1] - a[1])
        .map(([k, v]) => line(k, "−" + fmt(v)))
        .join("") +
      line("Charging stops", "+" + fmt(g.boost)) +
      line("Remaining", fmt(g.power)) +
      buttons(button("restart", "Play again"), button("menu", "Menu", "ghost")),
    false,
  );
}
const apps = {
  chats: ["Messages", "#008e70"],
  call: ["Calls", "#39a052"],
  maps: ["Maps", "#247de5"],
  wallet: ["Wallet", "#7851c6"],
  photos: ["Photos", "#bc4a73"],
  settings: ["Settings", "#55657e"],
};
function messageTile(id) {
  return (
    '<button class="alert" data-do="app:' +
    id +
    '">' +
    icon("chats") +
    "<span>" +
    (id === "mum"
      ? "<strong>Mum</strong>Beta, did you reach safely?"
      : "<strong>Kabir</strong>Here’s your hostel pin. Tap to view.") +
    "</span></button>"
  );
}
function pbtn(id, label, hint = "", sub = false) {
  return (
    '<button class="pbtn ' +
    (sub ? "sub" : "") +
    '" data-do="' +
    id +
    '">' +
    label +
    "<small>" +
    hint +
    "</small></button>"
  );
}
function profileID() {
  return '<div class="idCard"><div class="mono">Campus residence · Student ID</div><div class="row"><div class="badgephoto"></div><div><b>Ayush</b>Student 24A-073<br>Hostel resident</div></div><div class="code"></div></div>';
}
function mapView() {
  return (
    '<svg class="map" viewBox="0 0 290 188" aria-label="Route from station to Gate ' +
    g.gate +
    '"><rect width="290" height="188" fill="#193b46"/><path stroke="#315361" stroke-width="11" d="M0 75H290M146 0v188M55 0v188M0 140h290M226 0v188M0 24h290M0 170h290"/><path d="M32 132H96V75H206V35H257" stroke="#ffcd4a" stroke-width="5"/><g fill="#fff" stroke="none"><circle cx="32" cy="132" r="6"/><circle cx="257" cy="35" r="6"/><g font-size="15" font-family="Barlow" font-weight="700"><text x="15" y="158">Station</text><text x="117" y="101">Market Rd</text><text x="195" y="23">Gate ' +
    g.gate +
    "</text></g></g></svg>"
  );
}
function openApp(id) {
  if (id && !g) return;
  resetKeys();
  target = null;
  screenApp = id;
  $("phoneLayer").hidden = !id;
  if (!id) return;
  if (g.location === 1) {
    screenApp = "";
    $("phoneLayer").hidden = true;
    msg("Keep your eyes on traffic. Cross first.");
    return;
  }
  const s = $("screen");
  s.className = id === "home" ? "wall" : "";
  let html =
    "<h3>" +
    (apps[id]?.[0] || { mum: "Mum", kabir: "Kabir", route: "Saved route", card: "Saved ID" }[id] || "") +
    "</h3>";
  switch (id) {
    case "home":
      html =
        '<div class="phoneHero"><b id="phclock">' +
        g.time +
        "</b><small>" +
        (g.saver ? "Battery saver on" : "Ayush’s phone") +
        "</small></div>" +
        '<div class="appgrid">' +
        Object.entries(apps)
          .map(
            ([key, [label, color]]) =>
              '<button style="--color:' +
              color +
              '" class="appIcon ' +
              (key === "chats" && g.phase < 2 ? "unread" : "") +
              '" data-do="app:' +
              key +
              '">' +
              icon(key) +
              label +
              "</button>",
          )
          .join("") +
        "</div>" +
        (g.phase < 2 ? messageTile(g.phase ? "kabir" : "mum") : "") +
        pbtn("saver", "Battery saver", g.saver ? "ON" : "OFF", true) +
        pbtn("light", "Flashlight", g.light ? "ON" : "OFF", true);
      break;
    case "chats":
      html +=
        opt("app:mum", "chats", "Mum", g.mum ? "You replied" : "Did you reach safely?") +
        opt("app:kabir", "pin", "Kabir", "Hostel location shared");
      break;
    case "call":
      html +=
        "<p>Recent contacts</p>" +
        opt("call", "call", "Mum", g.mum ? "Already checked in" : "Call · 0.46% and 3 min");
      break;
    case "mum":
      html +=
        '<div class="bubble">Beta, did you reach safely? Message me when you get there.</div>' +
        (g.mum
          ? '<div class="bubble reply">Reached safely, Ma!</div>' +
            pbtn("app:kabir", "Read Kabir’s message", "→")
          : pbtn("text", "Text “Reached safely!”", "0.04%") +
            pbtn("call", "Call Mum", "0.46% · 3 min", true));
      break;
    case "kabir":
      html +=
        '<div class="bubble">Bhai, they shut the gate at midnight. You’ll need your student ID from Wallet.</div>' +
        (g.pin
          ? '<div class="bubble">Hostel · Gate ' +
            g.gate +
            "<br>Across Market Road.</div>" +
            pbtn("app:maps", "View route", "Maps") +
            pbtn("lock", "Lock & go", "Tab", true)
          : pbtn("pin", "Open hostel pin", "0.05%"));
      break;
    case "maps":
    case "route":
      html += g.pin
        ? mapView() +
          "<h4>Hostel · Gate " +
          g.gate +
          "</h4><p>All routes stop at Market Road. Cross on foot to reach campus.</p>" +
          (id === "maps"
            ? (!g.saved
                ? pbtn("saveMap", "Save offline", "0.03%")
                : line("Available in Photos", "Saved")) +
              pbtn("gps", "Live GPS", g.gps ? "Turn off" : "0.025% / sec", true)
            : "") +
          pbtn("lock", "Lock & go", "Tab", true)
        : pbtn("app:kabir", "Get Kabir’s location", "Messages");
      break;
    case "wallet":
    case "card":
      html +=
        profileID() +
        (g.idSaved
          ? "<p>Offline ID ready. It’s also in Photos.</p>"
          : pbtn("saveID", "Save ID offline", "0.03%")) +
        (g.location === 2 && ["2", "4"].includes(g.closest?.id)
          ? pbtn("present", "Show ID to guard", g.idSaved ? "0.03%" : "0.29%")
          : '<p class="note">Show this at the correct hostel gate. A live ID uses 0.29%.</p>') +
        pbtn("lock", "Lock phone", "Tab", true);
      break;
    case "photos":
      html +=
        (g.saved
          ? opt("app:route", "maps", "Saved route", "Hostel · Gate " + g.gate)
          : opt("app:maps", "maps", "No route saved", "Open Maps")) +
        (g.idSaved
          ? opt("app:card", "id", "Student ID", "Saved offline")
          : opt("app:wallet", "wallet", "No saved ID", "Open Wallet"));
      break;
    case "settings":
      html +=
        pbtn("saver", "Battery saver", g.saver ? "ON" : "OFF", true) +
        pbtn("backup", "Photo backup", g.backup ? (g.saver ? "PAUSED" : "ON") : "OFF", true) +
        pbtn("dim", "Low brightness", g.dim ? "ON" : "OFF", true) +
        pbtn("light", "Flashlight", g.light ? "ON" : "OFF", true) +
        (g.gps ? pbtn("gps", "Live GPS", "ON", true) : "") +
        '<p class="note">Battery saver slows screen and background drain. Low brightness halves screen cost. Lock the phone when you’re done.</p>' +
        line("Screen drain", (g.dim ? 0.016 : 0.032) * (g.saver ? 0.62 : 1) > 0.02 ? "High" : "Low");
      break;
  }
  s.innerHTML = html;
  s.scrollTop = 0;
  $("screen").style.filter = g.dim ? "brightness(.80)" : "";
  hud();
}
let target = null;
function visit(p) {
  if (!p || !avail()) return;
  target = null;
  g.motion = false;
  if (["chai", "kiosk"].includes(p.id)) {
    const isChai = p.id === "chai";
    showPanel(
      p.id,
      isChai ? "Station · Chai stall" : "Campus · Phone repairs",
      isChai ? "Chai break?" : "Quick charge",
      "<p>" +
        (isChai
          ? "“One tea, one socket. I can also tell you which way to go.”"
          : "“You can plug in here, but the guard locks up at midnight.”") +
        "</p>" +
        (!g[p.id]
          ? opt("charge:" + p.id, "zap", "Charge +0.75%", "₹15 cash · 7 min")
          : '<p class="note">You’ve used this socket already.</p>') +
        (g.pin && !g.talked
          ? opt("directions", "pin", "Ask for directions", "Remember the gate without GPS · 1 min")
          : "") +
        opt("dismiss", "arrow", "Keep moving"),
    );
    return;
  }
  if (g.phase < 2) {
    openApp(g.mum ? "kabir" : "mum");
    return;
  }
  if (g.location === 2) {
    showPanel(
      "security",
      "Hostel security",
      "Gate " + p.id,
      "<p>“Good evening. Student ID, please.”</p>" +
        opt(
          "app:wallet",
          "wallet",
          "Open Wallet",
          g.idSaved ? "Your offline ID is ready." : "Show your student ID or save it offline.",
        ) +
        (g.idSaved ? opt("present", "id", "Show saved ID", "0.03%") : "") +
        opt("dismiss", "back", "Check the other gate"),
    );
    return;
  }
  const id = p.id,
    route = journeys[id],
    cost = g.fare(id);
  if (id === "bus" && g.minutes > g.busLimit) {
    showPanel(
      "missed",
      "Last service",
      "Bus departed",
      "<p>The next bus is tomorrow morning. Try the auto stand or walk from the right edge of the station.</p>" +
        buttons(button("dismiss", "Got it")),
    );
    return;
  }
  const travelCost = g.travelCost(id);
  showPanel(
    "fare",
    "Route to campus",
    id === "auto" ? "Auto stand" : id === "bus" ? "Last bus" : "Walk to campus",
    "<p>" +
      (id === "auto"
        ? "The driver offers a drop near the far side of the market."
        : id === "bus"
          ? "Board the last city bus. The stop is halfway across Market Road."
          : "Save your money and take the long way past the market.") +
      "</p>" +
      line("Travel time", route.min + " min") +
      line("Battery on the way", fmt(travelCost)) +
      line("Traffic to cross", route.lanes + " lanes") +
      (g.syncing
        ? opt(
            "stopBackup",
            "photos",
            "Pause photo backup",
            "Save " + fmt(route.min * 0.074) + " on this journey",
          )
        : "") +
      (id === "auto" && !g.tried
        ? opt("deal", "chats", "Ask for a shared ride", "Takes 2 min · lower fare")
        : "") +
      (cost
        ? opt("cash:" + id, "ride", "Pay ₹" + cost + " cash", "You have ₹" + g.cash) +
          opt(
            "pay:" + id,
            "phone",
            "Pay ₹" + cost + " from Wallet",
            "Digital balance · Extra 0.22% battery",
          )
        : opt("cash:walk", "arrow", "Set off on foot", "Free")) +
      (g.minutes + route.min >= 75
        ? '<p class="note danger">This route gets you there after midnight!</p>'
        : "") +
      (travelCost >= g.power ? '<p class="note danger">Charge first or lower power use.</p>' : ""),
  );
}
function trip(id, digital) {
  if (!digital && g.cash < g.fare(id)) {
    msg("Not enough cash. Try a shared auto or pay digitally.");
    return;
  }
  const ok = g.travel(id, digital);
  dismiss();
  if (!g.live) {
    ending();
    return;
  }
  if (!ok) {
    msg("This ride is no longer available.");
    return;
  }
  showPanel(
    "cross",
    "Market Road · " + journeys[id].label,
    "Mind the traffic",
    "<p>Your route leaves <b>" +
      journeys[id].lanes +
      " lanes</b> to cross on foot. Tap <b>Cross lane</b> when there’s a gap, or hold <b>W</b> to walk. Steer with A and D. A close call sends you back to the curb and costs 4 minutes.</p>" +
      line("Time now", g.time) +
      line("Battery", fmt(g.power)) +
      '<p class="note">The phone stays locked here. Traffic adapts to when and where you crossed on previous attempts.</p>' +
      buttons(button("dismiss", "Cross the road " + icon("arrow"))),
    false,
  );
}
function action(str) {
  const [a, b] = str.split(":");
  playTone(426, 0.07, 0.022, 260);
  switch (a) {
    case "start":
      if (ready) start(false);
      break;
    case "level":
      selected = +b;
      choices();
      break;
    case "help":
      help();
      break;
    case "stats":
      stats();
      break;
    case "daily":
      if (ready) daily();
      break;
    case "doDaily":
      start(true);
      break;
    case "dismiss":
      dismiss();
      break;
    case "pause":
      pause();
      break;
    case "menu":
      menu();
      break;
    case "restart":
      start(g.daily, true);
      break;
    case "report":
      report();
      break;
    case "sound":
      sound();
      break;
    case "fullscreen":
      (document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen()
      ).catch(() => msg("Fullscreen unavailable in this browser."));
      break;
    case "goto": {
      if (!avail()) return;
      const p = pads[g.location].find((p) => p.id === b);
      if (p === g.closest) visit(p);
      else target = p;
      break;
    }
    case "interact":
      if (avail()) visit(g.closest);
      break;
    case "phone":
      openApp(screenApp ? "" : "home");
      break;
    case "app":
      dismiss();
      openApp(b);
      break;
    case "phome":
      openApp("home");
      break;
    case "pback":
      openApp(
        { mum: "chats", kabir: "chats", card: "photos", route: "photos", home: "" }[screenApp] || "home",
      );
      break;
    case "lock":
      openApp("");
      break;
    case "lane":
      if (avail()) g.stepLane();
      break;
    case "backup":
      g.backup = !g.backup;
      if (screenApp) openApp(screenApp);
      msg(g.backup ? "Photo backup enabled" : "Photo backup paused");
      break;
    case "saver":
    case "gps":
    case "dim":
    case "light":
      g[a] = !g[a];
      if (screenApp) openApp(screenApp);
      msg(
        { saver: "Battery saver", gps: "Live GPS", dim: "Low brightness", light: "Flashlight" }[a] +
          (g[a] ? " on" : " off"),
        1.45,
      );
      break;
    case "text":
    case "call":
      if (g.mum) {
        msg("Mum knows you’re safe.");
        break;
      }
      g.contact(a);
      success();
      openApp("mum");
      msg("Mum knows you’re safe.");
      break;
    case "pin":
      g.getPin();
      openApp("kabir");
      success();
      break;
    case "saveMap":
    case "saveID":
      g.save(a === "saveID" ? "idSaved" : "saved");
      openApp(screenApp);
      success();
      msg("Saved to Photos.");
      break;
    case "stopBackup":
      g.backup = false;
      dismiss();
      visit(g.closest);
      break;
    case "deal":
      g.advance(2);
      g.deal = true;
      g.tried = true;
      dismiss();
      visit(g.closest);
      msg("Shared fare · ₹" + g.discount);
      break;
    case "cash":
    case "pay":
      trip(b, a === "pay");
      break;
    case "charge":
      if (!g.charge(b)) {
        msg(g.cash < 15 ? "You need ₹15 in cash." : "No time to charge.");
        break;
      }
      dismiss();
      msg("Charged +0.75% · 7 minutes passed");
      success();
      break;
    case "directions":
      g.advance(1);
      g.talked = true;
      dismiss();
      msg("“Go to Gate " + g.gate + ". I’ll mark it for you.”", 4);
      break;
    case "present":
      dismiss();
      openApp("");
      g.present(g.closest.id);
      break;
  }
  if (g && !g.live && panel !== "end" && panel !== "report") ending();
}
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-do]");
  if (el && !el.disabled) {
    el.blur();
    action(el.dataset.do);
  }
});
document.addEventListener(
  "fullscreenchange",
  () => ($("expand").innerHTML = icon(document.fullscreenElement ? "shrink" : "expand")),
);
const keyMap = {
  KeyW: "up",
  KeyS: "down",
  KeyD: "right",
  KeyA: "left",
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowRight: "right",
  ArrowLeft: "left",
  ShiftLeft: "sprint",
  ShiftRight: "sprint",
};
addEventListener("keydown", (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey) return;
  const code = e.code,
    move = keyMap[code];
  if (code === "Escape" && !e.repeat) {
    if (panel) {
      if (panel === "end" || panel === "report") menu();
      else dismiss();
    } else if (screenApp) openApp("");
    else pause();
    return;
  }
  if (code === "KeyM" && !e.repeat) {
    sound();
    return;
  }
  if (panel) {
    if (code === "Enter" && !e.repeat && !e.target.closest("button")) {
      e.preventDefault();
      q("#panel .gold")?.click();
    }
    return;
  }
  if (!g) {
    if (code === "Enter" && ready && !e.target.closest("button")) start(false);
    return;
  }
  if (code === "Tab") {
    e.preventDefault();
    if (!e.repeat) action("phone");
    return;
  }
  if (code === "KeyP" && !e.repeat) {
    pause();
    return;
  }
  if (!avail() || portrait()) return;
  if (move) {
    e.preventDefault();
    motions.add(move);
    if (!e.repeat) taps.add(move);
    target = null;
    return;
  }
  if (!e.repeat) {
    if (code === "Space" && g.location === 1) {
      e.preventDefault();
      g.stepLane();
    }
    if (code === "KeyF" && g.location !== 1) action("light");
    if (code === "KeyE") action("interact");
  }
});
addEventListener("keyup", (e) => motions.delete(keyMap[e.code]));
$("pad").addEventListener("pointerdown", (e) => {
  const btn = e.target.closest("[data-move]");
  if (!btn || !avail()) return;
  e.preventDefault();
  btn.setPointerCapture(e.pointerId);
  btn.classList.add("held");
  target = null;
  pointers.set(e.pointerId, btn.dataset.move);
  taps.add(btn.dataset.move);
});
$("pad").addEventListener("lostpointercapture", (e) => {
  pointers.delete(e.pointerId);
  e.target.classList.remove("held");
});
addEventListener("blur", () => {
  resetKeys();
  pause();
  if (audio) audio.suspend();
});
addEventListener("focus", () => {
  if (audio && !muted) audio.resume();
});
function update(dt) {
  if (!g || !g.live || panel || portrait()) return;
  let dx = Number(held("right")) - Number(held("left")),
    dy = Number(held("down")) - Number(held("up"));
  if (target && !screenApp) {
    if (!pads[g.location].includes(target)) target = null;
    else if (Math.abs(g.x - target.x) < 19) {
      visit(target);
      return;
    } else dx = Math.sign(target.x - g.x);
  }
  const prevPlace = g.location,
    oldGait = Math.floor(g.stride / 104),
    oldPower = g.power;
  g.tick(dt, screenApp, dx, dy, held("sprint") || !!target);
  if (!g.live) {
    ending();
    return;
  }
  if (g.toast) {
    msg(g.toast);
    g.toast = "";
    if (g.stop > 0) {
      resetKeys();
      if (prevPlace === g.location) playTone(133, 0.44, 0.08, 61, 0, "triangle");
      else success();
    }
  }
  if (g.motion && oldGait !== Math.floor(g.stride / 104)) playTone(103, 0.1, 0.04, 38);
  if (oldPower >= 1 && g.power < 1 && g.level > 1) {
    msg("Under 1% · Switch on battery saver");
    playTone(770, 0.2);
  }
}
function loop(stamp) {
  const elapsed = Math.min(0.12, Math.max(0, (stamp - lastFrame) / 1000));
  lastFrame = stamp;
  nowT += elapsed;
  if (notice && nowT >= notice) {
    notice = 0;
    $("snack").hidden = true;
  }
  let remaining = elapsed;
  while (remaining > 0) {
    const dt = Math.min(remaining, 1 / 60);
    update(dt);
    remaining -= dt;
  }
  taps.clear();
  if (g?.live && !panel) hud();
  if (!g || !panel || panel === "cross" || panel === "end") draw();
  if (!muted && nowT > melody && !panel) {
    melody = nowT + 3.1;
    const f = [110, 164.81, 138.59, 123.47][Math.floor(nowT / 3.1) % 4];
    playTone(f, 4.7, 0.032, f);
    playTone(f * 2.005, 4, 0.012, f * 2.005, 0.14);
    playTone(f * 3, 2.1, 0.008, f * 3, 0.35);
  }
  requestAnimationFrame(loop);
}
const loadButtons = document.querySelectorAll("#intro .buttons button");
loadButtons.forEach((b) => (b.disabled = true));
Promise.all(
  ["night", "ayush", "station", "traffic", "campus", "crossing", "walk"].map((key) => {
    const im = (art[key] = new Image());
    im.src = window.inlineGameArt?.[key] || "art/" + key + ".png";
    return im.decode();
  }),
)
  .then(() => {
    ready = true;
    loadButtons.forEach((b) => (b.disabled = false));
    requestAnimationFrame(loop);
  })
  .catch(() => msg("Artwork missing. Keep the art folder with index.html.", 99999));
