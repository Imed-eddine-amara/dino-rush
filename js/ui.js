/* Dino Rush — UI wiring: HUD, overlays, missions, shop, settings. */
(function () {
  'use strict';

  const NS = window.DinoGame;
  const U = NS.util;

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  const ICONS = {
    run: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 4a2 2 0 1 0 0-.01"/><path d="M10 20l2-6 3 2 1 4"/><path d="M7 10l3-3 4 1 2 4"/><path d="M4 14l3-1"/></svg>',
    coin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="8"/><path d="M12 8v8M9.5 10h5M9.5 14h5"/></svg>',
    stomp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 15c3-4 6-4 8 0s5 4 8 0"/><path d="M12 3v6M9 6l3 3 3-3"/></svg>',
    power: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>',
    route: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H14a4 4 0 0 0 0-8H9a4 4 0 0 1 0-8h1"/></svg>',
    combo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2l2.4 6.5H21l-5.3 4 2 6.5-5.7-4.1-5.7 4.1 2-6.5L3 8.5h6.6z"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/></svg>',
    magnet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 4v8a6 6 0 0 0 12 0V4"/><path d="M6 8h4M14 8h4"/></svg>',
    rocket: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 2c3 3 4 6 4 10l-4 4-4-4c0-4 1-7 4-10z"/><path d="M8 12l-4 3 4 1M16 12l4 3-4 1"/><circle cx="12" cy="8" r="1.4"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 5H5v2a3 3 0 0 0 3 3M16 5h3v2a3 3 0 0 1-3 3"/><path d="M12 13v4M9 20h6"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="7" y="5" width="3.5" height="14" rx="1"/><rect x="13.5" y="5" width="3.5" height="14" rx="1"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/></svg>',
    retry: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 6.3"/><path d="M20 4v7h-7"/></svg>',
    shop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 7l2-3h12l2 3v3a2 2 0 0 1-2 2 2 2 0 0 1-2-1.5A2 2 0 0 1 12 12a2 2 0 0 1-4 0 2 2 0 0 1-2 1.5A2 2 0 0 1 4 11z"/><path d="M5 12v8h14v-8"/></svg>',
    stats: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 20V10M12 20V4M19 20v-7"/></svg>',
    sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/></svg>',
    mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 9l4 6M21 9l-4 6"/></svg>',
    note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l10-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="16" cy="16" r="3"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.9 6.6 7.1.7-5.4 4.8 1.6 7-6.2-3.7L5.8 21l1.6-7L2 9.3l7.1-.7z"/></svg>',
    keyboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 1 1-4 0v-.1A1.7 1.7 0 0 0 7 19.4a1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0-1.2-2.9H1a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 2.6 7a1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 7 2.6h.1A1.7 1.7 0 0 0 8.3 1V1a2 2 0 1 1 4 0v.1A1.7 1.7 0 0 0 15 2.6a1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0 1.2 2.9h.1a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>',
  };

  function icon(name, cls) {
    const span = el('span', 'ico' + (cls ? ' ' + cls : ''));
    span.innerHTML = ICONS[name] || ICONS.star;
    return span;
  }

  class UI {
    constructor() {
      this.root = $('#ui');
      this.game = null;
      this.cache = {};
      this.noticeTimer = 0;
      this.buildHud();
      this.buildOverlays();
      this.bindStatic();
    }

    attach(game) {
      this.game = game;
      this.syncMenu();
      this.setMuteIcon();
      this.showMenu();
      if (game.bindTouchButtons) game.bindTouchButtons();
    }

    // -------------------------------------------------------------- build
    buildHud() {
      const hud = $('#hud');
      hud.innerHTML = '';
      const row = el('div', 'hud-row');
      const left = el('div', 'hud-left');
      this.$score = el('div', 'hud-score', '00000');
      this.$best = el('div', 'hud-best');
      left.append(this.$score, this.$best);
      const right = el('div', 'hud-right');

      this.$coinPill = el('div', 'pill coin-pill');
      this.$coinPill.innerHTML = ICONS.coin + '<span class="pill-num">0</span>';
      this.$coinNum = this.$coinPill.querySelector('.pill-num');

      this.$comboPill = el('div', 'pill combo-pill');
      this.$comboPill.innerHTML = '<span class="combo-x">x1</span><span class="combo-bar"><i></i></span>';
      this.$comboX = this.$comboPill.querySelector('.combo-x');
      this.$comboBar = this.$comboPill.querySelector('.combo-bar i');

      right.append(this.$coinPill, this.$comboPill);
      row.append(left, right);
      hud.append(row);

      const powers = el('div', 'power-strip');
      hud.append(powers);
      this.$powers = powers;

      this.$notice = el('div', 'notice');
      hud.append(this.$notice);

      this.$missionDock = el('div', 'mission-dock');
      hud.append(this.$missionDock);

      const controls = el('div', 'hud-controls');
      this.$pauseBtn = el('button', 'hud-btn');
      this.$pauseBtn.innerHTML = ICONS.pause;
      this.$pauseBtn.title = 'Pause (P)';
      this.$pauseBtn.onclick = () => {
        NS.sound.click();
        this.pauseClick();
      };
      this.$muteBtn = el('button', 'hud-btn');
      this.$muteBtn.title = 'Sound (M)';
      this.$muteBtn.onclick = () => {
        this.toggleMute();
      };
      controls.append(this.$pauseBtn, this.$muteBtn);
      hud.append(controls);

      this.$touch = el('div', 'touch-controls');
      const jump = el('button', 'touch-btn jump-btn', 'JUMP');
      jump.id = 'btnJump';
      const duck = el('button', 'touch-btn duck-btn', 'DUCK');
      duck.id = 'btnDuck';
      this.$touch.append(duck, jump);
      $('#stageWrap').append(this.$touch);
    }

    buildOverlays() {
      const root = this.root;
      root.innerHTML = '';

      // ---- menu
      const menu = el('section', 'screen menu');
      menu.dataset.screen = 'menu';
      const panel = el('div', 'panel menu-panel');
      const brand = el('div', 'brand');
      brand.append(el('span', 'brand-kicker', 'ENDLESS RUNNER'));
      const title = el('h1', 'title');
      title.innerHTML = '<span class="t-dino">DINO</span><span class="t-rush">RUSH</span>';
      brand.append(title);
      panel.append(brand);
      panel.append(el('p', 'tagline', 'Jump, double-jump and stomp through a living pixel world. Chain coins, grab power-ups and outrun the night.'));

      const bestRow = el('div', 'best-row');
      this.$menuBest = el('div', 'best-chip');
      this.$menuBest.innerHTML = ICONS.trophy + '<span>Best <b class="v">0</b></span>';
      this.$menuCoins = el('div', 'best-chip');
      this.$menuCoins.innerHTML = ICONS.coin + '<span>Coins <b class="v">0</b></span>';
      bestRow.append(this.$menuBest, this.$menuCoins);
      panel.append(bestRow);

      const play = el('button', 'btn btn-primary btn-xl');
      play.innerHTML = ICONS.play + '<span>PLAY</span><kbd>SPACE</kbd>';
      play.onclick = () => this.playClick();
      panel.append(play);

      const menuActions = el('div', 'menu-actions');
      const mk = (label, name, fn) => {
        const b = el('button', 'btn btn-ghost');
        b.innerHTML = ICONS[name] + '<span>' + label + '</span>';
        b.onclick = () => {
          NS.sound.click();
          fn();
        };
        return b;
      };
      menuActions.append(
        mk('Skins', 'shop', () => this.openShop()),
        mk('Awards', 'trophy', () => this.openAwards()),
        mk('How to play', 'keyboard', () => this.openHelp()),
        mk('Stats', 'stats', () => this.openStats())
      );
      panel.append(menuActions);

      const menuFoot = el('div', 'menu-foot');
      this.$mute2 = el('button', 'chip-btn');
      this.$mute2.onclick = () => this.toggleMute();
      this.$music2 = el('button', 'chip-btn');
      this.$music2.innerHTML = ICONS.note + '<span>Music</span>';
      this.$music2.onclick = () => this.toggleMusic();
      const chill = el('button', 'chip-btn');
      chill.innerHTML = ICONS.shield + '<span>Chill mode</span>';
      this.$chill = chill;
      chill.onclick = () => this.toggleChill();
      menuFoot.append(this.$mute2, this.$music2, chill);
      panel.append(menuFoot);

      const hint = el('div', 'menu-hint');
      hint.innerHTML =
        '<kbd>SPACE</kbd> jump · double-tap for double jump · <kbd>↓</kbd> duck · <kbd>P</kbd> pause';
      panel.append(hint);
      menu.append(panel);
      this.$menu = menu;
      root.append(menu);

      // ---- HUD wrapper (always visible in-game, hidden on menu)
      // hud lives outside overlays; we toggle a class on body.

      // ---- pause
      const pause = el('section', 'screen overlay');
      pause.dataset.screen = 'pause';
      const pausePanel = el('div', 'panel modal');
      pausePanel.append(el('h2', 'modal-title', 'Paused'));
      pausePanel.append(el('p', 'modal-sub', 'Take a breath. The world will wait.'));
      const pauseActions = el('div', 'modal-actions');
      const resumeB = el('button', 'btn btn-primary');
      resumeB.innerHTML = ICONS.play + '<span>Resume</span>';
      resumeB.onclick = () => {
        NS.sound.click();
        this.resumeClick();
      };
      const restartB = el('button', 'btn btn-ghost');
      restartB.innerHTML = ICONS.retry + '<span>Restart</span>';
      restartB.onclick = () => {
        NS.sound.click();
        this.retryClick();
      };
      const pauseMenu = el('button', 'btn btn-ghost');
      pauseMenu.innerHTML = ICONS.home + '<span>Menu</span>';
      pauseMenu.onclick = () => {
        NS.sound.click();
        this.game.toMenu();
      };
      pauseActions.append(resumeB, restartB, pauseMenu);
      pausePanel.append(pauseActions);
      const pauseToggles = el('div', 'modal-toggles');
      pauseToggles.append(this.makeToggle('Sound', () => !NS.sound.muted, (v) => this.setMute(!v)));
      pauseToggles.append(this.makeToggle('Music', () => NS.sound.musicOn, (v) => this.setMusic(v)));
      pauseToggles.append(
        this.makeToggle(
          'Reduce motion',
          () => (this.game ? this.game.reduceMotion : U.store.get('reduceMotion', false)),
          (v) => {
            if (this.game) this.game.reduceMotion = v;
            U.store.set('reduceMotion', v);
          }
        )
      );
      pausePanel.append(pauseToggles);
      pause.append(pausePanel);
      root.append(pause);

      // ---- game over
      const over = el('section', 'screen overlay');
      over.dataset.screen = 'over';
      const overPanel = el('div', 'panel modal over-panel');
      this.$overKicker = el('div', 'over-kicker');
      this.$overTitle = el('h2', 'modal-title');
      this.$overScore = el('div', 'over-score');
      this.$overGrid = el('div', 'over-grid');
      this.$overMissions = el('div', 'over-missions');
      this.$overAwards = el('div', 'over-awards');
      overPanel.append(this.$overKicker, this.$overTitle, this.$overScore, this.$overGrid, this.$overMissions, this.$overAwards);
      const overActions = el('div', 'modal-actions');
      const retry = el('button', 'btn btn-primary');
      retry.innerHTML = ICONS.retry + '<span>Run again</span><kbd>SPACE</kbd>';
      retry.onclick = () => {
        NS.sound.click();
        this.retryClick();
      };
      const overMenu = el('button', 'btn btn-ghost');
      overMenu.innerHTML = ICONS.home + '<span>Menu</span>';
      overMenu.onclick = () => {
        NS.sound.click();
        this.game.toMenu();
      };
      const overShop = el('button', 'btn btn-ghost');
      overShop.innerHTML = ICONS.shop + '<span>Skins</span>';
      overShop.onclick = () => {
        NS.sound.click();
        this.openShop();
      };
      overActions.append(retry, overShop, overMenu);
      overPanel.append(overActions);
      const autoHint = el('div', 'auto-hint', 'Tip: collect the same coins without missing to grow your multiplier.');
      overPanel.append(autoHint);
      over.append(overPanel);
      this.$over = over;
      root.append(over);

      // ---- shop
      root.append(this.buildShop());
      // ---- awards
      root.append(this.buildAwards());
      // ---- stats
      root.append(this.buildStats());
      // ---- help
      root.append(this.buildHelp());
    }

    makeToggle(label, getter, setter) {
      const wrap = el('label', 'toggle');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = !!getter();
      const track = el('span', 'toggle-track');
      const text = el('span', 'toggle-label', label);
      input.onchange = () => {
        setter(input.checked);
        NS.sound.click();
      };
      wrap.append(input, track, text);
      wrap._input = input;
      return wrap;
    }

    buildShop() {
      const shop = el('section', 'screen overlay');
      shop.dataset.screen = 'shop';
      const panel = el('div', 'panel modal wide');
      const head = el('div', 'modal-head');
      head.append(el('h2', 'modal-title', 'Skins'));
      const coins = el('div', 'wallet-chip');
      coins.innerHTML = ICONS.coin + '<b class="v">0</b>';
      this.$shopCoins = coins;
      head.append(coins);
      panel.append(head);
      panel.append(el('p', 'modal-sub', 'Spend the coins you collect. Every skin is cosmetic — pick the dino you like best.'));
      this.$skinGrid = el('div', 'skin-grid');
      panel.append(this.$skinGrid);
      const actions = el('div', 'modal-actions');
      const back = el('button', 'btn btn-ghost');
      back.innerHTML = ICONS.back + '<span>Back</span>';
      back.onclick = () => {
        NS.sound.click();
        this.closeOverlay();
      };
      actions.append(back);
      panel.append(actions);
      shop.append(panel);
      return shop;
    }

    buildAwards() {
      const awards = el('section', 'screen overlay');
      awards.dataset.screen = 'awards';
      const panel = el('div', 'panel modal wide');
      panel.append(el('h2', 'modal-title', 'Awards'));
      panel.append(el('p', 'modal-sub', 'Milestones earned across every run.'));
      this.$awardList = el('div', 'award-list');
      panel.append(this.$awardList);
      const actions = el('div', 'modal-actions');
      const back = el('button', 'btn btn-ghost');
      back.innerHTML = ICONS.back + '<span>Back</span>';
      back.onclick = () => {
        NS.sound.click();
        this.closeOverlay();
      };
      actions.append(back);
      panel.append(actions);
      awards.append(panel);
      return awards;
    }

    buildStats() {
      const stats = el('section', 'screen overlay');
      stats.dataset.screen = 'stats';
      const panel = el('div', 'panel modal');
      panel.append(el('h2', 'modal-title', 'Lifetime Stats'));
      this.$statsGrid = el('div', 'stats-grid');
      panel.append(this.$statsGrid);
      const actions = el('div', 'modal-actions');
      const back = el('button', 'btn btn-ghost');
      back.innerHTML = ICONS.back + '<span>Back</span>';
      back.onclick = () => {
        NS.sound.click();
        this.closeOverlay();
      };
      const reset = el('button', 'btn btn-danger');
      reset.innerHTML = ICONS.close + '<span>Reset save</span>';
      reset.onclick = () => {
        if (window.confirm('Erase best score, coins, skins and awards?')) {
          U.store.set('best', 0);
          U.store.set('wallet', 0);
          U.store.set('owned', ['classic']);
          U.store.set('achievements', {});
          U.store.set('skin', 'classic');
          U.store.set('stats', { runs: 0, totalCoins: 0, totalDistance: 0, bestCombo: 0, bestStomp: 0, playTime: 0 });
          location.reload();
        }
      };
      actions.append(back, reset);
      panel.append(actions);
      stats.append(panel);
      return stats;
    }

    buildHelp() {
      const help = el('section', 'screen overlay');
      help.dataset.screen = 'help';
      const panel = el('div', 'panel modal wide');
      panel.append(el('h2', 'modal-title', 'How to play'));
      const grid = el('div', 'help-grid');
      const items = [
        ['Space / ↑ / tap', 'Jump. Press again in mid-air for a double jump.'],
        ['↓ / swipe down', 'Duck under high birds. Hold in the air to fall fast.'],
        ['Stomp', 'Land on a bird while falling to bounce and score +120.'],
        ['Coins', 'Each coin is +10 x your multiplier. Miss one and the combo resets.'],
        ['Power-ups', 'Shield blocks one hit · Magnet pulls coins · Rocket doubles score · Slow-mo calms the world.'],
        ['Night cycle', 'Day fades to dusk, night and dawn every 320 m. Survive to see it all.'],
        ['Meteors', 'Past 900 points a warning flashes: meteors fall and leave burning craters. Jump them.'],
        ['Pause', 'P or Esc. Sound and music live in the pause menu.'],
      ];
      for (const [k, v] of items) {
        const row = el('div', 'help-row');
        row.append(el('div', 'help-key', k), el('div', 'help-text', v));
        grid.append(row);
      }
      panel.append(grid);
      const actions = el('div', 'modal-actions');
      const back = el('button', 'btn btn-primary');
      back.innerHTML = ICONS.play + '<span>Got it</span>';
      back.onclick = () => {
        NS.sound.click();
        this.closeOverlay();
      };
      actions.append(back);
      panel.append(actions);
      help.append(panel);
      return help;
    }

    bindStatic() {
      this.screens = $$('.screen');
      $('#app').addEventListener('pointerdown', () => NS.sound.init(), { once: true });
      window.addEventListener('keydown', (e) => {
        if (e.code === 'KeyM') this.toggleMute();
        if (e.code === 'KeyR' && this.game && (this.game.state === 'over' || this.game.state === 'paused')) {
          this.retryClick();
        }
      });
    }

    // ------------------------------------------------------------ actions
    playClick() {
      if (!this.game) return;
      NS.sound.init();
      NS.sound.click();
      if (this.game.state === 'menu') this.game.startRun();
      else if (this.game.state === 'over') this.game.restart();
    }
    retryClick() {
      if (!this.game) return;
      if (this.game.state === 'over' || this.game.state === 'paused') {
        this.game.restart();
      }
    }
    pauseClick() {
      if (!this.game) return;
      if (this.game.state === 'playing') this.game.pause();
      else if (this.game.state === 'paused') this.game.resume();
    }
    resumeClick() {
      if (this.game) this.game.resume();
    }

    setMute(muted) {
      NS.sound.setMuted(muted);
      this.setMuteIcon();
      const t = this.$pauseToggles;
      void t;
      document.querySelectorAll('.toggle').forEach((tg) => {
        if (tg.querySelector('.toggle-label') && tg.querySelector('.toggle-label').textContent === 'Sound' && tg._input) {
          tg._input.checked = !muted;
        }
      });
    }
    toggleMute() {
      this.setMute(!NS.sound.muted);
    }
    setMuteIcon() {
      const muted = NS.sound.muted;
      const html = (muted ? ICONS.mute : ICONS.sound) + '<span>' + (muted ? 'Muted' : 'Sound') + '</span>';
      if (this.$muteBtn) this.$muteBtn.innerHTML = muted ? ICONS.mute : ICONS.sound;
      if (this.$mute2) this.$mute2.innerHTML = html;
    }
    setMusic(on) {
      NS.sound.setMusic(on);
      if (this.$music2) {
        this.$music2.classList.toggle('active', on);
      }
    }
    toggleMusic() {
      this.setMusic(!NS.sound.musicOn);
    }
    toggleChill() {
      if (!this.game) return;
      this.game.chill = !this.game.chill;
      U.store.set('chill', this.game.chill);
      this.$chill.classList.toggle('active', this.game.chill);
      NS.sound.click();
    }

    // ------------------------------------------------------------ screens
    showScreen(name) {
      for (const s of this.screens) {
        s.classList.toggle('visible', s.dataset.screen === name);
      }
      document.body.classList.toggle('in-game', name === 'game' || name === 'pause');
      document.body.classList.toggle('menu-open', name === 'menu');
    }

    showMenu() {
      this.showScreen('menu');
      this.syncMenu();
    }
    showGame() {
      this.showScreen('game');
      this.syncRun();
    }
    showPause() {
      this.showScreen('pause');
      document.body.classList.add('in-game');
    }
    showOver(data) {
      this.showScreen('over');
      this.renderOver(data);
    }
    openShop() {
      this.renderShop();
      this.showScreen('shop');
    }
    openAwards() {
      this.renderAwards();
      this.showScreen('awards');
    }
    openStats() {
      this.renderStats();
      this.showScreen('stats');
    }
    openHelp() {
      this.showScreen('help');
    }
    closeOverlay() {
      if (this.game && this.game.state && this.game.state !== 'menu') {
        if (this.game.state === 'over') this.showOver(this.lastOver || {});
        else this.showGame();
      } else {
        this.showMenu();
      }
    }

    // ------------------------------------------------------------- syncing
    syncMenu() {
      if (!this.game) return;
      const g = this.game;
      this.$menuBest.querySelector('.v').textContent = U.pad(g.best);
      this.$menuCoins.querySelector('.v').textContent = g.wallet;
      this.$chill.classList.toggle('active', g.chill);
      this.$music2.classList.toggle('active', NS.sound.musicOn);
      this.setMuteIcon();
    }

    syncRun() {
      if (!this.game) return;
      const g = this.game;
      const score = U.pad(Math.floor(g.score));
      if (this.cache.score !== score) {
        this.$score.textContent = score;
        this.cache.score = score;
      }
      this.$best.textContent = 'BEST ' + U.pad(Math.max(g.best, Math.floor(g.score)));
      this.$coinNum.textContent = g.coinCount;
      if (g.chill) {
        this.$best.textContent = 'BEST ' + U.pad(g.best) + ' · ' + '♥'.repeat(g.lives);
      }
      this.syncPowers(g.dino);
    }

    syncCombo(combo, pct, mult) {
      if (!this.$comboPill) return;
      if (combo <= 0) {
        this.$comboPill.classList.remove('visible');
        return;
      }
      this.$comboPill.classList.add('visible');
      this.$comboX.textContent = 'x' + mult;
      this.$comboBar.style.transform = 'scaleX(' + U.clamp(pct, 0, 1).toFixed(3) + ')';
      this.$comboPill.classList.toggle('hot', mult >= 3);
    }

    syncPowers(dino) {
      if (!dino) return;
      const powers = [];
      const add = (kind, t, max) => {
        if (t > 0) powers.push({ kind, t, max });
      };
      add('shield', dino.shieldT, NS.CONFIG.shieldTime);
      add('magnet', dino.magnetT, NS.CONFIG.magnetTime);
      add('boost', dino.boostT, NS.CONFIG.boostTime);
      add('slow', dino.slowT, NS.CONFIG.slowTime);
      const sig = powers.map((p) => p.kind + Math.ceil(p.t * 4)).join(',');
      if (this.cache.powers === sig) return;
      this.cache.powers = sig;
      this.$powers.innerHTML = '';
      for (const p of powers) {
        const meta = NS.POWER_META[p.kind];
        const chip = el('div', 'power-chip');
        chip.style.setProperty('--power', meta.color);
        chip.innerHTML = '<span class="pc-ico">' + ICONS[meta.glyph] + '</span>';
        const bar = el('span', 'pc-bar');
        const fill = el('i');
        fill.style.transform = 'scaleX(' + U.clamp(p.t / p.max, 0, 1).toFixed(3) + ')';
        bar.append(fill);
        chip.append(bar);
        this.$powers.append(chip);
      }
    }

    syncMissions(missions) {
      if (!this.$missionDock || !missions) return;
      this.$missionDock.innerHTML = '';
      for (const m of missions) {
        const chip = el('div', 'mission-chip' + (m.done ? ' done' : ''));
        chip.innerHTML =
          '<span class="mc-ico">' + (ICONS[m.def.icon] || ICONS.star) + '</span>' +
          '<span class="mc-body"><span class="mc-label">' + m.def.label + '</span>' +
          '<span class="mc-bar"><i style="transform:scaleX(' + U.clamp(m.progress / m.def.goal, 0, 1).toFixed(3) + ')"></i></span></span>' +
          '<span class="mc-num">' + (m.done ? ICONS.check : Math.floor(m.progress) + '/' + m.def.goal) + '</span>';
        this.$missionDock.append(chip);
      }
    }

    notice(text, life, tone) {
      if (!this.$notice) return;
      this.$notice.textContent = text;
      this.$notice.className = 'notice visible' + (tone ? ' ' + tone : '');
      clearTimeout(this.noticeTimer);
      this.noticeTimer = setTimeout(() => {
        this.$notice.classList.remove('visible');
      }, (life || 1.5) * 1000);
    }

    flashScore() {
      this.$score.classList.remove('pulse');
      void this.$score.offsetWidth;
      this.$score.classList.add('pulse');
    }

    // -------------------------------------------------------------- render
    renderOver(data) {
      this.lastOver = data;
      const g = this.game;
      this.$overKicker.textContent = data.isBest ? 'NEW PERSONAL BEST' : 'RUN OVER';
      this.$overKicker.classList.toggle('best', !!data.isBest);
      const titles = {
        bird: 'A bird got you.',
        cactus: 'Cactus: 1 — Dino: 0',
        meteor: 'Meteor strike!',
        fire: 'Burned to a crisp.',
      };
      this.$overTitle.textContent = titles[data.reason] || 'You crashed.';
      this.$overScore.innerHTML =
        '<span class="os-label">SCORE</span><span class="os-value">' + U.pad(data.score) + '</span>' +
        (data.isBest ? '<span class="os-badge">BEST</span>' : '<span class="os-sub">BEST ' + U.pad(data.best) + '</span>');

      this.$overGrid.innerHTML = '';
      const cells = [
        ['Coins', data.coins, 'coin'],
        ['Distance', data.meters + ' m', 'route'],
        ['Stomps', g ? g.stomps : 0, 'stomp'],
        ['Missions', data.completed + '/3', 'check'],
      ];
      for (const [label, value, ic] of cells) {
        const cell = el('div', 'og-cell');
        cell.innerHTML = '<span class="og-ico">' + ICONS[ic] + '</span><span class="og-val">' + value + '</span><span class="og-label">' + label + '</span>';
        this.$overGrid.append(cell);
      }

      this.$overMissions.innerHTML = '';
      const mt = el('div', 'om-title', 'Missions this run');
      this.$overMissions.append(mt);
      for (const m of data.missions) {
        const chip = el('div', 'mission-chip' + (m.done ? ' done' : ''));
        chip.innerHTML =
          '<span class="mc-ico">' + (ICONS[m.def.icon] || ICONS.star) + '</span>' +
          '<span class="mc-body"><span class="mc-label">' + m.def.label + '</span>' +
          '<span class="mc-bar"><i style="transform:scaleX(' + U.clamp(m.progress / m.def.goal, 0, 1).toFixed(3) + ')"></i></span></span>' +
          '<span class="mc-num">' + (m.done ? ICONS.check : Math.floor(m.progress) + '/' + m.def.goal) + '</span>';
        this.$overMissions.append(chip);
      }

      this.$overAwards.innerHTML = '';
      if (data.unlocked && data.unlocked.length) {
        this.$overAwards.append(el('div', 'oa-title', 'Awards unlocked'));
        const row = el('div', 'oa-row');
        for (const a of data.unlocked) {
          const chip = el('div', 'award-chip new');
          chip.innerHTML = ICONS.trophy + '<span>' + a.name + '</span>';
          row.append(chip);
        }
        this.$overAwards.append(row);
      }
    }

    renderShop() {
      const g = this.game;
      this.$shopCoins.querySelector('.v').textContent = g.wallet;
      this.$skinGrid.innerHTML = '';
      for (const skin of NS.SKINS) {
        const owned = g.owned.indexOf(skin.id) !== -1;
        const equipped = g.skinId === skin.id;
        const card = el('button', 'skin-card' + (equipped ? ' equipped' : '') + (owned ? '' : ' locked'));
        card.style.setProperty('--skin', skin.body);
        card.style.setProperty('--glow', skin.glow);
        const preview = document.createElement('canvas');
        preview.width = 124;
        preview.height = 96;
        preview.className = 'skin-preview';
        const spr = NS.skinSprite(skin, 'runA');
        const pctx = preview.getContext('2d');
        pctx.imageSmoothingEnabled = false;
        const scale = Math.min(112 / spr.width, 84 / spr.height);
        pctx.drawImage(spr, (124 - spr.width * scale) / 2, (96 - spr.height * scale) / 2, spr.width * scale, spr.height * scale);
        card.append(preview);
        card.append(el('div', 'skin-name', skin.name));
        const foot = el('div', 'skin-foot');
        if (!owned) {
          foot.innerHTML = ICONS.coin + '<span>' + skin.cost + '</span>';
        } else if (equipped) {
          foot.innerHTML = ICONS.check + '<span>Equipped</span>';
        } else {
          foot.innerHTML = '<span>Tap to wear</span>';
        }
        card.append(foot);
        card.onclick = () => {
          if (owned) {
            g.skinId = skin.id;
            g.skin = skin;
            U.store.set('skin', skin.id);
            NS.sound.click();
            this.renderShop();
          } else if (g.wallet >= skin.cost) {
            g.wallet -= skin.cost;
            g.owned.push(skin.id);
            U.store.set('wallet', g.wallet);
            U.store.set('owned', g.owned);
            NS.sound.powerup();
            this.renderShop();
            this.syncMenu();
          } else {
            NS.sound.hurt();
            card.classList.add('shake');
            setTimeout(() => card.classList.remove('shake'), 420);
          }
        };
        this.$skinGrid.append(card);
      }
    }

    renderAwards() {
      const g = this.game;
      this.$awardList.innerHTML = '';
      for (const a of NS.ACHIEVEMENTS) {
        const got = !!g.achievements[a.id];
        const row = el('div', 'award-row' + (got ? ' got' : ''));
        row.style.setProperty('--tier', String(a.tier));
        row.innerHTML =
          '<span class="aw-ico">' + (got ? ICONS.trophy : ICONS.star) + '</span>' +
          '<span class="aw-body"><span class="aw-name">' + a.name + '</span><span class="aw-desc">' + a.desc + '</span></span>' +
          '<span class="aw-state">' + (got ? '<span class="aw-done">' + ICONS.check + '</span>' : 'Locked') + '</span>';
        this.$awardList.append(row);
      }
    }

    renderStats() {
      const g = this.game;
      const s = g.stats;
      const cells = [
        ['Runs played', s.runs],
        ['Best score', U.pad(g.best)],
        ['Coins in wallet', g.wallet],
        ['Coins collected', s.totalCoins],
        ['Distance', s.totalDistance + ' m'],
        ['Best combo', 'x' + (s.bestCombo || 0)],
        ['Best stomps', s.bestStomp || 0],
        ['Awards', Object.keys(g.achievements).length + '/' + NS.ACHIEVEMENTS.length],
        ['Skins owned', g.owned.length + '/' + NS.SKINS.length],
        ['Play time', U.timeString(s.playTime)],
      ];
      this.$statsGrid.innerHTML = '';
      for (const [k, v] of cells) {
        const cell = el('div', 'stat-cell');
        cell.innerHTML = '<span class="stat-val">' + v + '</span><span class="stat-label">' + k + '</span>';
        this.$statsGrid.append(cell);
      }
    }
  }

  NS.UI = UI;
})();
