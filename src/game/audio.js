/**
 * Stereo-panned Web Audio SFX + real uploaded meme voice clips (/voices/*.m4a or *.mp3)
 * Preloads all voice clips on unlock so there is zero playback lag!
 * Falls back cleanly to Web Speech API if a clip is missing.
 */

const VOICE_CLIPS = {
  reel: { files: ['reel-dekhega.m4a', 'reel-dekhega.mp3'], gain: 1.15, offset: 0 },
  reel2: { files: ['reel-dekhega-2.m4a'], gain: 1.25, offset: 2.1 }, // skips intro "bolo hello"
  gossip: { files: ['kaka-ko-pyaar.m4a', 'kaka-ko-pyaar.mp3'], gain: 1.2, offset: 0 },
  garudo: { files: ['ae-garudo-ud.m4a', 'ae-garudo-ud.mp3'], gain: 1.25, offset: 0 },
  aaoNa: { files: ['aao-na.m4a', 'aao-na.mp3', 'aa-jao.mp3', 'gf-calling.mp3'], gain: 1.25, offset: 0 },
  // Optional extra custom slots
  scroll: { files: ['ek-aur-scroll.mp3', 'reel-dekhega-2.m4a'], gain: 1.15, offset: 0 },
  fiveMin: { files: ['bas-5-min.mp3', 'reel-dekhega.m4a'], gain: 1.15, offset: 0 },
  noSkip: { files: ['no-skip.mp3', 'kaka-ko-pyaar.m4a'], gain: 1.15, offset: 0 },
  gfCalling: { files: ['gf-calling.mp3', 'aao-na.m4a'], gain: 1.25, offset: 0 },
  aaJao: { files: ['aa-jao.mp3', 'aao-na.m4a'], gain: 1.25, offset: 0 },
  freeHo: { files: ['free-ho.mp3', 'kaka-ko-pyaar.m4a'], gain: 1.15, offset: 0 },
  deadline: { files: ['deadline-hai.mp3', 'ae-garudo-ud.m4a'], gain: 1.2, offset: 0 },
  chalNa: { files: ['chal-na-yaar.mp3', 'kaka-ko-pyaar.m4a'], gain: 1.15, offset: 0 },
  coffee: { files: ['coffee-le.mp3', 'ae-garudo-ud.m4a'], gain: 1.2, offset: 0 },
  allNighter: { files: ['all-nighter.mp3', 'ae-garudo-ud.m4a'], gain: 1.2, offset: 0 },
  fallLeft: { files: ['fall-left.mp3', 'ae-garudo-ud.m4a'], gain: 1.25, offset: 0 },
  fallRight: { files: ['fall-right.mp3', 'ae-garudo-ud.m4a'], gain: 1.25, offset: 0 },
  timeout: { files: ['timeout.mp3', 'ae-garudo-ud.m4a'], gain: 1.2, offset: 0 },
  win: { files: ['win.mp3'], gain: 1.0, offset: 0 }
};

export class GameAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.fileBuffers = new Map(); // filename -> AudioBuffer | null
    this.loadingFiles = new Map(); // filename -> Promise
    this.lastSpeechAt = 0;
    this.lastVoiceAt = 0;
    this.lastStepAt = 0;
    this.lastHeartAt = 0;
    this.reelTakeToggle = 0;
    this.preloaded = false;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.preloaded && this.ctx) {
      this.preloaded = true;
      this.preloadCoreVoices();
    }
  }

  preloadCoreVoices() {
    const core = ['reel-dekhega.m4a', 'reel-dekhega-2.m4a', 'kaka-ko-pyaar.m4a', 'ae-garudo-ud.m4a', 'aao-na.m4a'];
    for (const f of core) {
      this._loadFileBuffer(f).catch(() => {});
    }
  }

  async _loadFileBuffer(filename) {
    if (this.fileBuffers.has(filename)) return this.fileBuffers.get(filename);
    if (this.loadingFiles.has(filename)) return this.loadingFiles.get(filename);

    const p = (async () => {
      try {
        const resp = await fetch(`/voices/${filename}`);
        if (!resp.ok) {
          this.fileBuffers.set(filename, null);
          return null;
        }
        const arr = await resp.arrayBuffer();
        const buf = await this.ctx.decodeAudioData(arr);
        this.fileBuffers.set(filename, buf);
        return buf;
      } catch {
        this.fileBuffers.set(filename, null);
        return null;
      } finally {
        this.loadingFiles.delete(filename);
      }
    })();

    this.loadingFiles.set(filename, p);
    return p;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    return this.muted;
  }

  _panNode(pan = 0) {
    if (!this.ctx) return null;
    if (this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      p.connect(this.ctx.destination);
      return p;
    }
    return this.ctx.destination;
  }

  _tone({ freq = 440, endFreq = null, dur = 0.14, type = 'sine', gain = 0.1, pan = 0, delay = 0 }) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(this._panNode(pan));
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  playStep(sprinting = false) {
    const now = performance.now();
    const minGap = sprinting ? 195 : 340;
    if (now - this.lastStepAt < minGap) return;
    this.lastStepAt = now;
    this._tone({
      freq: sprinting ? 135 : 105,
      endFreq: 52,
      dur: 0.065,
      type: 'triangle',
      gain: sprinting ? 0.07 : 0.04,
      pan: (Math.random() - 0.5) * 0.2
    });
  }

  playReelPing(pan = -0.85) {
    this._tone({ freq: 620, endFreq: 980, dur: 0.11, type: 'sine', gain: 0.065, pan });
    this._tone({ freq: 930, endFreq: 1240, dur: 0.12, type: 'triangle', gain: 0.05, pan, delay: 0.09 });
  }

  playCallRing(pan = -0.85) {
    this._tone({ freq: 880, dur: 0.13, type: 'square', gain: 0.045, pan, delay: 0 });
    this._tone({ freq: 1108, dur: 0.13, type: 'square', gain: 0.045, pan, delay: 0.07 });
    this._tone({ freq: 880, dur: 0.13, type: 'square', gain: 0.04, pan, delay: 0.22 });
    this._tone({ freq: 1108, dur: 0.13, type: 'square', gain: 0.04, pan, delay: 0.29 });
  }

  playAlarm(pan = 0.85) {
    for (let i = 0; i < 3; i++) {
      this._tone({ freq: 1080, endFreq: 760, dur: 0.085, type: 'sawtooth', gain: 0.04, pan, delay: i * 0.095 });
    }
  }

  playDecline() {
    this._tone({ freq: 560, endFreq: 880, dur: 0.09, type: 'triangle', gain: 0.09, pan: 0 });
    this._tone({ freq: 980, endFreq: 1320, dur: 0.12, type: 'sine', gain: 0.075, pan: 0, delay: 0.06 });
  }

  playCoffee() {
    this._tone({ freq: 380, endFreq: 760, dur: 0.14, type: 'triangle', gain: 0.08, pan: 0.4 });
    this._tone({ freq: 580, endFreq: 1160, dur: 0.18, type: 'sine', gain: 0.07, pan: 0.4, delay: 0.08 });
  }

  playBreath() {
    this._tone({ freq: 240, endFreq: 175, dur: 0.26, type: 'sine', gain: 0.045, pan: 0 });
  }

  playHeartbeat(intensity = 0.5) {
    const now = performance.now();
    const gap = Math.max(240, 560 - intensity * 300);
    if (now - this.lastHeartAt < gap) return;
    this.lastHeartAt = now;
    this._tone({ freq: 74, endFreq: 42, dur: 0.1, type: 'sine', gain: 0.11 * intensity });
    this._tone({ freq: 62, endFreq: 38, dur: 0.12, type: 'sine', gain: 0.08 * intensity, delay: 0.14 });
  }

  playFall(side = -1) {
    this._tone({ freq: 440, endFreq: 95, dur: 0.55, type: 'sawtooth', gain: 0.085, pan: side * 0.7 });
    this._tone({ freq: 220, endFreq: 60, dur: 0.46, type: 'triangle', gain: 0.095, pan: side * 0.4, delay: 0.08 });
  }

  playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this._tone({ freq: n, dur: 0.26, type: 'triangle', gain: 0.11, delay: i * 0.095 });
    });
  }

  async playVoice(key, fallbackText = '', pan = 0, force = false) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;

    const nowMs = performance.now();
    if (!force && nowMs - this.lastVoiceAt < 1050) return;

    const spec = VOICE_CLIPS[key] || VOICE_CLIPS.reel;
    let chosenFile = null;
    let buf = null;

    for (const file of spec.files) {
      const b = await this._loadFileBuffer(file);
      if (b) {
        buf = b;
        chosenFile = file;
        break;
      }
    }

    if (buf) {
      this.lastVoiceAt = performance.now();
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const g = this.ctx.createGain();
      g.gain.value = spec.gain || 1.1;
      src.connect(g);
      g.connect(this._panNode(pan));

      // Skip "bolo hello" intro when playing the second "Reel dekhega?" take
      const startOffset = chosenFile === 'reel-dekhega-2.m4a'
        ? Math.min(2.1, Math.max(0, buf.duration - 0.5))
        : (spec.offset ? Math.min(spec.offset, Math.max(0, buf.duration - 0.4)) : 0);
      src.start(0, startOffset);
      return;
    }

    // Speech fallback only when no custom clip exists for this key (e.g., win)
    if (fallbackText && 'speechSynthesis' in window) {
      const now = performance.now();
      if (now - this.lastSpeechAt < 2300) return;
      this.lastSpeechAt = now;
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(fallbackText);
        const voices = window.speechSynthesis.getVoices();
        const indian = voices.find((v) => /hi[-_]?IN|en[-_]?IN/i.test(v.lang));
        if (indian) u.voice = indian;
        u.rate = 1.12;
        u.pitch = pan < 0 ? 1.18 : 0.94;
        u.volume = 0.55;
        window.speechSynthesis.speak(u);
      } catch {
        // Ignore restricted speech synthesis
      }
    }
  }

  pickVoiceKeyForText(text, side) {
    const t = String(text || '').toLowerCase();
    if (t.includes('kaka') || t.includes('pyaar') || t.includes('pyar')) return 'gossip';
    if (t.includes('garudo') || t.includes('ud')) return 'garudo';
    if (t.includes('aao na') || t.includes('aa jao') || t.includes('gf') || t.includes('baby') || t.includes('call')) {
      return 'aaoNa';
    }
    if (side < 0) {
      // Alternate both real "Reel dekhega?" recordings!
      this.reelTakeToggle = (this.reelTakeToggle + 1) % 3;
      if (this.reelTakeToggle === 1) return 'reel2';
      if (this.reelTakeToggle === 2) return 'gossip';
      return 'reel';
    }
    if (t.includes('coffee')) return 'coffee';
    if (t.includes('chal')) return 'chalNa';
    return 'garudo';
  }
}
