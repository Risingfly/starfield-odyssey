import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    // Phaser requires preload to exist for scene lifecycle, but we
    // generate all textures in create() via the Graphics pipeline.
  }

  create() {
    this.generateTextures();
    this.scene.start('Menu');
  }

  generateTextures() {
    try {
      this.makeShips();
      this.makeBullets();
      this.makeEnemies();
      this.makePowerups();
      this.makeBoss();
      this.makeBossVariants();
      this.makeEliteGlow();
      this.makeAsteroid();
      this.makeParticle();
      this.makeSkillEffects();
    } catch (e) {
      // fallback: generate minimal textures on any failure
    }
    // Always ensure minimal textures exist
    this.ensureTexture('ship-balance', 64, 72);
    this.ensureTexture('ship-power', 64, 72);
    this.ensureTexture('ship-speed', 64, 72);
    this.ensureTexture('bolt-blue', 12, 28);
    this.ensureTexture('bolt-blue-sm', 9, 22);
    this.ensureTexture('bolt-red', 16, 36);
    this.ensureTexture('bolt-green', 9, 22);
    this.ensureTexture('bullet-enemy', 10, 10);
    this.ensureTexture('bullet-enemy-sniper', 4, 16);
    this.ensureTexture('bullet-enemy-orbiter', 10, 10);
    this.ensureTexture('bullet-enemy-tank', 16, 16);
    this.ensureTexture('bullet-enemy-boss', 14, 14);
    this.ensureTexture('enemy-basic', 40, 40);
    this.ensureTexture('enemy-fast', 32, 32);
    this.ensureTexture('enemy-tank', 48, 48);
    this.ensureTexture('enemy-sniper', 32, 40);
    this.ensureTexture('enemy-orbiter', 32, 32);
    this.ensureTexture('enemy-rusher', 24, 32);
    this.ensureTexture('powerup-weapon', 32, 32);
    this.ensureTexture('powerup-shield', 32, 32);
    this.ensureTexture('powerup-bomb', 32, 32);
    this.ensureTexture('powerup-speed', 32, 32);
    this.ensureTexture('powerup-score', 32, 32);
    this.ensureTexture('boss', 160, 160);
    this.ensureTexture('boss-purple', 160, 160);
    this.ensureTexture('boss-blue', 160, 160);
    this.ensureTexture('boss-gold', 160, 160);
    this.ensureTexture('elite-glow', 64, 64);
    this.ensureTexture('asteroid', 48, 48);
    this.ensureTexture('particle', 6, 6);
  }

  ensureTexture(key, w, h) {
    if (this.textures.exists(key)) return;
    const g = this.make.graphics({ add: false });
    g.fillStyle(0xff00ff, 1);
    g.fillRect(0, 0, w, h);
    g.generateTexture(key, w, h);
    g.destroy();
  }

  makeShips() {
    const configs = [
      { key: 'ship-balance', body: 0x2266cc, wing: 0x4499ff, accent: 0x88ccff },
      { key: 'ship-power', body: 0xcc2200, wing: 0xff5533, accent: 0xff9966 },
      { key: 'ship-speed', body: 0x119933, wing: 0x33dd66, accent: 0x88ffaa },
    ];

    configs.forEach(({ key, body, wing, accent }) => {
      const g = this.make.graphics({ add: false });

      // Engine glow (bottom)
      g.fillStyle(accent, 0.4);
      g.fillCircle(32, 58, 12);
      g.fillStyle(accent, 0.7);
      g.fillCircle(32, 58, 7);
      g.fillStyle(0xffffff, 0.8);
      g.fillCircle(32, 60, 3);

      // Wings
      g.fillStyle(wing, 1);
      g.fillTriangle(16, 16, 4, 38, 22, 38);
      g.fillTriangle(48, 16, 42, 38, 60, 38);

      // Main body
      g.fillStyle(body, 1);
      g.fillTriangle(32, 2, 8, 50, 56, 50);

      // Cockpit
      g.fillStyle(accent, 0.7);
      g.fillTriangle(32, 6, 24, 20, 40, 20);

      g.generateTexture(key, 64, 72);
      g.destroy();
    });
  }

  makeBullets() {
    // --- Player energy bolts (elongated, pointed) ---

    // Blue bolt (Starflare) - 12x28
    this.makeBolt('bolt-blue', 12, 28, 0x2266cc, 0x66aaff);
    // Blue bolt small (Starflare Lv2 dual) - 9x22
    this.makeBolt('bolt-blue-sm', 9, 22, 0x2266cc, 0x66aaff);
    // Red bolt (Red Nova) - 16x36 beefy
    this.makeBolt('bolt-red', 16, 36, 0xcc2200, 0xff6644);
    // Green bolt (Void Phantom) - 9x22
    this.makeBolt('bolt-green', 9, 22, 0x116633, 0x66ff88);

    // --- Enemy bullets ---

    // Basic enemy - red circle
    let g = this.make.graphics({ add: false });
    g.fillStyle(0xff4466, 0.5); g.fillCircle(5, 5, 5);
    g.fillStyle(0xff6688, 0.9); g.fillCircle(5, 5, 3);
    g.fillStyle(0xffffff, 1);   g.fillCircle(5, 5, 1.5);
    g.generateTexture('bullet-enemy', 10, 10); g.destroy();

    // Sniper - yellow needle 4x16
    this.makeBolt('bullet-enemy-sniper', 4, 16, 0x886600, 0xffdd44);

    // Orbiter - green diamond 10x10
    g = this.make.graphics({ add: false });
    g.fillStyle(0x33aa55, 0.4); g.fillCircle(5, 5, 5);
    g.fillStyle(0x44ff88, 0.9);
    g.fillTriangle(5, 0, 0, 5, 5, 10);
    g.fillTriangle(5, 0, 10, 5, 5, 10);
    g.fillStyle(0xffffff, 1); g.fillCircle(5, 5, 1.5);
    g.generateTexture('bullet-enemy-orbiter', 10, 10); g.destroy();

    // Tank - large purple orb 16x16
    g = this.make.graphics({ add: false });
    g.fillStyle(0x6622aa, 0.3); g.fillCircle(8, 8, 8);
    g.fillStyle(0x9944dd, 0.7); g.fillCircle(8, 8, 6);
    g.fillStyle(0xcc66ff, 0.9); g.fillCircle(8, 8, 3);
    g.fillStyle(0xffffff, 0.9); g.fillCircle(8, 8, 1.5);
    g.generateTexture('bullet-enemy-tank', 16, 16); g.destroy();

    // Boss - dark red with glow 14x14
    g = this.make.graphics({ add: false });
    g.fillStyle(0x440000, 0.6); g.fillCircle(7, 7, 7);
    g.fillStyle(0xaa2222, 0.8); g.fillCircle(7, 7, 5);
    g.fillStyle(0xff3333, 1);   g.fillCircle(7, 7, 3);
    g.fillStyle(0xff8888, 0.9); g.fillCircle(6, 6, 1);
    g.generateTexture('bullet-enemy-boss', 14, 14); g.destroy();
  }

  makeBolt(key, w, h, dark, bright) {
    const g = this.make.graphics({ add: false });
    const cx = w / 2;
    // Outer glow
    g.fillStyle(bright, 0.25);
    g.fillTriangle(cx, 0, 0, h, w, h);
    // Body
    g.fillStyle(dark, 0.7);
    g.fillTriangle(cx, 2, w * 0.2, h - 2, w * 0.8, h - 2);
    g.fillStyle(bright, 0.9);
    g.fillTriangle(cx, 4, w * 0.3, h - 4, w * 0.7, h - 4);
    // Bright core at tip
    g.fillStyle(0xffffff, 0.9);
    g.fillTriangle(cx, 0, cx - 2, 10, cx + 2, 10);
    g.fillCircle(cx, 6, w * 0.15);
    g.generateTexture(key, w, h);
    g.destroy();
  }

  makeEnemies() {
    // Basic drone
    let g = this.make.graphics({ add: false });
    g.fillStyle(0x882233, 1);
    g.fillRect(2, 2, 36, 36);
    g.fillStyle(0xcc3355, 1);
    g.fillRect(4, 4, 32, 32);
    g.fillStyle(0xff4466, 0.6);
    g.fillCircle(20, 18, 10);
    g.fillStyle(0xff0000, 1);
    g.fillCircle(20, 18, 5);
    g.generateTexture('enemy-basic', 40, 40);
    g.destroy();

    // Fast scout (triangle)
    g = this.make.graphics({ add: false });
    g.fillStyle(0x663300, 1);
    g.fillTriangle(16, 2, 2, 30, 30, 30);
    g.fillStyle(0xff8800, 1);
    g.fillTriangle(16, 6, 6, 28, 26, 28);
    g.fillStyle(0xffcc00, 1);
    g.fillCircle(16, 16, 5);
    g.generateTexture('enemy-fast', 32, 32);
    g.destroy();

    // Heavy tank
    g = this.make.graphics({ add: false });
    g.fillStyle(0x331144, 1);
    g.fillRect(0, 0, 48, 48);
    g.fillStyle(0x6633aa, 1);
    g.fillRect(2, 2, 44, 44);
    g.fillStyle(0x8844cc, 0.8);
    g.fillRect(6, 6, 36, 36);
    g.fillStyle(0xaa55ff, 1);
    g.fillCircle(24, 22, 10);
    g.fillStyle(0xffffff, 0.9);
    g.fillCircle(24, 22, 4);
    g.generateTexture('enemy-tank', 48, 48);
    g.destroy();

    // Sniper - long narrow ship
    g = this.make.graphics({ add: false });
    g.fillStyle(0x334455, 1);
    g.fillRect(6, 0, 20, 40);
    g.fillStyle(0x5588aa, 1);
    g.fillRect(8, 2, 16, 36);
    g.fillStyle(0x88ccff, 0.8);
    g.fillCircle(16, 12, 8);
    g.fillStyle(0xff4444, 1);
    g.fillCircle(16, 12, 3);
    g.generateTexture('enemy-sniper', 32, 40);
    g.destroy();

    // Orbiter - ring shape
    g = this.make.graphics({ add: false });
    g.lineStyle(3, 0x44ffaa, 0.8);
    g.strokeCircle(16, 16, 14);
    g.lineStyle(2, 0x88ffcc, 0.5);
    g.strokeCircle(16, 16, 8);
    g.fillStyle(0x44ffaa, 1);
    g.fillCircle(16, 16, 5);
    g.fillStyle(0xffffff, 0.8);
    g.fillCircle(16, 16, 2);
    g.generateTexture('enemy-orbiter', 32, 32);
    g.destroy();

    // Rusher - sharp arrow
    g = this.make.graphics({ add: false });
    g.fillStyle(0x553322, 1);
    g.fillTriangle(12, 0, 0, 32, 24, 32);
    g.fillStyle(0xff6622, 1);
    g.fillTriangle(12, 4, 3, 28, 21, 28);
    g.fillStyle(0xffaa44, 1);
    g.fillCircle(12, 14, 5);
    g.generateTexture('enemy-rusher', 24, 32);
    g.destroy();
  }

  makePowerups() {
    const types = [
      { key: 'powerup-weapon', color: 0xff4444 },
      { key: 'powerup-shield', color: 0x4488ff },
      { key: 'powerup-bomb', color: 0xffaa00 },
      { key: 'powerup-speed', color: 0x44ff44 },
      { key: 'powerup-score', color: 0xffff44 },
    ];

    types.forEach(({ key, color }) => {
      const g = this.make.graphics({ add: false });
      // Glow
      g.fillStyle(color, 0.2);
      g.fillCircle(16, 16, 16);
      // Border
      g.fillStyle(color, 0.6);
      g.fillRect(2, 2, 28, 28);
      // Inner
      g.fillStyle(color, 0.9);
      g.fillRect(4, 4, 24, 24);
      // Highlight
      g.fillStyle(0xffffff, 0.5);
      g.fillRect(6, 6, 10, 8);
      g.generateTexture(key, 32, 32);
      g.destroy();
    });
  }

  makeBoss() {
    const g = this.make.graphics({ add: false });

    // Outer rings
    g.lineStyle(4, 0xff3344, 0.8);
    g.strokeCircle(80, 80, 72);
    g.lineStyle(2, 0xff5566, 0.5);
    g.strokeCircle(80, 80, 57);

    // Body layers
    g.fillStyle(0x881122, 1);
    g.fillCircle(80, 80, 67);
    g.fillStyle(0xcc2244, 1);
    g.fillCircle(80, 80, 50);
    g.fillStyle(0xff3355, 0.9);
    g.fillCircle(80, 80, 30);

    // Core
    g.fillStyle(0xff4466, 1);
    g.fillCircle(80, 80, 16);
    g.fillStyle(0xffffff, 0.9);
    g.fillCircle(76, 76, 6);

    // Armor nodes
    for (let i = 0; i < 6; i++) {
      const angle = (Math.PI * 2 / 6) * i - Math.PI / 2;
      g.fillStyle(0x991133, 0.9);
      g.fillCircle(80 + Math.cos(angle) * 42, 80 + Math.sin(angle) * 42, 12);
    }

    g.generateTexture('boss', 160, 160);
    g.destroy();
  }

  makeBossVariants() {
    const variants = [
      { key: 'boss-purple', body: 0x661188, ring: 0xcc33ff, accent: 0xdd55ff },
      { key: 'boss-blue', body: 0x112266, ring: 0x3366ff, accent: 0x5588ff },
      { key: 'boss-gold', body: 0x664400, ring: 0xffcc00, accent: 0xffdd44 },
    ];
    variants.forEach(({ key, body, ring, accent }) => {
      const g = this.make.graphics({ add: false });
      g.lineStyle(4, ring, 0.8);
      g.strokeCircle(80, 80, 72);
      g.lineStyle(2, accent, 0.5);
      g.strokeCircle(80, 80, 57);
      g.fillStyle(body, 1);
      g.fillCircle(80, 80, 67);
      g.fillStyle(ring, 0.6);
      g.fillCircle(80, 80, 50);
      g.fillStyle(accent, 0.9);
      g.fillCircle(80, 80, 30);
      g.fillStyle(ring, 1);
      g.fillCircle(80, 80, 16);
      g.fillStyle(0xffffff, 0.9);
      g.fillCircle(76, 76, 6);
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 / 6) * i - Math.PI / 2;
        g.fillStyle(ring, 0.6);
        g.fillCircle(80 + Math.cos(a) * 42, 80 + Math.sin(a) * 42, 12);
      }
      g.generateTexture(key, 160, 160);
      g.destroy();
    });
  }

  makeEliteGlow() {
    const g = this.make.graphics({ add: false });
    g.lineStyle(3, 0xffcc00, 0.8);
    g.strokeCircle(32, 32, 30);
    g.lineStyle(1, 0xffff88, 0.4);
    g.strokeCircle(32, 32, 24);
    g.generateTexture('elite-glow', 64, 64);
    g.destroy();
  }

  makeAsteroid() {
    const g = this.make.graphics({ add: false });
    g.fillStyle(0x665544, 1);
    // Irregular asteroid shape using multiple circles
    g.fillCircle(18, 16, 12);
    g.fillCircle(30, 22, 10);
    g.fillCircle(14, 30, 9);
    g.fillCircle(34, 34, 8);
    g.fillCircle(22, 38, 7);
    g.fillStyle(0x887766, 0.6);
    g.fillCircle(20, 20, 8);
    g.fillCircle(32, 26, 6);
    g.fillStyle(0x443322, 0.4);
    g.fillCircle(28, 18, 4);
    g.fillCircle(16, 28, 3);
    g.generateTexture('asteroid', 48, 48);
    g.destroy();
  }

  makeParticle() {
    const g = this.make.graphics({ add: false });
    g.fillStyle(0xffffff, 1);
    g.fillCircle(3, 3, 3);
    g.generateTexture('particle', 6, 6);
    g.destroy();
  }

  makeSkillEffects() {
    // Shockwave ring (for energy pulse)
    let g = this.make.graphics({ add: false });
    g.lineStyle(4, 0x4488ff, 0.9);
    g.strokeCircle(40, 40, 38);
    g.lineStyle(2, 0x88ccff, 0.5);
    g.strokeCircle(40, 40, 22);
    g.generateTexture('shockwave', 80, 80);
    g.destroy();

    // Laser beam (for overload laser)
    g = this.make.graphics({ add: false });
    g.fillStyle(0xff4422, 0.7);
    g.fillRect(0, 0, 20, 200);
    g.fillStyle(0xff8844, 0.9);
    g.fillRect(6, 0, 8, 200);
    g.fillStyle(0xffffff, 0.8);
    g.fillRect(9, 0, 2, 200);
    g.generateTexture('laser-beam', 20, 200);
    g.destroy();

    // Flash trail (for phase shift)
    g = this.make.graphics({ add: false });
    g.fillStyle(0x44ff66, 0.5);
    g.fillRect(0, 0, 32, 32);
    g.fillStyle(0x88ffaa, 0.3);
    g.fillRect(4, 4, 24, 24);
    g.generateTexture('flash-trail', 32, 32);
    g.destroy();
  }
}
