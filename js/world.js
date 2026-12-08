/* Dino Rush — background, entities and the obstacle/coin spawner. */
(function () {
  'use strict';

  const NS = window.DinoGame;
  const U = NS.util;
  const C = NS.CONFIG;
  const { clamp, lerp, rand, randInt, choice, smoothstep, mixColor } = U;

  const PX = 2; // virtual pixels per sprite pixel for world entities

  // ------------------------------------------------------------- helpers
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function blendPalette(a, b, t) {
    const out = {};
    for (const k in a) {
      const va = a[k];
      const vb = b[k] === undefined ? va : b[k];
      out[k] = typeof va === 'string' && va.charAt(0) === '#' ? mixColor(va, vb, t) : va;
    }
    return out;
  }

  // ---------------------------------------------------------------- sky
  class Sky {
    constructor() {
      this.rnd = mulberry32(1337);
      this.stars = [];
      for (let i = 0; i < 90; i++) {
        this.stars.push({
          x: this.rnd() * C.width,
          y: this.rnd() * 330,
          s: this.rnd() < 0.82 ? 2 : 3,
          tw: this.rnd() * U.TAU,
          sp: 0.6 + this.rnd() * 1.8,
        });
      }
      this.clouds = [];
      for (let i = 0; i < 7; i++) {
        this.clouds.push({
          x: this.rnd() * (C.width + 400),
          y: 40 + this.rnd() * 210,
          s: 0.6 + this.rnd() * 0.9,
          p: 0.05 + this.rnd() * 0.12,
        });
      }
      this.shooting = null;
      this.shootTimer = 4;
      this.auroraPhase = 0;
    }

    update(dt, scroll, nightness) {
      for (let i = 0; i < this.clouds.length; i++) {
        const c = this.clouds[i];
        c.x -= scroll * c.p * dt * 0.5;
        c.x += 6 * dt; // gentle drift
        const wrap = C.width + 400;
        if (c.x < -220) c.x += wrap;
        if (c.x > wrap) c.x -= wrap;
      }
      this.auroraPhase += dt;
      this.shootTimer -= dt;
      if (!this.shooting && nightness > 0.6 && this.shootTimer <= 0) {
        this.shootTimer = 5 + Math.random() * 9;
        this.shooting = {
          x: rand(200, C.width - 100),
          y: rand(20, 160),
          vx: -rand(380, 620),
          vy: rand(150, 260),
          life: 0,
          max: 0.9,
        };
      }
      if (this.shooting) {
        const s = this.shooting;
        s.life += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.life > s.max) this.shooting = null;
      }
    }

    draw(ctx, pal, nightness, dist) {
      const meters = dist / C.pxPerMeter;
      // --- gradient
      const grad = ctx.createLinearGradient(0, 0, 0, C.groundY);
      grad.addColorStop(0, pal.skyTop);
      grad.addColorStop(1, pal.skyBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, C.width, C.groundY + 2);

      // --- stars
      if (nightness > 0.04) {
        for (let i = 0; i < this.stars.length; i++) {
          const s = this.stars[i];
          const tw = 0.55 + 0.45 * Math.sin(this.auroraPhase * s.sp + s.tw);
          ctx.globalAlpha = nightness * tw * 0.95;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(s.x, s.y, s.s, s.s);
        }
        ctx.globalAlpha = 1;
      }

      // --- aurora ribbons (high scores)
      if (nightness > 0.5 && meters > 1200) {
        this.drawAurora(ctx, nightness, meters);
      }

      // --- sun / moon on one shared orbit
      const p = meters / C.cycleMeters;
      const angle = (p % 4) / 4 * U.TAU;
      const sunX = 480 + Math.sin(angle) * 690;
      const sunY = 235 - Math.cos(angle) * 205;
      const moonX = 480 + Math.sin(angle + Math.PI) * 690;
      const moonY = 235 - Math.cos(angle + Math.PI) * 205;

      // sun
      if (sunY < 430) {
        const a = clamp(1 - (sunY - 300) / 130, 0, 1);
        this.disc(ctx, sunX, sunY, 46, '#ffd76a', a * (1 - nightness * 0.85), 0.22);
      }
      // moon
      if (moonY < 440 && nightness > 0.15) {
        const a = clamp(1 - (moonY - 300) / 140, 0, 1) * nightness;
        this.disc(ctx, moonX, moonY, 38, '#f7f3db', a, 0.3);
        ctx.globalAlpha = a * 0.9;
        ctx.fillStyle = 'rgba(180,185,205,0.55)';
        ctx.fillRect(moonX - 12, moonY - 6, 9, 8);
        ctx.fillRect(moonX + 6, moonY + 8, 7, 7);
        ctx.fillRect(moonX - 2, moonY + 16, 6, 5);
        ctx.globalAlpha = 1;
      }

      // --- clouds
      for (let i = 0; i < this.clouds.length; i++) this.drawCloud(ctx, this.clouds[i], pal, nightness);

      // --- shooting star
      if (this.shooting) {
        const s = this.shooting;
        const t = s.life / s.max;
        ctx.globalAlpha = (1 - t) * 0.9;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * 0.09, s.y - s.vy * 0.09);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    disc(ctx, x, y, r, color, alpha, glow) {
      if (alpha <= 0.01) return;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, U.TAU);
      ctx.fill();
      if (glow) {
        const g = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 3.2);
        g.addColorStop(0, color);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.globalAlpha = alpha * glow;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, r * 3.2, 0, U.TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    drawCloud(ctx, c, pal, nightness) {
      const s = c.s;
      const w = 74 * s;
      const h = 18 * s;
      // clouds are lit by the sky: white in daylight, softly moon-lit at night
      ctx.globalAlpha = nightness > 0.5 ? 0.32 - nightness * 0.1 : 0.82;
      ctx.fillStyle = nightness > 0.5 ? mixColor(pal.skyBottom, '#b9cbe8', 0.55) : '#ffffff';
      const x = Math.round(c.x);
      const y = Math.round(c.y);
      // pixel-block cloud
      ctx.fillRect(x + w * 0.16, y + h * 0.2, w * 0.62, h * 0.8);
      ctx.fillRect(x + w * 0.34, y, w * 0.36, h * 0.7);
      ctx.fillRect(x, y + h * 0.62, w, h * 0.38);
      ctx.fillRect(x + w * 0.72, y + h * 0.46, w * 0.2, h * 0.5);
      ctx.globalAlpha = 1;
    }

    drawAurora(ctx, nightness, meters) {
      const intensity = clamp((meters - 1200) / 900, 0, 1) * nightness;
      const t = this.auroraPhase;
      const colors = ['rgba(90,255,190,', 'rgba(120,170,255,', 'rgba(190,120,255,'];
      for (let band = 0; band < 3; band++) {
        ctx.beginPath();
        const baseY = 120 + band * 42;
        for (let x = -40; x <= C.width + 40; x += 40) {
          const y = baseY + Math.sin(x * 0.006 + t * 0.6 + band) * 26 + Math.sin(x * 0.017 + t * 0.9) * 10;
          if (x === -40) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = colors[band] + (0.16 * intensity).toFixed(3) + ')';
        ctx.lineWidth = 26 - band * 4;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    }
  }

  // ----------------------------------------------------------- mountains
  class Ridge {
    constructor(seed, opts) {
      this.rnd = mulberry32(seed);
      this.period = opts.period;
      this.base = opts.base;
      this.colorKey = opts.colorKey;
      this.parallax = opts.parallax;
      this.seedPoints = opts.seedPoints;
      this.points = [];
      let x = 0;
      while (x < this.period) {
        const step = opts.step[0] + this.rnd() * (opts.step[1] - opts.step[0]);
        const h = opts.height[0] + this.rnd() * (opts.height[1] - opts.height[0]);
        this.points.push({ x, h });
        x += step;
      }
      this.points.push({ x: this.period, h: this.points[0].h });
    }

    draw(ctx, pal, scroll) {
      const off = -(scroll * this.parallax) % this.period;
      ctx.fillStyle = pal[this.colorKey];
      for (let rep = 0; rep < 3; rep++) {
        const ox = off + rep * this.period;
        if (ox > C.width || ox + this.period < 0) continue;
        ctx.beginPath();
        ctx.moveTo(ox, this.base);
        for (let i = 0; i < this.points.length; i++) {
          const p = this.points[i];
          ctx.lineTo(ox + p.x, this.base - p.h);
        }
        ctx.lineTo(ox + this.period, this.base);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // --------------------------------------------------------------- ground
  class Ground {
    constructor() {
      this.rnd = mulberry32(99);
      this.details = [];
      for (let i = 0; i < 120; i++) {
        this.details.push({
          x: this.rnd() * 2400,
          y: this.rnd(),
          w: 2 + Math.floor(this.rnd() * 8),
          kind: this.rnd() < 0.72 ? 'pebble' : 'tuft',
        });
      }
      this.period = 2400;
    }

    draw(ctx, pal, scroll) {
      // ground body
      ctx.fillStyle = pal.ground;
      ctx.fillRect(0, C.groundY, C.width, C.height - C.groundY);
      // bright line where the dino runs
      ctx.fillStyle = pal.groundLine;
      ctx.fillRect(0, C.groundY, C.width, 3);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(0, C.groundY + 3, C.width, 2);

      // scrolling pebbles / tufts
      const off = scroll % this.period;
      ctx.save();
      ctx.translate(-off, 0);
      for (let rep = 0; rep < 2; rep++) {
        const ox = rep * this.period;
        for (let i = 0; i < this.details.length; i++) {
          const d = this.details[i];
          const x = ox + d.x;
          if (x < off - 60 || x > off + C.width + 60) continue;
          const y = C.groundY + 12 + d.y * 62;
          ctx.fillStyle = pal.groundLine;
          if (d.kind === 'pebble') {
            ctx.fillRect(x, Math.round(y), d.w, 3);
            ctx.fillRect(x + 1, Math.round(y) + 3, d.w - 2, 1);
          } else {
            ctx.fillRect(x, Math.round(y), 2, 9);
            ctx.fillRect(x + 3, Math.round(y) - 3, 2, 12);
            ctx.fillRect(x + 6, Math.round(y) + 1, 2, 8);
          }
        }
      }
      ctx.restore();
    }
  }

  class Background {
    constructor() {
      this.sky = new Sky();
      this.far = new Ridge(7, {
        period: 1600,
        base: C.groundY + 4,
        colorKey: 'far',
        parallax: 0.1,
        step: [110, 220],
        height: [90, 215],
      });
      this.mid = new Ridge(31, {
        period: 1200,
        base: C.groundY + 4,
        colorKey: 'mid',
        parallax: 0.22,
        step: [110, 210],
        height: [40, 132],
      });
      this.near = new Ridge(77, {
        period: 900,
        base: C.groundY + 4,
        colorKey: 'near',
        parallax: 0.42,
        step: [80, 160],
        height: [14, 54],
      });
      this.ground = new Ground();
      const init = this.paletteFor(0);
      this.pal = init.pal;
      this.nightness = init.nightness;
    }

    paletteFor(dist) {
      const meters = dist / C.pxPerMeter;
      const p = meters / C.cycleMeters;
      const seg = Math.floor(p) % 4;
      const t = p - Math.floor(p);
      const blend = smoothstep((t - 0.58) / 0.42);
      const a = NS.THEMES[NS.THEME_ORDER[seg]];
      const b = NS.THEMES[NS.THEME_ORDER[(seg + 1) % 4]];
      const pal = blendPalette(a, b, blend);
      const nightA = seg === 2 ? 1 : seg === 1 ? 0.25 : seg === 3 ? 0.18 : 0;
      const nextSeg = (seg + 1) % 4;
      const nightB = nextSeg === 2 ? 1 : nextSeg === 1 ? 0.25 : nextSeg === 3 ? 0.18 : 0;
      return { pal, nightness: lerp(nightA, nightB, blend), seg, blend };
    }

    update(dt, scroll, dist) {
      const res = this.paletteFor(dist);
      this.pal = res.pal;
      this.nightness = res.nightness;
      this.sky.update(dt, scroll * 1, this.nightness);
    }

    draw(ctx, scroll, dist) {
      this.sky.draw(ctx, this.pal, this.nightness, dist);
      this.far.draw(ctx, this.pal, scroll);
      this.mid.draw(ctx, this.pal, scroll);
      this.near.draw(ctx, this.pal, scroll);
      this.ground.draw(ctx, this.pal, scroll);
    }
  }

  // ------------------------------------------------------------- entities
  class Entity {
    constructor(x, y, w, h) {
      this.x = x;
      this.y = y;
      this.w = w;
      this.h = h;
      this.dead = false;
      this.spawnT = 0;
    }
    get cx() {
      return this.x + this.w / 2;
    }
    get cy() {
      return this.y + this.h / 2;
    }
    intersects(b, padX = 0, padY = 0) {
      return (
        this.x + padX < b.x + b.w - padX &&
        this.x + this.w - padX > b.x + padX &&
        this.y + padY < b.y + b.h - padY &&
        this.y + this.h - padY > b.y + padY
      );
    }
  }

  class Obstacle extends Entity {
    constructor(type, kind, x, y, w, h) {
      super(x, y, w, h);
      this.type = type;
      this.kind = kind;
      this.passed = false;
      this.nearMissed = false;
      this.frame = 0;
      this.flapT = Math.random() * 2;
      this.vx = 0;
      this.vy = 0;
      this.spin = 0;
      this.hit = false;
      this.deadBird = 0;
      this.tinted = 0;
    }
  }

  class Coin extends Entity {
    constructor(x, y, pattern = 'single') {
      super(x, y, 22, 22);
      this.phase = Math.random() * U.TAU;
      this.taken = false;
      this.magnet = false;
      this.vx = 0;
      this.vy = 0;
      this.collectT = 0;
      this.pattern = pattern;
    }
  }

  class PowerUp extends Entity {
    constructor(kind, x, y) {
      super(x, y, 40, 40);
      this.kind = kind;
      this.phase = Math.random() * U.TAU;
      this.taken = false;
    }
  }

  class Particle {
    constructor(x, y, vx, vy, life, size, color, opts = {}) {
      this.x = x;
      this.y = y;
      this.vx = vx;
      this.vy = vy;
      this.life = life;
      this.max = life;
      this.size = size;
      this.color = color;
      this.gravity = opts.gravity == null ? 900 : opts.gravity;
      this.drag = opts.drag == null ? 0.0 : opts.drag;
      this.shape = opts.shape || 'square';
      this.rot = opts.rot || 0;
      this.spin = opts.spin || 0;
      this.fade = opts.fade !== false;
      this.dead = false;
    }
    update(dt) {
      this.life -= dt;
      if (this.life <= 0) this.dead = true;
      this.vy += this.gravity * dt;
      if (this.drag) {
        const d = Math.pow(1 - this.drag, dt * 60);
        this.vx *= d;
        this.vy *= d;
      }
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.rot += this.spin * dt;
    }
    draw(ctx) {
      const t = clamp(this.life / this.max, 0, 1);
      ctx.globalAlpha = this.fade ? t : 1;
      ctx.fillStyle = this.color;
      if (this.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * t, 0, U.TAU);
        ctx.fill();
      } else if (this.shape === 'spark') {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rot);
        ctx.fillRect(-this.size, -this.size * 0.28, this.size * 2, this.size * 0.56);
        ctx.restore();
      } else {
        const s = this.size * (0.4 + t * 0.6);
        ctx.fillRect(this.x - s / 2, this.y - s / 2, s, s);
      }
      ctx.globalAlpha = 1;
    }
  }

  class FloatText {
    constructor(text, x, y, color, opts = {}) {
      this.text = text;
      this.x = x;
      this.y = y;
      this.color = color;
      this.life = opts.life || 0.9;
      this.max = this.life;
      this.vy = opts.vy == null ? -70 : opts.vy;
      this.size = opts.size || 20;
      this.bold = opts.bold !== false;
      this.dead = false;
      this.wobble = Math.random() * U.TAU;
    }
    update(dt) {
      this.life -= dt;
      if (this.life <= 0) this.dead = true;
      this.y += this.vy * dt;
      this.vy *= Math.pow(0.9, dt * 60);
      this.wobble += dt * 6;
    }
    draw(ctx) {
      const t = clamp(this.life / this.max, 0, 1);
      ctx.globalAlpha = t < 0.35 ? t / 0.35 : 1;
      ctx.font = (this.bold ? '700 ' : '500 ') + this.size + 'px "Outfit", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(10,20,30,0.25)';
      ctx.strokeText(this.text, this.x, this.y);
      ctx.fillStyle = this.color;
      ctx.fillText(this.text, this.x, this.y + (1 - t) * -6);
      ctx.globalAlpha = 1;
    }
  }

  // -------------------------------------------------------------- spawner
  const CACTUS = {
    small: { w: 22, h: 44 },
    big: { w: 34, h: 80 },
    triple: { w: 60, h: 52 },
  };

  class Spawner {
    constructor() {
      this.reset();
    }

    reset() {
      this.obstacles = [];
      this.coins = [];
      this.powerups = [];
      this.t = 0;
      this.nextObstacle = 2.6;
      this.nextCoin = 1.6;
      this.nextPower = 13 + Math.random() * 6;
      this.lastKind = '';
      this.lastX = C.width;
      this.meteorEvent = 0;
      this.meteorNext = 0;
      this.meteorDone = 0;
      this.warn = 0;
      this.eventReady = false;
    }

    difficulty(score) {
      // ramp on metres travelled, not on score (coins inflate score fast)
      return clamp(score / 1500, 0, 1);
    }

    update(dt, game) {
      this.t += dt;
      const speed = game.speed;
      const score = game.score;
      const diff = this.difficulty(score);

      // --- obstacle scheduling
      this.nextObstacle -= dt;
      if (this.nextObstacle <= 0) {
        const gap = lerp(C.baseGap, C.minGap, diff) * rand(0.95, 1.3);
        this.nextObstacle = Math.max(0.34, gap / speed);
        this.spawnObstacle(game, diff);
      }

      // --- coin scheduling
      this.nextCoin -= dt;
      if (this.nextCoin <= 0) {
        this.nextCoin = rand(2.4, 4.6) * lerp(1.15, 0.8, diff);
        this.spawnCoins(game);
      }

      // --- power-up scheduling
      this.nextPower -= dt;
      if (this.nextPower <= 0) {
        this.nextPower = rand(15, 23);
        this.spawnPower(game);
      }

      // --- meteor event (late game)
      if (score > 900 && !this.eventReady) this.eventReady = true;
      if (this.eventReady && this.meteorDone < 2) {
        this.meteorNext -= dt;
        if (this.meteorNext <= 0) {
          if (this.warn <= 0) {
            this.warn = 1.7;
            game.hudNotice('METEOR SHOWER', 1.6);
          }
          this.warn -= dt;
          if (this.warn < 0.6 && this.meteorEvent <= 0) {
            this.meteorEvent = 1.1;
            this.meteorBurst = 3 + Math.floor(diff * 3);
            this.meteorGap = 0;
            this.meteorDone++;
            this.meteorNext = rand(35, 55);
          }
        }
        if (this.meteorEvent > 0) {
          this.meteorEvent -= dt;
          this.meteorGap -= dt;
          if (this.meteorGap <= 0 && this.meteorBurst > 0) {
            this.meteorGap = rand(0.28, 0.5);
            this.meteorBurst--;
            this.spawnMeteor(game);
          }
        } else if (this.warn > 0) {
          this.warn -= dt;
        }
      }

      this.updateEntities(dt, game);
    }

    updateEntities(dt, game) {
      const speed = game.speed;
      const scroll = game.worldSpeed;

      for (let i = this.obstacles.length - 1; i >= 0; i--) {
        const o = this.obstacles[i];
        o.spawnT += dt;
        if (o.type === 'bird') {
          o.flapT += dt;
          o.frame = Math.floor(o.flapT * 7) % 2;
          o.x -= (speed + o.vx) * dt;
          // oscillate around the tier height instead of integrating the sine,
          // which would slowly walk the bird out of its lane
          o.y = o.baseY + Math.sin(o.spawnT * 2.4 + o.phase) * 5;
        } else if (o.type === 'meteor') {
          o.x -= (speed * 0.35 + o.vx) * dt;
          o.y += o.vy * dt;
          o.spin += dt * 6;
          if (o.y + o.h >= C.groundY - 6) {
            game.meteorImpact(o);
            this.obstacles.splice(i, 1);
            continue;
          }
        } else {
          o.x -= speed * dt;
        }
        if (o.deadBird > 0) {
          o.deadBird -= dt;
          o.y += 260 * dt;
          o.spin += dt * 10;
          if (o.deadBird <= 0 || o.y > C.height) this.obstacles.splice(i, 1);
          continue;
        }
        if (o.x + o.w < -80) {
          this.obstacles.splice(i, 1);
          continue;
        }
        if (!o.passed && o.x + o.w < game.dino.x) {
          o.passed = true;
          game.onObstaclePassed(o);
        }
        if (o.tinted > 0) o.tinted -= dt;
      }

      for (let i = this.coins.length - 1; i >= 0; i--) {
        const c = this.coins[i];
        c.spawnT += dt;
        if (c.taken) {
          c.collectT -= dt;
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          c.vy += 1400 * dt;
          if (c.collectT <= 0) this.coins.splice(i, 1);
          continue;
        }
        if (c.magnet) {
          const dx = game.dino.cx - c.cx;
          const dy = game.dino.cy - c.cy;
          const d = Math.hypot(dx, dy) || 1;
          const pull = 1500 / Math.max(60, d);
          c.x += (dx / d) * pull * dt * 60;
          c.y += (dy / d) * pull * dt * 60;
        } else {
          c.x -= speed * dt;
        }
        if (c.x + c.w < -60) this.coins.splice(i, 1);
      }

      for (let i = this.powerups.length - 1; i >= 0; i--) {
        const p = this.powerups[i];
        p.spawnT += dt;
        p.x -= speed * dt;
        if (p.x + p.w < -60) this.powerups.splice(i, 1);
      }
    }

    spawnObstacle(game, diff) {
      const s = game.speed;
      // Avoid back-to-back identical obstacles when tight.
      const roll = Math.random();
      let kind;
      if (game.score < 260) {
        kind = U.weighted([
          ['cactusSmall', 6],
          ['cactusDouble', 2],
        ]);
      } else if (game.score < 650) {
        kind = U.weighted([
          ['cactusSmall', 4],
          ['cactusDouble', 3],
          ['cactusBig', 2],
          ['birdLow', 2],
          ['cactusTriple', 1],
        ]);
      } else {
        kind = U.weighted([
          ['cactusSmall', 2.6],
          ['cactusDouble', 3],
          ['cactusBig', 3],
          ['cactusTriple', 2.2],
          ['birdLow', 2.3],
          ['birdMid', 2.2],
          ['birdHigh', 0.9],
          ['combo', 2.2],
        ]);
      }
      if (kind === this.lastKind && roll < 0.4) kind = 'cactusDouble';
      this.lastKind = kind;

      const gapSpeed = s;
      if (kind === 'cactusSmall') {
        this.addCactus('small', C.width + 60, gapSpeed);
      } else if (kind === 'cactusDouble') {
        this.addCactus('small', C.width + 60, gapSpeed);
        this.addCactus('small', C.width + 60 + 30, gapSpeed);
      } else if (kind === 'cactusBig') {
        this.addCactus('big', C.width + 60, gapSpeed);
      } else if (kind === 'cactusTriple') {
        this.addCactus('triple', C.width + 60, gapSpeed);
      } else if (kind === 'birdLow') {
        this.addBird(C.width + 60, 'low');
      } else if (kind === 'birdMid') {
        this.addBird(C.width + 60, 'mid');
      } else if (kind === 'birdHigh') {
        this.addBird(C.width + 60, 'high');
      } else if (kind === 'combo') {
        this.addCactus('small', C.width + 60, gapSpeed);
        this.addBird(C.width + 60 + rand(210, 260), Math.random() < 0.5 ? 'low' : 'mid');
      }
      // keep a little breathing room before coins
      this.nextCoin = Math.max(this.nextCoin, 0.7);
    }

    addCactus(kind, x, speed) {
      const dim = CACTUS[kind];
      const o = new Obstacle('cactus', kind, x, C.groundY - dim.h, dim.w, dim.h);
      o.phase = Math.random() * U.TAU;
      this.obstacles.push(o);
      return o;
    }

    addBird(x, tier) {
      // Ground is at C.groundY. The dino's hitbox spans ~groundY-42..groundY-4
      // standing and groundY-26..groundY-2 ducking; a bird box is
      // (y + 9)..(y + 39).
      //   low  -> clips a standing dino, clears a ducking one  (duck!)
      //   mid  -> ground-hugging, clips both                   (jump!)
      //   high -> harmless flyover, pure spectacle
      const o = new Obstacle('bird', tier, x, 0, 64, 48);
      if (tier === 'low') o.y = C.groundY - 66;
      else if (tier === 'mid') o.y = C.groundY - 42;
      else o.y = C.groundY - 215;
      o.baseY = o.y; // bobbing oscillates around this, never drifts
      o.phase = Math.random() * U.TAU;
      o.vx = rand(20, 70);
      this.obstacles.push(o);
      return o;
    }

    spawnMeteor(game) {
      const o = new Obstacle('meteor', 'meteor', C.width + rand(20, 260), -80, 54, 54);
      o.vy = rand(320, 460);
      o.vx = rand(40, 120);
      o.phase = Math.random() * U.TAU;
      o.spin = Math.random() * U.TAU;
      this.obstacles.push(o);
    }

    spawnCoins(game) {
      const speed = game.speed;
      const ground = C.groundY;
      const patterns = ['line', 'arc', 'wave', 'air'];
      const pattern = U.weighted([
        ['line', 3],
        ['arc', 3],
        ['wave', 2],
        ['air', game.score > 400 ? 2 : 0],
      ]);
      const x0 = C.width + rand(40, 140);
      const n = pattern === 'air' ? randInt(4, 7) : randInt(4, 7);
      const count = pattern === 'line' ? randInt(3, 6) : n;

      if (pattern === 'line') {
        const y = ground - 70;
        for (let i = 0; i < count; i++) this.addCoin(x0 + i * 42, y);
      } else if (pattern === 'arc') {
        const baseY = ground - 46;
        const peak = rand(150, 200);
        for (let i = 0; i < count; i++) {
          const t = count === 1 ? 0.5 : i / (count - 1);
          const y = baseY - Math.sin(t * Math.PI) * peak;
          this.addCoin(x0 + i * 42, y);
        }
      } else if (pattern === 'wave') {
        for (let i = 0; i < count + 2; i++) {
          const y = ground - 92 + Math.sin(i * 1.1) * 46;
          this.addCoin(x0 + i * 40, y);
        }
      } else {
        // high air line for jetpack / risky jumps
        const y = ground - rand(190, 250);
        for (let i = 0; i < count; i++) this.addCoin(x0 + i * 44, y);
      }
      void speed;
    }

    addCoin(x, y, pattern) {
      const c = new Coin(x, y, pattern);
      this.coins.push(c);
      return c;
    }

    spawnPower(game) {
      const kinds = ['shield', 'magnet', 'boost', 'slow'];
      const kind = U.choice(kinds);
      const y = C.groundY - rand(80, 210);
      this.powerups.push(new PowerUp(kind, C.width + 80, y));
      void game;
    }
  }

  NS.world = {
    PX,
    Sky,
    Ridge,
    Ground,
    Background,
    Entity,
    Obstacle,
    Coin,
    PowerUp,
    Particle,
    FloatText,
    Spawner,
    CACTUS,
    blendPalette,
    mulberry32,
  };
})();
