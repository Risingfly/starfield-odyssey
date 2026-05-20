// Retro sound effects using Web Audio API
export class SoundManager {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  init() {
    if (this.ctx) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      this.enabled = false;
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  play(type, pitch = 1.0) {
    if (!this.enabled || !this.ctx) return;
    this.resume();

    switch (type) {
      case 'shoot': return this.shoot();
      case 'explosion': return this.explosion();
      case 'powerup': return this.powerup();
      case 'hit': return this.hit();
      case 'bomb': return this.bomb();
      case 'bossHit': return this.bossHit();
      case 'levelUp': return this.levelUp();
      case 'gameOver': return this.gameOver();
      case 'select': return this.select();
      case 'start': return this.start();
      case 'combo': return this.combo();
      case 'comboBreak': return this.comboBreak();
      case 'graze': return this.graze();
      case 'skill': return this.skill();
      case 'wave': return this.wave();
      case 'levelClear': return this.levelClear();
      case 'killstreak': return this.killstreak(pitch);
      case 'explosionBig': return this.explosionBig();
    }
  }

  playTone(freq, duration, type = 'square', volume = 0.15, ramp = true) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    if (ramp) {
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    }
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(this.ctx.currentTime);
    osc.stop(this.ctx.currentTime + duration);
  }

  playNoise(duration, volume = 0.1) {
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2);
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    source.connect(gain);
    gain.connect(this.ctx.destination);
    source.start(this.ctx.currentTime);
  }

  shoot() {
    this.playTone(800, 0.08, 'square', 0.05);
    this.playNoise(0.03, 0.02);
  }

  explosion() {
    this.playNoise(0.2, 0.12);
    this.playTone(80, 0.15, 'sawtooth', 0.08);
  }

  powerup() {
    this.playTone(600, 0.08, 'square', 0.08);
    setTimeout(() => this.playTone(900, 0.08, 'square', 0.08), 80);
    setTimeout(() => this.playTone(1200, 0.12, 'square', 0.08), 160);
  }

  hit() {
    this.playTone(200, 0.1, 'sawtooth', 0.08);
    this.playNoise(0.05, 0.04);
  }

  bomb() {
    this.playNoise(0.4, 0.15);
    this.playTone(60, 0.3, 'sawtooth', 0.12);
    setTimeout(() => this.playTone(120, 0.2, 'square', 0.08), 200);
  }

  bossHit() {
    this.playTone(300, 0.06, 'square', 0.06);
    this.playNoise(0.03, 0.03);
  }

  levelUp() {
    this.playTone(400, 0.1, 'triangle', 0.1);
    setTimeout(() => this.playTone(600, 0.1, 'triangle', 0.1), 100);
    setTimeout(() => this.playTone(800, 0.1, 'triangle', 0.1), 200);
    setTimeout(() => this.playTone(1200, 0.2, 'triangle', 0.1), 300);
  }

  gameOver() {
    this.playTone(400, 0.2, 'sawtooth', 0.08);
    setTimeout(() => this.playTone(300, 0.2, 'sawtooth', 0.08), 200);
    setTimeout(() => this.playTone(200, 0.3, 'sawtooth', 0.08), 400);
    setTimeout(() => this.playTone(100, 0.5, 'sawtooth', 0.1), 600);
  }

  select() {
    this.playTone(500, 0.06, 'square', 0.05);
  }

  start() {
    this.playTone(440, 0.1, 'triangle', 0.08);
    setTimeout(() => this.playTone(660, 0.1, 'triangle', 0.08), 100);
    setTimeout(() => this.playTone(880, 0.15, 'triangle', 0.08), 200);
  }

  combo() {
    this.playTone(600, 0.05, 'square', 0.04);
    setTimeout(() => this.playTone(900, 0.06, 'square', 0.05), 50);
  }

  comboBreak() {
    this.playTone(300, 0.15, 'sawtooth', 0.06);
    this.playNoise(0.08, 0.03);
  }

  graze() {
    this.playTone(1200, 0.03, 'sine', 0.03);
  }

  skill() {
    this.playTone(200, 0.15, 'sine', 0.1);
    this.playTone(400, 0.1, 'triangle', 0.08);
    setTimeout(() => this.playTone(600, 0.1, 'triangle', 0.08), 100);
    setTimeout(() => this.playTone(800, 0.15, 'sine', 0.08), 200);
  }

  wave() {
    this.playTone(300, 0.1, 'triangle', 0.06);
    setTimeout(() => this.playTone(500, 0.1, 'triangle', 0.06), 150);
  }

  levelClear() {
    this.playTone(500, 0.12, 'triangle', 0.1);
    setTimeout(() => this.playTone(700, 0.12, 'triangle', 0.1), 120);
    setTimeout(() => this.playTone(900, 0.12, 'triangle', 0.1), 240);
    setTimeout(() => this.playTone(1100, 0.25, 'triangle', 0.12), 360);
  }

  killstreak(pitch = 1.0) {
    const f = (base) => base * pitch;
    this.playTone(f(300), 0.08, 'square', 0.06);
    setTimeout(() => this.playTone(f(500), 0.08, 'square', 0.06), 80);
    setTimeout(() => this.playTone(f(700), 0.1, 'square', 0.07), 160);
    setTimeout(() => this.playTone(f(900), 0.15, 'square', 0.08), 240);
  }

  explosionBig() {
    this.playNoise(0.4, 0.15);
    this.playTone(40, 0.3, 'sawtooth', 0.12);
    this.playTone(80, 0.2, 'sawtooth', 0.08);
    setTimeout(() => this.playTone(120, 0.25, 'square', 0.06), 150);
  }
}

// Singleton
export const soundManager = new SoundManager();
