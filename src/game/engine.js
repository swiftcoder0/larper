/**
 * Core 60fps Tightrope Physics & Distraction Director.
 * - ALWAYS becomes imbalanced (organic drift + gravity + active distraction pulls).
 * - Reaching 100% in 30.0s is IMPOSSIBLE without holding W to sprint.
 * - Holding W multiplies imbalance & gust impact so you constantly balance with A/D and/or Camera Hand!
 */

import { getLevelConfig } from './levels.js';

const REEL_STYLES = ['reel_pink', 'reel_violet', 'reel_sunset'];

export class GameEngine {
  constructor(audio, handTracker, { onEvent, onEnd, onCallChange, phoneTilt = null } = {}) {
    this.audio = audio;
    this.handTracker = handTracker;
    this.phoneTilt = phoneTilt;
    this.onEvent = onEvent || (() => {});
    this.onEnd = onEnd || (() => {});
    this.onCallChange = onCallChange || (() => {});

    this.state = 'menu'; // 'menu' | 'playing' | 'ended'
    this.levelNum = 1;
    this.customPack = null;
    this.level = getLevelConfig(1);

    // Input flags (Buttons + Keyboard + Hand work simultaneously!)
    this.input = {
      left: false,
      right: false,
      sprint: false,
      breath: false
    };

    this._resetWorld();
  }

  _resetWorld() {
    this.level = getLevelConfig(this.levelNum, this.customPack);
    this.time = 0;
    this.timeLeft = this.level.timeLimit;
    this.distance = 0;
    this.scrollZ = 0;

    // Balance physics: -1 = fall LEFT (Reels/GF), +1 = fall RIGHT (Deadline/Burnout)
    this.balance = 0.08; // starts slightly off-center so you feel the pull immediately!
    this.vel = 0;
    this.poleFlex = 0;
    this.poleShake = 0;
    this.cameraRoll = 0;
    this.screenShake = 0;

    this.calm = 100;
    this.isBreathing = false;
    this.coffeeBoostTimer = 0;
    this.coffeeCrashTimer = 0;
    this.snoozeBacklashTimer = 0;

    // Fall / Win cinematic state
    this.outcome = null;
    this.killer = '';
    this.fallProgress = 0;
    this.endNotified = false;

    // Spawners
    this.nextReelAt = 1.1; // Immediate Reel excitement!
    this.nextCallAt = this.levelNum === 2 ? 3.8 : 999;
    this.nextAlarmAt = this.levelNum === 2 ? 2.8 : 6.8;
    this.nextCoffeeAt = this.levelNum === 2 ? 7.2 : 999;

    this.reelCounter = 0;
    this.rightCounter = 0;
    this.callCounter = 0;
    this.entityId = 1;

    // Floating sky entities
    this.entities = [];
    this.particles = [];
    this.floatingTexts = [];

    // Seed atmospheric initial background billboards matching the reference vibe
    this._seedAmbientCards();

    // Telemetry for AI coach
    this.stats = {
      sprintFrames: 0,
      totalFrames: 0,
      declined: 0,
      acceptedCalls: 0,
      breathsUsed: 0,
      coffeeUsed: 0,
      overcorrections: 0,
      usedCamera: false,
      prevBalanceSign: 1
    };
    this.wasBreathing = false;

    this.onCallChange([]);
  }

  _seedAmbientCards() {
    // 1 subtle initial reel on left and 1 meme feed on right; advance counters so next spawn never duplicates!
    this.entities.push({
      id: this.entityId++,
      kind: 'reel',
      side: -1,
      text: this.level.reels[0] || 'REEL DEKHEGA?',
      style: 'reel_pink',
      xNorm: -0.78,
      yNorm: -0.22,
      z: 0.44,
      pull: 0.14,
      age: 0,
      life: 5.5,
      active: true,
      dismissed: false,
      ambient: true
    });
    this.entities.push({
      id: this.entityId++,
      kind: 'meme',
      side: 1,
      text: this.level.rightLines[0] || 'CHAL NA YAAR!',
      style: 'meme_blue',
      xNorm: 0.78,
      yNorm: -0.18,
      z: 0.50,
      pull: 0.08,
      age: 0,
      life: 6.2,
      active: true,
      dismissed: false,
      ambient: true
    });
    this.reelCounter = 1;
    this.rightCounter = 1;
  }

  setCustomPack(pack) {
    this.customPack = pack;
    if (this.state !== 'playing') {
      this._resetWorld();
    }
  }

  startLevel(levelNum = this.levelNum) {
    this.levelNum = levelNum === 2 ? 2 : 1;
    this._resetWorld();
    this.state = 'playing';
    this.audio.unlock();
    // Kick off subtle starting impulse so player feels "it always becomes imbalanced!"
    this.vel = -0.22;
    this.audio.playReelPing(-0.8);
    this.audio.playVoice(this.levelNum === 2 ? 'aaoNa' : 'reel', '', this.levelNum === 2 ? -0.75 : -0.8, true);
    this.onEvent({ type: 'start', level: this.level });
  }

  goMenu() {
    this.state = 'menu';
    this._resetWorld();
    this.onCallChange([]);
  }

  declineTop(sideHint = 0) {
    if (this.state !== 'playing') return false;
    // Prioritize active ringing calls first, then newest active reel!
    let target = this.entities.find((e) => e.kind === 'call' && e.active && !e.dismissed);
    if (!target) {
      const reels = this.entities.filter((e) => e.kind === 'reel' && e.active && !e.dismissed);
      if (reels.length) target = reels[reels.length - 1];
    }
    if (!target) return false;

    return this.dismissEntity(target.id, 'decline');
  }

  dismissEntity(id, action = 'decline') {
    if (this.state !== 'playing') return false;
    const e = this.entities.find((item) => item.id === id && item.active && !item.dismissed);
    if (!e) return false;

    if (e.kind === 'coffee' && action === 'sip') {
      e.dismissed = true;
      e.active = false;
      this.coffeeBoostTimer = 3.0;
      this.coffeeCrashTimer = 0;
      this.stats.coffeeUsed++;
      this.vel *= 0.35;
      this.audio.playCoffee();
      this.audio.playVoice('coffee', 'Ek aur coffee le le!', 0.6);
      this._addText('COFFEE BOOST! (3s)', 0.55, 0.32, '#ffd35c');
      this._spawnBurst(0.75, 0.42, '#ffcf5c', 12);
      this._emitCalls();
      return true;
    }

    if (e.kind === 'call' && action === 'snooze') {
      // Temptation! Feels calm for 1.8s, then hits back harder!
      e.dismissed = true;
      e.active = false;
      this.stats.acceptedCalls++;
      this.calm = Math.min(100, this.calm + 24);
      this.snoozeBacklashTimer = 2.6;
      this.audio.playReelPing(-0.7);
      this._addText('5 MIN? BAD IDEA!', -0.48, 0.34, '#ff77aa');
      this._emitCalls();
      return true;
    }

    // Decline / swat distraction! Small opposite jolt + calm reward
    e.dismissed = true;
    e.active = false;
    this.stats.declined++;
    this.calm = Math.min(100, this.calm + 10);
    // Tiny realistic recoil toward opposite side when slapping it away
    this.vel += -e.side * 0.22;
    this.audio.playDecline();
    this._addText('DECLINED! +CALM', e.side * 0.48, 0.34, '#7ef29a');
    this._spawnBurst(e.side < 0 ? 0.22 : 0.78, 0.42, '#7ef29a', 14);
    this._emitCalls();
    return true;
  }

  _emitCalls() {
    const active = this.entities
      .filter((e) => !e.dismissed && e.active && (e.kind === 'call' || e.kind === 'coffee'))
      .map((e) => ({
        id: e.id,
        kind: e.kind,
        side: e.side,
        caller: e.caller || 'COFFEE MUG',
        line: e.text
      }));
    this.onCallChange(active);
  }

  _addText(text, xNorm, yNorm, color = '#fff') {
    this.floatingTexts.push({ text, xNorm, yNorm, color, age: 0, life: 1.35 });
  }

  _spawnBurst(xFrac, yFrac, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 160;
      this.particles.push({
        xFrac,
        yFrac,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 40,
        size: 3 + Math.random() * 5,
        color,
        age: 0,
        life: 0.5 + Math.random() * 0.45
      });
    }
  }

  _spawnReel() {
    // Keep at most 2 other reels so sky stays crisp and readable
    const existingReels = this.entities.filter((item) => item.kind === 'reel' && !item.dismissed);
    if (existingReels.length >= 2) existingReels[0].age = Math.max(existingReels[0].age, existingReels[0].life - 0.5);

    const text = this.level.reels[this.reelCounter % this.level.reels.length];
    const style = REEL_STYLES[this.reelCounter % REEL_STYLES.length];
    const slots = [
      { x: -0.82, y: -0.24 },
      { x: -0.56, y: -0.04 },
      { x: -0.76, y: 0.12 }
    ];
    const slot = slots[this.reelCounter % slots.length];
    this.reelCounter++;

    const e = {
      id: this.entityId++,
      kind: 'reel',
      side: -1,
      text,
      style,
      xNorm: slot.x,
      yNorm: slot.y,
      z: 0.18,
      pull: this.levelNum === 1 ? 0.34 : 0.38,
      age: 0,
      life: this.levelNum === 1 ? 5.4 : 4.8,
      active: true,
      dismissed: false
    };
    this.entities.push(e);

    // Immediate noticeable left nudge when a new reel pops in!
    const nudge = this.input.sprint ? 0.44 : 0.28;
    this.vel -= nudge;
    this.screenShake = Math.max(this.screenShake, 0.22);

    this.audio.playReelPing(-0.85);
    const vKey = this.audio.pickVoiceKeyForText(text, -1);
    this.audio.playVoice(vKey, text, -0.85);
  }

  _spawnCall() {
    const callData = this.level.calls[this.callCounter % this.level.calls.length];
    this.callCounter++;
    const side = this.callCounter % 3 === 0 ? 1 : -1; // Mostly left ("GF CALLING..."), occasionally right!

    const e = {
      id: this.entityId++,
      kind: 'call',
      side,
      caller: callData.caller,
      text: callData.line,
      style: 'call_card',
      xNorm: side * 0.62,
      yNorm: -0.02,
      z: 0.4,
      pull: 0.56,
      age: 0,
      life: 9.0,
      active: true,
      dismissed: false
    };
    this.entities.push(e);
    this.vel += side * 0.45;
    this.screenShake = Math.max(this.screenShake, 0.35);

    this.audio.playCallRing(side * 0.85);
    const vKey = this.audio.pickVoiceKeyForText(`${callData.caller} ${callData.line}`, side);
    this.audio.playVoice(vKey, `${callData.caller.replace('...', '')}! ${callData.line}`, side * 0.85, true);
    this._emitCalls();
  }

  _spawnAlarm() {
    const existingRight = this.entities.filter((item) => (item.kind === 'alarm' || item.kind === 'meme') && !item.dismissed);
    if (existingRight.length >= 2) existingRight[0].age = Math.max(existingRight[0].age, existingRight[0].life - 0.5);

    const text = this.level.rightLines[this.rightCounter % this.level.rightLines.length];
    const rSlots = [
      { x: 0.80, y: -0.22 },
      { x: 0.58, y: 0.04 },
      { x: 0.78, y: 0.14 }
    ];
    const slot = rSlots[this.rightCounter % rSlots.length];
    this.rightCounter++;

    const e = {
      id: this.entityId++,
      kind: 'alarm',
      side: 1,
      text,
      style: this.rightCounter % 2 === 0 ? 'meme_blue' : 'alarm_red',
      xNorm: slot.x,
      yNorm: slot.y,
      z: 0.28,
      pull: this.levelNum === 2 ? 0.32 : 0.22,
      age: 0,
      life: 4.4,
      active: true,
      dismissed: false
    };
    this.entities.push(e);

    // Sharp sudden right slam (Deadline panic!)
    const slam = (this.levelNum === 2 ? 0.68 : 0.44) * (this.input.sprint ? 1.25 : 0.92);
    this.vel += slam;
    this.screenShake = Math.max(this.screenShake, 0.4);

    this.audio.playAlarm(0.85);
    const vKey = this.audio.pickVoiceKeyForText(text, 1);
    this.audio.playVoice(vKey, text, 0.85);
  }

  _spawnCoffee() {
    const e = {
      id: this.entityId++,
      kind: 'coffee',
      side: 1,
      caller: 'OVERFLOW COFFEE',
      text: 'BOOST 3s → CRASH!',
      style: 'coffee_mug',
      xNorm: 0.66,
      yNorm: 0.12,
      z: 0.35,
      pull: 0.08,
      age: 0,
      life: 6.2,
      active: true,
      dismissed: false
    };
    this.entities.push(e);
    this.audio.playCoffee();
    this._emitCalls();
  }

  _finish(outcome, killer = '') {
    this.state = 'ended';
    this.outcome = outcome;
    this.killer = killer;
    this.fallProgress = 0;
    this.onCallChange([]);

    if (outcome === 'win') {
      this.audio.playWin();
      this.audio.playVoice('win', 'Shabash! Level cleared!', 0, true);
      this._spawnBurst(0.5, 0.42, '#ffcf5c', 36);
      this._spawnBurst(0.32, 0.5, '#ff4fa3', 24);
      this._spawnBurst(0.68, 0.5, '#6ef09c', 24);
    } else if (outcome === 'timeout') {
      this.audio.playFall(0);
      this.audio.playVoice('timeout', 'Time up! Jaldi bhaag!', 0, true);
    } else {
      const side = outcome === 'fall_left' ? -1 : 1;
      this.audio.playFall(side);
      this.audio.playVoice(
        side < 0 ? 'fallLeft' : 'fallRight',
        side < 0 ? 'Reel ne kheench liya!' : 'Deadline ne gira diya!',
        side * 0.7,
        true
      );
    }

    const sprintPct = this.stats.totalFrames > 0
      ? Math.round((this.stats.sprintFrames / this.stats.totalFrames) * 100)
      : 0;

    const telemetry = {
      level: this.level.id,
      outcome,
      killer,
      distance: Math.min(100, Math.round(this.distance)),
      elapsed: Math.min(this.level.timeLimit, this.time),
      sprintPct,
      declined: this.stats.declined,
      acceptedCalls: this.stats.acceptedCalls,
      breathsUsed: this.stats.breathsUsed,
      coffeeUsed: this.stats.coffeeUsed,
      overcorrections: this.stats.overcorrections,
      usedCamera: this.stats.usedCamera
    };

    // Delay result modal slightly so fall / victory animation lands!
    setTimeout(() => {
      if (this.state === 'ended' && !this.endNotified) {
        this.endNotified = true;
        this.onEnd(telemetry);
      }
    }, outcome === 'win' ? 950 : 800);
    this.endNotified = false;
  }

  update(dtRaw) {
    const dt = Math.min(0.05, Math.max(0.001, dtRaw));

    // Update particles & floating texts in all states
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) this.particles.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const f = this.floatingTexts[i];
      f.age += dt;
      if (f.age >= f.life) this.floatingTexts.splice(i, 1);
    }

    this.screenShake = Math.max(0, this.screenShake - dt * 1.4);

    if (this.state === 'menu') {
      // Gentle living sway on start screen
      this.time += dt;
      this.scrollZ += dt * 1.1;
      this.balance = Math.sin(this.time * 1.1) * 0.14;
      this.poleFlex = Math.sin(this.time * 2.2) * 0.2;
      this.cameraRoll = this.balance * 0.03;
      return;
    }

    if (this.state === 'ended') {
      this.time += dt;
      this.fallProgress = Math.min(1, this.fallProgress + dt * 1.6);
      if (this.outcome !== 'win') {
        this.cameraRoll += (this.outcome === 'fall_left' ? -1 : 1) * dt * 0.4;
      } else {
        this.scrollZ += dt * 0.9;
        this.balance *= 0.92;
      }
      return;
    }

    // ---------- PLAYING ----------
    this.time += dt;
    this.timeLeft = Math.max(0, this.level.timeLimit - this.time);
    this.stats.totalFrames++;

    const sprinting = this.input.sprint;
    if (sprinting) this.stats.sprintFrames++;

    // Coffee boost / crash timers
    let speedMult = 1.0;
    let coffeeJitter = 0;
    let coffeeSteady = 1.0;
    if (this.coffeeBoostTimer > 0) {
      this.coffeeBoostTimer -= dt;
      speedMult = 1.24;
      coffeeSteady = 0.62;
      if (this.coffeeBoostTimer <= 0) {
        this.coffeeCrashTimer = 3.5;
        this._addText('COFFEE CRASH!', 0.0, 0.26, '#ff6b6b');
      }
    } else if (this.coffeeCrashTimer > 0) {
      this.coffeeCrashTimer -= dt;
      coffeeJitter = Math.sin(this.time * 36) * 0.65 + Math.cos(this.time * 23) * 0.42;
      speedMult = 0.88;
    }

    // Snooze backlash timer ("5 MIN CALL" comes back harder!)
    let backlashMult = 1.0;
    if (this.snoozeBacklashTimer > 0) {
      this.snoozeBacklashTimer -= dt;
      backlashMult = 1.65;
    }

    // Deep Breath (Space / Right-click)
    const wantBreath = this.input.breath && this.calm > 4;
    this.isBreathing = wantBreath;
    if (wantBreath) {
      this.calm = Math.max(0, this.calm - dt * 36);
      if (!this.wasBreathing) {
        this.stats.breathsUsed++;
        this.audio.playBreath();
      }
    } else {
      this.calm = Math.min(100, this.calm + dt * 15);
    }
    this.wasBreathing = wantBreath;

    const breathDamp = wantBreath ? 0.36 : 1.0;

    // Forward speed — IMPOSSIBLE to finish 100m in 30s without holding W!
    const forwardSpeed = (sprinting ? this.level.sprintSpeed : this.level.baseSpeed) * speedMult * (wantBreath ? 0.82 : 1.0);
    this.distance = Math.min(this.level.goalDistance, this.distance + forwardSpeed * dt);
    this.scrollZ += forwardSpeed * dt;
    this.audio.playStep(sprinting);

    // Spawn escalating distractions until level completes!
    if (this.time >= this.nextReelAt) {
      this._spawnReel();
      // Escalate slightly as distance grows
      const gap = Math.max(2.1, this.level.reelSpawnInterval - (this.distance / 100) * 0.6);
      this.nextReelAt = this.time + gap;
    }
    if (this.time >= this.nextCallAt) {
      this._spawnCall();
      this.nextCallAt = this.time + this.level.callSpawnInterval;
    }
    if (this.time >= this.nextAlarmAt) {
      this._spawnAlarm();
      this.nextAlarmAt = this.time + this.level.alarmSpawnInterval;
    }
    if (this.time >= this.nextCoffeeAt) {
      this._spawnCoffee();
      this.nextCoffeeAt = this.time + this.level.coffeeSpawnInterval;
    }

    // Update entities & sum pull forces
    let distractionPull = 0;
    let strongestEntity = null;
    let strongestForce = 0;
    let callsDirty = false;

    for (let i = this.entities.length - 1; i >= 0; i--) {
      const e = this.entities[i];
      e.age += dt;
      e.z = Math.min(1.05, e.z + dt * (e.kind === 'call' ? 0.08 : 0.14));

      if (e.age >= e.life || (e.dismissed && e.age > 0.15)) {
        if (e.kind === 'call' || e.kind === 'coffee') callsDirty = true;
        this.entities.splice(i, 1);
        continue;
      }

      if (e.active && !e.dismissed) {
        const ramp = e.kind === 'call' ? 1 + Math.min(0.85, e.age * 0.16) : 1.0;
        const fade = e.age > e.life - 0.8 ? (e.life - e.age) / 0.8 : 1.0;
        const f = e.side * e.pull * ramp * fade;
        distractionPull += f;
        if (Math.abs(f) > strongestForce) {
          strongestForce = Math.abs(f);
          strongestEntity = e;
        }
      }
    }
    if (callsDirty) this._emitCalls();

    // ALWAYS-IMBALANCE organic instability (never flat, even when no cards hit!)
    const sprintDrift = sprinting ? this.level.driftSprintMult : 1.0;
    const rawDrift =
      Math.sin(this.time * 1.45) * 0.55 +
      Math.cos(this.time * 2.85) * 0.35 +
      Math.sin(this.time * 5.2 + this.distance * 0.07) * 0.28;
    const bias = Math.abs(this.balance) < 0.05 ? (Math.sin(this.time * 3.1) >= 0 ? 0.24 : -0.24) : 0;
    const driftForce = (rawDrift + bias) * this.level.driftBase * sprintDrift * backlashMult * coffeeSteady * breathDamp;

    // Gravity pushes harder the further off-center you lean (classic tightrope feel!)
    const gravityForce = this.balance * this.level.gravityGain * (sprinting ? 1.24 : 1.0) * breathDamp;

    // Distraction force gets stronger when sprinting with W!
    const gustMult = (sprinting ? this.level.gustSprintMult : 1.0) * backlashMult * coffeeSteady * breathDamp;
    const totalExternal = driftForce + gravityForce + distractionPull * gustMult + coffeeJitter;

    // Combined player control: Buttons/Keyboard (A/D) + Webcam Hand/Finger + Phone Tilt!
    const btnInput = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    const handInput = this.handTracker?.active && this.handTracker?.hasHands ? this.handTracker.inputValue : 0;
    const tiltInput = this.phoneTilt?.active && this.phoneTilt?.hasReading ? this.phoneTilt.inputValue : 0;
    if (this.handTracker?.active && this.handTracker?.hasHands) {
      this.stats.usedCamera = true;
    }

    const playerForce =
      btnInput * this.level.playerTorque +
      handInput * this.level.handTorque +
      tiltInput * (this.level.handTorque + 0.15);

    // Velocity & damping
    const accel = totalExternal + playerForce;
    this.vel += accel * dt;
    const effDamp = this.level.damping * (wantBreath ? 1.85 : 1.0);
    this.vel *= Math.exp(-effDamp * dt);

    // Clamp crazy speeds
    this.vel = Math.max(-2.6, Math.min(2.6, this.vel));
    this.balance += this.vel * dt;

    // Track rapid sign flips (panic overcorrections)
    const sign = this.balance >= 0 ? 1 : -1;
    if (Math.abs(this.balance) > 0.28 && sign !== this.stats.prevBalanceSign) {
      this.stats.overcorrections++;
      this.stats.prevBalanceSign = sign;
    }

    // Visual pole flex, shake & camera tilt
    const targetFlex = this.balance * 0.85 + this.vel * 0.35;
    this.poleFlex += (targetFlex - this.poleFlex) * Math.min(1, dt * 10);
    this.poleShake = (sprinting ? 0.55 : 0.14) + Math.abs(this.balance) * 0.65 + (this.coffeeCrashTimer > 0 ? 0.9 : 0);
    this.cameraRoll += (this.balance * 0.085 - this.cameraRoll) * Math.min(1, dt * 7);

    // Heartbeat near edges
    if (Math.abs(this.balance) > 0.65) {
      this.audio.playHeartbeat(Math.min(1, (Math.abs(this.balance) - 0.6) / 0.4));
    }

    // Win / Lose checks!
    if (this.distance >= this.level.goalDistance) {
      this._finish('win');
      return;
    }
    if (this.balance <= -1.0) {
      this._finish('fall_left', strongestEntity?.side < 0 ? strongestEntity.text : 'REEL DEKHEGA?');
      return;
    }
    if (this.balance >= 1.0) {
      this._finish('fall_right', strongestEntity?.side > 0 ? strongestEntity.text : 'DEADLINE HAI!');
      return;
    }
    if (this.timeLeft <= 0.001) {
      this._finish('timeout', '30s Clock');
      return;
    }
  }
}
