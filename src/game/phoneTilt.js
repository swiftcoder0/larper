/**
 * Landscape Phone Gyroscope / Tilt Controller (DeviceOrientationEvent).
 * - Designed for phones held in LANDSCAPE mode:
 *   When the runner leans LEFT, rotate your phone RIGHT (clockwise / right edge down)
 *   to push the runner back to center!
 * - Supports iOS 13+ permission prompt (called directly inside a user tap).
 * - Auto-calibrates resting angle, applies a tiny deadzone & smooth EMA filter.
 */

function getScreenAngle() {
  if (typeof window === 'undefined') return 0;
  if (window.screen?.orientation && typeof window.screen.orientation.angle === 'number') {
    return window.screen.orientation.angle;
  }
  if (typeof window.orientation === 'number') {
    return window.orientation;
  }
  return 0;
}

export class PhoneTilt {
  constructor({ onStatus } = {}) {
    this.onStatus = onStatus || (() => {});
    this.active = false;
    this.hasReading = false;
    this.neutralDeg = null;
    this.rawDeg = 0;
    this.smoothed = 0;
    this.invert = false;
    this.checkTimer = null;

    this._onOrientation = (e) => this._handleOrientation(e);
  }

  get inputValue() {
    if (!this.active || !this.hasReading) return 0;
    return this.invert ? -this.smoothed : this.smoothed;
  }

  calibrate() {
    if (this.hasReading) {
      this.neutralDeg = this.rawDeg;
      this.smoothed = 0;
      this.onStatus({ state: 'calibrated', message: 'Tilt calibrated! Rotate right when leaning left.' });
    }
  }

  toggleInvert() {
    this.invert = !this.invert;
    this.onStatus({
      state: 'active',
      message: this.invert ? 'Tilt direction flipped' : 'Tilt direction normal (rotate right → push right)'
    });
    return this.invert;
  }

  _extractSteeringDeg(e) {
    const beta = typeof e.beta === 'number' ? e.beta : null;
    const gamma = typeof e.gamma === 'number' ? e.gamma : null;
    if (beta === null && gamma === null) return null;

    const ang = getScreenAngle();
    // In landscape-primary (90): tilting left side down makes beta negative, right side down positive
    if (ang === 90) return beta;
    // In landscape-secondary (270 / -90): sign flips
    if (ang === 270 || ang === -90) return beta !== null ? -beta : null;
    if (ang === 180) return gamma !== null ? -gamma : null;
    // Portrait fallback
    return gamma;
  }

  _handleOrientation(e) {
    const deg = this._extractSteeringDeg(e);
    if (deg === null) return;

    this.hasReading = true;
    this.rawDeg = deg;
    if (this.checkTimer) {
      clearTimeout(this.checkTimer);
      this.checkTimer = null;
    }
    if (this.neutralDeg === null) {
      this.neutralDeg = deg;
      this.onStatus({ state: 'active', message: 'Phone Tilt ON! Rotate right when falling left.' });
    }

    let delta = deg - this.neutralDeg;
    // Keep angle difference inside [-180, 180]
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;

    // Gentle deadzone (±2.2°) so micro hand rest stays steady; full lean at ±22°
    const dead = 2.2;
    const maxDeg = 22;
    let norm = 0;
    if (Math.abs(delta) > dead) {
      const mag = (Math.abs(delta) - dead) / (maxDeg - dead);
      norm = Math.sign(delta) * Math.min(1, mag);
    }

    // Smooth EMA keeping responsive steering feel
    this.smoothed = this.smoothed * 0.62 + norm * 0.38;
  }

  async start() {
    if (this.active) return true;
    if (typeof window === 'undefined' || typeof window.DeviceOrientationEvent === 'undefined') {
      this.onStatus({ state: 'error', message: 'Tilt sensor not supported here — use buttons!' });
      return false;
    }

    // iOS 13+ requires permission directly inside a click/tap gesture!
    if (typeof window.DeviceOrientationEvent.requestPermission === 'function') {
      try {
        const res = await window.DeviceOrientationEvent.requestPermission();
        if (res !== 'granted') {
          this.onStatus({ state: 'error', message: 'Motion permission denied — use buttons!' });
          return false;
        }
      } catch {
        this.onStatus({ state: 'error', message: 'Motion permission blocked — use buttons!' });
        return false;
      }
    }

    this.active = true;
    this.hasReading = false;
    this.neutralDeg = null;
    this.smoothed = 0;
    window.addEventListener('deviceorientation', this._onOrientation, true);
    this.onStatus({ state: 'waiting', message: 'Hold phone steady in landscape...' });

    // Best-effort landscape lock (supported on Android Chrome in fullscreen/PWA)
    try {
      if (window.screen?.orientation?.lock) {
        window.screen.orientation.lock('landscape').catch(() => {});
      }
    } catch {}

    // If no sensor events fire within 1.4s (e.g., desktop PC), notify cleanly
    this.checkTimer = setTimeout(() => {
      if (this.active && !this.hasReading) {
        this.onStatus({ state: 'no_sensor', message: 'No phone gyro detected — use A/D or Hand Cam!' });
      }
    }, 1400);

    return true;
  }

  stop() {
    this.active = false;
    this.hasReading = false;
    this.neutralDeg = null;
    this.smoothed = 0;
    if (this.checkTimer) {
      clearTimeout(this.checkTimer);
      this.checkTimer = null;
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('deviceorientation', this._onOrientation, true);
    }
    this.onStatus({ state: 'off', message: 'Phone Tilt OFF' });
  }
}
