const assert = require("node:assert/strict");
const { Run, journeys } = require("./engine");
function elapse(g, s, screen = false, dx = 0, dy = 0) {
  for (let i = 0; i < Math.round(60 * s); i++) g.tick(1 / 60, screen, dx, dy, false);
}
function toRoad(level, seed, ride) {
  const g = new Run(level, seed, level === 3);
  elapse(g, 3);
  elapse(g, 2, true);
  g.saver = true;
  g.dim = true;
  g.contact("text");
  elapse(g, 5, true);
  g.getPin();
  elapse(g, 3, true);
  g.save("idSaved");
  g.save("saved");
  elapse(g, 3, true);
  elapse(g, 5);
  assert.equal(g.phase, 2);
  assert(g.travel(ride));
  assert.equal(g.phase, 3);
  return g;
}
// Use only visible gaps. Each click commits the player for one lane.
function cross(g) {
  for (let i = 0; i < 3600 && g.live && g.location === 1; i++) {
    if (!g.stop && !g.dash) {
      const index = g.director.lanes.findIndex((l) => g.y > l.y - 42);
      if (
        index < 0 ||
        g.director
          .vehicles()
          .filter((v) => v.i === index)
          .every((v) => {
            const x = v.x + (v.sign * v.speed * (g.y - v.y)) / 294.1;
            return Math.abs(x - g.x) > v.w * 0.5 + 76;
          })
      )
        g.stepLane();
    }
    g.tick(1 / 60, false, 0, 0, false);
  }
  assert.equal(g.location, 2);
  assert.equal(g.phase, 4);
}
function atGate(g, id) {
  const goal = id === 2 ? 674 : 1378;
  elapse(g, 0.45);
  elapse(g, Math.abs(goal - g.x) / 224, false, Math.sign(goal - g.x));
  assert.equal(g.closest.id, String(id));
}
let n = 0,
  low = 10,
  hi = 0;
for (let d of [1, 3, 5, 10])
  for (let r of Object.keys(journeys))
    for (let seed = 1; seed <= 40; seed++) {
      const g = toRoad(d, seed, r);
      cross(g);
      atGate(g, g.gate);
      g.present(g.gate);
      assert.equal(g.end, "home");
      assert.equal(g.boost, 0);
      const drain = Object.values(g.usage).reduce((a, b) => a + b, 0);
      assert(Math.abs(g.power + drain - d) < 1e-7);
      n++;
      low = Math.min(low, g.power);
      hi = Math.max(hi, g.hit);
    }
console.log(
  n,
  "winning runs across all routes and difficulty settings. Minimum remaining",
  low,
  "max near misses",
  hi,
);
const flat = new Run(1, 8);
elapse(flat, 33, true);
assert.equal(flat.end, "battery");
const late = new Run(5, 8);
elapse(late, 204);
assert.equal(late.end, "time");
const kiosks = new Run(5, 11);
assert(kiosks.charge("chai"));
assert(!kiosks.charge("chai"));
assert.equal(kiosks.cash, 85);
const wrong = toRoad(5, 1, "walk");
cross(wrong);
atGate(wrong, 6 - wrong.gate);
wrong.present(6 - wrong.gate);
assert(wrong.wrong && wrong.live);
atGate(wrong, wrong.gate);
wrong.present(wrong.gate);
assert.equal(wrong.end, "home");
const fail = new Run(1, 3);
fail.contact("call");
fail.getPin();
assert.equal(fail.travel("auto"), false);
assert.equal(fail.end, "battery");
const missed = new Run(10, 4);
missed.contact("text");
missed.getPin();
missed.advance(43);
assert(!missed.travel("bus"));
const daily = toRoad(3, 20261222, "auto"),
  repeat = toRoad(3, 20261222, "auto");
assert.deepEqual(daily.director.lanes, repeat.director.lanes);
const collision = toRoad(5, 11, "walk");
collision.director.lanes[0].offset = collision.x;
collision.y = 788;
elapse(collision, 0.1);
assert.equal(collision.hit, 1);
assert.equal(collision.y, 888);
assert(collision.director.memory[0]);
console.log("Battery, time, charging, ID, missed bus, daily seed and adaptive collision tests passed");
