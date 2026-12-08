/* Dino Rush — tiny WebAudio synthesizer (no asset files needed). */
(function () {
  'use strict';

  const NS = window.DinoGame;

  class Sound {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.muted = NS.util.store.get('muted', false);
      this.musicOn = NS.util.store.get('music', false);
      this._musicTimer = null;
      this._step = 0;
      this._nextNote = 0;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return this.ctx;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.55;
        this.master.connect(this.ctx.destination);
      } catch (err) {
        this.ctx = null;
      }
      return this.ctx;
    }

    setMuted(muted) {
      this.muted = !!muted;
      NS.util.store.set('muted', this.muted);
      if (this.master) {
        this.master.gain.setTargetAtTime(this.muted ? 0 : 0.55, this.ctx.currentTime, 0.02);
      }
      if (this.muted) this.stopMusic();
      else if (this.musicOn) this.startMusic();
    }

    setMusic(on) {
      this.musicOn = !!on;
      NS.util.store.set('music', this.musicOn);
      if (this.musicOn && !this.muted) this.startMusic();
      else this.stopMusic();
    }

    tone(opts) {
      const ac = this.init();
      if (!ac || this.muted) return;
      const t0 = ac.currentTime + (opts.delay || 0);
      const dur = opts.dur || 0.12;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = opts.type || 'square';
      const f0 = Math.max(20, opts.freq || 440);
      osc.frequency.setValueAtTime(f0, t0);
      if (opts.slide) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.slide), t0 + dur);
      }
      const vol = (opts.vol == null ? 0.18 : opts.vol) * 0.9;
      const attack = opts.attack == null ? 0.006 : opts.attack;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    }

    noise(opts) {
      const ac = this.init();
      if (!ac || this.muted) return;
      const dur = opts.dur || 0.2;
      const t0 = ac.currentTime + (opts.delay || 0);
      const len = Math.max(1, Math.floor(ac.sampleRate * dur));
      const buffer = ac.createBuffer(1, len, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, opts.decay || 2);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const src = ac.createBufferSource();
      src.buffer = buffer;
      const filter = ac.createBiquadFilter();
      filter.type = opts.filter || 'lowpass';
      filter.frequency.setValueAtTime(opts.freq || 1200, t0);
      if (opts.freqTo) filter.frequency.exponentialRampToValueAtTime(opts.freqTo, t0 + dur);
      const gain = ac.createGain();
      gain.gain.value = opts.vol == null ? 0.2 : opts.vol;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(t0);
    }

    // --- named effects -------------------------------------------------
    jump() {
      this.tone({ freq: 320, slide: 660, dur: 0.12, type: 'square', vol: 0.12 });
    }
    doubleJump() {
      this.tone({ freq: 520, slide: 980, dur: 0.12, type: 'square', vol: 0.1 });
      this.tone({ freq: 780, slide: 1240, dur: 0.1, type: 'triangle', vol: 0.07, delay: 0.04 });
    }
    land() {
      this.noise({ dur: 0.08, freq: 700, freqTo: 180, vol: 0.12, decay: 3 });
    }
    slide() {
      this.noise({ dur: 0.24, freq: 1800, freqTo: 300, vol: 0.1, filter: 'bandpass', decay: 2 });
    }
    coin(streak) {
      const step = Math.min(6, streak || 0);
      const base = 880 * Math.pow(1.0595, step * 2);
      this.tone({ freq: base, dur: 0.07, type: 'square', vol: 0.09 });
      this.tone({ freq: base * 1.5, dur: 0.1, type: 'square', vol: 0.08, delay: 0.055 });
    }
    stomp() {
      this.tone({ freq: 220, slide: 90, dur: 0.1, type: 'sawtooth', vol: 0.16 });
      this.noise({ dur: 0.1, freq: 900, freqTo: 200, vol: 0.14, decay: 3 });
    }
    powerup() {
      [523, 659, 784, 1046].forEach((f, i) =>
        this.tone({ freq: f, dur: 0.12, type: 'triangle', vol: 0.12, delay: i * 0.06 })
      );
    }
    shieldPop() {
      this.tone({ freq: 900, slide: 300, dur: 0.25, type: 'sine', vol: 0.16 });
      this.noise({ dur: 0.2, freq: 3000, freqTo: 600, vol: 0.1, filter: 'bandpass', decay: 2 });
    }
    hurt() {
      this.tone({ freq: 300, slide: 60, dur: 0.4, type: 'sawtooth', vol: 0.2 });
      this.noise({ dur: 0.35, freq: 1200, freqTo: 120, vol: 0.16, decay: 1.6 });
    }
    milestone() {
      [784, 988, 1175].forEach((f, i) =>
        this.tone({ freq: f, dur: 0.14, type: 'square', vol: 0.1, delay: i * 0.08 })
      );
    }
    click() {
      this.tone({ freq: 660, dur: 0.05, type: 'square', vol: 0.06 });
    }
    gameOver() {
      [440, 349, 294, 220].forEach((f, i) =>
        this.tone({ freq: f, dur: 0.22, type: 'triangle', vol: 0.16, delay: i * 0.14 })
      );
    }
    meteor() {
      this.noise({ dur: 0.5, freq: 2000, freqTo: 120, vol: 0.22, decay: 1.4 });
      this.tone({ freq: 120, slide: 40, dur: 0.4, type: 'sawtooth', vol: 0.18 });
    }

    // --- optional chiptune loop ---------------------------------------
    startMusic() {
      const ac = this.init();
      if (!ac || this.muted || !this.musicOn || this._musicTimer) return;
      this._nextNote = ac.currentTime + 0.1;
      this._step = 0;
      this._musicTimer = setInterval(() => this._scheduleMusic(), 90);
    }

    stopMusic() {
      if (this._musicTimer) clearInterval(this._musicTimer);
      this._musicTimer = null;
    }

    _scheduleMusic() {
      const ac = this.ctx;
      if (!ac) return;
      const scale = [0, 3, 5, 7, 10, 12, 10, 7];
      const beat = 0.19;
      while (this._nextNote < ac.currentTime + 0.25) {
        const semi = scale[this._step % scale.length];
        const freq = 110 * Math.pow(2, semi / 12);
        const when = this._nextNote - ac.currentTime;
        this.tone({ freq, dur: beat * 0.8, type: 'triangle', vol: 0.035, delay: Math.max(0, when), attack: 0.01 });
        if (this._step % 4 === 0) {
          this.tone({ freq: 55, dur: 0.14, type: 'sine', vol: 0.05, delay: Math.max(0, when) });
        }
        this._step++;
        this._nextNote += beat;
      }
    }
  }

  NS.sound = new Sound();
})();
