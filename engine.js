"use strict";
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
function rng(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const journeys = {
  auto: { price: 90, min: 13, label: "Auto", lanes: 2 },
  bus: { price: 25, min: 23, label: "Bus", lanes: 3 },
  walk: { price: 0, min: 34, label: "On foot", lanes: 4 },
};
const pads = [
  [
    { x: 574, y: 432, name: "Auto", id: "auto", icon: "ride" },
    { x: 1024, y: 330, name: "Chai & charge", id: "chai", icon: "zap" },
    { x: 1395, y: 334, name: "Bus stop", id: "bus", icon: "bus" },
    { x: 1560, y: 565, name: "Walk", id: "walk", icon: "arrow" },
  ],
  [],
  [
    { x: 170, y: 435, name: "Charge", id: "kiosk", icon: "zap" },
    { x: 674, y: 298, name: "Gate 2", id: "2", icon: "gate" },
    { x: 1378, y: 317, name: "Gate 4", id: "4", icon: "gate" },
  ],
];
// Learn a lane's likely crossing time from previous attempts. A lane agent
// predicts where Ayush will arrive and schedules one visible approaching vehicle.
// It never changes the speed of a vehicle that is already on the road.
class TrafficDirector {
  constructor(memory, rand) {
    this.rand = rand;
    this.memory = memory.map((m) => (m ? { ...m } : null));
    this.offset = [];
    this.lanes = [];
    this.clock = 0;
    this.plan = 0;
  }
  reset(n) {
    this.n = n;
    this.lanes = [];
    this.clock = 0;
    this.plan++;
    for (let i = 0; i < n; i++) {
      let m = this.memory[i],
        sign = i % 2 ? 1 : -1,
        speed = 180 + this.rand() * 98,
        space = 880 + this.rand() * 280;
      let type = Math.floor(this.rand() * 3),
        w = [169, 244, 359][type];
      // A 2.4 s gap or better even at peak speed.
      space = Math.max(w + speed * 2.4, space);
      const predicted = m ? m.x - sign * speed * m.time : this.rand() * space;
      const offset = predicted + (this.rand() - 0.5) * (m ? 180 : 400);
      this.lanes.push({ y: 784 - i * 136, sign, speed, space, type, w, offset, observed: false });
    }
  }
  record(i, x) {
    const l = this.lanes[i];
    if (l.observed) return;
    l.observed = true;
    const old = this.memory[i],
      time = Math.min(9, this.clock);
    this.memory[i] = old
      ? { x: old.x * 0.36 + x * 0.64, time: old.time * 0.36 + time * 0.64 }
      : { x, time };
  }
  vehicles() {
    const result = [];
    for (let i = 0; i < this.lanes.length; i++) {
      const l = this.lanes[i];
      let start = (l.offset + l.sign * l.speed * this.clock) % l.space;
      if (start > 0) start -= l.space;
      for (let x = start; x < 1890; x += l.space) if (x > -240) result.push({ x, i, ...l });
    }
    return result;
  }
}
class Run {
  constructor(level, seed, daily = false, history = []) {
    this.level = level;
    this.seed = seed;
    this.daily = daily;
    this.rand = rng(Math.imul(seed ^ (seed >>> 16), 0x45d9f3b));
    this.director = new TrafficDirector(daily ? [] : history, this.rand);
    this.power = level;
    this.cash = 100;
    this.minutes = 0;
    this.sec = 0;
    this.location = 0;
    this.gate = this.rand() < 0.5 ? 2 : 4;
    this.busLimit = 32 + Math.floor(this.rand() * 10);
    this.discount = 65 + Math.floor(this.rand() * 3) * 5;
    this.usage = {};
    this.boost = 0;
    this.spent = 0;
    this.hit = 0;
    this.tried = false;
    this.mum = false;
    this.pin = false;
    this.saved = false;
    this.idSaved = false;
    this.saver = false;
    this.dim = false;
    this.gps = false;
    this.light = false;
    this.backup = true;
    this.dash = 0;
    this.ride = "";
    this.end = "";
    this.x = 239;
    this.y = 757;
    this.face = 1;
    this.stride = 0;
    this.motion = false;
    this.vertical = 0;
    this.stop = 0;
    this.wrong = false;
    this.goalGate = false;
    this.toast = "";
    this.talked = false;
  }
  get syncing() {
    return this.backup && !this.saver && this.pin;
  }
  travelCost(id) {
    return (
      journeys[id].min *
      ((this.saver ? 0.003 : 0.008) +
        (this.gps ? 0.022 : 0) +
        (this.light ? 0.018 : 0) +
        (this.syncing ? 0.074 : 0))
    );
  }
  stepLane() {
    if (this.location !== 1 || this.stop || this.dash) return;
    const next = this.director.lanes.find((l) => this.y > l.y - 42);
    this.dash = next && next !== this.director.lanes.at(-1) ? next.y - 68 : 300;
  }
  get phase() {
    return !this.mum ? 0 : !this.pin ? 1 : !this.ride ? 2 : this.location === 1 ? 3 : 4;
  }
  get place() {
    return ["Hyderabad Station", "Market Road", "Hostel Road"][this.location];
  }
  get task() {
    return [
      "Tell Mum you arrived",
      "Find Kabir’s hostel pin",
      "Choose a route to campus",
      "Cross Market Road",
      "Show your student ID",
    ][this.phase];
  }
  get time() {
    const t = Math.min(1440, 1365 + Math.floor(this.minutes));
    return (
      String(Math.floor(t / 60) % 12 || 12) +
      ":" +
      String(t % 60).padStart(2, "0") +
      (t === 1440 ? " AM" : " PM")
    );
  }
  get closest() {
    return pads[this.location].find((p) => Math.abs(this.x - p.x) < (p.id === "bus" ? 79 : 84));
  }
  get live() {
    return !this.end;
  }
  bill(label, amount) {
    if (!this.live || !amount) return;
    const cost = Math.min(amount, this.power);
    this.power -= cost;
    this.usage[label] = (this.usage[label] || 0) + cost;
    if (this.power < 0.000001) {
      this.power = 0;
      this.end = "battery";
    }
  }
  advance(minutes) {
    if (!this.live) return;
    this.minutes += minutes;
    if (this.minutes >= 75) this.end = "time";
  }
  tick(dt, screen, dx, dy, sprint) {
    if (!this.live) return;
    this.sec += dt;
    this.stop = Math.max(0, this.stop - dt);
    // Game costs are compressed, not a model of a particular phone.
    this.advance(dt * 0.37);
    this.bill("Background", dt * (this.saver ? 0.0018 : 0.006));
    if (this.syncing) this.bill("Photo backup", dt * 0.019);
    if (screen) this.bill("Screen", dt * 0.032 * (this.dim ? 0.52 : 1) * (this.saver ? 0.62 : 1));
    if (this.light) this.bill("Flashlight", dt * 0.032);
    if (this.gps) this.bill("Live GPS", dt * 0.025);
    if (!this.live) return;
    if (this.location === 1) this.director.clock += dt;
    if (screen || this.stop > 0) {
      dx = 0;
      dy = 0;
    }
    if (dx || dy) this.dash = 0;
    if (this.dash) {
      dy = -1;
      sprint = true;
    }
    const len = Math.hypot(dx, dy) || 1;
    let speed = ((sprint ? 346 : 224) * dt) / len;
    if (this.location === 1) speed *= 0.85;
    const ox = this.x,
      oy = this.y;
    this.x = clamp(
      this.x + dx * speed,
      this.location === 1 ? 490 : 65,
      this.location === 1 ? 1182 : 1607,
    );
    this.y =
      this.location === 1 ? clamp(this.y + dy * speed, 272, 895) : clamp(this.y + dy * speed, 681, 820);
    if (this.dash && this.y <= this.dash) {
      this.y = this.dash;
      this.dash = 0;
    }
    if (dx) this.face = Math.sign(dx);
    this.vertical = dx ? 0 : Math.sign(dy);
    const dist = Math.hypot(this.x - ox, this.y - oy);
    this.motion = dist > 0.001;
    this.stride += dist;
    if (this.location !== 1 || this.stop > 0) return;
    this.director.lanes.forEach((l, i) => {
      if (this.y < l.y + 42) this.director.record(i, this.x);
    });
    for (const v of this.director.vehicles()) {
      if (Math.abs(v.y - this.y) < 39 && Math.abs(v.x - this.x) < v.w * 0.47 + 10) {
        this.dash = 0;
        this.hit++;
        this.advance(4);
        this.stop = 0.7;
        this.y = 888;
        this.motion = false;
        this.director.reset(journeys[this.ride].lanes);
        this.toast = "Close call! Back to the curb. +4 min";
        return;
      }
    }
    if (this.y <= 314) {
      this.dash = 0;
      this.location = 2;
      this.x = 112;
      this.y = 755;
      this.vertical = 0;
      this.face = 1;
      this.stop = 0.32;
      this.motion = false;
      this.toast = "Hostel Road · Find your gate and show ID";
    }
  }
  contact(method) {
    if (this.mum || !this.live) return;
    this.bill(method === "call" ? "Voice call" : "Messages", method === "call" ? 0.46 : 0.04);
    this.advance(method === "call" ? 3 : 0.3);
    if (this.live) this.mum = true;
  }
  getPin() {
    if (!this.pin) {
      this.bill("Messages", 0.05);
      if (this.live) this.pin = true;
    }
  }
  save(kind) {
    if (!this[kind]) {
      this.bill("Saved copies", 0.03);
      if (this.live) this[kind] = true;
    }
  }
  charge(id) {
    if (this[id] || this.cash < 15 || this.minutes + 7 >= 75 || !this.live) return false;
    this[id] = true;
    this.advance(7);
    this.cash -= 15;
    this.boost += 0.75;
    this.power += 0.75;
    return true;
  }
  fare(id) {
    return id === "auto" && this.deal ? this.discount : journeys[id].price;
  }
  travel(id, digital = false) {
    if (this.phase !== 2 || !this.live || !journeys[id]) return false;
    const r = journeys[id],
      price = this.fare(id);
    if ((id === "bus" && this.minutes > this.busLimit) || (!digital && this.cash < price)) return false;
    if (digital) this.bill("Mobile payment", 0.22);
    else this.cash -= price;
    this.advance(r.min);
    if (this.syncing) this.bill("Photo backup", r.min * 0.074);
    this.bill("Journey", r.min * (this.saver ? 0.003 : 0.008));
    if (this.gps) this.bill("Live GPS", r.min * 0.022);
    if (this.light) this.bill("Flashlight", r.min * 0.018);
    if (!this.live) return false;
    this.ride = id;
    this.spent = price;
    this.location = 1;
    this.x = 835;
    this.y = 889;
    this.vertical = -1;
    this.motion = false;
    this.director.reset(r.lanes);
    return true;
  }
  present(gate) {
    if (this.location !== 2 || !this.live || this.closest?.id !== String(gate)) return;
    if (+gate !== this.gate) {
      this.advance(5);
      this.wrong = true;
      this.toast = "Wrong gate · 5 minutes lost. Try Gate " + this.gate;
      return;
    }
    this.bill("Student ID", this.idSaved ? 0.03 : 0.29);
    if (this.live) this.end = "home";
  }
  get score() {
    return Math.max(
      0,
      Math.floor(
        500 +
          (250 * Math.max(0, this.power - this.boost)) / this.level +
          this.cash +
          4 * (75 - this.minutes) -
          175 * this.boost -
          25 * this.hit -
          10 * this.level -
          this.spent * 0.25,
      ),
    );
  }
}
if (typeof module !== "undefined") module.exports = { Run, journeys, pads, TrafficDirector };
