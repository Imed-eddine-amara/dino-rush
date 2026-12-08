/* Dino Rush — bootstrap. */
(function () {
  'use strict';

  const NS = window.DinoGame;

  function resize(canvas, game) {
    const wrap = canvas.parentElement;
    const rect = wrap.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const scale = Math.min(rect.width / NS.CONFIG.width, rect.height / NS.CONFIG.height);
    // The canvas element is stretched by CSS to fill the frame; we only need to
    // pick a backing resolution that matches the on-screen pixel density.
    const w = NS.CONFIG.width;
    const h = NS.CONFIG.height;
    void scale;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    game.dpr = dpr;
    game.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    game.ctx.imageSmoothingEnabled = false;
  }

  // Portrait phones get a rotate gate; everything else plays straight away.
  function updateOrientation() {
    const gate = document.querySelector('#rotate');
    if (!gate) return;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const portrait = window.matchMedia('(orientation: portrait)').matches;
    const small = Math.min(window.innerWidth, window.innerHeight) < 780;
    const dismissed = NS.util.store.get('rotate-dismissed', false);
    const needs = coarse && portrait && small && !dismissed;
    document.body.classList.toggle('needs-rotate', needs);
    document.body.dataset.rotate = needs ? 'yes' : 'no';
  }

  function boot() {
    updateOrientation();
    window.addEventListener('resize', updateOrientation);
    window.addEventListener('orientationchange', () => setTimeout(updateOrientation, 120));
    const anyway = document.getElementById('rotateAnyway');
    if (anyway) {
      anyway.addEventListener('click', () => {
        NS.util.store.set('rotate-dismissed', true);
        updateOrientation();
      });
    }

    const canvas = document.getElementById('game');
    const ui = new NS.UI();
    const game = new NS.Game(canvas, ui);
    ui.attach(game);
    game.start();

    const doResize = () => resize(canvas, game);
    doResize();
    window.addEventListener('resize', doResize);
    if (window.ResizeObserver) {
      new ResizeObserver(doResize).observe(canvas.parentElement);
    }

    // expose for debugging / tinkering
    window.dinoGame = game;
    window.dinoUI = ui;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
