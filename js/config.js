/* Dino Rush — tuning, themes, missions and achievements. */
(function () {
  'use strict';

  const NS = window.DinoGame;

  const CONFIG = {
    // virtual resolution (portrait friendly); scaled to fit the stage
    width: 960,
    height: 540,
    groundY: 452,
    dinoX: 148,
    dinoW: 33,
    dinoH: 24,
    dinoDuckW: 40,
    dinoDuckH: 15,
    gravity: 2750,
    jumpVel: -990,
    doubleJumpVel: -840,
    fastFallVel: 1800,
    baseSpeed: 440,
    maxSpeed: 980,
    speedGainPerSec: 16,
    baseGap: 560,
    minGap: 320,
    coinValue: 1,
    // world units: 50 px == 1 metre; the sky changes theme every 400 m
    pxPerMeter: 50,
    cycleMeters: 320,
    comboWindow: 2.0,
    startLives: 1,
    shieldTime: 9,
    magnetTime: 9,
    boostTime: 4.2,
    slowTime: 6,
    invulnAfterHit: 1.6,
  };

  // Background tints for the day/night cycle plus named milestones.
  const THEMES = {
    day: {
      skyTop: '#cfe9ff',
      skyBottom: '#f4fbff',
      sun: '#ffd76a',
      sunGlow: 'rgba(255,214,102,0.35)',
      far: '#c8def0',
      mid: '#b3cfe6',
      near: '#9dbfda',
      ground: '#e8f2f8',
      groundLine: '#c9dae6',
      ink: '#3f5162',
      inkSoft: '#8298a8',
      particle: '#ffffff',
    },
    dusk: {
      skyTop: '#ffb37a',
      skyBottom: '#ffe3bd',
      sun: '#ff8f4d',
      sunGlow: 'rgba(255,140,77,0.35)',
      far: '#e6b394',
      mid: '#d79a7d',
      near: '#bd8468',
      ground: '#f6e2cd',
      groundLine: '#dfc1a5',
      ink: '#5b3a2e',
      inkSoft: '#9a7261',
      particle: '#ffe9cf',
    },
    night: {
      skyTop: '#0f1830',
      skyBottom: '#22304f',
      sun: '#f4f1d9', // moon
      sunGlow: 'rgba(244,241,217,0.22)',
      far: '#26324f',
      mid: '#1d2843',
      near: '#161f36',
      ground: '#1b2540',
      groundLine: '#2e3c5e',
      // Obstacles must stay readable at night: a dim sky-tinted silhouette
      // reads as "shadow", a bright one reads as "the player".
      ink: '#a9bdd6',
      inkSoft: '#6c7d99',
      particle: '#cfe0ff',
    },
    dawn: {
      skyTop: '#8fb9d9',
      skyBottom: '#ffe7d1',
      sun: '#ffcfa3',
      sunGlow: 'rgba(255,207,163,0.35)',
      far: '#a8c6da',
      mid: '#8fb2cb',
      near: '#769bb6',
      ground: '#e2eef4',
      groundLine: '#c2d7e3',
      ink: '#33475a',
      inkSoft: '#7690a3',
      particle: '#ffffff',
    },
  };

  const THEME_ORDER = ['day', 'dusk', 'night', 'dawn'];

  // Sky accents layered on top of a theme at certain score bands.
  const SKY_THEMES = ['clear', 'aurora', 'space'];

  const MISSIONS = [
    { id: 'dodge', label: 'Dodge obstacles', goal: 40, unit: '', icon: 'run' },
    { id: 'coins', label: 'Collect coins', goal: 25, unit: '', icon: 'coin' },
    { id: 'stomp', label: 'Stomp birds', goal: 2, unit: '', icon: 'stomp' },
    { id: 'powerups', label: 'Grab power-ups', goal: 2, unit: '', icon: 'power' },
    { id: 'distance', label: 'Run', goal: 500, unit: 'm', icon: 'route' },
    { id: 'combo', label: 'Hit a x8 coin combo', goal: 8, unit: 'x', icon: 'combo' },
  ];

  const ACHIEVEMENTS = [
    { id: 'first', name: 'First Steps', desc: 'Reach a score of 100.', tier: 1 },
    { id: 'coin50', name: 'Coin Collector', desc: 'Collect 50 coins in one run.', tier: 1 },
    { id: 'dist500', name: 'Trailblazer', desc: 'Run 500 m in one run.', tier: 1 },
    { id: 'stomp5', name: 'Birdie Bounce', desc: 'Stomp 5 birds in one run.', tier: 2 },
    { id: 'night', name: 'Night Owl', desc: 'Survive until night falls.', tier: 2 },
    { id: 'shield', name: 'Shielded', desc: 'Let a shield save you from a crash.', tier: 2 },
    { id: 'combo12', name: 'Combo King', desc: 'Reach a x12 coin combo.', tier: 3 },
    { id: 'score1000', name: 'Millennium Dino', desc: 'Reach a score of 1000.', tier: 3 },
    { id: 'meteor', name: 'Meteor Dodger', desc: 'Survive a meteor shower.', tier: 4 },
    { id: 'dist2000', name: 'Marathoner', desc: 'Run 2000 m in one run.', tier: 4 },
  ];

  const DEFAULT_MISSIONS = ['dodge', 'coins', 'stomp'];

  NS.CONFIG = CONFIG;
  NS.THEMES = THEMES;
  NS.THEME_ORDER = THEME_ORDER;
  NS.SKY_THEMES = SKY_THEMES;
  NS.MISSIONS = MISSIONS;
  NS.ACHIEVEMENTS = ACHIEVEMENTS;
  NS.DEFAULT_MISSIONS = DEFAULT_MISSIONS;
})();
