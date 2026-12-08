/* Dino Rush — pixel sprite factory.
   Sprites are composed from rectangles on a low-res grid, then cached as
   canvases at device scale so they stay crisp at any DPR. */
(function () {
  'use strict';

  const NS = window.DinoGame;
  const U = NS.util;

  // ---------------------------------------------------------------- grid
  function makeGrid(w, h) {
    const g = [];
    for (let y = 0; y < h; y++) g.push(new Array(w).fill('.'));
    g.w = w;
    g.h = h;
    return g;
  }

  function rect(g, x, y, w, h, ch) {
    ch = ch || 'F';
    for (let j = y; j < y + h; j++) {
      if (j < 0 || j >= g.h) continue;
      for (let i = x; i < x + w; i++) {
        if (i < 0 || i >= g.w) continue;
        g[j][i] = ch;
      }
    }
    return g;
  }

  function px(g, x, y, ch) {
    if (y >= 0 && y < g.h && x >= 0 && x < g.w) g[y][x] = ch || 'F';
    return g;
  }

  function line(g, x0, y0, x1, y1, ch) {
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    let x = x0;
    let y = y0;
    for (;;) {
      px(g, x, y, ch);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        x += sx;
      }
      if (e2 < dx) {
        err += dx;
        y += sy;
      }
    }
    return g;
  }

  /** Build the alpha mask from the grid: '.' is empty, all else is solid. */
  function maskOf(g) {
    const m = [];
    for (let y = 0; y < g.h; y++) {
      const row = new Uint8Array(g.w);
      for (let x = 0; x < g.w; x++) row[x] = g[y][x] === '.' ? 0 : 1;
      m.push(row);
    }
    return m;
  }

  // ------------------------------------------------------------- sprites
  const SPRITE_SCALE = 3; // low-res pixel -> backing pixel

  function drawGridTo(ctx, g, colors, scale) {
    const S = scale;
    for (let y = 0; y < g.h; y++) {
      for (let x = 0; x < g.w; x++) {
        const ch = g[y][x];
        if (ch === '.') continue;
        const color = colors[ch];
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(x * S, y * S, S, S);
      }
    }
  }

  function makeSprite(g, colors) {
    const S = SPRITE_SCALE;
    const canvas = document.createElement('canvas');
    canvas.width = g.w * S;
    canvas.height = g.h * S;
    const ctx = canvas.getContext('2d');
    drawGridTo(ctx, g, colors, S);
    return { canvas, w: g.w, h: g.h, scale: S, mask: maskOf(g) };
  }

  // --------------------------------------------------------------- dino
  // 33 x 24 grid. F = body, S = shade, E = eye white, P = pupil/mouth.
  function dinoLeg(g, x0, lift) {
    if (lift === 'up') {
      // knee raised: thigh short, foot tucked back under the belly
      rect(g, x0, 15, 4, 3);
      rect(g, x0 + 1, 17, 3, 2);
      rect(g, x0 - 1, 19, 6, 2);
    } else if (lift === 'reach') {
      // leg extended forward for a stride
      rect(g, x0, 15, 4, 5);
      rect(g, x0 + 2, 19, 3, 2);
      rect(g, x0 + 2, 21, 7, 2);
    } else {
      rect(g, x0, 15, 4, 6);
      rect(g, x0 + 1, 20, 3, 2);
      rect(g, x0 - 1, 22, 8, 2);
    }
  }

  function dinoGrid(pose) {
    const g = makeGrid(33, 24);

    // --- tail: thick at the hip, sweeping up and left to a point
    rect(g, 8, 10, 3, 6);
    rect(g, 5, 9, 4, 5);
    rect(g, 3, 8, 3, 3);
    rect(g, 1, 8, 2, 2);

    // --- body
    rect(g, 9, 10, 13, 6);
    rect(g, 11, 9, 10, 1);
    rect(g, 13, 8, 7, 1);
    rect(g, 10, 15, 11, 1);

    // --- neck rising into the head
    rect(g, 20, 8, 4, 4);
    rect(g, 22, 6, 3, 3);

    // --- head
    rect(g, 23, 1, 8, 8);
    rect(g, 24, 0, 6, 1);
    rect(g, 31, 3, 1, 4);

    // --- brow ridge, jaw line, nostril
    rect(g, 26, 1, 4, 1, 'S');
    rect(g, 27, 7, 4, 1, 'P');
    rect(g, 28, 8, 3, 1, 'P');
    rect(g, 30, 4, 1, 1, 'P');

    // --- eye
    rect(g, 27, 2, 2, 2, 'E');
    px(g, 28, 3, 'P');

    // --- shading
    rect(g, 12, 8, 2, 1, 'S');
    rect(g, 9, 10, 1, 3, 'S');
    rect(g, 23, 1, 1, 3, 'S');

    // --- little arm
    rect(g, 20, 12, 4, 1);
    rect(g, 22, 13, 2, 1);
    rect(g, 21, 13, 1, 1, 'S');

    // --- legs
    if (pose === 'runA') {
      dinoLeg(g, 10, 'up');
      dinoLeg(g, 17, 'reach');
    } else if (pose === 'runB') {
      dinoLeg(g, 10, 'reach');
      dinoLeg(g, 17, 'up');
    } else if (pose === 'jump') {
      rect(g, 10, 15, 4, 3);
      rect(g, 10, 18, 4, 2);
      rect(g, 8, 20, 6, 2);
      rect(g, 17, 15, 4, 3);
      rect(g, 17, 18, 4, 2);
      rect(g, 17, 20, 6, 2);
    } else if (pose === 'dead') {
      rect(g, 27, 2, 1, 2, 'P');
      rect(g, 29, 2, 1, 2, 'P');
      rect(g, 10, 15, 4, 3);
      rect(g, 8, 18, 6, 2);
      rect(g, 17, 15, 4, 3);
      rect(g, 18, 18, 6, 2);
    } else {
      dinoLeg(g, 10, null);
      dinoLeg(g, 17, null);
    }

    return g;
  }

  // Ducking dino: a long low silhouette, 40 x 15.
  function dinoDuckGrid(dead) {
    const g = makeGrid(40, 15);

    // tail
    rect(g, 0, 5, 3, 3);
    rect(g, 3, 4, 3, 4);
    rect(g, 6, 4, 3, 5);
    // long low body
    rect(g, 9, 4, 17, 7);
    rect(g, 11, 3, 13, 1);
    rect(g, 9, 11, 15, 1);
    // neck
    rect(g, 25, 4, 3, 6);
    // head
    rect(g, 27, 1, 9, 8);
    rect(g, 28, 0, 7, 1);
    rect(g, 36, 3, 1, 4);
    // brow / mouth / nostril
    rect(g, 30, 1, 4, 1, 'S');
    rect(g, 31, 7, 4, 1, 'P');
    rect(g, 32, 8, 3, 1, 'P');
    rect(g, 35, 4, 1, 1, 'P');
    // eye
    rect(g, 31, 2, 2, 2, 'E');
    if (dead) {
      rect(g, 31, 2, 1, 2, 'P');
      rect(g, 32, 2, 1, 1, 'P');
    } else {
      px(g, 32, 3, 'P');
    }
    // shading
    rect(g, 12, 3, 2, 1, 'S');
    rect(g, 27, 1, 1, 3, 'S');
    // legs tucked under the body
    rect(g, 12, 11, 4, 2);
    rect(g, 10, 13, 6, 2);
    rect(g, 19, 11, 4, 2);
    rect(g, 18, 13, 6, 2);
    return g;
  }

  // ------------------------------------------------------------- cacti
  function cactusGrid(kind) {
    if (kind === 'small') {
      const g = makeGrid(11, 22);
      rect(g, 4, 2, 4, 20); // trunk
      rect(g, 1, 8, 3, 2); // left arm out
      rect(g, 1, 5, 2, 5); // left arm up
      rect(g, 8, 12, 2, 2); // right arm out
      rect(g, 9, 8, 2, 6); // right arm up
      rect(g, 5, 3, 1, 1, 'S');
      rect(g, 4, 2, 1, 6, 'S');
      return g;
    }
    if (kind === 'big') {
      const g = makeGrid(17, 40);
      rect(g, 6, 3, 6, 36); // trunk
      rect(g, 1, 14, 5, 3); // left arm
      rect(g, 1, 8, 4, 9);
      rect(g, 13, 20, 4, 3); // right arm
      rect(g, 13, 12, 4, 11);
      rect(g, 7, 4, 2, 3, 'S');
      rect(g, 6, 3, 1, 12, 'S');
      rect(g, 1, 8, 1, 7, 'S');
      return g;
    }
    // triple (bundle of three)
    const g = makeGrid(30, 26);
    const one = (ox, oy, h) => {
      rect(g, ox + 3, oy + 2, 4, h);
      rect(g, ox, oy + 7, 3, 2);
      rect(g, ox, oy + 4, 2, 5);
      rect(g, ox + 7, oy + 9, 2, 2);
      rect(g, ox + 8, oy + 6, 2, 5);
    };
    one(0, 4, 18);
    one(10, 0, 22);
    one(20, 6, 16);
    return g;
  }

  // --------------------------------------------------------- pterodactyl
  // 32 x 24 grid, facing left, wing up or down.
  function birdGrid(frame) {
    const g = makeGrid(32, 24);
    if (frame === 0) {
      // wing raised: fans up and back from the shoulder
      const rows = [
        [22, 24], [21, 24], [19, 23], [17, 22],
        [15, 21], [13, 20], [11, 19],
      ];
      rows.forEach(([a, b], i) => rect(g, a, 2 + i, b - a + 1, 1));
      rect(g, 18, 4, 1, 3, 'S');
      rect(g, 14, 6, 1, 2, 'S');
    } else {
      // wing lowered
      const rows = [
        [11, 19], [13, 20], [15, 21], [17, 22],
        [19, 23], [21, 24], [22, 24],
      ];
      rows.forEach(([a, b], i) => rect(g, a, 9 + i, b - a + 1, 1));
      rect(g, 18, 10, 1, 3, 'S');
      rect(g, 14, 9, 1, 2, 'S');
    }
    // body
    rect(g, 10, 9, 13, 5);
    rect(g, 11, 8, 11, 1);
    rect(g, 12, 14, 9, 1);
    // neck + head
    rect(g, 6, 8, 5, 5);
    rect(g, 4, 6, 5, 6);
    rect(g, 5, 5, 4, 1);
    // beak (hooked, pointing left)
    rect(g, 0, 9, 5, 2, 'P');
    rect(g, 1, 8, 3, 1, 'P');
    px(g, 0, 10, 'P');
    // crest
    rect(g, 6, 4, 3, 2);
    rect(g, 8, 3, 2, 2);
    // eye
    rect(g, 6, 7, 2, 2, 'E');
    px(g, 6, 8, 'P');
    // tail
    rect(g, 22, 10, 4, 4);
    rect(g, 25, 11, 4, 2);
    rect(g, 28, 12, 2, 1);
    return g;
  }

  // --------------------------------------------------------------- items
  function powerupGrid(kind) {
    const g = makeGrid(16, 16);
    // rounded frame
    rect(g, 2, 1, 12, 14);
    rect(g, 1, 3, 14, 10);
    rect(g, 3, 0, 10, 1);
    rect(g, 3, 15, 10, 1);
    if (kind === 'shield') {
      // shield outline in shade, emblem in body color
      rect(g, 4, 4, 8, 6, 'E');
      rect(g, 5, 10, 6, 2, 'E');
      rect(g, 6, 12, 4, 1, 'E');
      rect(g, 5, 5, 6, 4, 'S');
      rect(g, 6, 9, 4, 2, 'S');
      px(g, 8, 6, 'E');
      rect(g, 7, 7, 2, 3, 'E');
    } else if (kind === 'magnet') {
      rect(g, 4, 4, 3, 8, 'E');
      rect(g, 9, 4, 3, 8, 'E');
      rect(g, 4, 4, 8, 2, 'E');
      rect(g, 4, 10, 3, 2, 'P');
      rect(g, 9, 10, 3, 2, 'P');
    } else if (kind === 'slow') {
      // clock
      rect(g, 4, 3, 8, 10, 'E');
      rect(g, 7, 5, 2, 5, 'S');
      rect(g, 8, 9, 3, 2, 'S');
      px(g, 8, 2, 'S');
      px(g, 7, 13, 'S');
    } else {
      // star / bonus
      rect(g, 7, 3, 2, 10, 'E');
      rect(g, 3, 6, 10, 2, 'E');
      rect(g, 5, 4, 6, 8, 'S');
    }
    return g;
  }

  function rocketGrid() {
    const g = makeGrid(14, 26);
    rect(g, 5, 0, 4, 3);
    rect(g, 4, 3, 6, 3);
    rect(g, 3, 6, 8, 9);
    rect(g, 3, 15, 8, 3);
    rect(g, 1, 10, 2, 5, 'S'); // fins
    rect(g, 11, 10, 2, 5, 'S');
    rect(g, 2, 18, 10, 2, 'P');
    rect(g, 4, 20, 6, 3, 'E');
    rect(g, 5, 23, 4, 3, 'S');
    px(g, 6, 8, 'E');
    px(g, 7, 8, 'P');
    return g;
  }

  // ------------------------------------------------------------- caches
  class SpriteBank {
    constructor() {
      this.cache = new Map();
      this.grids = new Map();
    }

    _get(key, buildGrid) {
      if (!this.cache.has(key)) {
        const g = this.grids.get(key) || buildGrid();
        this.grids.set(key, g);
        this.cache.set(key, g);
      }
      return this.cache.get(key);
    }

    grid(key, buildGrid) {
      if (!this.grids.has(key)) this.grids.set(key, buildGrid());
      return this.grids.get(key);
    }

    sprite(key, palette, buildGrid) {
      const g = this.grid(key, buildGrid);
      const colors = {
        F: palette.body,
        S: palette.shade,
        E: palette.eye,
        P: palette.pupil,
      };
      return makeSprite(g, colors);
    }
  }

  const bank = new SpriteBank();

  NS.sprites = {
    bank,
    makeGrid,
    rect,
    px,
    line,
    makeSprite,
    dinoGrid,
    dinoDuckGrid,
    cactusGrid,
    birdGrid,
    powerupGrid,
    rocketGrid,
    SPRITE_SCALE,
  };
})();
