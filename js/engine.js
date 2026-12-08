/* Dino Rush — game engine: physics, collisions, power-ups, rendering. */
(function () {
  'use strict';

  const NS = window.DinoGame;
  const U = NS.util;
  const C = NS.CONFIG;
  const W = NS.world;
  const { clamp, lerp, rand, randInt, choice, smoothstep } = U;

  // ---------------------------------------------------------------- skins
  const SKINS = [
    { id: 'classic', name: 'Classic', body: '#4a5568', shade: '#2f3846', eye: '#f7fafc', pupil: '#1a202c', glow: '#8fa4c0', cost: 0 },
    { id: 'fern', name: 'Fern', body: '#2f855a', shade: '#22543d', eye: '#f0fff4', pupil: '#12281d', glow: '#68d391', cost: 120 },
    { id: 'ember', name: 'Ember', body: '#c05621', shade: '#8a3b12', eye: '#fffaf0', pupil: '#3b1a06', glow: '#f6ad55', cost: 260 },
    { id: 'frost', name: 'Frost', body: '#4c9fc1', shade: '#2f6d8c', eye: '#ebf8ff', pupil: '#0f2c3a', glow: '#90e0ff', cost: 420 },
    { id: 'neon', name: 'Neon', body: '#d53f8c', shade: '#8e2a5c', eye: '#f0fff4', pupil: '#3d0f25', glow: '#ff7ac6', cost: 650 },
    { id: 'gold', name: '24K', body: '#d69e2e', shade: '#975a16', eye: '#fffff0', pupil: '#3d2c05', glow: '#ffe07a', cost: 1000 },
    { id: 'void', name: 'Void', body: '#553c9a', shade: '#322659', eye: '#e9d8fd', pupil: '#120c24', glow: '#b794f4', cost: 1500 },
  ];

  const POWER_META = {
    shield: { name: 'Shield', color: '#63b3ed', time: C.shieldTime, glyph: 'shield' },
    magnet: { name: 'Magnet', color: '#f6ad55', time: C.magnetTime, glyph: 'coin' },
    boost: { name: 'Rocket', color: '#fc8181', time: C.boostTime, glyph: 'rocket' },
    slow: { name: 'Slow-mo', color: '#b794f4', time: C.slowTime, glyph: 'clock' },
  };

  const CYCLE = C.cycleLength || 9000;

  // ------------------------------------------------------ sprite tinting
  const tintCache = new Map();

  function quantize(color) {
    const m = String(color).match(/\d+/g);
    if (!m) return color;
    const step = 12;
    const r = Math.round(Number(m[0]) / step) * step;
    const g = Math.round(Number(m[1]) / step) * step;
    const b = Math.round(Number(m[2]) / step) * step;
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  function silhouette(key, build) {
    const cacheKey = 'sil:' + key;
    if (tintCache.has(cacheKey)) return tintCache.get(cacheKey);
    const grid = NS.sprites.bank.grid(key, build);
    const S = NS.sprites.SPRITE_SCALE;
    const cv = document.createElement('canvas');
    cv.width = grid.w * S;
    cv.height = grid.h * S;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#ffffff';
    for (let y = 0; y < grid.h; y++) {
      for (let x = 0; x < grid.w; x++) {
        if (grid[y][x] === '.') continue;
        ctx.fillRect(x * S, y * S, S, S);
      }
    }
    tintCache.set(cacheKey, cv);
    return cv;
  }

  function tinted(key, build, color) {
    const q = quantize(color);
    const cacheKey = key + '|' + q;
    if (tintCache.has(cacheKey)) return tintCache.get(cacheKey);
    const sil = silhouette(key, build);
    const cv = document.createElement('canvas');
    cv.width = sil.width;
    cv.height = sil.height;
    const ctx = cv.getContext('2d');
    ctx.drawImage(sil, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = q;
    ctx.fillRect(0, 0, cv.width, cv.height);
    tintCache.set(cacheKey, cv);
    return cv;
  }

  function coloredSprite(key, build, colors) {
    const cacheKey = 'col:' + key + '|' + JSON.stringify(colors);
    if (tintCache.has(cacheKey)) return tintCache.get(cacheKey);
    const grid = NS.sprites.bank.grid(key, build);
    const S = NS.sprites.SPRITE_SCALE;
    const cv = document.createElement('canvas');
    cv.width = grid.w * S;
    cv.height = grid.h * S;
    const ctx = cv.getContext('2d');
    for (let y = 0; y < grid.h; y++) {
      for (let x = 0; x < grid.w; x++) {
        const ch = grid[y][x];
        if (ch === '.') continue;
        ctx.fillStyle = colors[ch] || colors.F || '#fff';
        ctx.fillRect(x * S, y * S, S, S);
      }
    }
    tintCache.set(cacheKey, cv);
    return cv;
  }

  function skinSprite(skin, pose) {
    const key = 'dino:' + skin.id + ':' + pose;
    return coloredSprite(
      key,
      () => (pose === 'duck' || pose === 'duckB' || pose === 'duckDead' ? NS.sprites.dinoDuckGrid(pose === 'duckDead') : NS.sprites.dinoGrid(pose)),
      { F: skin.body, S: skin.shade, E: skin.eye, P: skin.pupil }
    );
  }

  // ----------------------------------------------------------------- dino
  class Dino {
    constructor() {
      this.x = C.dinoX;
      this.reset();
    }

    reset() {
      this.w = C.dinoW * W.PX;
      this.h = C.dinoH * W.PX;
      this.y = C.groundY - this.h;
      this.vy = 0;
      this.onGround = true;
      this.ducking = false;
      this.running = false;
      this.runT = 0;
      this.pose = 'stand';
      this.jumps = 0;
      this.coyote = 0;
      this.jumpBuffer = 0;
      this.dead = false;
      this.deadT = 0;
      this.invuln = 0;
      this.shieldT = 0;
      this.magnetT = 0;
      this.boostT = 0;
      this.slowT = 0;
      this.boostY = 0;
      this.dustT = 0;
      this.blinkT = rand(2, 5);
      this.blink = 0;
      this.squash = 0;
      this.animSpeed = 1;
    }

    get cx() {
      return this.ducking ? this.x + this.dw / 2 : this.x + this.w / 2;
    }

    get cy() {
      return this.ducking ? this.y + this.dh / 2 : this.y + this.h / 2;
    }

    get dw() {
      return C.dinoDuckW * W.PX;
    }

    get dh() {
      return C.dinoDuckH * W.PX;
    }

    hitbox() {
      if (this.boostT > 0) {
        return { x: this.cx - 16, y: this.cy - 14, w: 32, h: 28 };
      }
      if (this.ducking) {
        const y = C.groundY - this.dh;
        return { x: this.x + 12, y: y + 4, w: this.dw - 26, h: this.dh - 6 };
      }
      return { x: this.x + 12, y: this.y + 6, w: this.w - 30, h: this.h - 10 };
    }

    jump(game, isDouble) {
      const vel = isDouble ? C.doubleJumpVel : C.jumpVel;
      this.vy = vel;
      this.onGround = false;
      this.ducking = false;
      this.jumps++;
      this.jumpBuffer = 0;
      this.squash = -1;
      if (isDouble) {
        game.burst(this.cx, this.y + this.h - 6, 10, game.ink, { spread: 150, up: 40, size: 4, life: 0.35 });
        NS.sound.doubleJump();
      } else {
        game.burst(this.cx, this.y + this.h, 8, game.inkSoft, { spread: 90, up: -20, size: 3, life: 0.3 });
        NS.sound.jump();
      }
    }

    update(dt, game, input) {
      const g = C.gravity;
      this.invuln = Math.max(0, this.invuln - dt);
      this.shieldT = Math.max(0, this.shieldT - dt);
      this.magnetT = Math.max(0, this.magnetT - dt);
      this.slowT = Math.max(0, this.slowT - dt);
      this.squash *= Math.pow(0.001, dt);
      this.blinkT -= dt;
      if (this.blinkT <= 0) {
        this.blink = 0.12;
        this.blinkT = rand(2.4, 5.5);
      }
      this.blink = Math.max(0, this.blink - dt);

      if (this.dead) {
        this.deadT += dt;
        this.vy += g * dt;
        this.y += this.vy * dt;
        if (this.y + this.h > C.groundY) {
          this.y = C.groundY - this.h;
          this.vy = 0;
        }
        return;
      }

      // --- rocket boost overrides physics
      if (this.boostT > 0) {
        this.boostT = Math.max(0, this.boostT - dt);
        this.onGround = false;
        this.ducking = false;
        this.jumps = 0;
        const targetY = C.groundY - 210 + Math.sin(game.time * 2.4) * 16;
        this.y = lerp(this.y, targetY, 1 - Math.pow(0.0009, dt));
        this.vy = 0;
        this.pose = 'jump';
        this.running = false;
        if (Math.random() < 0.9) {
          game.burst(this.x + 8, this.y + this.h * 0.55, 2, '#ffb347', {
            spread: 40, up: 90, size: 5, life: 0.4, gravity: 0,
          });
          game.burst(this.x + 14, this.y + this.h * 0.7, 1, '#ffe08a', {
            spread: 30, up: 60, size: 4, life: 0.3, gravity: 0,
          });
        }
        if (this.boostT <= 0) {
          this.vy = 120;
        }
        return;
      }

      // --- input buffering
      if (input.jumpPressed) this.jumpBuffer = 0.14;
      this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
      this.coyote = this.onGround ? 0.09 : Math.max(0, this.coyote - dt);

      const wantsJump = this.jumpBuffer > 0;
      if (wantsJump) {
        if (this.onGround || this.coyote > 0) {
          this.jump(game, false);
        } else if (this.jumps < 2) {
          this.jump(game, true);
        }
      }

      this.ducking = input.duckHeld && this.onGround;

      // --- gravity with variable jump height
      let gravity = g;
      if (this.vy < 0 && !input.jumpHeld) gravity *= 2.1;
      if (input.duckHeld && !this.onGround && this.vy > -60) gravity *= 2.2;
      this.vy += gravity * dt;
      if (this.vy > C.fastFallVel) this.vy = C.fastFallVel;
      this.y += this.vy * dt;

      const floor = C.groundY - this.h;
      if (this.y >= floor) {
        if (!this.onGround) {
          const impact = clamp(this.vy / 1200, 0, 1);
          this.squash = impact;
          if (impact > 0.25) NS.sound.land();
          game.burst(this.cx, C.groundY, 5 + Math.round(impact * 6), game.inkSoft, {
            spread: 120, up: -30, size: 3, life: 0.3,
          });
        }
        this.y = floor;
        this.vy = 0;
        this.onGround = true;
        this.jumps = 0;
        this.ducking = input.duckHeld;
      } else {
        this.onGround = false;
      }

      // --- animation
      if (this.onGround && !this.ducking) {
        this.running = true;
        this.runT += dt * (game.speed / C.baseSpeed) * 7.5;
        this.pose = Math.floor(this.runT) % 2 === 0 ? 'runA' : 'runB';
        this.dustT -= dt;
        if (this.dustT <= 0 && game.speed > 200) {
          this.dustT = 0.14;
          game.burst(this.x + 4, C.groundY - 2, 1, game.pal.groundLine, {
            spread: 20, up: -40, size: 3, life: 0.35,
          });
        }
      } else if (this.ducking) {
        this.pose = 'duck';
        this.running = false;
      } else {
        this.pose = 'jump';
        this.running = false;
      }
    }

    draw(ctx, game) {
      const skin = game.skin;
      let pose = this.pose;
      if (this.dead) pose = this.ducking ? 'duckDead' : 'dead';
      const spr = skinSprite(skin, pose);
      let w;
      let h;
      let x = this.x;
      let y = this.y;
      if (pose === 'duck' || pose === 'duckDead') {
        w = this.dw;
        h = this.dh;
        y = C.groundY - h;
      } else {
        w = spr.width / NS.sprites.SPRITE_SCALE * W.PX;
        const pxScale = W.PX / NS.sprites.SPRITE_SCALE;
        w = spr.width * pxScale;
        h = spr.height * pxScale;
        y = this.y + (this.h - h);
      }

      const flashing = this.invuln > 0 && Math.floor(this.invuln * 14) % 2 === 0;
      ctx.save();
      if (flashing) ctx.globalAlpha = 0.35;
      // squash & stretch
      const sq = clamp(this.squash, -1, 1);
      if (sq !== 0) {
        ctx.translate(x + w / 2, y + h);
        ctx.scale(1 + sq * 0.12, 1 - sq * 0.12);
        ctx.translate(-(x + w / 2), -(y + h));
      }
      if (game.nightness > 0.5) {
        // small halo so the player stands out against the dimmed scenery,
        // without smearing the pixels into a blob
        ctx.shadowColor = skin.glow;
        ctx.shadowBlur = 2 + (game.nightness - 0.5) * 4;
      }
      ctx.drawImage(spr, Math.round(x), Math.round(y), Math.round(w), Math.round(h));
      ctx.restore();

      // --- shield bubble
      if (this.shieldT > 0) {
        const t = this.shieldT;
        const pulse = 1 + Math.sin(game.time * 8) * 0.04;
        ctx.save();
        ctx.globalAlpha = t < 1.5 ? 0.35 + Math.sin(game.time * 22) * 0.2 : 0.55;
        ctx.strokeStyle = '#7dd3fc';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(this.cx, this.cy, (this.w * 0.82 + 6) * pulse, (this.h * 0.72 + 8) * pulse, 0, 0, U.TAU);
        ctx.stroke();
        ctx.globalAlpha *= 0.25;
        ctx.fillStyle = '#7dd3fc';
        ctx.fill();
        ctx.restore();
      }

      // --- magnet aura
      if (this.magnetT > 0) {
        ctx.save();
        ctx.globalAlpha = 0.3;
        ctx.strokeStyle = '#f6ad55';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 6]);
        ctx.lineDashOffset = -game.time * 26;
        ctx.beginPath();
        ctx.arc(this.cx, this.cy, this.w * 0.9 + Math.sin(game.time * 5) * 3, 0, U.TAU);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // ----------------------------------------------------------------- game
  class Game {
    constructor(canvas, ui) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.ui = ui;
      this.state = 'menu'; // menu | ready | playing | paused | over | shop | settings
      this.time = 0;
      this.lastTs = 0;
      this.acc = 0;
      this.shake = 0;
      this.flash = 0;
      this.hitStop = 0;
      this.reduceMotion = U.store.get('reduceMotion', false);
      this.chill = U.store.get('chill', false);
      this.skinId = U.store.get('skin', 'classic');
      this.skippedIntro = false;
      this.pendingNotice = null;

      this.bg = new W.Background();
      this.spawner = new W.Spawner();
      this.dino = new Dino();
      this.particles = [];
      this.floaters = [];
      this.confetti = [];
      this.ink = '#3f5162';
      this.inkSoft = '#8298a8';
      this.pal = NS.THEMES.day;
      this.nightness = 0;

      this.best = U.store.get('best', 0);
      this.wallet = U.store.get('wallet', 0);
      this.owned = U.store.get('owned', ['classic']);
      this.achievements = U.store.get('achievements', {});
      this.stats = U.store.get('stats', {
        runs: 0,
        totalCoins: 0,
        totalDistance: 0,
        bestCombo: 0,
        bestStomp: 0,
        playTime: 0,
      });
      if (this.owned.indexOf(this.skinId) === -1) this.skinId = 'classic';
      this.skin = SKINS.find((s) => s.id === this.skinId) || SKINS[0];

      this.resetRun(false);
      this.input = {
        jumpPressed: false,
        jumpHeld: false,
        duckHeld: false,
        pausePressed: false,
      };

      this._bindInput();

      // static menu paint
      this.render();
    }

    // ------------------------------------------------------------- state
    get inkColor() {
      return this.pal.ink;
    }

    hudNotice(text, life, tone) {
      if (this.ui && this.ui.notice) this.ui.notice(text, life, tone);
    }

    resetRun(countIt) {
      void countIt;
      this.score = 0;
      this.dist = 0;
      this.coinCount = 0;
      this.combo = 0;
      this.comboTimer = 0;
      this.bestCombo = 0;
      this.stomps = 0;
      this.dodges = 0;
      this.powerupCount = 0;
      this.multiplier = 1;
      this.lives = this.chill ? 3 : C.startLives;
      this.speed = C.baseSpeed;
      this.worldSpeed = C.baseSpeed;
      this.time = 0;
      this.stateT = 0;
      this.milestone = 0;
      this.nearMissBuffer = 0;
      this.missionState = (this.pendingMissions || this.rollMissions()).map((m) => ({
        def: m,
        progress: 0,
        done: false,
      }));
      this.pendingMissions = null;
      this.spawner.reset();
      this.particles.length = 0;
      this.floaters.length = 0;
      this.confetti.length = 0;
      this.dino.reset();
      this.dino.x = C.dinoX;
      this.bg = new W.Background();
      this.shake = 0;
      this.flash = 0;
      this.hitStop = 0;
      this.startedAt = performance.now();
      if (this.ui) this.ui.syncMissions(this.missionState);
    }

    rollMissions() {
      const pool = NS.MISSIONS.slice();
      const out = [];
      for (let i = 0; i < 3 && pool.length; i++) {
        const idx = Math.floor(Math.random() * pool.length);
        out.push(pool.splice(idx, 1)[0]);
      }
      return out;
    }

    startRun() {
      this.pendingMissions = null;
      this.resetRun(true);
      this.state = 'ready';
      this.stateT = 0;
      this.readyT = 1.05;
      this.dino.running = true;
      this.ui.showGame();
      this.ui.syncRun();
      NS.sound.init();
      this.hudNotice('GO!', 0.9, 'good');
    }

    restart() {
      this.startRun();
    }

    toMenu() {
      this.state = 'menu';
      this.dino.reset();
      this.ui.showMenu();
    }

    pause() {
      if (this.state !== 'playing') return;
      this.state = 'paused';
      this.ui.showPause();
    }

    resume() {
      if (this.state !== 'paused') return;
      this.state = 'playing';
      this.lastTs = 0;
      this.ui.showGame();
    }

    gameOver(reason) {
      if (this.state === 'over') return;
      this.state = 'over';
      this.dino.dead = true;
      this.dino.deadT = 0;
      this.dino.vy = -420;
      this.dino.ducking = false;
      NS.sound.gameOver();
      this.flash = 0.7;
      this.shake = 16;
      this.burst(this.dino.cx, this.dino.cy, 24, this.pal.ink, {
        spread: 260, up: 260, size: 5, life: 0.9,
      });

      const finalScore = Math.floor(this.score);
      const isBest = finalScore > this.best;
      if (isBest) this.best = finalScore;
      this.wallet += this.coinCount;
      this.stats.runs += 1;
      this.stats.totalCoins += this.coinCount;
      this.stats.totalDistance += Math.floor(this.dist / 50);
      this.stats.bestCombo = Math.max(this.stats.bestCombo, this.bestCombo);
      this.stats.bestStomp = Math.max(this.stats.bestStomp, this.stomps);
      this.stats.playTime += Math.floor((performance.now() - this.startedAt) / 1000);
      U.store.set('best', this.best);
      U.store.set('wallet', this.wallet);
      U.store.set('stats', this.stats);

      // complete missions
      const completed = this.missionState.filter((m) => m.done).length;
      for (const m of this.missionState) {
        if (m.done) this.wallet += 10;
      }
      U.store.set('wallet', this.wallet);

      const unlocked = this.checkAchievements(true);
      this.ui.showOver({
        score: finalScore,
        best: this.best,
        isBest,
        coins: this.coinCount,
        meters: Math.floor(this.dist / C.pxPerMeter),
        missions: this.missionState,
        completed,
        unlocked,
        reason,
      });
    }

    checkAchievements(atEnd) {
      const out = [];
      const defs = NS.ACHIEVEMENTS;
      const s = this.stats;
      for (const a of defs) {
        if (this.achievements[a.id]) continue;
        let ok = false;
        if (a.id === 'first') ok = this.score >= 100;
        else if (a.id === 'coin50') ok = this.coinCount >= 50;
        else if (a.id === 'dist500') ok = this.dist / C.pxPerMeter >= 500;
        else if (a.id === 'dist2000') ok = this.dist / C.pxPerMeter >= 2000;
        else if (a.id === 'stomp5') ok = this.stomps >= 5;
        else if (a.id === 'night') ok = this.nightness > 0.7;
        else if (a.id === 'shield') ok = !!this.usedShield;
        else if (a.id === 'combo12') ok = this.bestCombo >= 12;
        else if (a.id === 'score1000') ok = this.score >= 1000;
        else if (a.id === 'meteor') ok = !!this.survivedMeteor;
        if (ok) {
          this.achievements[a.id] = Date.now();
          out.push(a);
        }
      }
      void s;
      if (out.length) {
        U.store.set('achievements', this.achievements);
        if (!atEnd) {
          for (const a of out) this.hudNotice('ACHIEVEMENT · ' + a.name, 2.2, 'gold');
          NS.sound.milestone();
        }
      }
      return out;
    }

    // ------------------------------------------------------------ helpers
    burst(x, y, count, color, opts = {}) {
      const spread = opts.spread == null ? 140 : opts.spread;
      const up = opts.up == null ? 80 : opts.up;
      const size = opts.size == null ? 4 : opts.size;
      const life = opts.life == null ? 0.5 : opts.life;
      const n = this.reduceMotion ? Math.ceil(count * 0.5) : count;
      for (let i = 0; i < n; i++) {
        this.particles.push(
          new W.Particle(x, y, rand(-spread, spread), rand(-up, up * 0.6), rand(life * 0.6, life * 1.3), rand(size * 0.5, size), color, {
            gravity: opts.gravity,
            drag: opts.drag,
            shape: opts.shape,
            rot: rand(0, U.TAU),
            spin: rand(-8, 8),
          })
        );
      }
    }

    float(text, x, y, color, opts) {
      this.floaters.push(new W.FloatText(text, x, y, color, opts));
    }

    confettiBurst() {
      if (this.reduceMotion) return;
      const colors = ['#ffd76a', '#68d391', '#63b3ed', '#f687b3', '#b794f4'];
      for (let i = 0; i < 26; i++) {
        this.confetti.push(
          new W.Particle(rand(0, C.width), rand(-30, 0), rand(-40, 40), rand(60, 170), rand(1.4, 2.6), rand(3, 6), choice(colors), {
            gravity: 230,
            drag: 0.02,
            shape: 'spark',
            rot: rand(0, U.TAU),
            spin: rand(-6, 6),
          })
        );
      }
    }

    milestoneCheck() {
      const step = 250;
      const m = Math.floor(this.score / step);
      if (m > this.milestone && this.state === 'playing') {
        this.milestone = m;
        this.confettiBurst();
        this.hudNotice(m * step + ' POINTS!', 1.5, 'gold');
        NS.sound.milestone();
        this.flash = 0.18;
      }
    }

    missionProgress(id, amount) {
      if (!this.missionState) return;
      for (const m of this.missionState) {
        if (m.def.id !== id || m.done) continue;
        m.progress = Math.min(m.def.goal, m.progress + amount);
        if (m.progress >= m.def.goal) {
          m.done = true;
          this.hudNotice('MISSION COMPLETE · ' + m.def.label, 1.8, 'good');
          NS.sound.powerup();
        }
        if (this.ui) this.ui.syncMissions(this.missionState);
      }
    }

    // ------------------------------------------------------------- input
    _bindInput() {
      const onKey = (e, down) => {
        const code = e.code;
        const isJump = code === 'Space' || code === 'ArrowUp' || code === 'KeyW' || code === 'Enter';
        const isDuck = code === 'ArrowDown' || code === 'KeyS';
        const isPause = code === 'KeyP' || code === 'Escape';
        if (isJump || isDuck || isPause) {
          if (e.target && e.target.tagName === 'INPUT') return;
          e.preventDefault();
        }
        if (isJump) {
          this.input.jumpHeld = down;
          if (down) this.input.jumpPressed = true;
          if (down && this.state === 'menu') this.ui.playClick();
          if (down && this.state === 'over') this.ui.retryClick();
          if (down && this.state === 'paused') this.resume();
        }
        if (isDuck) this.input.duckHeld = down;
        if (isPause && down) {
          if (this.state === 'playing') this.pause();
          else if (this.state === 'paused') this.resume();
        }
      };
      window.addEventListener('keydown', (e) => onKey(e, true));
      window.addEventListener('keyup', (e) => onKey(e, false));

      // pointer: tap right/bottom = jump; swipe down = duck
      const stage = this.canvas;
      let downY = 0;
      let downX = 0;
      let downId = null;
      let duckBySwipe = false;

      const localY = (e) => {
        const r = stage.getBoundingClientRect();
        return (e.clientY - r.top) / r.height;
      };

      stage.addEventListener('pointerdown', (e) => {
        if (this.state === 'menu' || this.state === 'over') return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        downY = e.clientY;
        downX = e.clientX;
        downId = e.pointerId;
        duckBySwipe = false;
        if (this.state === 'ready' || this.state === 'playing') {
          this.input.jumpHeld = true;
          this.input.jumpPressed = true;
        }
      });
      stage.addEventListener('pointermove', (e) => {
        if (e.pointerId !== downId) return;
        const dy = e.clientY - downY;
        if (!duckBySwipe && dy > 26 && this.state === 'playing') {
          duckBySwipe = true;
          this.input.duckHeld = true;
        }
        void downX;
        void localY;
      });
      const end = (e) => {
        if (e.pointerId !== downId) return;
        downId = null;
        this.input.jumpHeld = false;
        if (duckBySwipe) this.input.duckHeld = false;
        duckBySwipe = false;
      };
      stage.addEventListener('pointerup', end);
      stage.addEventListener('pointercancel', end);
      stage.addEventListener('pointerleave', end);
      stage.addEventListener('contextmenu', (e) => e.preventDefault());

      // mobile buttons are wired by the UI via these hooks
      this.bindTouchButtons = () => {
        const jumpBtn = document.getElementById('btnJump');
        const duckBtn = document.getElementById('btnDuck');
        const attach = (el, onDown, onUp) => {
          if (!el) return;
          el.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            el.classList.add('pressed');
            onDown();
          });
          ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) =>
            el.addEventListener(ev, (e) => {
              e.preventDefault();
              el.classList.remove('pressed');
              onUp();
            })
          );
        };
        attach(
          jumpBtn,
          () => {
            this.input.jumpHeld = true;
            this.input.jumpPressed = true;
          },
          () => {
            this.input.jumpHeld = false;
          }
        );
        attach(
          duckBtn,
          () => {
            this.input.duckHeld = true;
          },
          () => {
            this.input.duckHeld = false;
          }
        );
      };
      this.bindTouchButtons();

      document.addEventListener('visibilitychange', () => {
        if (document.hidden && this.state === 'playing') this.pause();
      });
      window.addEventListener('blur', () => {
        if (this.state === 'playing') this.pause();
      });
    }

    // ------------------------------------------------------------- update
    start() {
      const loop = (ts) => {
        requestAnimationFrame(loop);
        if (!this.lastTs) this.lastTs = ts;
        let dt = (ts - this.lastTs) / 1000;
        this.lastTs = ts;
        if (dt > 0.1) dt = 0.1; // tab-switch guard
        this.tick(dt);
        this.render();
      };
      requestAnimationFrame(loop);
    }

    tick(dt) {
      this.time += dt;
      if (this.hitStop > 0) {
        this.hitStop -= dt;
        dt *= 0.18;
      }

      if (this.state === 'ready') {
        this.stateT += dt;
        this.bg.update(dt, this.speed * 0.5, this.dist);
        this.dist += this.speed * 0.5 * dt;
        this.dino.update(dt, this, { jumpPressed: false, jumpHeld: false, duckHeld: false });
        this.updateFx(dt);
        if (this.stateT >= this.readyT) {
          this.state = 'playing';
          this.stateT = 0;
        }
        return;
      }

      if (this.state === 'playing') {
        this.timeInRun = (this.timeInRun || 0) + dt;
        // speed ramp by distance
        const meters = this.dist / C.pxPerMeter;
        const t = clamp(meters / 2200, 0, 1);
        this.speed = C.baseSpeed + Math.pow(t, 0.85) * (C.maxSpeed - C.baseSpeed);
        this.worldSpeed = this.speed * (this.dino.slowT > 0 ? 0.62 : 1);

        this.dino.update(dt, this, this.input);
        this.spawner.update(dt, this);
        this.checkCollisions(dt);

        // score: distance + boost multiplier
        const boostMul = this.dino.boostT > 0 ? 2 : 1;
        // 1 point per metre — distance is the baseline, coins/stomps are bonus
        this.score += (this.worldSpeed * dt) / C.pxPerMeter * boostMul;
        this.dist += this.worldSpeed * dt;
        this.time += dt;

        // combo decay
        if (this.combo > 0) {
          this.comboTimer -= dt;
          if (this.comboTimer <= 0) {
            this.combo = 0;
            this.multiplier = 1;
            if (this.ui) this.ui.syncCombo(0, 0, 0);
          }
        }

        this.bg.update(dt, this.dist, this.dist);
        this.pal = this.bg.pal;
        this.ink = this.bg.pal.ink;
        this.inkSoft = this.bg.pal.inkSoft;
        this.nightness = this.bg.nightness;
        this.updateFx(dt);
        this.milestoneCheck();
        this.checkAchievements(false);
        this.missionProgress('distance', this.worldSpeed * dt / C.pxPerMeter);
        if (this.ui) this.ui.syncRun();
        this.input.jumpPressed = false;
      } else if (this.state === 'over') {
        this.spawner.updateEntities(dt, this);
        this.dino.update(dt, this, this.input);
        this.bg.update(dt, this.dist, this.dist);
        this.pal = this.bg.pal;
        this.updateFx(dt);
        this.input.jumpPressed = false;
      } else if (this.state === 'paused') {
        this.input.jumpPressed = false;
      }

      this.shake = Math.max(0, this.shake - dt * 46);
      this.flash = Math.max(0, this.flash - dt * 2.6);
    }

    updateFx(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.update(dt);
        if (p.dead) this.particles.splice(i, 1);
      }
      for (let i = this.confetti.length - 1; i >= 0; i--) {
        const p = this.confetti[i];
        p.update(dt);
        if (p.dead || p.y > C.height + 30) this.confetti.splice(i, 1);
      }
      for (let i = this.floaters.length - 1; i >= 0; i--) {
        const f = this.floaters[i];
        f.update(dt);
        if (f.dead) this.floaters.splice(i, 1);
      }
    }

    // --------------------------------------------------------- collisions
    checkCollisions(dt) {
      const dino = this.dino;
      const hb = dino.hitbox();
      const obstacles = this.spawner.obstacles;

      for (let i = 0; i < obstacles.length; i++) {
        const o = obstacles[i];
        if (o.deadBird > 0) continue;
        const ob = this.obstacleHitbox(o);
        if (!this.overlap(hb, ob)) {
          // near-miss scan
          if (!o.nearMissed && o.x + o.w < dino.x + dino.w) {
            const gap = Math.min(Math.abs(hb.y + hb.h - ob.y), Math.abs(ob.y + ob.h - hb.y));
            if (gap < 20 && o.type !== 'fire') {
              o.nearMissed = true;
              this.nearMiss(hb, ob);
            }
          }
          continue;
        }
        if (o.type === 'bird' && this.canStomp(o, hb)) {
          this.stomp(o);
          continue;
        }
        if (dino.invuln > 0 || dino.boostT > 0) continue;
        this.hit(o);
        break;
      }

      // coins
      const pickupR = 30;
      for (let i = 0; i < this.spawner.coins.length; i++) {
        const c = this.spawner.coins[i];
        if (c.taken) continue;
        const dx = c.cx - dino.cx;
        const dy = c.cy - dino.cy;
        if (dx * dx + dy * dy < (pickupR + 18) * (pickupR + 18)) {
          this.collectCoin(c);
        }
      }

      // powerups
      for (let i = 0; i < this.spawner.powerups.length; i++) {
        const p = this.spawner.powerups[i];
        if (p.taken) continue;
        if (this.overlap(hb, { x: p.x + 4, y: p.y + 4, w: p.w - 8, h: p.h - 8 })) {
          this.collectPowerup(p);
        }
      }
      void dt;
    }

    overlap(a, b) {
      return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    }

    obstacleHitbox(o) {
      if (o.type === 'cactus') {
        return { x: o.x + o.w * 0.2, y: o.y + o.h * 0.06, w: o.w * 0.6, h: o.h * 0.92 };
      }
      if (o.type === 'bird') {
        return { x: o.x + 8, y: o.y + 7, w: o.w - 16, h: o.h - 14 };
      }
      if (o.type === 'meteor') {
        return { x: o.x + 8, y: o.y + 8, w: o.w - 16, h: o.h - 16 };
      }
      // fire / crater
      return { x: o.x + 6, y: o.y + 10, w: o.w - 12, h: o.h - 12 };
    }

    canStomp(o, hb) {
      const dino = this.dino;
      if (o.type !== 'bird') return false;
      // Airborne and coming down onto the bird's back — forgiving because the
      // bird bobs and the hitbox is a box, not a curve.
      if (!dino.onGround && dino.vy > -80) {
        const ob = this.obstacleHitbox(o);
        const dinoBottom = hb.y + hb.h;
        return dinoBottom > ob.y - 6 && dinoBottom < ob.y + ob.h * 0.72;
      }
      return false;
    }

    stomp(o) {
      o.deadBird = 0.9;
      o.hit = true;
      this.dino.vy = -780;
      this.dino.jumps = 1;
      this.dino.squash = 0.8;
      this.stomps++;
      this.score += 120;
      this.shake = 6;
      this.burst(o.cx, o.cy, 14, this.pal.ink, { spread: 200, up: 160, size: 5, life: 0.6 });
      this.float('+120', o.cx, o.cy - 20, '#ffd76a', { size: 22 });
      this.float('STOMP!', o.cx, o.cy - 46, '#68d391', { size: 15 });
      NS.sound.stomp();
      this.missionProgress('stomp', 1);
      this.checkAchievements(false);
    }

    hit(o) {
      const dino = this.dino;
      if (dino.shieldT > 0) {
        dino.shieldT = 0;
        dino.invuln = C.invulnAfterHit;
        this.usedShield = true;
        this.shake = 10;
        this.flash = 0.35;
        this.burst(dino.cx, dino.cy, 22, '#7dd3fc', { spread: 260, up: 160, size: 5, life: 0.7 });
        this.float('SHIELD SAVED YOU', dino.cx, dino.cy - 50, '#7dd3fc', { size: 15, life: 1.2 });
        NS.sound.shieldPop();
        this.checkAchievements(false);
        return;
      }
      if (this.chill && this.lives > 1) {
        this.lives -= 1;
        dino.invuln = C.invulnAfterHit + 0.4;
        this.shake = 14;
        this.flash = 0.5;
        this.burst(dino.cx, dino.cy, 18, this.pal.ink, { spread: 220, up: 140, size: 5, life: 0.7 });
        this.float('OUCH!', dino.cx, dino.cy - 50, '#fc8181', { size: 18 });
        NS.sound.hurt();
        this.hitStop = 0.12;
        return;
      }
      this.impact(o);
    }

    impact(o) {
      const dino = this.dino;
      this.shake = 22;
      this.flash = 0.75;
      this.hitStop = 0.16;
      this.burst(dino.cx, dino.cy, 26, this.pal.ink, { spread: 280, up: 240, size: 6, life: 0.9 });
      this.burst(o.cx, o.cy, 12, this.pal.ink, { spread: 200, up: 180, size: 4, life: 0.7 });
      NS.sound.hurt();
      if (o.type === 'meteor' || o.type === 'fire') {
        this.burst(o.cx, o.cy, 22, '#ff9f43', { spread: 260, up: 200, size: 6, life: 1.1 });
      }
      this.gameOver(o.type);
    }

    collectCoin(c) {
      c.taken = true;
      c.collectT = 0.34;
      c.vy = -320;
      c.vx = rand(-40, 40);
      this.coinCount++;
      this.combo++;
      this.comboTimer = C.comboWindow;
      this.multiplier = 1 + Math.min(4, Math.floor(this.combo / 5));
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      const points = 10 * this.multiplier;
      this.score += points;
      NS.sound.coin(this.combo);
      this.burst(c.cx, c.cy, 8, '#ffd76a', { spread: 140, up: 120, size: 4, life: 0.45 });
      this.burst(c.cx, c.cy, 4, '#fff8dc', { spread: 90, up: 80, size: 5, life: 0.35 });
      this.float('+' + points, c.cx, c.y - 6, '#f6c94c', { size: 17 });
      if (this.combo > 0 && this.combo % 5 === 0) {
        this.float('COMBO x' + this.multiplier, c.cx, c.y - 34, '#f687b3', { size: 16, life: 1.1 });
        this.shake = 4;
      }
      if (this.ui) this.ui.syncCombo(this.combo, this.comboTimer / C.comboWindow, this.multiplier);
      this.missionProgress('coins', 1);
      if (this.bestCombo >= 8) this.missionProgress('combo', this.bestCombo);
      this.checkAchievements(false);
    }

    collectPowerup(p) {
      p.taken = true;
      const meta = POWER_META[p.kind];
      this.powerupCount++;
      NS.sound.powerup();
      this.flash = 0.22;
      this.burst(p.cx, p.cy, 18, meta.color, { spread: 220, up: 160, size: 5, life: 0.7 });
      this.float(meta.name.toUpperCase() + '!', p.cx, p.cy - 26, meta.color, { size: 18, life: 1.2 });
      const d = this.dino;
      if (p.kind === 'shield') {
        d.shieldT = C.shieldTime;
        this.usedShield = false;
      } else if (p.kind === 'magnet') {
        d.magnetT = C.magnetTime;
        for (const c of this.spawner.coins) c.magnet = true;
      } else if (p.kind === 'boost') {
        d.boostT = C.boostTime;
        d.vy = -400;
        d.ducking = false;
        this.hudNotice('ROCKET! DOUBLE POINTS', 1.4, 'good');
        if (this.ui) this.ui.flashScore();
      } else if (p.kind === 'slow') {
        d.slowT = C.slowTime;
        this.hudNotice('SLOW-MO', 1.1, 'good');
      }
      this.missionProgress('powerups', 1);
      if (this.ui) this.ui.syncPowers(d);
      this.checkAchievements(false);
    }

    onObstaclePassed(o) {
      this.dodges++;
      this.missionProgress('dodge', 1);
      if (o.type === 'meteor') this.survivedMeteor = true;
      if (this.dodges % 10 === 0) {
        this.score += 25;
        this.float('+25', o.cx, o.cy - 20, this.inkSoft, { size: 14 });
      }
    }

    nearMiss(hb, ob) {
      this.score += 30;
      const x = (ob.x + ob.w + hb.x) / 2;
      const y = ob.y - 12;
      this.float('CLOSE! +30', x, y, '#68d391', { size: 14, life: 0.8 });
      this.burst(x, y, 6, '#68d391', { spread: 90, up: 60, size: 3, life: 0.4 });
      NS.sound.click();
      this.nearMissBuffer = 0.4;
    }

    meteorImpact(o) {
      this.shake = Math.max(this.shake, 9);
      this.burst(o.cx, C.groundY - 10, 22, '#ff9f43', { spread: 240, up: 240, size: 6, life: 0.9 });
      this.burst(o.cx, C.groundY - 10, 10, '#ffe08a', { spread: 180, up: 120, size: 5, life: 0.7 });
      NS.sound.meteor();
      const f = new W.Obstacle('fire', 'fire', o.x - 6, C.groundY - 54, 62, 54);
      f.life = 2.4;
      f.phase = Math.random() * U.TAU;
      this.spawner.obstacles.push(f);
    }

    // ------------------------------------------------------------ drawing
    render() {
      const ctx = this.ctx;
      const dpr = this.dpr || 1;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;

      const pal = this.pal;
      const shakeX = this.reduceMotion ? 0 : (Math.random() - 0.5) * this.shake;
      const shakeY = this.reduceMotion ? 0 : (Math.random() - 0.5) * this.shake;
      ctx.save();
      ctx.translate(Math.round(shakeX), Math.round(shakeY));

      // background
      this.bg.draw(ctx, this.dist, this.dist);

      // parallax ground shading band
      const bandGrad = ctx.createLinearGradient(0, C.groundY, 0, C.height);
      bandGrad.addColorStop(0, 'rgba(0,0,0,0.0)');
      bandGrad.addColorStop(1, 'rgba(0,0,0,0.06)');
      ctx.fillStyle = bandGrad;
      ctx.fillRect(0, C.groundY, C.width, C.height - C.groundY);

      this.drawCoins(ctx);
      this.drawPowerups(ctx);
      this.drawObstacles(ctx);
      this.drawDinoTrail(ctx);
      this.dino.draw(ctx, this);

      for (let i = 0; i < this.particles.length; i++) this.particles[i].draw(ctx);
      for (let i = 0; i < this.floaters.length; i++) this.floaters[i].draw(ctx);
      for (let i = 0; i < this.confetti.length; i++) this.confetti[i].draw(ctx);

      // speed lines at high velocity
      if (this.state === 'playing' && this.dino.boostT > 0) {
        ctx.save();
        ctx.globalAlpha = 0.35;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        for (let i = 0; i < 14; i++) {
          const y = 60 + Math.random() * 340;
          const x = Math.random() * C.width;
          const len = 40 + Math.random() * 90;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - len, y);
          ctx.stroke();
        }
        ctx.restore();
      }

      // night vignette
      if (this.nightness > 0.25) {
        const g = ctx.createRadialGradient(C.width / 2, C.height / 2, 180, C.width / 2, C.height / 2, 640);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, 'rgba(0,0,0,' + (0.34 * this.nightness).toFixed(2) + ')');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, C.width, C.height);
      }

      ctx.restore();

      if (this.flash > 0.01) {
        ctx.fillStyle = 'rgba(255,255,255,' + (this.flash * 0.5).toFixed(3) + ')';
        ctx.fillRect(0, 0, C.width, C.height);
      }

      // tiny dino heartbeat on menu
      if (this.state === 'menu') this.drawMenuDino(ctx);
    }

    drawDinoTrail() {
      // subtle motion smear behind the dino at high speed
      if (this.state !== 'playing' || this.dino.boostT > 0) return;
      const d = this.dino;
      const ctx = this.ctx;
      const a = clamp((this.speed - 700) / 500, 0, 1) * 0.18;
      if (a < 0.02) return;
      ctx.save();
      ctx.globalAlpha = a;
      const spr = skinSprite(this.skin, this.dino.pose);
      ctx.drawImage(spr, Math.round(d.x) - 26, Math.round(d.y));
      ctx.globalAlpha = a * 0.5;
      ctx.drawImage(spr, Math.round(d.x) - 50, Math.round(d.y));
      ctx.restore();
    }

    drawObstacles(ctx) {
      const list = this.spawner.obstacles;
      for (let i = 0; i < list.length; i++) {
        const o = list[i];
        if (o.type === 'cactus') {
          const buildKey = 'cactus:' + o.kind;
          const spr = tinted(buildKey, () => NS.sprites.cactusGrid(o.kind), this.ink);
          const w = (spr.width / NS.sprites.SPRITE_SCALE) * W.PX;
          const h = (spr.height / NS.sprites.SPRITE_SCALE) * W.PX;
          const x = o.x + (o.w - w) / 2;
          const y = C.groundY - h;
          if (this.nightness > 0.4) {
            // soft grounded shadow so dark cacti still sit on the ground line
            ctx.save();
            ctx.globalAlpha = 0.16 * this.nightness;
            ctx.fillStyle = this.pal.groundLine;
            ctx.beginPath();
            ctx.ellipse(x + w / 2, C.groundY + 4, w * 0.7, 6, 0, 0, U.TAU);
            ctx.fill();
            ctx.restore();
          }
          ctx.drawImage(spr, Math.round(x), Math.round(y), Math.round(w), Math.round(h));
        } else if (o.type === 'bird') {
          const spr = tinted('bird:' + o.frame, () => NS.sprites.birdGrid(o.frame), this.ink);
          ctx.save();
          ctx.translate(o.x + o.w / 2, o.y + o.h / 2);
          if (o.deadBird > 0) ctx.rotate(o.spin);
          ctx.drawImage(spr, -o.w / 2, -o.h / 2, o.w, o.h);
          ctx.restore();
          if (o.deadBird > 0) {
            ctx.save();
            ctx.globalAlpha = 0.5;
            ctx.strokeStyle = '#68d391';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(o.x + o.w / 2, o.y + o.h / 2, o.w * 0.5 + (0.9 - o.deadBird) * 30, 0, U.TAU);
            ctx.stroke();
            ctx.restore();
          }
        } else if (o.type === 'meteor') {
          this.drawMeteor(ctx, o);
        } else if (o.type === 'fire') {
          this.drawFire(ctx, o);
        }
      }
    }

    drawMeteor(ctx, o) {
      const cx = o.x + o.w / 2;
      const cy = o.y + o.h / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(o.spin);
      // trail
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#ff9f43';
      ctx.beginPath();
      ctx.moveTo(10, -12);
      ctx.lineTo(58, -22);
      ctx.lineTo(58, 18);
      ctx.lineTo(10, 12);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      // rock
      ctx.fillStyle = '#6b4a3a';
      ctx.beginPath();
      for (let i = 0; i < 9; i++) {
        const ang = (i / 9) * U.TAU;
        const r = 20 + Math.sin(i * 2.7) * 5;
        const px = Math.cos(ang) * r;
        const py = Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#8a6250';
      ctx.beginPath();
      ctx.arc(-5, -4, 7, 0, U.TAU);
      ctx.fill();
      ctx.fillStyle = '#ffce6b';
      ctx.beginPath();
      ctx.arc(4, 5, 4, 0, U.TAU);
      ctx.fill();
      ctx.restore();
    }

    drawFire(ctx, o) {
      const t = o.spawnT;
      const life = o.life == null ? 1 : o.life;
      const fade = clamp(life / 0.6, 0, 1);
      ctx.save();
      ctx.globalAlpha = 0.8 * fade;
      for (let i = 0; i < 5; i++) {
        const ph = t * 6 + i * 1.4;
        const h = 26 + Math.sin(ph) * 10 + (i % 2) * 12;
        const x = o.x + 6 + i * 11;
        const y = C.groundY - 4;
        const grd = ctx.createLinearGradient(x, y - h, x, y);
        grd.addColorStop(0, 'rgba(255,224,138,0.1)');
        grd.addColorStop(0.4, '#ffb347');
        grd.addColorStop(1, '#f56565');
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.moveTo(x - 7, y);
        ctx.quadraticCurveTo(x - 5, y - h * 0.6, x + Math.sin(ph) * 4, y - h);
        ctx.quadraticCurveTo(x + 6, y - h * 0.5, x + 7, y);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    drawCoins(ctx) {
      const list = this.spawner.coins;
      for (let i = 0; i < list.length; i++) {
        const c = list[i];
        const t = this.time * 4 + c.phase;
        const sx = Math.abs(Math.cos(t)) * 0.7 + 0.3;
        const bob = Math.sin(t * 0.8) * 3;
        ctx.save();
        ctx.translate(c.cx, c.cy + bob);
        if (c.taken) {
          ctx.globalAlpha = clamp(c.collectT / 0.34, 0, 1);
          ctx.scale(1 + (1 - c.collectT / 0.34) * 0.6, 1 + (1 - c.collectT / 0.34) * 0.6);
        }
        ctx.scale(sx, 1);
        // glow
        const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 26);
        g.addColorStop(0, 'rgba(255,215,106,0.5)');
        g.addColorStop(1, 'rgba(255,215,106,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, U.TAU);
        ctx.fill();
        // coin body
        ctx.fillStyle = '#f6c94c';
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, U.TAU);
        ctx.fill();
        ctx.fillStyle = '#ffe08a';
        ctx.beginPath();
        ctx.arc(0, 0, 8.5, 0, U.TAU);
        ctx.fill();
        ctx.fillStyle = '#d69e2e';
        ctx.fillRect(-1.5, -5, 3, 10);
        ctx.restore();
      }
    }

    drawPowerups(ctx) {
      const list = this.spawner.powerups;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        if (p.taken) continue;
        const meta = POWER_META[p.kind];
        const bob = Math.sin(this.time * 3 + p.phase) * 5;
        const rot = Math.sin(this.time * 2 + p.phase) * 0.08;
        ctx.save();
        ctx.translate(p.cx, p.cy + bob);
        ctx.rotate(rot);
        const g = ctx.createRadialGradient(0, 0, 6, 0, 0, 42);
        g.addColorStop(0, meta.color + 'cc');
        g.addColorStop(1, meta.color + '00');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, 42, 0, U.TAU);
        ctx.fill();
        const key = 'power:' + p.kind;
        const spr = coloredSprite(key, () => NS.sprites.powerupGrid(p.kind), {
          F: '#ffffff',
          S: 'rgba(10,30,50,0.30)',
          E: meta.color,
          P: '#ffffff',
        });
        const size = 40;
        ctx.drawImage(spr, -size / 2, -size / 2, size, size);
        // border
        ctx.strokeStyle = meta.color;
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.9;
        ctx.strokeRect(-size / 2, -size / 2, size, size);
        ctx.restore();
      }
    }

    drawMenuDino(ctx) {
      // idle breathing dino on the menu
      const d = this.dino;
      const spr = skinSprite(this.skin, 'stand');
      const w = (spr.width / NS.sprites.SPRITE_SCALE) * W.PX;
      const h = (spr.height / NS.sprites.SPRITE_SCALE) * W.PX;
      const bob = Math.sin(this.time * 2) * 2;
      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.drawImage(spr, Math.round(d.x), Math.round(C.groundY - h + bob), Math.round(w), Math.round(h));
      ctx.restore();
    }
  }

  NS.SKINS = SKINS;
  NS.POWER_META = POWER_META;
  NS.Game = Game;
  NS.tinted = tinted;
  NS.coloredSprite = coloredSprite;
  NS.skinSprite = skinSprite;
  NS.CYCLE = CYCLE;
})();
