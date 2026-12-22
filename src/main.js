import './style.css';
import { GameAudio } from './game/audio.js';
import { HandTracker } from './game/handTracker.js';
import { PhoneTilt } from './game/phoneTilt.js';
import { GameEngine } from './game/engine.js';
import { GameRenderer } from './game/renderer.js';
import { generateCustomDistractions } from './game/aiClient.js';

// ---------- DOM Elements ----------
const canvas = document.getElementById('game-canvas');
const dangerGlow = document.getElementById('danger-glow');

const hud = document.getElementById('hud');
const balanceHud = document.getElementById('balance-hud');
const quickButtons = document.getElementById('quick-buttons');
const activeCallLayer = document.getElementById('active-call-layer');

const calmFill = document.getElementById('calm-fill');
const distFill = document.getElementById('dist-fill');
const distText = document.getElementById('dist-text');
const statusChips = document.getElementById('status-chips');
const sprintPrompt = document.getElementById('sprint-prompt');
const pushHint = document.getElementById('push-hint');
const dayLabel = document.getElementById('day-label');
const levelTag = document.getElementById('level-tag');
const timerBox = document.getElementById('timer-box');
const leftDangerLabel = document.getElementById('left-danger-label');
const rightDangerLabel = document.getElementById('right-danger-label');
const balanceMarker = document.getElementById('balance-marker');

const btnHudTilt = document.getElementById('btn-hud-tilt');
const btnHudCam = document.getElementById('btn-hud-cam');
const btnHudMute = document.getElementById('btn-hud-mute');
const btnHudRetry = document.getElementById('btn-hud-retry');
const tiltToast = document.getElementById('tilt-toast');
const rotatePrompt = document.getElementById('rotate-prompt');
const btnDismissRotate = document.getElementById('btn-dismiss-rotate');

const btnLeft = document.getElementById('btn-left');
const btnRight = document.getElementById('btn-right');
const btnSprint = document.getElementById('btn-sprint');
const btnBreath = document.getElementById('btn-breath');
const btnDecline = document.getElementById('btn-decline');

// Webcam PiP
const camPip = document.getElementById('cam-pip');
const camVideo = document.getElementById('cam-video');
const camOverlay = document.getElementById('cam-overlay');
const camModeBadge = document.getElementById('cam-mode-badge');
const camHint = document.getElementById('cam-hint');
const btnCamInvert = document.getElementById('btn-cam-invert');
const btnCamCalibrate = document.getElementById('btn-cam-calibrate');
const btnCamClose = document.getElementById('btn-cam-close');

// Start Overlay
const screenStart = document.getElementById('screen-start');
const pickDay1 = document.getElementById('pick-day1');
const pickDay2 = document.getElementById('pick-day2');
const problemInput = document.getElementById('problem-input');
const btnGenerateAI = document.getElementById('btn-generate-ai');
const aiStatusPill = document.getElementById('ai-status-pill');
const aiPackPreview = document.getElementById('ai-pack-preview');
const btnStartButtons = document.getElementById('btn-start-buttons');
const btnStartTilt = document.getElementById('btn-start-tilt');
const btnStartCamera = document.getElementById('btn-start-camera');

// Result Overlay
const screenResult = document.getElementById('screen-result');
const resultBadge = document.getElementById('result-badge');
const resultTitle = document.getElementById('result-title');
const resultSub = document.getElementById('result-sub');
const statDist = document.getElementById('stat-dist');
const statTime = document.getElementById('stat-time');
const statSprint = document.getElementById('stat-sprint');
const statDeclined = document.getElementById('stat-declined');
const btnRetry = document.getElementById('btn-retry');
const btnNextLevel = document.getElementById('btn-next-level');
const btnHome = document.getElementById('btn-home');

// ---------- Systems ----------
const audio = new GameAudio();
const renderer = new GameRenderer(canvas);
let selectedLevel = 1;
let currentProblem = '';

const handTracker = new HandTracker(camVideo, camOverlay, {
  onStatus({ mode, hint }) {
    if (mode === '2-hand') camModeBadge.textContent = '2-HAND POLE';
    else if (mode === '1-finger') camModeBadge.textContent = '1-FINGER';
    else if (mode === 'loading') camModeBadge.textContent = 'LOADING...';
    else if (mode === 'error') camModeBadge.textContent = 'CAM ERROR';
    else if (mode === 'ready') camModeBadge.textContent = 'READY';
    else camModeBadge.textContent = 'NO HANDS';
    if (hint) camHint.textContent = hint;
  },
  onFlick(dir) {
    if (engine.state === 'playing') {
      engine.declineTop(dir);
    }
  }
});

let toastTimer = null;
function showToast(msg, ms = 2400) {
  if (!tiltToast) return;
  tiltToast.textContent = msg;
  tiltToast.classList.remove('hidden');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => tiltToast.classList.add('hidden'), ms);
}

const phoneTilt = new PhoneTilt({
  onStatus({ state, message }) {
    if (state === 'active' || state === 'calibrated') {
      btnHudTilt.textContent = 'TILT ON';
      btnHudTilt.classList.add('active');
    } else if (state === 'waiting') {
      btnHudTilt.textContent = 'TILT ...';
    } else if (state === 'no_sensor') {
      btnHudTilt.textContent = 'NO GYRO';
      btnHudTilt.classList.remove('active');
    } else {
      btnHudTilt.textContent = 'TILT OFF';
      btnHudTilt.classList.remove('active');
    }
    if (message && state !== 'off') showToast(message, 2600);
  }
});

const engine = new GameEngine(audio, handTracker, {
  phoneTilt,
  onEvent(evt) {
    if (evt.type === 'start') {
      dayLabel.textContent = evt.level.dayBadge;
      levelTag.textContent = evt.level.title;
      leftDangerLabel.textContent = evt.level.leftLabel;
      rightDangerLabel.textContent = evt.level.rightLabel;
    }
  },
  onCallChange(calls) {
    renderActiveCalls(calls);
  },
  onEnd(telemetry) {
    showResult(telemetry);
  }
});

// ---------- Render Active Floating Call / Coffee Action Cards ----------
function renderActiveCalls(items) {
  if (!items || items.length === 0 || engine.state !== 'playing') {
    activeCallLayer.innerHTML = '';
    activeCallLayer.classList.add('hidden');
    return;
  }
  activeCallLayer.classList.remove('hidden');
  activeCallLayer.innerHTML = '';

  items.slice(0, 2).forEach((item, idx) => {
    const card = document.createElement('div');
    const sideClass = item.side < 0 ? 'left' : 'right';
    card.className = `call-action-card ${sideClass} ${item.kind === 'coffee' ? 'coffee-card' : ''}`;
    if (idx > 0) card.style.bottom = '248px';

    const title = document.createElement('div');
    title.className = 'call-title';
    title.textContent = item.caller;

    const line = document.createElement('div');
    line.className = 'call-line';
    line.textContent = item.line;

    const btns = document.createElement('div');
    btns.className = 'call-btns';

    if (item.kind === 'coffee') {
      const sip = document.createElement('button');
      sip.className = 'call-btn sip';
      sip.textContent = 'SIP (Q)';
      sip.addEventListener('click', () => engine.dismissEntity(item.id, 'sip'));
      btns.appendChild(sip);
    } else {
      const dec = document.createElement('button');
      dec.className = 'call-btn decline';
      dec.textContent = 'DECLINE (E)';
      dec.addEventListener('click', () => engine.dismissEntity(item.id, 'decline'));

      const snz = document.createElement('button');
      snz.className = 'call-btn snooze';
      snz.textContent = '5 MIN';
      snz.addEventListener('click', () => engine.dismissEntity(item.id, 'snooze'));

      btns.appendChild(dec);
      btns.appendChild(snz);
    }

    card.appendChild(title);
    card.appendChild(line);
    card.appendChild(btns);
    activeCallLayer.appendChild(card);
  });
}

// ---------- UI State Helpers ----------
function setPlayingUI(on) {
  hud.classList.toggle('hidden', !on);
  balanceHud.classList.toggle('hidden', !on);
  quickButtons.classList.toggle('hidden', !on);
  if (!on) activeCallLayer.classList.add('hidden');
}

function selectLevel(num) {
  selectedLevel = num === 2 ? 2 : 1;
  pickDay1.classList.toggle('selected', selectedLevel === 1);
  pickDay2.classList.toggle('selected', selectedLevel === 2);
}

async function toggleCamera(forceOn = null) {
  const wantOn = forceOn === null ? !handTracker.active : forceOn;
  if (wantOn) {
    camPip.classList.remove('hidden');
    btnHudCam.textContent = 'CAM ...';
    const ok = await handTracker.start();
    if (ok) {
      btnHudCam.textContent = 'CAM ON';
      btnHudCam.classList.add('active');
    } else {
      btnHudCam.textContent = 'CAM OFF';
      btnHudCam.classList.remove('active');
    }
    return ok;
  } else {
    handTracker.stop();
    camPip.classList.add('hidden');
    btnHudCam.textContent = 'CAM OFF';
    btnHudCam.classList.remove('active');
    return false;
  }
}

async function toggleTilt(forceOn = null) {
  const wantOn = forceOn === null ? !phoneTilt.active : forceOn;
  if (wantOn) {
    document.body.classList.add('phone-mode');
    btnHudTilt.textContent = 'TILT ...';
    const ok = await phoneTilt.start();
    if (!ok) {
      btnHudTilt.textContent = 'TILT OFF';
    }
    return ok;
  }
  phoneTilt.stop();
  document.body.classList.remove('phone-mode');
  return false;
}

function startGame() {
  screenStart.classList.add('hidden');
  screenResult.classList.add('hidden');
  setPlayingUI(true);
  engine.startLevel(selectedLevel);
}

async function showResult(t) {
  setPlayingUI(false);
  screenResult.classList.remove('hidden');

  const isWin = t.outcome === 'win';
  resultBadge.textContent = isWin ? 'LEVEL CLEARED!' : (t.outcome === 'timeout' ? 'TIME UP!' : 'FELL OFF!');
  resultBadge.className = `result-badge ${isWin ? 'win' : 'fail'}`;

  if (isWin) {
    resultTitle.textContent = t.level === 1 ? 'DAY 1 SURVIVED!' : 'BOTH DAYS CONQUERED!';
    resultSub.textContent = `Reached 100% in ${t.elapsed.toFixed(1)}s — nice balance!`;
  } else if (t.outcome === 'timeout') {
    resultTitle.textContent = engine.level.failTitles.timeout;
    resultSub.textContent = `Stopped at ${t.distance}% — hold W more during calm gaps!`;
  } else {
    resultTitle.textContent = engine.level.failTitles[t.outcome] || 'FELL OFF!';
    resultSub.textContent = `Pulled off at ${t.distance}% in ${t.elapsed.toFixed(1)}s${t.killer ? ` by "${t.killer}"` : ''}.`;
  }

  statDist.textContent = `${t.distance}%`;
  statTime.textContent = `${t.elapsed.toFixed(1)}s`;
  statSprint.textContent = `${t.sprintPct}%`;
  statDeclined.textContent = `${t.declined}`;

  btnNextLevel.classList.toggle('hidden', !(isWin && t.level === 1));
  btnRetry.textContent = isWin ? `REPLAY DAY ${t.level}` : `RETRY DAY ${t.level}`;
}

// ---------- Events ----------
pickDay1.addEventListener('click', () => selectLevel(1));
pickDay2.addEventListener('click', () => selectLevel(2));

btnGenerateAI.addEventListener('click', async () => {
  const txt = problemInput.value.trim();
  currentProblem = txt;
  aiStatusPill.textContent = 'Generating...';
  btnGenerateAI.disabled = true;

  const res = await generateCustomDistractions(txt);
  engine.setCustomPack(res.pack);

  aiStatusPill.textContent = res.source === 'ai' ? 'Custom AI Ready' : 'Built-in Pack';
  aiStatusPill.classList.toggle('live', res.source === 'ai');
  aiPackPreview.classList.remove('hidden');
  aiPackPreview.textContent = `${res.pack.summary}  •  Left: "${res.pack.day1Reels[0]}" | Call: "${res.pack.day2Calls[0]?.caller}"`;
  btnGenerateAI.disabled = false;
});

btnStartButtons.addEventListener('click', () => {
  audio.unlock();
  document.body.classList.remove('phone-mode');
  startGame();
});

btnStartTilt.addEventListener('click', async () => {
  audio.unlock();
  document.body.classList.add('phone-mode');
  await toggleTilt(true);
  startGame();
});

btnStartCamera.addEventListener('click', async () => {
  audio.unlock();
  await toggleCamera(true);
  startGame();
});

btnHudTilt.addEventListener('click', () => {
  audio.unlock();
  toggleTilt();
});
btnHudCam.addEventListener('click', () => toggleCamera());
if (btnDismissRotate) {
  btnDismissRotate.addEventListener('click', () => {
    rotatePrompt.classList.add('dismissed');
  });
}
btnCamClose.addEventListener('click', () => toggleCamera(false));
btnCamInvert.addEventListener('click', () => handTracker.toggleInvert());
btnCamCalibrate.addEventListener('click', () => handTracker.calibrate());

btnHudMute.addEventListener('click', () => {
  const muted = audio.toggleMute();
  btnHudMute.textContent = muted ? 'SFX OFF' : 'SFX ON';
});

btnHudRetry.addEventListener('click', () => startGame());
btnRetry.addEventListener('click', () => startGame());
btnNextLevel.addEventListener('click', () => {
  selectLevel(2);
  startGame();
});
btnHome.addEventListener('click', () => {
  screenResult.classList.add('hidden');
  screenStart.classList.remove('hidden');
  setPlayingUI(false);
  engine.goMenu();
});

// Keyboard controls (work alongside webcam hand tracking!)
window.addEventListener('keydown', (e) => {
  if (document.activeElement === problemInput) return;
  const k = e.key.toLowerCase();
  if (k === 'a' || e.key === 'ArrowLeft') { engine.input.left = true; btnLeft.classList.add('active'); }
  if (k === 'd' || e.key === 'ArrowRight') { engine.input.right = true; btnRight.classList.add('active'); }
  if (k === 'w' || e.key === 'ArrowUp') { engine.input.sprint = true; btnSprint.classList.add('active'); }
  if (e.code === 'Space') {
    e.preventDefault();
    engine.input.breath = true;
    btnBreath.classList.add('active');
  }
  if (k === 'e' && !e.repeat) {
    engine.declineTop();
  }
  if (k === 'q' && !e.repeat) {
    const coffee = engine.entities.find((item) => item.kind === 'coffee' && item.active && !item.dismissed);
    if (coffee) engine.dismissEntity(coffee.id, 'sip');
  }
  if (k === 'r' && !e.repeat && engine.state !== 'menu') {
    startGame();
  }
});

window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'a' || e.key === 'ArrowLeft') { engine.input.left = false; btnLeft.classList.remove('active'); }
  if (k === 'd' || e.key === 'ArrowRight') { engine.input.right = false; btnRight.classList.remove('active'); }
  if (k === 'w' || e.key === 'ArrowUp') { engine.input.sprint = false; btnSprint.classList.remove('active'); }
  if (e.code === 'Space') {
    engine.input.breath = false;
    btnBreath.classList.remove('active');
  }
});

// Mouse Right-Click hold = Deep Breath; Left-Click on left/right side = swat floating Reel/Call!
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('mousedown', (e) => {
  if (e.button === 2) {
    engine.input.breath = true;
    btnBreath.classList.add('active');
    return;
  }
  if (e.button === 0 && engine.state === 'playing') {
    const clickNormX = (e.clientX / window.innerWidth) * 2 - 1;
    if (Math.abs(clickNormX) > 0.25) {
      audio.unlock();
      if (clickNormX > 0.35) {
        const coffee = engine.entities.find((item) => item.kind === 'coffee' && item.active && !item.dismissed);
        if (coffee) {
          engine.dismissEntity(coffee.id, 'sip');
          return;
        }
      }
      engine.declineTop(clickNormX < 0 ? -1 : 1);
    }
  }
});
window.addEventListener('mouseup', (e) => {
  if (e.button === 2) {
    engine.input.breath = false;
    btnBreath.classList.remove('active');
  }
});

// Bind on-screen hold buttons
function bindHold(el, field) {
  const down = (e) => {
    e.preventDefault();
    audio.unlock();
    engine.input[field] = true;
    el.classList.add('active');
  };
  const up = () => {
    engine.input[field] = false;
    el.classList.remove('active');
  };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointerup', up);
  el.addEventListener('pointerleave', up);
  el.addEventListener('pointercancel', up);
}

bindHold(btnLeft, 'left');
bindHold(btnRight, 'right');
bindHold(btnSprint, 'sprint');
bindHold(btnBreath, 'breath');
btnDecline.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  audio.unlock();
  engine.declineTop();
});

window.addEventListener('resize', () => renderer.resize());
window.addEventListener('orientationchange', () => {
  setTimeout(() => {
    renderer.resize();
    if (phoneTilt.active) phoneTilt.calibrate();
  }, 180);
});
window.addEventListener('touchstart', () => audio.unlock(), { once: true, passive: true });

// ---------- HUD Update Helper ----------
function updateHud() {
  if (engine.state !== 'playing') {
    dangerGlow.style.boxShadow = 'none';
    return;
  }

  calmFill.style.width = `${Math.max(0, Math.min(100, engine.calm))}%`;
  const pct = Math.min(100, Math.round(engine.distance));
  distFill.style.width = `${pct}%`;
  distText.textContent = `${pct}%`;

  timerBox.textContent = `${engine.timeLeft.toFixed(1)}s`;
  timerBox.classList.toggle('urgent', engine.timeLeft < 8);

  // Prompt to hold W (or right-side RUN button in Phone Mode) if behind pace!
  const expectedDist = (engine.time / engine.level.timeLimit) * 100;
  const behind = engine.distance < expectedDist - 4 && !engine.input.sprint;
  sprintPrompt.innerHTML = document.body.classList.contains('phone-mode')
    ? 'HOLD <b>RUN</b> BUTTON TO BEAT 30s!'
    : 'HOLD <b>W</b> TO RUN FAST!';
  sprintPrompt.classList.toggle('hidden', !behind);

  // Clear directional push hint when leaning hard!
  const isPhone = document.body.classList.contains('phone-mode') || phoneTilt.active;
  if (engine.balance < -0.34) {
    pushHint.textContent = isPhone
      ? '← FALLING LEFT! ROTATE PHONE RIGHT →'
      : '← FALLING! HOLD D / HAND RIGHT →';
    pushHint.classList.remove('hidden');
  } else if (engine.balance > 0.34) {
    pushHint.textContent = isPhone
      ? '← ROTATE PHONE LEFT • FALLING RIGHT! →'
      : '← HOLD A / HAND LEFT • FALLING! →';
    pushHint.classList.remove('hidden');
  } else {
    pushHint.classList.add('hidden');
  }

  // Active status chips
  const chips = [];
  if (engine.input.sprint) chips.push('<span class="status-pill sprint">SPRINT W</span>');
  if (engine.isBreathing) chips.push('<span class="status-pill breath">BREATH</span>');
  if (engine.coffeeBoostTimer > 0) chips.push(`<span class="status-pill coffee">COFFEE ${engine.coffeeBoostTimer.toFixed(1)}s</span>`);
  if (engine.coffeeCrashTimer > 0) chips.push('<span class="status-pill crash">JITTER CRASH!</span>');
  if (engine.entities.some((e) => e.kind === 'call' && e.active && !e.dismissed)) {
    chips.push('<span class="status-pill call">CALL! HIT E</span>');
  }
  statusChips.innerHTML = chips.join('');

  // Slide marker along quadratic Bezier arc: M 28 68 Q 260 -12 492 68
  const t = Math.max(0, Math.min(1, (engine.balance + 1) * 0.5));
  const mt = 1 - t;
  const x = mt * mt * 28 + 2 * mt * t * 260 + t * t * 492;
  const y = mt * mt * 68 + 2 * mt * t * -12 + t * t * 68;
  const dx = 464;
  const dy = 160 * (2 * t - 1);
  const rot = (Math.atan2(dy, dx) * 180) / Math.PI;
  balanceMarker.setAttribute('transform', `translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${rot.toFixed(1)})`);

  // Edge glow warning
  const absB = Math.abs(engine.balance);
  if (absB > 0.5) {
    const a = Math.min(0.65, (absB - 0.5) * 1.25);
    const col = engine.balance < 0 ? `rgba(255, 63, 142, ${a})` : `rgba(255, 82, 62, ${a})`;
    dangerGlow.style.boxShadow = `inset 0 0 110px ${col}`;
  } else {
    dangerGlow.style.boxShadow = 'none';
  }
}

// ---------- Main Animation Loop ----------
let lastTs = performance.now();
function loop(ts) {
  const dt = (ts - lastTs) / 1000;
  lastTs = ts;
  engine.update(dt);
  renderer.render(engine);
  updateHud();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
