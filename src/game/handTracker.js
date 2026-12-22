/**
 * Real-time client-side Hand & Finger Tracker using @mediapipe/tasks-vision.
 * - Zero video leaves the browser!
 * - 2-hand mode: hold both hands like gripping a bamboo balance pole.
 * - 1-hand / single index finger mode: tilt your finger or move left/right to balance.
 * - Quick outward flick gesture triggers Decline/Swat on calls & reels!
 */

import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

const MEDIAPIPE_WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0/wasm';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17]
];

export class HandTracker {
  constructor(videoEl, overlayEl, { onStatus, onFlick } = {}) {
    this.video = videoEl;
    this.canvas = overlayEl;
    this.ctx = overlayEl.getContext('2d');
    this.onStatus = onStatus || (() => {});
    this.onFlick = onFlick || (() => {});

    this.landmarker = null;
    this.stream = null;
    this.active = false;
    this.loading = false;
    this.rafId = 0;
    this.lastVideoTime = -1;

    // Live output consumed by engine.js
    this.hasHands = false;
    this.mode = 'none'; // '2-hand' | '1-finger' | 'none'
    this.rawTilt = 0;
    this.smoothedTilt = 0;
    this.neutralOffset = 0;
    this.invert = false;

    // Flick detection
    this.prevCenterX = null;
    this.lastFlickAt = 0;
  }

  get inputValue() {
    if (!this.active || !this.hasHands) return 0;
    const v = Math.max(-1, Math.min(1, this.smoothedTilt - this.neutralOffset));
    return this.invert ? -v : v;
  }

  calibrate() {
    if (this.hasHands) {
      this.neutralOffset = Math.max(-0.45, Math.min(0.45, this.smoothedTilt));
      this.onStatus({ mode: this.mode, hint: 'Calibrated! Now balance!' });
    }
  }

  toggleInvert() {
    this.invert = !this.invert;
    this.onStatus({
      mode: this.mode,
      hint: this.invert ? 'Inverted: push hand opposite' : 'Normal: tilt like bamboo pole'
    });
    return this.invert;
  }

  async _ensureModel() {
    if (this.landmarker) return;
    this.onStatus({ mode: 'loading', hint: 'Loading hand AI model...' });
    let wasmUrl = MEDIAPIPE_WASM;
    try {
      const vision = await FilesetResolver.forVisionTasks(wasmUrl);
      this.landmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: MODEL_URL, delegate: 'GPU' },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.45,
        minHandPresenceConfidence: 0.45,
        minTrackingConfidence: 0.4
      });
    } catch {
      // CPU fallback if GPU delegate unavailable
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm'
      );
      this.landmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: MODEL_URL },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.45,
        minHandPresenceConfidence: 0.45,
        minTrackingConfidence: 0.4
      });
    }
  }

  async start() {
    if (this.active || this.loading) return true;
    this.loading = true;
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Webcam API unavailable in this browser');
      }
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 320 }, height: { ideal: 240 } },
        audio: false
      });
      this.video.srcObject = this.stream;
      await this.video.play();

      await this._ensureModel();

      this.active = true;
      this.loading = false;
      this.neutralOffset = 0;
      this.prevCenterX = null;
      this.onStatus({ mode: 'ready', hint: 'Hold 1 finger or 2 hands up!' });
      this._loop();
      return true;
    } catch (err) {
      this.loading = false;
      this.stop();
      this.onStatus({
        mode: 'error',
        hint: `Camera unavailable (${err?.message || 'denied'}) — use A/D/W!`
      });
      return false;
    }
  }

  stop() {
    this.active = false;
    this.hasHands = false;
    this.mode = 'none';
    this.rawTilt = 0;
    this.smoothedTilt = 0;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.video) this.video.srcObject = null;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  _loop() {
    if (!this.active) return;
    this.rafId = requestAnimationFrame(() => this._loop());

    if (this.video.readyState < 2 || this.video.currentTime === this.lastVideoTime) return;
    this.lastVideoTime = this.video.currentTime;

    let result;
    try {
      result = this.landmarker.detectForVideo(this.video, performance.now());
    } catch {
      return;
    }

    const hands = result?.landmarks || [];
    const w = this.canvas.width;
    const h = this.canvas.height;
    this.ctx.clearRect(0, 0, w, h);

    if (hands.length === 0) {
      this.hasHands = false;
      this.mode = 'none';
      this.prevCenterX = null;
      // Gently decay instead of harsh snap
      this.smoothedTilt *= 0.85;
      this.onStatus({ mode: 'none', hint: 'Show 1 finger or 2 hands!' });
      return;
    }

    // Mirror X coordinates so left/right match player's real perspective
    const mirrored = hands.map((lm) => lm.map((p) => ({ x: 1 - p.x, y: p.y, z: p.z })));

    // Draw subtle hand skeleton
    this.ctx.lineWidth = 2;
    this.ctx.strokeStyle = 'rgba(110, 240, 156, 0.85)';
    for (const lm of mirrored) {
      this.ctx.beginPath();
      for (const [a, b] of HAND_CONNECTIONS) {
        this.ctx.moveTo(lm[a].x * w, lm[a].y * h);
        this.ctx.lineTo(lm[b].x * w, lm[b].y * h);
      }
      this.ctx.stroke();

      // Highlight index fingertip (landmark 8) for 1-finger visibility
      const tip = lm[8];
      this.ctx.fillStyle = '#ffbe4d';
      this.ctx.beginPath();
      this.ctx.arc(tip.x * w, tip.y * h, 4.5, 0, Math.PI * 2);
      this.ctx.fill();
    }

    const now = performance.now();

    if (mirrored.length >= 2) {
      // 2-hand bamboo pole mode! Use palm centers (average of wrist 0 and middle MCP 9)
      const p0 = { x: (mirrored[0][0].x + mirrored[0][9].x) * 0.5, y: (mirrored[0][0].y + mirrored[0][9].y) * 0.5 };
      const p1 = { x: (mirrored[1][0].x + mirrored[1][9].x) * 0.5, y: (mirrored[1][0].y + mirrored[1][9].y) * 0.5 };
      const [leftP, rightP] = p0.x <= p1.x ? [p0, p1] : [p1, p0];

      // Draw glowing bamboo pole between both hands!
      this.ctx.save();
      this.ctx.strokeStyle = '#ffcf5c';
      this.ctx.lineWidth = 6;
      this.ctx.lineCap = 'round';
      this.ctx.beginPath();
      this.ctx.moveTo(leftP.x * w, leftP.y * h);
      this.ctx.lineTo(rightP.x * w, rightP.y * h);
      this.ctx.stroke();
      this.ctx.restore();

      const dx = Math.max(0.08, rightP.x - leftP.x);
      const dy = leftP.y - rightP.y; // positive if left hand lower -> lean LEFT (negative tilt)
      const angle = Math.atan2(-dy, dx); // negative when left hand lower, positive when right hand lower
      this.rawTilt = Math.max(-1, Math.min(1, angle / 0.52));
      this.mode = '2-hand';
      this.hasHands = true;
      this.onStatus({
        mode: '2-hand',
        hint: `2-Hand Pole • ${this.inputValue < -0.15 ? '← LEANING LEFT' : this.inputValue > 0.15 ? 'LEANING RIGHT →' : 'STEADY'}`
      });

      // Detect quick upward/side jerk flick to decline calls
      const midX = (leftP.x + rightP.x) * 0.5;
      if (this.prevCenterX !== null && Math.abs(midX - this.prevCenterX) > 0.12 && now - this.lastFlickAt > 750) {
        this.lastFlickAt = now;
        this.onFlick(midX < this.prevCenterX ? -1 : 1);
      }
      this.prevCenterX = midX;
    } else {
      // 1-hand / single index finger mode!
      const lm = mirrored[0];
      const wrist = lm[0];
      const tip = lm[8];
      const palmX = (wrist.x + lm[9].x) * 0.5;

      // Blend finger tilt + horizontal hand position so both waving finger and leaning work intuitively
      const fingerTilt = (tip.x - wrist.x) * 5.2;
      const posOffset = (palmX - 0.5) * 3.1;
      this.rawTilt = Math.max(-1, Math.min(1, fingerTilt * 0.55 + posOffset * 0.65));
      this.mode = '1-finger';
      this.hasHands = true;

      // Visual balance line from bottom center to fingertip
      this.ctx.save();
      this.ctx.strokeStyle = '#ff6fb1';
      this.ctx.lineWidth = 4;
      this.ctx.beginPath();
      this.ctx.moveTo(w * 0.5, h);
      this.ctx.lineTo(tip.x * w, tip.y * h);
      this.ctx.stroke();
      this.ctx.restore();

      if (this.prevCenterX !== null && Math.abs(tip.x - this.prevCenterX) > 0.16 && now - this.lastFlickAt > 750) {
        this.lastFlickAt = now;
        this.onFlick(tip.x < this.prevCenterX ? -1 : 1);
      }
      this.prevCenterX = tip.x;

      this.onStatus({
        mode: '1-finger',
        hint: `1-Finger Mode • ${this.inputValue < -0.15 ? '← LEFT' : this.inputValue > 0.15 ? 'RIGHT →' : 'CENTER'}`
      });
    }

    // Light EMA smoothing — keeps natural human hand micro-wobble intact!
    this.smoothedTilt = this.smoothedTilt * 0.68 + this.rawTilt * 0.32;
  }
}
