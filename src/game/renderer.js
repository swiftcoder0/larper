/**
 * Cel-shaded Sunset Sky Tightrope Renderer
 * Closely evokes the golden-peach-to-violet clouds, distant city lights,
 * infinite braided rope, flexing bamboo pole, backpack runner, glossy pink Reels,
 * GF calling cards, alarm clocks, coffee mugs, and crisp comic speech bubbles!
 */

function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 1280;
    this.height = 720;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Precompute tiny distant city lights far below the clouds
    this.cityLights = Array.from({ length: 130 }, (_, i) => ({
      x: (i * 0.6180339887) % 1,
      y: 0.64 + ((i * 0.37) % 0.32),
      size: 1.2 + (i % 3) * 0.9,
      phase: i * 1.7,
      color: i % 4 === 0 ? '#ffe099' : i % 3 === 0 ? '#ffa96b' : '#ffffff'
    }));

    // Precompute cel-shaded clouds left and right
    this.clouds = [
      { x: -0.05, y: 0.56, r: 155, side: -1, layer: 0 },
      { x: 0.12, y: 0.68, r: 190, side: -1, layer: 1 },
      { x: 0.25, y: 0.84, r: 165, side: -1, layer: 1 },
      { x: 0.98, y: 0.56, r: 160, side: 1, layer: 0 },
      { x: 0.84, y: 0.71, r: 185, side: 1, layer: 1 },
      { x: 0.74, y: 0.87, r: 155, side: 1, layer: 1 },
      { x: 0.16, y: 0.20, r: 110, side: -1, layer: 0 },
      { x: 0.82, y: 0.18, r: 120, side: 1, layer: 0 },
      { x: 0.42, y: 0.28, r: 78, side: -1, layer: 0 },
      { x: 0.62, y: 0.24, r: 85, side: 1, layer: 0 }
    ];

    this.resize();
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
  }

  render(engine) {
    const ctx = this.ctx;
    const W = this.width;
    const H = this.height;
    const isDay2 = engine.levelNum === 2;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Subtle camera roll + screen shake when gusts hit!
    const shakeX = (Math.random() - 0.5) * engine.screenShake * 18;
    const shakeY = (Math.random() - 0.5) * engine.screenShake * 12;
    ctx.translate(W * 0.5 + shakeX, H * 0.5 + shakeY);
    ctx.rotate(engine.cameraRoll);
    ctx.translate(-W * 0.5, -H * 0.5);

    this._drawSky(ctx, W, H, engine.time, isDay2, engine.balance);
    this._drawSunRays(ctx, W, H, engine.time, isDay2);
    this._drawCityLights(ctx, W, H, engine.time);
    this._drawClouds(ctx, W, H, engine.time, engine.scrollZ, isDay2);

    // Vanishing point shifted subtly for infinite-corridor feel
    const vx = W * 0.62;
    const vy = H * 0.455;
    const bx = W * 0.36;
    const by = H * 1.03;

    this._drawFinishArch(ctx, vx, vy, bx, by, engine.distance);
    this._drawInfiniteRope(ctx, vx, vy, bx, by, engine);

    // Floating magnetic pull tethers from active left/right distractions to runner
    this._drawTethers(ctx, W, H, engine);

    // Draw floating sky meme/reel/call/alarm/coffee billboards on both sides
    for (const e of engine.entities) {
      this._drawEntity(ctx, W, H, e, engine.time);
    }

    // Draw expressive third-person runner + flexing bamboo pole
    this._drawRunner(ctx, vx, vy, bx, by, W, H, engine);

    // Speed lines when holding W!
    if (engine.state === 'playing' && engine.input.sprint) {
      this._drawSpeedLines(ctx, W, H, engine.time, vx, vy);
    }

    // Deep breath calm aura ring
    if (engine.state === 'playing' && engine.isBreathing) {
      ctx.save();
      const pulse = 0.78 + Math.sin(engine.time * 8) * 0.08;
      ctx.strokeStyle = 'rgba(123, 240, 255, 0.55)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(W * 0.5, H * 0.52, Math.min(W, H) * 0.25 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (const p of engine.particles) {
      const t = p.age / p.life;
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.xFrac * W + p.vx * p.age, p.yFrac * H + p.vy * p.age + 90 * p.age * p.age, p.size * (1 - t * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating feedback texts
    for (const ft of engine.floatingTexts) {
      const t = ft.age / ft.life;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t);
      ctx.font = '800 22px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      const x = W * (0.5 + ft.xNorm * 0.45);
      const y = H * (ft.yNorm - t * 0.09);
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#1b112c';
      ctx.strokeText(ft.text, x, y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, x, y);
      ctx.restore();
    }

    // Corner subtle comic frame ticks matching reference image
    this._drawFrameAccents(ctx, W, H);

    ctx.restore();
  }

  _drawSky(ctx, W, H, time, isDay2, balance) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    if (isDay2) {
      grad.addColorStop(0.0, '#1e1b4b');
      grad.addColorStop(0.24, '#54387d');
      grad.addColorStop(0.46, '#c45b7d');
      grad.addColorStop(0.60, '#ffac69');
      grad.addColorStop(0.75, '#7e486f');
      grad.addColorStop(1.0, '#2a1a42');
    } else {
      grad.addColorStop(0.0, '#2c2f63');
      grad.addColorStop(0.22, '#694e8c');
      grad.addColorStop(0.44, '#e07b82');
      grad.addColorStop(0.57, '#ffd285');
      grad.addColorStop(0.74, '#925d7d');
      grad.addColorStop(1.0, '#32204a');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(-80, -80, W + 160, H + 160);

    // Subtle left/right mood tint as player tips toward either trap
    if (balance < -0.25) {
      const a = Math.min(0.28, (-balance - 0.25) * 0.36);
      const lg = ctx.createLinearGradient(0, 0, W * 0.55, 0);
      lg.addColorStop(0, `rgba(255, 63, 142, ${a})`);
      lg.addColorStop(1, 'rgba(255, 63, 142, 0)');
      ctx.fillStyle = lg;
      ctx.fillRect(-80, -80, W * 0.7, H + 160);
    } else if (balance > 0.25) {
      const a = Math.min(0.28, (balance - 0.25) * 0.36);
      const rg = ctx.createLinearGradient(W, 0, W * 0.45, 0);
      rg.addColorStop(0, `rgba(255, 110, 64, ${a})`);
      rg.addColorStop(1, 'rgba(255, 110, 64, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(W * 0.35, -80, W * 0.8, H + 160);
    }

    // Glowing horizon sun orb
    const sunX = W * 0.49;
    const sunY = H * 0.50;
    const sunR = Math.min(W, H) * 0.24 + Math.sin(time * 1.3) * 4;
    const sun = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, sunR);
    sun.addColorStop(0, 'rgba(255, 250, 210, 0.92)');
    sun.addColorStop(0.35, 'rgba(255, 200, 118, 0.45)');
    sun.addColorStop(1, 'rgba(255, 150, 90, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(-80, -80, W + 160, H + 160);
  }

  _drawSunRays(ctx, W, H, time, isDay2) {
    ctx.save();
    ctx.translate(W * 0.49, H * 0.50);
    const count = 14;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.sin(time * 0.15) * 0.04;
      ctx.save();
      ctx.rotate(ang);
      ctx.fillStyle = isDay2 ? 'rgba(255, 198, 130, 0.045)' : 'rgba(255, 240, 185, 0.055)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(W * 0.95, -42);
      ctx.lineTo(W * 0.95, 42);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  _drawCityLights(ctx, W, H, time) {
    for (const c of this.cityLights) {
      const tw = 0.45 + 0.55 * Math.sin(time * 2.2 + c.phase);
      ctx.globalAlpha = tw * 0.72;
      ctx.fillStyle = c.color;
      ctx.beginPath();
      ctx.arc(c.x * W, c.y * H, c.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  _drawClouds(ctx, W, H, time, scrollZ, isDay2) {
    for (const cl of this.clouds) {
      const drift = Math.sin(time * 0.25 + cl.x * 10) * 14;
      const sway = (scrollZ * (cl.layer === 1 ? 8 : 3)) % 60;
      const cx = cl.x * W + drift;
      const cy = cl.y * H + (cl.layer === 1 ? sway * 0.25 : 0);

      // Cloud shadow base
      ctx.fillStyle = isDay2 ? 'rgba(72, 46, 98, 0.85)' : 'rgba(120, 74, 114, 0.78)';
      this._cloudCluster(ctx, cx, cy + 12, cl.r);
      // Warm sunset rim highlight
      ctx.fillStyle = cl.y > 0.5
        ? (isDay2 ? 'rgba(218, 128, 128, 0.86)' : 'rgba(255, 198, 140, 0.9)')
        : (isDay2 ? 'rgba(116, 76, 134, 0.72)' : 'rgba(182, 118, 146, 0.78)');
      this._cloudCluster(ctx, cx, cy, cl.r * 0.95);
      // Bright cream puff tops
      ctx.fillStyle = cl.y > 0.5 ? 'rgba(255, 228, 174, 0.55)' : 'rgba(255, 210, 182, 0.35)';
      this._cloudCluster(ctx, cx, cy - 12, cl.r * 0.68);
    }
  }

  _cloudCluster(ctx, x, y, r) {
    const puffs = [
      [x, y, r * 0.58],
      [x - r * 0.48, y + r * 0.14, r * 0.42],
      [x + r * 0.48, y + r * 0.12, r * 0.45],
      [x - r * 0.22, y - r * 0.22, r * 0.36],
      [x + r * 0.24, y - r * 0.18, r * 0.34]
    ];
    for (const [px, py, pr] of puffs) {
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawFinishArch(ctx, vx, vy, bx, by, distance) {
    if (distance < 65) return;
    const p = Math.max(0.02, Math.min(1, (distance - 65) / 35));
    const ease = p * p;
    const x = vx + (bx - vx) * ease * 0.45;
    const y = vy + (by - vy) * ease * 0.42;
    const scale = 0.2 + ease * 1.5;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    // Glowing golden finish gate!
    ctx.strokeStyle = '#ffdf6b';
    ctx.lineWidth = 10;
    ctx.shadowColor = '#ffbe4d';
    ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.arc(0, 0, 72, Math.PI, 0);
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.fillStyle = '#1b112c';
    roundRect(ctx, -46, -98, 92, 26, 8);
    ctx.fill();
    ctx.strokeStyle = '#ffdf6b';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#fff5be';
    ctx.font = '800 13px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FINISH!', 0, -81);
    ctx.restore();
  }

  _drawInfiniteRope(ctx, vx, vy, bx, by, engine) {
    const urgent = engine.state === 'playing' && engine.timeLeft < 8;
    const segs = 34;

    // Soft rope shadow
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(20, 10, 32, 0.35)';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(bx + 6, by + 12);
    ctx.lineTo(vx, vy + 4);
    ctx.stroke();
    ctx.restore();

    // Segmented perspective braided rope rushing toward player!
    const phase = (engine.scrollZ * 3.8) % 1;
    for (let i = 0; i < segs; i++) {
      const t0 = i / segs;
      const t1 = (i + 1) / segs;
      // Exponential depth curve for dramatic infinite sky perspective
      const p0 = Math.pow(t0, 2.2);
      const p1 = Math.pow(t1, 2.2);
      const vib = urgent ? Math.sin(engine.time * 42 + i) * 2.5 * p0 : 0;

      const x0 = vx + (bx - vx) * p0 + vib;
      const y0 = vy + (by - vy) * p0;
      const x1 = vx + (bx - vx) * p1 + vib;
      const y1 = vy + (by - vy) * p1;
      const w = 1.6 + p1 * 18;

      // Dark ink border
      ctx.strokeStyle = '#1b112c';
      ctx.lineWidth = w + 3.5;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      // Braided alternating golden-brown & tan rope fibers
      const stripe = Math.floor(i - phase * 6) % 2 === 0;
      ctx.strokeStyle = urgent && i < 12
        ? (stripe ? '#ff5d6c' : '#ff9b54')
        : (stripe ? '#c9935f' : '#8f5d38');
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
  }

  _drawTethers(ctx, W, H, engine) {
    const runnerX = W * 0.49 + engine.balance * 48;
    const runnerY = H * 0.56;
    for (const e of engine.entities) {
      if (!e.active || e.dismissed || e.ambient) continue;
      if (e.kind !== 'reel' && e.kind !== 'call') continue;
      const ex = W * (0.5 + e.xNorm * 0.46);
      const ey = H * (0.48 + e.yNorm * 0.55);

      ctx.save();
      ctx.strokeStyle = e.side < 0 ? 'rgba(255, 79, 151, 0.45)' : 'rgba(255, 160, 64, 0.45)';
      ctx.lineWidth = e.kind === 'call' ? 4 : 2.5;
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = -engine.time * 48;
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.quadraticCurveTo((ex + runnerX) * 0.5, ey - 35, runnerX + e.side * 90, runnerY - 22);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawEntity(ctx, W, H, e, time) {
    const appear = Math.min(1, e.age * 4);
    const fadeOut = e.dismissed ? 0 : (e.age > e.life - 0.7 ? Math.max(0, (e.life - e.age) / 0.7) : 1);
    const alpha = appear * fadeOut;
    if (alpha <= 0.02) return;

    const bob = Math.sin(time * 3.1 + e.id * 1.9) * 8;
    const x = W * (0.5 + e.xNorm * 0.46);
    const y = H * (0.47 + e.yNorm * 0.55) + bob;
    const scale = (0.72 + Math.min(0.42, e.z * 0.36)) * (0.8 + appear * 0.2);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    if (e.kind === 'reel') {
      this._drawReelCard(ctx, e, time);
    } else if (e.kind === 'call') {
      this._drawCallCard(ctx, e, time);
    } else if (e.kind === 'alarm') {
      this._drawAlarmCard(ctx, e, time);
    } else if (e.kind === 'meme') {
      this._drawMemeFeedCard(ctx, e, time);
    } else if (e.kind === 'coffee') {
      this._drawCoffeeCard(ctx, e, time);
    }

    ctx.restore();
  }

  _drawSpeechBubble(ctx, text, bx, by, tailDir = -1, bg = '#fff9ec') {
    ctx.save();
    ctx.font = '800 13.5px "Fredoka", sans-serif';
    const w = Math.max(92, ctx.measureText(text).width + 24);
    const h = 34;
    const x = bx - w / 2;
    const y = by - h / 2;

    // Shadow
    ctx.fillStyle = '#1b112c';
    roundRect(ctx, x + 3, y + 3, w, h, 14);
    ctx.fill();

    // Bubble fill
    ctx.fillStyle = bg;
    roundRect(ctx, x, y, w, h, 14);
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1b112c';
    ctx.stroke();

    // Pointer tail
    ctx.beginPath();
    ctx.moveTo(bx + tailDir * 14, y + h - 1);
    ctx.lineTo(bx + tailDir * 28, y + h + 12);
    ctx.lineTo(bx + tailDir * 2, y + h - 1);
    ctx.closePath();
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1b112c';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx, by + 1);
    ctx.restore();
  }

  _drawReelCard(ctx, e, time) {
    // Glowing neon pink/purple vertical short-video Reel card
    const tilt = -0.1 + Math.sin(time * 2.2 + e.id) * 0.04;
    ctx.rotate(tilt);

    ctx.save();
    ctx.shadowColor = '#ff3f8e';
    ctx.shadowBlur = 22;
    const g = ctx.createLinearGradient(-44, -76, 44, 76);
    if (e.style === 'reel_violet') {
      g.addColorStop(0, '#9b5cff');
      g.addColorStop(1, '#ff4f97');
    } else if (e.style === 'reel_sunset') {
      g.addColorStop(0, '#ff6d70');
      g.addColorStop(1, '#843bff');
    } else {
      g.addColorStop(0, '#ff4fa3');
      g.addColorStop(1, '#6f32ff');
    }
    roundRect(ctx, -46, -80, 92, 160, 15);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();

    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#fff6fc';
    roundRect(ctx, -46, -80, 92, 160, 15);
    ctx.stroke();

    // Mini inner video scene silhouette
    ctx.fillStyle = 'rgba(20, 10, 36, 0.32)';
    roundRect(ctx, -38, -68, 76, 122, 10);
    ctx.fill();

    // Animated dancing dot/circle highlight inside Reel
    ctx.fillStyle = 'rgba(255, 224, 155, 0.35)';
    ctx.beginPath();
    ctx.arc(Math.sin(time * 4 + e.id) * 14, -8 + Math.cos(time * 3) * 10, 22, 0, Math.PI * 2);
    ctx.fill();

    // Glossy play button triangle
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.arc(0, -8, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff3f8e';
    ctx.beginPath();
    ctx.moveTo(-5, -16);
    ctx.lineTo(10, -8);
    ctx.lineTo(-5, 0);
    ctx.closePath();
    ctx.fill();

    // Right-side heart/comment icons
    ctx.fillStyle = '#fff';
    ctx.font = '700 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('♥', 28, 10);
    ctx.fillText('💬', 28, 28);
    ctx.fillText('➤', 28, 45);

    // Floating mini emojis around the reel!
    ctx.font = '22px serif';
    ctx.fillText('😂', -56, -54 + Math.sin(time * 5 + e.id) * 4);
    ctx.fillText('❤️', 52, -46 + Math.cos(time * 4 + e.id) * 5);
    ctx.fillText('😍', -52, 54);

    // Bold comic bubble on top!
    this._drawSpeechBubble(ctx, e.text, 0, -104, 1, '#fff9ec');
  }

  _drawCallCard(ctx, e, time) {
    const ring = Math.sin(time * 24) * 0.08;
    ctx.rotate(ring);

    ctx.save();
    ctx.shadowColor = '#ff4fa3';
    ctx.shadowBlur = 28;
    const g = ctx.createLinearGradient(-56, -84, 56, 84);
    g.addColorStop(0, '#ff86b6');
    g.addColorStop(1, '#5d3fd3');
    roundRect(ctx, -56, -84, 112, 168, 18);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = '#fff8ee';
    ctx.lineWidth = 4;
    roundRect(ctx, -56, -84, 112, 168, 18);
    ctx.stroke();

    // Avatar circle
    ctx.fillStyle = '#ffe3ec';
    ctx.beginPath();
    ctx.arc(0, -34, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1b112c';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.font = '28px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(e.side < 0 ? '📱' : '📞', 0, -33);

    // Caller text
    ctx.fillStyle = '#fff';
    ctx.font = '800 11.5px Fredoka, sans-serif';
    ctx.fillText(e.caller, 0, 8);

    // Red decline & green accept visual pills
    ctx.fillStyle = '#6ef09c';
    ctx.beginPath();
    ctx.arc(-24, 48, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff4757';
    ctx.beginPath();
    ctx.arc(24, 48, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1b112c';
    ctx.font = '900 12px sans-serif';
    ctx.fillText('✓', -24, 49);
    ctx.fillStyle = '#fff';
    ctx.fillText('✕', 24, 49);

    this._drawSpeechBubble(ctx, e.text, 0, -108, -e.side, '#fff3f8');
  }

  _drawAlarmCard(ctx, e, time) {
    const shake = Math.sin(time * 28 + e.id) * 0.14;
    ctx.rotate(shake);

    // Retro comic alarm clock!
    ctx.save();
    ctx.shadowColor = '#ff5757';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#ff6b57';
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.lineWidth = 4;
    ctx.strokeStyle = '#1b112c';
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.stroke();

    // Alarm bells
    ctx.fillStyle = '#ffd15c';
    ctx.beginPath();
    ctx.arc(-34, -36, 15, 0, Math.PI * 2);
    ctx.arc(34, -36, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Clock face
    ctx.fillStyle = '#fff8eb';
    ctx.beginPath();
    ctx.arc(0, 0, 33, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Spinning hands
    ctx.strokeStyle = '#1b112c';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(time * 10) * 18, Math.sin(time * 10) * 18);
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(time * 2) * 12, Math.sin(time * 2) * 12);
    ctx.stroke();

    // Ring ticks
    ctx.strokeStyle = '#ffdf6b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-54, -48); ctx.lineTo(-64, -56);
    ctx.moveTo(54, -48); ctx.lineTo(64, -56);
    ctx.stroke();

    this._drawSpeechBubble(ctx, e.text, 0, -76, -1, '#fff9ec');
  }

  _drawMemeFeedCard(ctx, e, time) {
    ctx.rotate(0.08 + Math.sin(time * 2 + e.id) * 0.03);
    ctx.save();
    ctx.shadowColor = '#45d1ff';
    ctx.shadowBlur = 18;
    const g = ctx.createLinearGradient(-64, -44, 64, 44);
    g.addColorStop(0, '#4ea8ff');
    g.addColorStop(1, '#79e3ff');
    roundRect(ctx, -64, -46, 128, 92, 13);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = '#e8faff';
    ctx.lineWidth = 3;
    roundRect(ctx, -64, -46, 128, 92, 13);
    ctx.stroke();

    // Cartoon meme card interior bars
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    roundRect(ctx, -52, -34, 104, 48, 8);
    ctx.fill();
    ctx.font = '26px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('😅  ☕  💻', 0, -10);

    ctx.fillStyle = 'rgba(18, 22, 48, 0.72)';
    roundRect(ctx, -48, 22, 62, 10, 5);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '800 11px sans-serif';
    ctx.fillText('99+', 36, 28);

    this._drawSpeechBubble(ctx, e.text, 0, -74, -1, '#fff9ec');
  }

  _drawCoffeeCard(ctx, e, time) {
    ctx.rotate(Math.sin(time * 4) * 0.08);
    ctx.save();
    ctx.shadowColor = '#ffbe4d';
    ctx.shadowBlur = 22;
    ctx.fillStyle = '#fff8ea';
    roundRect(ctx, -34, -20, 68, 54, 14);
    ctx.fill();
    ctx.restore();

    ctx.lineWidth = 4;
    ctx.strokeStyle = '#1b112c';
    roundRect(ctx, -34, -20, 68, 54, 14);
    ctx.stroke();

    // Handle
    ctx.beginPath();
    ctx.arc(34, 6, 14, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();

    // Overflowing coffee splash
    ctx.fillStyle = '#6f3e24';
    ctx.beginPath();
    ctx.ellipse(0, -18, 30, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Steam lines
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 14, -34);
      ctx.quadraticCurveTo(i * 14 + Math.sin(time * 6 + i) * 6, -48, i * 14, -60);
      ctx.stroke();
    }

    this._drawSpeechBubble(ctx, 'COFFEE +3s', 0, -82, -1, '#ffe59c');
  }

  _drawRunner(ctx, vx, vy, bx, by, W, H, engine) {
    // Runner stands on the braided rope around 42% up from bottom
    const ropeT = 0.60;
    const footX = vx + (bx - vx) * Math.pow(ropeT, 2.2);
    const footY = vy + (by - vy) * Math.pow(ropeT, 2.2);

    const leanAngle = engine.balance * 0.58 + (engine.outcome === 'fall_left' ? -engine.fallProgress * 1.4 : engine.outcome === 'fall_right' ? engine.fallProgress * 1.4 : 0);
    const fallDropY = engine.outcome && engine.outcome !== 'win' ? engine.fallProgress * engine.fallProgress * H * 0.62 : 0;
    const fallShiftX = engine.outcome === 'fall_left' ? -engine.fallProgress * 190 : engine.outcome === 'fall_right' ? engine.fallProgress * 190 : 0;

    const strideSpeed = engine.state === 'playing' ? (engine.input.sprint ? 14 : 7.5) : 3.2;
    const stride = Math.sin(engine.time * strideSpeed);
    const bounce = Math.abs(stride) * (engine.input.sprint ? 9 : 4);
    const scale = Math.min(W, H) / 690;

    ctx.save();
    ctx.translate(footX + fallShiftX, footY + fallDropY - bounce * scale);
    ctx.scale(scale, scale);
    ctx.rotate(leanAngle);

    // ---- Legs & colorful sneakers ----
    const leftLift = Math.max(0, stride) * 18;
    const rightLift = Math.max(0, -stride) * 18;

    const drawLeg = (hipX, lift, isLeft) => {
      ctx.strokeStyle = '#1b112c';
      ctx.lineWidth = 4;
      // Cargo pants leg
      ctx.fillStyle = isLeft ? '#535f51' : '#657262';
      ctx.beginPath();
      ctx.moveTo(hipX - 13, -108);
      ctx.lineTo(hipX + 13, -108);
      ctx.lineTo(hipX + 11, -24 - lift);
      ctx.lineTo(hipX - 11, -24 - lift);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sneaker
      ctx.fillStyle = '#fff8ea';
      roundRect(ctx, hipX - 12, -26 - lift, 26, 22, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = isLeft ? '#ffbe4d' : '#ff5e93';
      ctx.fillRect(hipX - 10, -14 - lift, 22, 7);
    };
    drawLeg(-15, leftLift, true);
    drawLeg(15, rightLift, false);

    // ---- Long flexing bamboo balance pole ----
    const poleJitter = (Math.random() - 0.5) * engine.poleShake * 4.5;
    const poleHalf = 285;
    const p0x = -poleHalf;
    const p0y = -124 + engine.poleFlex * 60 + poleJitter;
    const p1x = 0;
    const p1y = -212;
    const p2x = poleHalf;
    const p2y = -124 - engine.poleFlex * 60 - poleJitter;

    const bezAt = (t) => {
      const mt = 1 - t;
      return {
        x: mt * mt * p0x + 2 * mt * t * p1x + t * t * p2x,
        y: mt * mt * p0y + 2 * mt * t * p1y + t * t * p2y
      };
    };

    ctx.save();
    // Bamboo pole dark outline
    ctx.strokeStyle = '#1b112c';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p0x, p0y);
    ctx.quadraticCurveTo(p1x, p1y, p2x, p2y);
    ctx.stroke();

    // Golden-tan bamboo fill
    ctx.strokeStyle = '#d4a66a';
    ctx.lineWidth = 8.5;
    ctx.beginPath();
    ctx.moveTo(p0x, p0y);
    ctx.quadraticCurveTo(p1x, p1y, p2x, p2y);
    ctx.stroke();

    // Bamboo highlight & segments
    ctx.strokeStyle = '#f2d39c';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([28, 16]);
    ctx.beginPath();
    ctx.moveTo(p0x + 8, p0y - 2);
    ctx.quadraticCurveTo(p1x, p1y - 3, p2x - 8, p2y - 2);
    ctx.stroke();
    ctx.restore();

    // ---- Arms gripping the exact bamboo curve points ----
    const lh = bezAt(0.32);
    const rh = bezAt(0.68);
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#1b112c';
    ctx.fillStyle = '#33344d'; // dark hoodie sleeves
    ctx.beginPath();
    ctx.moveTo(-26, -180);
    ctx.lineTo(lh.x, lh.y - 8);
    ctx.lineTo(lh.x + 4, lh.y + 10);
    ctx.lineTo(-26, -156);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(26, -180);
    ctx.lineTo(rh.x, rh.y - 8);
    ctx.lineTo(rh.x - 4, rh.y + 10);
    ctx.lineTo(26, -156);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Hands locked to bamboo pole
    ctx.fillStyle = '#d99b78';
    ctx.beginPath();
    ctx.arc(lh.x, lh.y, 9.5, 0, Math.PI * 2);
    ctx.arc(rh.x, rh.y, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // ---- Hoodie Torso ----
    ctx.fillStyle = '#2d314b';
    roundRect(ctx, -35, -196, 70, 96, 22);
    ctx.fill();
    ctx.stroke();

    // Hoodie hood rim on upper back
    ctx.fillStyle = '#3c4060';
    ctx.beginPath();
    ctx.ellipse(0, -192, 24, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sunset rim highlight on hoodie shoulders
    ctx.strokeStyle = 'rgba(255, 200, 128, 0.75)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-26, -190);
    ctx.quadraticCurveTo(0, -201, 26, -190);
    ctx.stroke();

    // ---- Canvas Backpack ----
    ctx.strokeStyle = '#1b112c';
    ctx.lineWidth = 4;
    ctx.fillStyle = '#99806c';
    roundRect(ctx, -27, -182, 54, 68, 16);
    ctx.fill();
    ctx.stroke();
    // Pocket
    ctx.fillStyle = '#b49a84';
    roundRect(ctx, -20, -144, 40, 24, 8);
    ctx.fill();
    ctx.stroke();
    // Straps
    ctx.fillStyle = '#53453d';
    ctx.fillRect(-26, -192, 8, 22);
    ctx.fillRect(18, -192, 8, 22);

    // ---- Neck & Head (back-view stylized hair) ----
    ctx.fillStyle = '#d99b78';
    ctx.fillRect(-9, -208, 18, 14);
    ctx.strokeRect(-9, -208, 18, 14);

    ctx.fillStyle = '#e0a580';
    ctx.beginPath();
    ctx.arc(0, -225, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Back-of-head messy dark hair covering most of the head
    ctx.fillStyle = '#24181e';
    ctx.beginPath();
    ctx.arc(0, -228, 23, Math.PI * 0.78, Math.PI * 2.22);
    ctx.lineTo(14, -211);
    ctx.lineTo(5, -216);
    ctx.lineTo(-2, -208);
    ctx.lineTo(-10, -216);
    ctx.lineTo(-18, -210);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle sunset rim light across hair crown
    ctx.strokeStyle = 'rgba(255, 206, 134, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -228, 19, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // Panic sweat drops when close to falling!
    if (Math.abs(engine.balance) > 0.58 && engine.state === 'playing') {
      ctx.fillStyle = '#7bf0ff';
      const sOff = (engine.time * 40) % 14;
      ctx.beginPath();
      ctx.arc(-28, -232 + sOff, 5, 0, Math.PI * 2);
      ctx.arc(28, -226 + (sOff * 0.7), 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  _drawSpeedLines(ctx, W, H, time, vx, vy) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 248, 220, 0.25)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + (time * 0.4);
      const r0 = 150 + ((time * 480 + i * 71) % 240);
      const r1 = r0 + 70;
      ctx.beginPath();
      ctx.moveTo(vx + Math.cos(ang) * r0, vy + Math.sin(ang) * r0);
      ctx.lineTo(vx + Math.cos(ang) * r1, vy + Math.sin(ang) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawFrameAccents(ctx, W, H) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 246, 228, 0.5)';
    ctx.lineWidth = 2.5;
    const len = 30;
    const p = 12;
    // Top-left
    ctx.beginPath(); ctx.moveTo(p, p + len); ctx.lineTo(p, p); ctx.lineTo(p + len, p); ctx.stroke();
    // Top-right
    ctx.beginPath(); ctx.moveTo(W - p - len, p); ctx.lineTo(W - p, p); ctx.lineTo(W - p, p + len); ctx.stroke();
    // Bottom-left
    ctx.beginPath(); ctx.moveTo(p, H - p - len); ctx.lineTo(p, H - p); ctx.lineTo(p + len, H - p); ctx.stroke();
    // Bottom-right
    ctx.beginPath(); ctx.moveTo(W - p - len, H - p); ctx.lineTo(W - p, H - p); ctx.lineTo(W - p, H - p - len); ctx.stroke();
    ctx.restore();
  }
}
