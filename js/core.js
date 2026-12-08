/* Dino Rush — shared helpers, storage and palette math. */
(function () {
  'use strict';

  const NS = (window.DinoGame = window.DinoGame || {});
  const TAU = Math.PI * 2;

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (t) => {
    t = clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  };
  const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));
  const choice = (arr) => arr[Math.floor(Math.random() * arr.length)];

  /** Pick a value from [[value, weight], ...]. */
  function weighted(items) {
    let total = 0;
    for (let i = 0; i < items.length; i++) total += Math.max(0, items[i][1]);
    let r = Math.random() * total;
    for (let i = 0; i < items.length; i++) {
      r -= Math.max(0, items[i][1]);
      if (r <= 0) return items[i][0];
    }
    return items[items.length - 1][0];
  }

  function hexToRgb(hex) {
    let h = String(hex).replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function mixColor(a, b, t) {
    const A = hexToRgb(a);
    const B = hexToRgb(b);
    return (
      'rgb(' +
      Math.round(lerp(A.r, B.r, t)) + ',' +
      Math.round(lerp(A.g, B.g, t)) + ',' +
      Math.round(lerp(A.b, B.b, t)) + ')'
    );
  }

  const store = {
    get(key, fallback) {
      try {
        const raw = window.localStorage.getItem('dino-rush:' + key);
        return raw == null ? fallback : JSON.parse(raw);
      } catch (err) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        window.localStorage.setItem('dino-rush:' + key, JSON.stringify(value));
      } catch (err) {
        /* private mode / file:// — keep playing without persistence */
      }
    },
  };

  const pad = (n, width = 5) =>
    String(Math.max(0, Math.floor(Number(n) || 0))).padStart(width, '0');

  const timeString = (seconds) => {
    const s = Math.max(0, Math.floor(seconds));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };

  NS.util = {
    TAU,
    clamp,
    lerp,
    smoothstep,
    rand,
    randInt,
    choice,
    weighted,
    hexToRgb,
    mixColor,
    store,
    pad,
    timeString,
  };
})();
