import Phaser from 'phaser';
import {
  GAME_WIDTH, GAME_HEIGHT, SHIPS, POWERUP_TYPES,
  ENEMY_CONFIGS, LEVEL_WAVES, COMBO_LEVELS, COMBO_TIMEOUT, GRAZE_DISTANCE,
  ELITE_CHANCE, ELITE_SCALE, ELITE_HP_MULT, ELITE_POINTS_MULT, FORMATIONS,
} from '../data/constants.js';
import { soundManager } from '../utils/SoundManager.js';

export class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  init(data) {
    this.shipKey = data.ship || 'starflare';
    this.shipConfig = SHIPS[this.shipKey];
    this.score = data.score || 0;
    this.level = data.level || 1;
    this.bombs = data.bombs ?? 3;
    const bonusWpn = this.shipConfig.bonusWeapon || 0;
    this.weaponLevel = data.weaponLevel || (1 + bonusWpn);
    this.hasShield = data.hasShield || false;
    this.isInvincible = false;
    this.isPaused = false;
    this.initialHealth = data.playerHealth || 0;
    this.initialSpawnDelay = data.enemySpawnDelay || 0;
    // Combo
    this.combo = 0;
    this.comboTimer = 0;
    this.maxCombo = 0;
    this.grazeCount = 0;
    // Wave system
    this.currentWave = 0;
    this.waveActive = false;
    this.waveRestTimer = 0;
    this.waveSpawnIndex = 0;
    this.waveSpawnTimer = 0;
    this.waveEnemiesRemaining = 0;
    this.levelComplete = false;
    // Skill
    this.skillCooldown = 0;
    this.skillActive = false;
    this.skillTimer = 0;
    // Slow-mo
    // Score multiplier
    this.scoreMultiplier = 1;
  }

  create() {
    try {
    this.createNebulaBackground();
    this.createStarfield();

    const texKey = `ship-${this.shipConfig.type}`;
    this.player = this.physics.add.image(GAME_WIDTH / 2, GAME_HEIGHT - 200, texKey);
    this.player.setCollideWorldBounds(true);
    this.player.setDamping(true);
    this.player.setDrag(0.92);
    this.player.health = this.initialHealth || this.shipConfig.shield;
    this.player.setScale(1.8);
    this.player.body.setSize(32, 40);
    this.player.body.setOffset(16, 16);
    this.player.setDepth(5);

    this.engineTrail = this.add.particles(0, 0, 'particle', {
      x: this.player.x, y: this.player.y + 32,
      speed: { min: 10, max: 40 }, scale: { start: 0.6, end: 0 },
      alpha: { start: 0.7, end: 0 }, tint: this.shipConfig.color,
      lifespan: 300, frequency: 30, emitting: true,
    }).setDepth(4);

    this.playerBullets = this.physics.add.group({ maxSize: 100 });
    this.enemyBullets = this.physics.add.group({ maxSize: 400 });
    this.enemies = this.physics.add.group();
    this.powerups = this.physics.add.group();
    this.asteroids = this.physics.add.group();

    this.physics.add.overlap(this.playerBullets, this.enemies, this.bulletHitEnemy, null, this);
    this.physics.add.overlap(this.enemyBullets, this.player, this.enemyBulletHitPlayer, null, this);
    this.physics.add.overlap(this.player, this.enemies, this.enemyHitPlayer, null, this);
    this.physics.add.overlap(this.player, this.powerups, this.collectPowerup, null, this);
    this.physics.add.overlap(this.player, this.asteroids, this.asteroidHitPlayer, null, this);
    this.physics.add.overlap(this.playerBullets, this.asteroids, this.bulletHitAsteroid, null, this);

    this.cursors = this.input.keyboard.createCursorKeys();
    this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.bKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.B);
    this.pKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.P);
    this.shiftKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    this.lastFired = 0;

    this.createHUD();

    this.pauseBg = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.75)
      .setVisible(false).setDepth(100);
    this.pauseLabel = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'PAUSED\n\n按 P 继续', {
      fontSize: '64px', fontFamily: 'Arial', color: '#ffffff', align: 'center',
    }).setOrigin(0.5).setVisible(false).setDepth(101);

    // Skill visual: laser beam (Red Nova)
    this.laserBeam = this.add.image(0, -200, 'laser-beam').setVisible(false).setDepth(6).setOrigin(0.5, 1);
    // Skill visual: shockwave ring (Starflare)
    this.shockwave = this.add.image(0, 0, 'shockwave').setVisible(false).setDepth(6).setAlpha(0);
    // Muzzle flash
    this.muzzleFlash = this.add.circle(this.player.x, this.player.y - 30, 8, 0xffffff, 0.5)
      .setVisible(false).setDepth(7);

    // Shield indicator
    this.shieldSprite = this.add.circle(0, 0, 28, 0x4488ff, 0.15)
      .setStrokeStyle(2, 0x4488ff, 0.5).setVisible(false).setDepth(6);

    // Start first wave
    this.time.delayedCall(1500, () => this.startNextWave());
    this.cameras.main.fadeIn(500, 10, 10, 46);
    } catch (e) {
      // If Game scene fails to init, fall back to Menu
      this.scene.start('Menu');
    }
  }

  // === BACKGROUND ===

  // Theme palette: [bgBaseR, bgBaseG, bgBaseB, starR, starG, starB, nebulaColor]
  getThemeColors() {
    const themes = [
      { base: [5, 3, 20], star: [120, 140, 220], nebula: 0x2244aa },   // Deep blue (Lv1-2)
      { base: [15, 2, 25], star: [160, 100, 200], nebula: 0x6622aa },   // Purple void (Lv3-4)
      { base: [20, 3, 10], star: [220, 120, 80], nebula: 0xaa3322 },    // Red molten (Lv5-6)
      { base: [3, 15, 10], star: [80, 200, 160], nebula: 0x228844 },    // Green ion (Lv7-8)
      { base: [18, 12, 3], star: [220, 200, 100], nebula: 0xaa8822 },   // Gold core (Lv9+)
    ];
    const idx = Math.min(themes.length - 1, Math.floor((this.level - 1) / 2));
    return themes[idx];
  }

  createNebulaBackground() {
    this._bgGfx = this.add.graphics().setDepth(-10);
    this._nebulaClouds = [];
    const theme = this.getThemeColors();
    const [br, bg, bb] = theme.base;

    // Gradient base
    for (let i = 0; i < 20; i++) {
      const t = i / 20;
      this._bgGfx.fillStyle(Phaser.Display.Color.GetColor(
        Math.floor(br + t * 10), Math.floor(bg + t * 6), Math.floor(bb + t * 30)
      ), 0.4);
      this._bgGfx.fillRect(0, (GAME_HEIGHT / 20) * i, GAME_WIDTH, GAME_HEIGHT / 20 + 1);
    }

    // Dynamic nebula clouds (reduced count)
    for (let i = 0; i < 3; i++) {
      const c = this.add.circle(
        Phaser.Math.Between(100, GAME_WIDTH - 100),
        Phaser.Math.Between(200, GAME_HEIGHT - 200),
        Phaser.Math.Between(180, 400),
        theme.nebula, 0.04
      ).setDepth(-8);
      c._driftX = Phaser.Math.FloatBetween(-0.15, 0.15);
      c._driftY = Phaser.Math.FloatBetween(-0.1, 0.05);
      this._nebulaClouds.push(c);
    }

    // Distant planet silhouette
    this._planet = this.add.circle(
      Phaser.Math.Between(150, GAME_WIDTH - 150),
      Phaser.Math.Between(800, 1500),
      Phaser.Math.Between(140, 280),
      Phaser.Display.Color.GetColor(br + 10, bg + 10, bb + 10), 0.06
    ).setDepth(-7);
    // Planet ring
    this._planetRing = this.add.circle(
      this._planet.x, this._planet.y,
      this._planet.radius * 1.5, 0x000000, 0
    ).setStrokeStyle(2, Phaser.Display.Color.GetColor(br + 20, bg + 20, bb + 20), 0.04).setDepth(-7);

  }

  createStarfield() {
    this.starLayers = [];
    const theme = this.getThemeColors();
    const [sr, sg, sb] = theme.star;
    const layers = [
      { count: 35, minS: 0.5, maxS: 1.5, minA: 0.3, maxA: 0.7, speed: 0.3, depth: -5 },
      { count: 20, minS: 1, maxS: 2.5, minA: 0.4, maxA: 0.9, speed: 0.7, depth: -4 },
      { count: 8, minS: 2, maxS: 4, minA: 0.5, maxA: 1, speed: 1.2, depth: -3 },
    ];
    layers.forEach((cfg) => {
      const layer = [];
      for (let i = 0; i < cfg.count; i++) {
        const s = this.add.circle(
          Phaser.Math.Between(0, GAME_WIDTH), Phaser.Math.Between(0, GAME_HEIGHT),
          Phaser.Math.FloatBetween(cfg.minS, cfg.maxS),
          Phaser.Display.Color.GetColor(
            Phaser.Math.Between(sr - 30, sr + 30), Phaser.Math.Between(sg - 30, sg + 30), Phaser.Math.Between(sb - 30, sb + 30)
          ), Phaser.Math.FloatBetween(cfg.minA, cfg.maxA)
        ).setDepth(cfg.depth);
        s._speed = cfg.speed * Phaser.Math.FloatBetween(0.5, 1.5);
        s._twinkle = Math.random() * Math.PI * 2;
        s._twinkleSpeed = Phaser.Math.FloatBetween(0.01, 0.03);
        layer.push(s);
      }
      this.starLayers.push(layer);
    });

    // Shooting star timer
    this._nextShootingStar = this.time.now + Phaser.Math.Between(5000, 15000);
  }

  spawnShootingStar() {
    const sx = Phaser.Math.Between(100, GAME_WIDTH - 100);
    const sy = Phaser.Math.Between(100, 400);
    const len = Phaser.Math.Between(60, 120);
    const angle = Phaser.Math.FloatBetween(0.3, 0.6);

    const star = this.add.rectangle(sx, sy, len, 2, 0xffffff, 0.8).setDepth(-2);
    star.setRotation(angle);
    // Trail
    const trail = this.add.rectangle(sx, sy, len * 0.5, 1, 0x88aacc, 0.4).setDepth(-2);
    trail.setRotation(angle);

    const ex = sx + Math.cos(angle) * 400;
    const ey = sy + Math.sin(angle) * 400;
    this.tweens.add({
      targets: [star, trail], x: ex, y: ey, alpha: 0,
      duration: Phaser.Math.Between(600, 1200), ease: 'Quad.easeIn',
      onComplete: () => { star.destroy(); trail.destroy(); },
    });
  }

  // === HUD ===

  createHUD() {
    const hudBg = this.add.graphics();
    hudBg.setDepth(8);
    hudBg.fillStyle(0x000022, 0.7);
    hudBg.fillRect(0, 0, GAME_WIDTH, 90);
    hudBg.lineStyle(1, 0x334466, 0.5);
    hudBg.lineBetween(0, 90, GAME_WIDTH, 90);

    this.add.text(40, 15, 'SCORE', { fontSize: '18px', fontFamily: 'Arial', color: '#6688aa' }).setDepth(10);
    this.scoreValue = this.add.text(40, 38, '0', { fontSize: '34px', fontFamily: 'Arial', color: '#ffffff' }).setDepth(10);

    this.add.text(GAME_WIDTH / 2, 12, `LEVEL ${this.level}`, {
      fontSize: '36px', fontFamily: 'Arial', color: '#4488ff', fontStyle: 'bold',
    }).setOrigin(0.5, 0).setDepth(10);

    this.waveText = this.add.text(GAME_WIDTH / 2, 55, '', {
      fontSize: '18px', fontFamily: 'Arial', color: '#6688aa',
    }).setOrigin(0.5, 0).setDepth(10);

    this.heartContainer = this.add.container(GAME_WIDTH - 220, 15).setDepth(10);
    this.add.text(GAME_WIDTH - 240, 52, '💣', { fontSize: '24px' }).setDepth(10);
    this.bombValue = this.add.text(GAME_WIDTH - 210, 55, `x${this.bombs}`, {
      fontSize: '22px', fontFamily: 'Arial', color: '#ffaa00',
    }).setDepth(10);
    this.add.text(40, 62, `武器 Lv.${this.weaponLevel}`, {
      fontSize: '18px', fontFamily: 'Arial', color: '#44ff88',
    }).setDepth(10);
    this.shieldLabel = this.add.text(GAME_WIDTH / 2 + 140, 55, '', {
      fontSize: '18px', fontFamily: 'Arial', color: '#4488ff',
    }).setOrigin(0.5, 0).setDepth(10);

    // Combo display
    this.comboText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.6, '', {
      fontSize: '56px', fontFamily: 'Arial', color: '#ffffff', fontStyle: 'bold',
      stroke: '#000', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(20).setAlpha(0);

    // Graze counter
    this.grazeText = this.add.text(GAME_WIDTH - 30, GAME_HEIGHT - 100, '', {
      fontSize: '20px', fontFamily: 'Arial', color: '#88ccff',
    }).setOrigin(1, 0).setDepth(10);

    // Skill cooldown indicator
    this.skillIcon = this.add.circle(80, GAME_HEIGHT - 60, 28, 0x220044, 0.7)
      .setStrokeStyle(2, this.shipConfig.color, 0.8).setDepth(10);
    this.skillLabel = this.add.text(80, GAME_HEIGHT - 60, 'S', {
      fontSize: '20px', fontFamily: 'Arial', color: '#ffffff', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(11);
    this.skillCooldownArc = this.add.graphics().setDepth(12);

    this.updateHealthDisplay();
    this.updateHUD();
  }

  updateHealthDisplay() {
    this.heartContainer.removeAll(true);
    for (let i = 0; i < this.player.health; i++) {
      const h = this.add.text(i * 42, 0, '♥', {
        fontSize: '32px', color: i === 0 && this.player.health === 1 ? '#ff4444' : '#ff4466',
      });
      this.heartContainer.add(h);
    }
  }

  updateHUD() {
    this.scoreValue.setText(this.score.toLocaleString());
    this.bombValue.setText(`x${this.bombs}`);
    this.shieldLabel.setText(this.hasShield ? '🛡 SHIELD' : '');
  }

  // === MAIN LOOP ===

  update(time, delta) {
    if (this.isPaused) return;
    this.updateStarfield();
    this.handleInput(time);
    this.updateEngineTrail();
    this.updateCombo(time);
    this.updateGrazeDetection();
    this.updateWaveSpawning(time);
    this.checkWaveProgression(time);
    this.updateSkill(time, delta);
    this.updateRedNovaPassives(time, delta);
    this.updateScreenFX(time);
    this.updateShipAppearance(time);
    this.cleanupOffscreen();
    this.updateSkillCooldownDisplay();
  }

  updateStarfield() {
    // Animate stars (position only, skip alpha for performance)
    for (const layer of this.starLayers) {
      for (const star of layer) {
        star.y += star._speed;
        if (star.y > GAME_HEIGHT + 10) { star.y = -10; star.x = Phaser.Math.Between(0, GAME_WIDTH); }
      }
    }
    // Slow nebula drift
    for (const c of this._nebulaClouds) {
      c.x += c._driftX;
      c.y += c._driftY;
      if (c.x < -200) c.x = GAME_WIDTH + 200;
      if (c.x > GAME_WIDTH + 200) c.x = -200;
      if (c.y < -200) c.y = GAME_HEIGHT + 200;
      if (c.y > GAME_HEIGHT + 200) c.y = -200;
    }
    // Shooting star
    if (this.time.now > this._nextShootingStar) {
      this._nextShootingStar = this.time.now + Phaser.Math.Between(5000, 15000);
      this.spawnShootingStar();
    }
  }

  updateEngineTrail() {
    if (this.engineTrail && this.player) {
      this.engineTrail.setPosition(this.player.x, this.player.y + 32);
    }
  }

  // === INPUT ===

  handleInput(time) {
    if (Phaser.Input.Keyboard.JustDown(this.pKey)) {
      this.isPaused = !this.isPaused;
      this.pauseBg.setVisible(this.isPaused);
      this.pauseLabel.setVisible(this.isPaused);
      return;
    }

    const speed = this.shipConfig.speed;
    let vx = 0, vy = 0;
    if (this.cursors.left.isDown) vx = -speed;
    else if (this.cursors.right.isDown) vx = speed;
    if (this.cursors.up.isDown) vy = -speed;
    else if (this.cursors.down.isDown) vy = speed;
    if (vx !== 0 && vy !== 0) { vx *= 0.7071; vy *= 0.7071; }
    this.player.setVelocity(vx, vy);

    if (this.spaceKey.isDown && time > this.lastFired + this.shipConfig.fireRate) {
      this.fireBullets(time);
      if (this.shipConfig.type === 'power') this.cameras.main.shake(30, 0.002);
    }

    if (Phaser.Input.Keyboard.JustDown(this.bKey) && this.bombs > 0) this.useBomb();
    if (Phaser.Input.Keyboard.JustDown(this.shiftKey)) this.activateSkill();
  }

  // === SHOOTING ===

  fireBullets(time) {
    this.lastFired = time;
    soundManager.play('shoot');
    const x = this.player.x, y = this.player.y - 20;

    // Pick bullet key based on ship type + weapon level
    const isRedNova = this.shipKey === 'rednova';
    let bk, bkSm;
    if (isRedNova) {
      bk = 'bolt-red';
      bkSm = 'bolt-red';
    } else if (this.shipConfig.type === 'speed') {
      bk = 'bolt-green';
      bkSm = 'bolt-green';
    } else {
      bk = 'bolt-blue';
      bkSm = 'bolt-blue-sm';
    }

    // Big muzzle flash
    const fSize = isRedNova ? 20 : 14;
    this.muzzleFlash.setPosition(x, y - 2);
    this.muzzleFlash.setVisible(true);
    this.muzzleFlash.setAlpha(0.9);
    this.muzzleFlash.setRadius(fSize);
    this.tweens.add({ targets: this.muzzleFlash, alpha: 0, scale: 1.5, duration: 100, onComplete: () => this.muzzleFlash.setVisible(false) });

    // Side sparks from muzzle (reduced for performance)
    for (let s = 0; s < 2; s++) {
      const sx = x + Phaser.Math.Between(-10, 10);
      const sy = y + Phaser.Math.Between(-5, 5);
      const spark = this.add.circle(sx, sy, Phaser.Math.Between(1, 3),
        isRedNova ? 0xff8844 : 0xffffff, 0.9).setDepth(7);
      this.tweens.add({
        targets: spark, x: sx + Phaser.Math.Between(-30, 30), y: sy - Phaser.Math.Between(10, 30),
        alpha: 0, scale: 0, duration: Phaser.Math.Between(100, 200),
        onComplete: () => spark.destroy(),
      });
    }

    // Red Nova: micro shockwave ring on fire
    if (isRedNova) {
      const ring = this.add.circle(x, y, 5, 0xff4422, 0.1).setStrokeStyle(1, 0xff8844, 0.4).setDepth(6);
      this.tweens.add({ targets: ring, scale: 3, alpha: 0, duration: 200, onComplete: () => ring.destroy() });
    }

    switch (this.weaponLevel) {
      case 1:
        this.createPlayerBullet(x, y, 0, bk);
        break;
      case 2:
        this.createPlayerBullet(x - 14, y + 4, 0, bkSm);
        this.createPlayerBullet(x + 14, y + 4, 0, bkSm);
        break;
      case 3:
        this.createPlayerBullet(x, y, 0, bk);          // center main bolt
        this.createPlayerBullet(x, y + 10, -0.18, bkSm); // left spread
        this.createPlayerBullet(x, y + 10, 0.18, bkSm);  // right spread
        break;
      default:
        this.createPlayerBullet(x, y, 0, bk);
    }
  }

  createPlayerBullet(x, y, angleOffset, key) {
    const b = this.playerBullets.get(x, y, key);
    if (!b) return;
    b.setActive(true); b.setVisible(true); b.setDepth(3);
    b.body.setSize(8, 8);
    b._pierceCount = 0;
    const speed = this.shipKey === 'rednova' ? this.shipConfig.bulletSpeed : 900;
    b.setVelocity(Math.cos(-Math.PI / 2 + angleOffset) * speed, Math.sin(-Math.PI / 2 + angleOffset) * speed);

    // Bullet trail - 1 particle per bullet (performance)
    this.createBulletTrail(x + Phaser.Math.Between(-2, 2), y + 4);
  }

  // === WAVE SYSTEM ===

  startNextWave() {
    // Deep clone to avoid mutating LEVEL_WAVES constant
    if (!this._waveData) {
      const src = LEVEL_WAVES[this.level] || LEVEL_WAVES[5];
      this._waveData = JSON.parse(JSON.stringify(src));
    }
    const levelData = this._waveData;
    if (this.currentWave >= levelData.waves.length) {
      this.onLevelComplete();
      return;
    }

    this.currentWave++;
    this.waveActive = true;
    this._waveGroupTimers = null; // Reset for parallel spawning
    this._eliteSpawnedThisWave = false;
    const waveData = levelData.waves[this.currentWave - 1];
    this.waveEnemiesRemaining = waveData.enemies.reduce((sum, e) => sum + e.count, 0);

    // Spawn asteroids between waves (more at higher levels)
    if (this.currentWave > 1) this.spawnAsteroids(2 + Math.floor(this.level / 2));

    // Formation spawn chance at higher levels
    if (this.level >= 2 && Math.random() < 0.25 + this.level * 0.05) {
      this.spawnFormation();
    }

    // Show wave announcement
    soundManager.play('wave');
    const waveAnnounce = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.4, `WAVE ${this.currentWave}`, {
      fontSize: '72px', fontFamily: 'Arial', color: '#ffffff', fontStyle: 'bold',
      stroke: '#4488ff', strokeThickness: 6,
    }).setOrigin(0.5).setDepth(50);

    this.tweens.add({
      targets: waveAnnounce, y: GAME_HEIGHT * 0.3, alpha: 0, scale: 1.5,
      duration: 2000, ease: 'Quad.easeOut', onComplete: () => waveAnnounce.destroy(),
    });

    this.waveText.setText(`WAVE ${this.currentWave}/${levelData.waves.length}`);
  }

  updateWaveSpawning(time) {
    if (!this.waveActive || this.levelComplete || !this._waveData) return;
    const levelData = this._waveData;
    const waveData = levelData.waves[this.currentWave - 1];

    // Initialize parallel spawn timers on first frame of wave
    if (!this._waveGroupTimers) {
      this._waveGroupTimers = waveData.enemies.map((g, i) => ({
        type: g.type,
        remaining: g.count,
        interval: Math.max(120, (g.spawnInterval || 600) * 0.7), // 30% faster
        nextTime: time + i * 150, // stagger starts by 150ms each
      }));
    }

    // Spawn from all active groups in parallel
    let allDone = true;
    this._waveGroupTimers.forEach((gt) => {
      if (gt.remaining <= 0) return;
      allDone = false;
      if (time >= gt.nextTime) {
        this.spawnWaveEnemy(gt.type);
        gt.remaining--;
        gt.nextTime = time + gt.interval;
      }
    });

    if (allDone && this.enemies.countActive() === 0) {
      this.waveActive = false;
      this._waveGroupTimers = null;
      this.waveRestTimer = time + waveData.rest * 1000;
      this.showFloatingText('WAVE CLEAR!', '#44ff88', GAME_WIDTH / 2, GAME_HEIGHT * 0.5);
    }

    // Check for elite spawn (once per wave)
    if (!this._eliteSpawnedThisWave && Math.random() < ELITE_CHANCE + this.level * 0.02) {
      this._eliteSpawnedThisWave = true;
      this.spawnElite();
    }
  }

  spawnWaveEnemy(type) {
    const cfg = ENEMY_CONFIGS[type];
    const x = Phaser.Math.Between(50, GAME_WIDTH - 50);
    const e = this.enemies.create(x, -40, cfg.texture);
    e.setScale(cfg.scale);
    const lvlClamp = Math.min(this.level, 5);
    e.health = Math.min(cfg.health * 5, cfg.health + Math.floor(this.level / 3));
    e.points = cfg.points * lvlClamp;
    e.enemyType = type;
    e.body.setSize(cfg.bodyW, cfg.bodyH);
    e.body.setOffset((e.width * cfg.scale - cfg.bodyW) / 2 / cfg.scale, (e.height * cfg.scale - cfg.bodyH) / 2 / cfg.scale);
    e.setDepth(2);

    switch (type) {
      case 'basic': {
        const basicSpd = Math.min(300, Phaser.Math.Between(80, 140) + lvlClamp * 12);
        e.setVelocity(Phaser.Math.Between(-30, 30), basicSpd);
        if (Math.random() < Math.min(0.9, 0.25 + this.level * 0.04)) {
          const t1 = this.time.addEvent({
            delay: Phaser.Math.Between(1800, 3500),
            callback: () => { if (e.active) this.createEnemyBullet(e.x, e.y + 16, 0, 'straight'); },
            repeat: Phaser.Math.Between(0, Math.min(3, this.level)),
          });
          if (!e._timers) e._timers = []; e._timers.push(t1);
        }
        break;
      }
      case 'fast': {
        const fastSpd = Math.min(360, 180 + lvlClamp * 18);
        e.setVelocity(0, fastSpd);
        this.tweens.add({ targets: e, x: e.x + Phaser.Math.Between(-250, 250), duration: 1200, yoyo: true, repeat: -1 });
        if (Math.random() < 0.3) {
          const t2 = this.time.addEvent({
            delay: 2000, callback: () => { if (e.active) this.createEnemyBullet(e.x, e.y + 14, 0, 'straight'); }, repeat: 1,
          });
          if (!e._timers) e._timers = []; e._timers.push(t2);
        }
        break;
      }
      case 'tank': {
        const tankSpd = Math.min(90, 45 + lvlClamp * 4);
        e.setVelocity(0, tankSpd);
        const t3 = this.time.addEvent({
          delay: 1800, callback: () => {
            if (!e.active) return;
            for (let i = -1; i <= 1; i++) this.createEnemyBullet(e.x + i * 24, e.y + 20, i * 0.2, 'straight');
          }, repeat: 2,
        });
        if (!e._timers) e._timers = []; e._timers.push(t3);
        break;
      }
      case 'sniper': {
        const snpSpd = Math.min(60, 30 + lvlClamp * 3);
        e.setVelocity(0, snpSpd);
        this.tweens.add({ targets: e, y: Phaser.Math.Between(200, 600), duration: 2000, ease: 'Sine.easeInOut' });
        const t4 = this.time.addEvent({
          delay: 1200, loop: true,
          callback: () => {
            if (!e.active) return;
            const angle = Phaser.Math.Angle.Between(e.x, e.y, this.player.x, this.player.y);
            this.createEnemyBullet(e.x, e.y + 14, 0, 'aimed', angle);
          },
        });
        if (!e._timers) e._timers = []; e._timers.push(t4);
        break;
      }
      case 'orbiter': {
        e.setVelocity(Phaser.Math.Between(-40, 40), 60);
        this.tweens.add({ targets: e, y: Phaser.Math.Between(300, 700), duration: 1500 });
        const t5 = this.time.addEvent({
          delay: 600, loop: true,
          callback: () => {
            if (!e.active) return;
            for (let i = 0; i < 5; i++) {
              const a = (Math.PI * 2 / 5) * i + this.time.now * 0.001;
              this.createEnemyBullet(e.x, e.y, a, 'spiral');
            }
          },
        });
        if (!e._timers) e._timers = []; e._timers.push(t5);
        break;
      }
      case 'rusher': {
        const targetX = this.player.x;
        const targetY = this.player.y;
        const rushAngle = Phaser.Math.Angle.Between(x, -40, targetX, targetY);
        e.setVelocity(Math.cos(rushAngle) * 350, Math.sin(rushAngle) * 350);
        break;
      }
    }
  }

  createEnemyBullet(x, y, offset, pattern, aimAngle) {
    const b = this.enemyBullets.get(x, y, 'bullet-enemy');
    if (!b) return;
    b.setActive(true); b.setVisible(true); b.setDepth(2);
    b.body.setSize(6, 6);
    b.bulletPattern = pattern || 'straight';

    let angle;
    switch (pattern) {
      case 'straight':
        angle = Math.PI / 2 + offset;
        b.setVelocity(Math.cos(angle) * 280, Math.sin(angle) * 280);
        break;
      case 'aimed':
        angle = aimAngle;
        b.setVelocity(Math.cos(angle) * 350, Math.sin(angle) * 350);
        break;
      case 'spiral':
        b.setVelocity(Math.cos(offset) * 150, Math.sin(offset) * 150 + 30);
        break;
      default:
        b.setVelocity(0, 250);
    }
  }

  checkWaveProgression(time) {
    if (!this.waveActive && !this.levelComplete && this.waveRestTimer > 0 && time > this.waveRestTimer) {
      this.waveRestTimer = 0;
      this.startNextWave();
    }
  }

  onLevelComplete() {
    if (this.levelComplete) return;
    this.levelComplete = true;
    this.time.timeScale = 1; // Reset slowmo before transition
    soundManager.play('levelClear');

    const isBossLevel = this.level % 2 === 0;
    const nextData = {
      ship: this.shipKey, score: this.score, level: this.level + 1,
      weaponLevel: this.weaponLevel, bombs: this.bombs,
      hasShield: this.hasShield, playerHealth: this.player.health,
      enemySpawnDelay: Math.max(200, 1200 - Math.min(this.level, 12) * 80),
    };
    const bossData = {
      ship: this.shipKey, score: this.score, level: this.level,
      weaponLevel: this.weaponLevel, bombs: this.bombs,
      hasShield: this.hasShield, playerHealth: this.player.health,
    };

    this.showFloatingText('LEVEL CLEAR!', '#ffcc00', GAME_WIDTH / 2, GAME_HEIGHT * 0.45);

    // Pure timer-based transition — no camera events
    this.time.delayedCall(3000, () => {
      try {
        if (isBossLevel) {
          this.scene.start('Boss', bossData);
        } else {
          this.scene.start('Game', nextData);
        }
      } catch (e) {
        this.scene.start('Menu');
      }
    });
  }

  // === COMBO SYSTEM ===

  updateCombo(time) {
    if (this.combo > 0 && time > this.comboTimer + COMBO_TIMEOUT) {
      if (this.combo >= 5) {
        soundManager.play('comboBreak');
        this.showFloatingText('BREAK', '#ff4444', GAME_WIDTH / 2, GAME_HEIGHT * 0.5);
      }
      this.combo = 0;
      this.comboText.setAlpha(0);
    }
  }

  onKill(time) {
    this.combo++;
    this.comboTimer = time;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;

    // Kill streak broadcasts
    const streaks = [
      { at: 2, label: 'DOUBLE KILL', color: '#ffff44', pitch: 1.0 },
      { at: 3, label: 'TRIPLE KILL', color: '#ffaa00', pitch: 1.1 },
      { at: 5, label: 'MEGA KILL', color: '#ff4444', pitch: 1.2 },
      { at: 8, label: 'ULTRA KILL', color: '#cc44ff', pitch: 1.35 },
      { at: 12, label: 'MONSTER KILL', color: '#ffcc00', pitch: 1.5 },
    ];
    const streak = streaks.findLast((s) => this.combo === s.at);
    if (streak) {
      soundManager.play('killstreak', streak.pitch);
      const t = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.25, streak.label, {
        fontSize: '64px', fontFamily: 'Arial', color: streak.color, fontStyle: 'bold',
        stroke: '#000000', strokeThickness: 6,
      }).setOrigin(0.5).setDepth(50);
      this.tweens.add({ targets: t, scale: 1.4, y: t.y - 40, alpha: 0, duration: 1200, ease: 'Quad.easeOut', onComplete: () => t.destroy() });
      if (streak.at >= 5) this.cameras.main.shake(100, streak.at >= 8 ? 0.008 : 0.005);
      if (streak.at >= 12) this.cameras.main.flash(500, 255, 200, 80);
    }

    // Combo display
    const level = COMBO_LEVELS.findLast((l) => this.combo >= l.min) || COMBO_LEVELS[0];
    if (this.combo >= 5) {
      const pitch = 1.0 + Math.min(this.combo * 0.03, 0.5);
      soundManager.play('combo', pitch);
      this.comboText.setText(`x${this.combo}`);
      this.comboText.setColor(level.color);
      this.comboText.setAlpha(1);
      this.comboText.setScale(level.scale);
      this.tweens.killTweensOf(this.comboText);
      this.tweens.add({
        targets: this.comboText, scale: level.scale * 1.3, duration: 100,
        yoyo: true, ease: 'Back.easeOut',
      });
      if (this.combo >= 10) this.cameras.main.shake(40, this.combo >= 20 ? 0.005 : 0.002);
      if (level.label) this.showFloatingText(level.label, level.color, GAME_WIDTH / 2, GAME_HEIGHT * 0.55);
    }

    // Update screen vignette for high combo
    this.updateComboVignette();
  }

  updateScreenFX(time) {
    // Damage vignette decay
    if (this._damageFlash > 0) {
      this._damageFlash -= 0.02;
      if (!this._damageGfx) {
        this._damageGfx = this.add.graphics().setDepth(14);
      }
      this._damageGfx.clear();
      this._damageGfx.fillStyle(0xff0000, 0.15 * Math.max(0, this._damageFlash));
      this._damageGfx.fillRect(0, 0, GAME_WIDTH, 20);
      this._damageGfx.fillRect(0, GAME_HEIGHT - 20, GAME_WIDTH, 20);
      this._damageGfx.fillRect(0, 0, 15, GAME_HEIGHT);
      this._damageGfx.fillRect(GAME_WIDTH - 15, 0, 15, GAME_HEIGHT);
    } else if (this._damageGfx) {
      this._damageGfx.clear();
    }

    // High combo pulse flash (Canvas-safe)
    if (this.combo >= 20 && Math.floor(time / 500) % 2 === 0 && !this._pulsed) {
      this._pulsed = true;
      this.cameras.main.flash(200, 255, 100, 30);
    } else if (this.combo < 20 || Math.floor(time / 500) % 2 === 1) {
      this._pulsed = false;
    }
  }

  triggerDamageFlash() {
    this._damageFlash = 1.0;
  }

  updateComboVignette() {
    if (!this._vignetteGfx) {
      this._vignetteGfx = this.add.graphics().setDepth(15).setAlpha(0);
    }
    this._vignetteGfx.clear();
    if (this.combo >= 10) {
      const intensity = Math.min(1, (this.combo - 10) / 15);
      const col = this.combo >= 20 ? 0xff4400 : 0xff8800;
      // Top vignette bar
      this._vignetteGfx.fillStyle(col, 0.08 * intensity);
      this._vignetteGfx.fillRect(0, 0, GAME_WIDTH, 15);
      // Bottom
      this._vignetteGfx.fillRect(0, GAME_HEIGHT - 15, GAME_WIDTH, 15);
      // Left
      this._vignetteGfx.fillRect(0, 0, 10, GAME_HEIGHT);
      // Right
      this._vignetteGfx.fillRect(GAME_WIDTH - 10, 0, 10, GAME_HEIGHT);
      this._vignetteGfx.setAlpha(intensity);
    } else {
      this._vignetteGfx.setAlpha(0);
    }
  }

  // === GRAZE ===

  updateGrazeDetection() {
    this.enemyBullets.getChildren().forEach((b) => {
      if (!b.active || b._grazed) return;
      const dist = Phaser.Math.Distance.Between(b.x, b.y, this.player.x, this.player.y);
      if (dist < GRAZE_DISTANCE) {
        b._grazed = true;
        this.grazeCount++;
        this.score += 50;
        soundManager.play('graze');
        // Graze particle
        const p = this.add.circle(b.x, b.y, 2, 0x88ccff, 0.8).setDepth(5);
        this.tweens.add({ targets: p, alpha: 0, y: p.y - 20, duration: 300, onComplete: () => p.destroy() });
        this.grazeText.setText(`GRAZE: ${this.grazeCount}`);
      }
    });
  }

  // === SHIP SKILLS ===

  activateSkill() {
    if (this.skillCooldown > 0 || this.skillActive) return;
    this.skillActive = true;
    this.skillTimer = 0;
    this.skillCooldown = this.shipConfig.skill.cooldown;
    soundManager.play('skill');

    switch (this.shipKey) {
      case 'starflare':
        this.skillEnergyPulse();
        break;
      case 'rednova':
        this.skillOverloadLaser();
        break;
      case 'voidphantom':
        this.skillPhaseShift();
        break;
    }
  }

  skillEnergyPulse() {
    // Expanding shockwave ring
    this.shockwave.setPosition(this.player.x, this.player.y);
    this.shockwave.setVisible(true);
    this.shockwave.setScale(0.3);
    this.shockwave.setAlpha(1);
    this.tweens.add({
      targets: this.shockwave, scale: 6, alpha: 0, duration: 400, ease: 'Quad.easeOut',
      onComplete: () => this.shockwave.setVisible(false),
    });
    // Clear nearby enemy bullets
    this.enemyBullets.getChildren().forEach((b) => {
      if (!b.active) return;
      const dist = Phaser.Math.Distance.Between(b.x, b.y, this.player.x, this.player.y);
      if (dist < 250) {
        b.setActive(false); b.setVisible(false); b.body.stop();
        const p = this.add.circle(b.x, b.y, 3, 0x4488ff, 0.8).setDepth(5);
        this.tweens.add({ targets: p, alpha: 0, scale: 2, duration: 300, onComplete: () => p.destroy() });
      }
    });
    // Damage nearby enemies
    this.enemies.getChildren().forEach((e) => {
      if (!e.active) return;
      const dist = Phaser.Math.Distance.Between(e.x, e.y, this.player.x, this.player.y);
      if (dist < 250) {
        e.health -= 3;
        if (e.health <= 0) this.destroyEnemy(e);
        else this.tweens.add({ targets: e, alpha: 0.3, duration: 80, yoyo: true });
      }
    });
    this.time.delayedCall(400, () => { this.skillActive = false; });
  }

  skillOverloadLaser() {
    const laserY = this.player.y - 120;
    this.laserBeam.setPosition(this.player.x, this.player.y);
    this.laserBeam.setVisible(true);
    this.laserBeam.setAlpha(0.8);
    this.laserBeam.setScale(2.5, 5);

    this.tweens.add({
      targets: this.laserBeam, alpha: 0.9, duration: 100, yoyo: true, repeat: 20,
    });

    const laserInterval = this.time.addEvent({
      delay: 50, loop: true,
      callback: () => {
        this.laserBeam.setPosition(this.player.x, this.player.y);
        const laserX = this.player.x;
        const laserW = 35;

        // Clear enemy bullets in path
        this.enemyBullets.getChildren().forEach((b) => {
          if (!b.active) return;
          if (Math.abs(b.x - laserX) < laserW + 10 && b.y > 0 && b.y < this.player.y) {
            const p = this.add.circle(b.x, b.y, 2, 0xff8844, 0.8).setDepth(5);
            this.tweens.add({ targets: p, alpha: 0, scale: 2, duration: 200, onComplete: () => p.destroy() });
            b.setActive(false); b.setVisible(false); b.body.stop();
          }
        });

        // Damage enemies + burn
        this.enemies.getChildren().forEach((e) => {
          if (!e.active) return;
          if (Math.abs(e.x - laserX) < laserW && e.y < this.player.y && e.y > 0) {
            e.health -= 2;
            // Boss burning DOT
            if (e.enemyType === 'boss' || (e.texture && e.texture.key === 'boss')) {
              e._burnTimer = this.time.now + 3000;
              e._burnDamage = 3;
            }
            if (e.health <= 0) this.destroyEnemy(e);
          }
        });

        // Apply burn DOT to enemies that have it
        this.enemies.getChildren().forEach((e) => {
          if (!e.active || !e._burnTimer) return;
          if (this.time.now > e._burnTimer) {
            e._burnTimer = null;
            e._burnDamage = 0;
            return;
          }
          // Tick every second
          if (!e._lastBurnTick || this.time.now - e._lastBurnTick > 1000) {
            e._lastBurnTick = this.time.now;
            e.health -= e._burnDamage || 3;
            const p = this.add.circle(
              e.x + Phaser.Math.Between(-20, 20),
              e.y + Phaser.Math.Between(-20, 20),
              3, 0xff4400, 0.9
            ).setDepth(5);
            this.tweens.add({ targets: p, alpha: 0, y: p.y - 20, duration: 500, onComplete: () => p.destroy() });
            if (e.health <= 0) this.destroyEnemy(e);
          }
        });
      },
    });

    this.time.delayedCall(2000, () => {
      laserInterval.remove();
      this.laserBeam.setVisible(false);
      this.skillActive = false;
    });
  }

  skillPhaseShift() {
    this.isInvincible = true;
    // Flash forward
    this.tweens.add({
      targets: this.player, y: this.player.y - 250, duration: 150, ease: 'Quad.easeOut',
      onComplete: () => {
        this.isInvincible = false;
        // Leave trail particles
        for (let i = 0; i < 8; i++) {
          const p = this.add.image(this.player.x, this.player.y + 250 * (1 - (i / 8)), 'flash-trail')
            .setAlpha(0.6).setDepth(4).setScale(Phaser.Math.FloatBetween(0.5, 1.5));
          this.tweens.add({ targets: p, alpha: 0, duration: Phaser.Math.Between(200, 500), onComplete: () => p.destroy() });
        }
      },
    });
    this.time.delayedCall(300, () => { this.skillActive = false; });
  }

  updateSkill(time, delta) {
    if (this.skillCooldown > 0) {
      this.skillCooldown -= delta;
      if (this.skillCooldown < 0) this.skillCooldown = 0;
    }
  }

  updateSkillCooldownDisplay() {
    if (this.skillCooldown <= 0) {
      this.skillIcon.setFillStyle(0x220044, 0.7);
      this.skillCooldownArc.clear();
      return;
    }
    this.skillIcon.setFillStyle(0x220044, 0.4);
    const pct = this.skillCooldown / this.shipConfig.skill.cooldown;
    this.skillCooldownArc.clear();
    this.skillCooldownArc.lineStyle(3, this.shipConfig.color, 0.9);
    this.skillCooldownArc.beginPath();
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + Math.PI * 2 * (1 - pct);
    this.skillCooldownArc.arc(80, GAME_HEIGHT - 60, 24, startAngle, endAngle, false);
    this.skillCooldownArc.strokePath();
  }

  // === COLLISION HANDLERS ===

  bulletHitEnemy(bullet, enemy) {
    if (!bullet.active || !enemy.active) return;
    this.createSpark(bullet.x, bullet.y);

    enemy.health--;
    const killed = enemy.health <= 0;

    if (killed) {
      this.destroyEnemy(enemy);
      // Skill cooldown reduction: rednova kills during laser reduce cooldown
      if (this.shipKey === 'rednova' && this.skillActive && this.skillCooldown > 0) {
        this.skillCooldown = Math.max(0, this.skillCooldown - 1000);
      }
    } else {
      this.tweens.add({ targets: enemy, alpha: 0.3, duration: 60, yoyo: true });
    }

    // Piercing: bullet survives through enemies for Red Nova
    if (this.applyPiercing(bullet, enemy)) return;

    bullet.setActive(false);
    bullet.setVisible(false);
    bullet.body.stop();
  }

  destroyEnemy(enemy) {
    // Type-specific death animation
    this.killEffect(enemy, enemy.x, enemy.y);

    const bonus = Math.floor(enemy.points * this.level * this.scoreMultiplier * (1 + this.combo * 0.05));
    this.score += bonus;
    this.waveEnemiesRemaining--;

    // Score popup floating from kill position
    this.showFloatingText('+' + bonus, '#ffcc44', enemy.x, enemy.y - 10);

    // Combo + killstreak
    this.onKill(this.time.now);

    // Slow-mo for special enemies
    if (enemy.enemyType === 'tank' || enemy.enemyType === 'sniper') {
    }

    // Elite kill bonus
    if (enemy.isElite) {
      this.score += enemy.points * 2;
      this.showFloatingText('ELITE KILL! +' + (enemy.points * 2), '#ffcc00', GAME_WIDTH / 2, GAME_HEIGHT * 0.3);
      this.cameras.main.flash(200, 255, 200, 60);
      // Elite always drops powerup
      this.spawnPowerup(enemy.x, enemy.y);
      // Clean up glow sprite
      if (enemy._glowSprite) enemy._glowSprite.destroy();
    }

    // Powerup drop
    if (!enemy.isElite && Math.random() < 0.07 + this.level * 0.01) this.spawnPowerup(enemy.x, enemy.y);

    // Clean up enemy timers
    if (enemy._timers) { enemy._timers.forEach(t => t.remove()); enemy._timers = null; }
    enemy.setActive(false); enemy.setVisible(false); enemy.body.stop();
    this.updateHUD();
  }

  createSpark(x, y) {
    const count = Math.min(4 + Math.floor(this.combo / 3), 10);
    for (let i = 0; i < count; i++) {
      const s = 1 + Math.floor(this.combo / 10);
      const p = this.add.circle(x, y, Phaser.Math.Between(s, s * 2), 0xffffff, 0.8).setDepth(5);
      this.tweens.add({
        targets: p, x: x + Phaser.Math.Between(-25, 25), y: y + Phaser.Math.Between(-25, 25),
        alpha: 0, scale: 0, duration: Phaser.Math.Between(100, 250),
        onComplete: () => p.destroy(),
      });
    }
  }

  createBulletTrail(x, y) {
    const p = this.add.circle(x, y, 2, this.shipConfig.color, 0.4).setDepth(2);
    this.tweens.add({
      targets: p, alpha: 0, scale: 0, duration: 150,
      onComplete: () => p.destroy(),
    });
  }

  createExplosion(x, y, scale = 1) {
    const cols = [0xff4422, 0xff8833, 0xffcc44, 0xffffff];
    for (let i = 0; i < Math.floor(6 * scale); i++) {
      const p = this.add.circle(x, y, Phaser.Math.Between(2, 7) * scale,
        Phaser.Utils.Array.GetRandom(cols), 0.9).setDepth(5);
      const a = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const d = Phaser.Math.Between(30, 120) * scale;
      this.tweens.add({
        targets: p, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d,
        alpha: 0, scale: 0, duration: Phaser.Math.Between(250, 500),
        ease: 'Quad.easeOut', onComplete: () => p.destroy(),
      });
    }
    this.cameras.main.shake(50 * scale, 0.003 * scale);
  }

  killEffect(enemy, x, y) {
    const type = enemy.enemyType || 'basic';
    switch (type) {
      case 'basic': this.deathShatter(x, y); break;
      case 'fast': this.deathSpiral(x, y); break;
      case 'tank': this.deathShockwave(x, y); break;
      case 'sniper': this.deathLine(x, y); break;
      case 'orbiter': this.deathRing(x, y); break;
      case 'rusher': this.deathStreak(x, y, enemy); break;
      default: this.deathShatter(x, y);
    }
    // Big enemies get big sound
    if (type === 'tank' || type === 'sniper') soundManager.play('explosionBig');
    else soundManager.play('explosion');
  }

  deathShatter(x, y) {
    const cols = [0xcc3355, 0xff6644, 0xffaa44, 0xffffff];
    for (let i = 0; i < 5; i++) {
      const p = this.add.rectangle(x, y, Phaser.Math.Between(3, 8), Phaser.Math.Between(3, 8),
        Phaser.Utils.Array.GetRandom(cols), 0.9).setDepth(5);
      const a = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const d = Phaser.Math.Between(40, 100);
      this.tweens.add({ targets: p, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d,
        alpha: 0, rotation: Phaser.Math.FloatBetween(-3, 3), scale: 0,
        duration: Phaser.Math.Between(300, 600), ease: 'Quad.easeOut', onComplete: () => p.destroy() });
    }
    this.cameras.main.shake(40, 0.002);
  }

  deathSpiral(x, y) {
    const cols = [0xff8800, 0xffcc00, 0xffffff];
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 / 10) * i;
      const p = this.add.circle(x, y, Phaser.Math.Between(2, 5), Phaser.Utils.Array.GetRandom(cols), 0.9).setDepth(5);
      const d = Phaser.Math.Between(50, 130);
      this.tweens.add({ targets: p, x: x + Math.cos(a + 2) * d, y: y + Math.sin(a + 2) * d,
        alpha: 0, scale: 0, duration: Phaser.Math.Between(400, 700), ease: 'Quad.easeOut', onComplete: () => p.destroy() });
    }
    this.cameras.main.shake(30, 0.0015);
  }

  deathShockwave(x, y) {
    // Inner fire
    const cols = [0xff4422, 0xff8833, 0xffcc44, 0xffffff];
    for (let i = 0; i < 14; i++) {
      const p = this.add.circle(x, y, Phaser.Math.Between(3, 10), Phaser.Utils.Array.GetRandom(cols), 0.9).setDepth(5);
      const a = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const d = Phaser.Math.Between(40, 150);
      this.tweens.add({ targets: p, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d,
        alpha: 0, scale: 0, duration: Phaser.Math.Between(300, 600), ease: 'Quad.easeOut', onComplete: () => p.destroy() });
    }
    // Shockwave ring
    const ring = this.add.circle(x, y, 10, 0xff8844, 0.1).setStrokeStyle(3, 0xffcc44, 0.6).setDepth(4);
    this.tweens.add({ targets: ring, scale: 8, alpha: 0, duration: 500, ease: 'Quad.easeOut', onComplete: () => ring.destroy() });
    this.cameras.main.shake(80, 0.005);
  }

  deathLine(x, y) {
    const cols = [0x5588aa, 0x88ccff, 0xffffff];
    for (let i = 0; i < 8; i++) {
      const p = this.add.circle(x, y, Phaser.Math.Between(2, 5), Phaser.Utils.Array.GetRandom(cols), 0.9).setDepth(5);
      const a = Math.random() > 0.5 ? -Math.PI / 2 : Math.PI / 2;
      const spread = Phaser.Math.FloatBetween(-0.3, 0.3);
      const d = Phaser.Math.Between(40, 120);
      this.tweens.add({ targets: p, x: x + Math.cos(a + spread) * d, y: y + Math.sin(a + spread) * d,
        alpha: 0, scale: 0, duration: Phaser.Math.Between(250, 450), ease: 'Quad.easeOut', onComplete: () => p.destroy() });
    }
    this.cameras.main.shake(45, 0.003);
  }

  deathRing(x, y) {
    const cols = [0x44ffaa, 0x88ffcc, 0xffffff];
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 / 12) * i;
      const r = Phaser.Math.Between(20, 50);
      const p = this.add.circle(x + Math.cos(a) * r, y + Math.sin(a) * r, Phaser.Math.Between(2, 5),
        Phaser.Utils.Array.GetRandom(cols), 0.8).setDepth(5);
      this.tweens.add({ targets: p, x: p.x + Math.cos(a) * 60, y: p.y + Math.sin(a) * 60,
        alpha: 0, scale: 0, duration: Phaser.Math.Between(400, 600), ease: 'Quad.easeOut', onComplete: () => p.destroy() });
    }
    this.cameras.main.shake(35, 0.002);
  }

  deathStreak(x, y, enemy) {
    const angle = enemy.body ? Math.atan2(enemy.body.velocity.y, enemy.body.velocity.x) : -Math.PI / 2;
    const cols = [0xff6622, 0xffaa44, 0xffffff];
    for (let i = 0; i < 10; i++) {
      const dist = Phaser.Math.Between(-20, 40);
      const p = this.add.circle(x + Math.cos(angle) * dist, y + Math.sin(angle) * dist,
        Phaser.Math.Between(2, 6), Phaser.Utils.Array.GetRandom(cols), 0.8).setDepth(5);
      const spread = Phaser.Math.FloatBetween(-0.5, 0.5);
      this.tweens.add({ targets: p, x: p.x + Math.cos(angle + spread) * 60, y: p.y + Math.sin(angle + spread) * 60,
        alpha: 0, scale: 0, duration: Phaser.Math.Between(250, 400), ease: 'Quad.easeOut', onComplete: () => p.destroy() });
    }
    this.cameras.main.shake(30, 0.002);
  }

  enemyBulletHitPlayer(player, bullet) {
    if (!bullet.active || this.isInvincible) return;
    // Red Nova: chance to reflect
    if (this.tryReflect(bullet)) return;
    bullet.setActive(false); bullet.setVisible(false); bullet.body.stop();
    this.handlePlayerDamage();
  }

  enemyHitPlayer(player, enemy) {
    if (this.isInvincible || !enemy.active) return;
    this.createExplosion(enemy.x, enemy.y, 0.6);
    enemy.setActive(false); enemy.setVisible(false); enemy.body.stop();
    this.handlePlayerDamage();
  }

  handlePlayerDamage() {
    // Red Nova: shield regen timer reset on hit
    if (this.shipKey === 'rednova') {
      this._shieldRegenTimer = null;
    }

    if (this.hasShield) {
      this.hasShield = false;
      soundManager.play('hit');
      this.createExplosion(this.player.x, this.player.y, 0.5);
      this.cameras.main.shake(80, 0.006);
      this.updateHUD();
      return;
    }

    this.player.health--;
    soundManager.play('hit');
    this.cameras.main.shake(120, 0.008);
    this.triggerDamageFlash();
    this.updateHealthDisplay();

    // Red Nova: death save (once per scene)
    if (this.player.health <= 0 && this.shipKey === 'rednova' && this.shipConfig.deathSave && !this._deathSaveUsed) {
      this._deathSaveUsed = true;
      this.player.health = 1;
      this.updateHealthDisplay();
      this.showFloatingText('不屈!', '#ff4444', GAME_WIDTH / 2, GAME_HEIGHT * 0.5);
      this.cameras.main.flash(300, 255, 50, 50);
      soundManager.play('levelUp');
    }

    if (this.player.health <= 0) { this.gameOver(); return; }

    // Red Nova: longer invincibility, gold tint
    const invulnMs = this.shipKey === 'rednova' ? this.shipConfig.invulnDuration : 800;
    const tint = this.shipKey === 'rednova' ? 0xffcc44 : 0xffffff;
    this.isInvincible = true;
    if (this.shipKey === 'rednova') this.player.setTint(tint);
    this.tweens.add({
      targets: this.player,
      alpha: 0.3,
      duration: 100,
      yoyo: true,
      repeat: Math.floor(invulnMs / 200),
      onComplete: () => {
        this.player.setAlpha(1);
        if (this.shipKey === 'rednova') this.player.clearTint();
        this.isInvincible = false;
      },
    });
  }

  // === POWER-UPS ===

  spawnPowerup(x, y) {
    const types = Object.values(POWERUP_TYPES);
    const type = Phaser.Utils.Array.GetRandom(types);
    const pu = this.powerups.create(x, y, 'powerup-' + type);
    pu.powerType = type;
    pu.setVelocity(0, 55);
    pu.setScale(1.1);
    pu.setDepth(3);
    this.tweens.add({ targets: pu, scaleX: 1.3, scaleY: 0.9, duration: 400, yoyo: true, repeat: -1 });
  }

  collectPowerup(player, powerup) {
    if (!powerup.active) return;
    powerup.setActive(false); powerup.setVisible(false); powerup.body.stop();
    soundManager.play('powerup');

    const flash = this.add.circle(powerup.x, powerup.y, 20, 0xffffff, 0.6).setDepth(5);
    this.tweens.add({ targets: flash, scale: 2, alpha: 0, duration: 300, onComplete: () => flash.destroy() });

    switch (powerup.powerType) {
      case POWERUP_TYPES.WEAPON:
        this.weaponLevel = Math.min(3, this.weaponLevel + 1);
        this.showFloatingText('武器升级!', '#ff4444', powerup.x, powerup.y);
        break;
      case POWERUP_TYPES.SHIELD:
        this.hasShield = true;
        this.showFloatingText('护盾!', '#4488ff', powerup.x, powerup.y);
        break;
      case POWERUP_TYPES.BOMB:
        this.bombs = Math.min(9, this.bombs + 1);
        this.showFloatingText('炸弹+1', '#ffaa00', powerup.x, powerup.y);
        break;
      case POWERUP_TYPES.SPEED:
        this.isInvincible = true;
        this.showFloatingText('加速!', '#44ff44', powerup.x, powerup.y);
        this.time.delayedCall(5000, () => { this.isInvincible = false; });
        break;
      case POWERUP_TYPES.SCORE:
        this.scoreMultiplier = Math.min(8, this.scoreMultiplier * 2);
        this.showFloatingText(`x${this.scoreMultiplier}`, '#ffff44', powerup.x, powerup.y);
        this.time.delayedCall(8000, () => { this.scoreMultiplier = 1; });
        break;
    }
    this.updateHUD();
  }

  showFloatingText(msg, color, x, y) {
    const txt = this.add.text(x, y, msg, {
      fontSize: '28px', fontFamily: 'Arial', color, fontStyle: 'bold',
      stroke: '#000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(20);
    this.tweens.add({
      targets: txt, y: txt.y - 60, alpha: 0, duration: 1000,
      onComplete: () => txt.destroy(),
    });
  }

  // === BOMB ===

  useBomb() {
    this.bombs--;
    soundManager.play('bomb');
    this.cameras.main.flash(400, 255, 200, 80);
    this.cameras.main.shake(200, 0.01);

    this.enemies.getChildren().forEach((e) => {
      if (e.active) {
        this.createExplosion(e.x, e.y, 1.5);
        this.score += e.points;
        this.waveEnemiesRemaining--;
        if (e._timers) { e._timers.forEach(t => t.remove()); e._timers = null; }
        if (e._glowSprite) e._glowSprite.destroy();
        e.setActive(false); e.setVisible(false); e.body.stop();
      }
    });
    this.enemyBullets.getChildren().forEach((b) => {
      if (b.active) { b.setActive(false); b.setVisible(false); b.body.stop(); }
    });
    this.updateHUD();
  }

  // === GAME OVER ===

  gameOver() {
    if (this._gameOver) return;
    this._gameOver = true;
    this.time.timeScale = 1; // Reset slowmo before transition
    soundManager.play('gameOver');
    this.createExplosion(this.player.x, this.player.y, 2.5);
    this.player.setVisible(false);
    this.player.body.stop();
    if (this.engineTrail) this.engineTrail.stop();
    this.cameras.main.shake(300, 0.015);

    this.time.delayedCall(2000, () => {
      try {
        this.scene.start('GameOver', { score: this.score, level: this.level, ship: this.shipKey });
      } catch (e) {
        this.scene.start('Menu');
      }
    });
  }

  // === SHIP VISUAL EVOLUTION ===

  updateShipAppearance(time) {
    const pulse = 1 + Math.sin(time * 0.005) * 0.03;

    // --- Weapon level affects ship visuals ---
    if (this.weaponLevel >= 2 && !this._shipWingLeft) {
      // Add wing decorations at level 2
      const c = this.shipConfig.color;
      this._shipWingLeft = this.add.circle(
        this.player.x - 22, this.player.y + 10, 6, c, 0.6
      ).setDepth(4);
      this._shipWingRight = this.add.circle(
        this.player.x + 22, this.player.y + 10, 6, c, 0.6
      ).setDepth(4);
    }
    if (this._shipWingLeft) {
      this._shipWingLeft.setPosition(this.player.x - 22, this.player.y + 10);
      this._shipWingRight.setPosition(this.player.x + 22, this.player.y + 10);
    }

    // --- Combo glow ---
    if (this.combo >= 10 && !this._comboGlow) {
      this._comboGlow = this.add.circle(
        this.player.x, this.player.y, 32,
        this.shipConfig.color, 0.12
      ).setStrokeStyle(1, this.shipConfig.color, 0.3).setDepth(3);
    }
    if (this._comboGlow) {
      if (this.combo < 10) {
        this._comboGlow.setVisible(false);
      } else {
        this._comboGlow.setVisible(true);
        this._comboGlow.setPosition(this.player.x, this.player.y);
        const glowScale = 1 + (this.combo - 10) * 0.03 + Math.sin(time * 0.006) * 0.1;
        this._comboGlow.setScale(glowScale);
        const glowAlpha = Math.min(0.35, 0.12 + (this.combo - 10) * 0.015);
        this._comboGlow.setAlpha(glowAlpha);
        this._comboGlow.setStrokeStyle(1, this.shipConfig.color, Math.min(0.7, glowAlpha * 2));
      }
    }

    // --- Engine trail upgrade with weapon level ---
    if (this.engineTrail) {
      const maxParticles = this.weaponLevel >= 3 ? 0.9 : this.weaponLevel >= 2 ? 0.75 : 0.6;
      this.engineTrail.setAlpha(Math.min(maxParticles, 0.5 + (this.combo > 0 ? this.combo * 0.01 : 0)));
      this.engineTrail.setScale(
        this.weaponLevel >= 3 ? 1.3 : this.weaponLevel >= 2 ? 1.0 : 0.7
      );
    }

    // --- Shield visual enhancement ---
    if (this.hasShield && this.shieldSprite) {
      this.shieldSprite.setVisible(true);
      this.shieldSprite.setPosition(this.player.x, this.player.y);
      this.shieldSprite.setScale(1 + Math.sin(time * 0.004) * 0.08);
    }

    // --- Weapon level 3 body glow ---
    if (this.weaponLevel >= 3) {
      this.player.setTint(
        Phaser.Display.Color.GetColor(
          255, 255, 255
        )
      );
      // Actually use a subtle brightness boost
      this.player.setAlpha(0.85 + Math.sin(time * 0.005) * 0.15);
    } else {
      this.player.setAlpha(1);
    }
  }

  // === RED NOVA PASSIVES ===

  updateRedNovaPassives(time, delta) {
    if (this.shipKey !== 'rednova') {
      // Hide aura if not rednova
      if (this.auraCircle) this.auraCircle.setVisible(false);
      return;
    }
    const cfg = this.shipConfig;

    // --- Aura circle ---
    if (!this.auraCircle) {
      this.auraCircle = this.add.circle(
        this.player.x, this.player.y, cfg.auraRadius,
        cfg.color, 0.06
      ).setStrokeStyle(1, cfg.color, 0.15).setDepth(1);
    }
    this.auraCircle.setPosition(this.player.x, this.player.y);
    this.auraCircle.setVisible(true);
    // Pulsing effect
    const pulse = 1 + Math.sin(time * 0.003) * 0.08;
    this.auraCircle.setScale(pulse);

    // --- Enemy slow ---
    this.enemies.getChildren().forEach((e) => {
      if (!e.active) return;
      const dist = Phaser.Math.Distance.Between(e.x, e.y, this.player.x, this.player.y);
      if (dist < cfg.auraRadius) {
        e.setTint(0xff6666);
        e._slowed = true;
        if (e.body) {
          e.body.velocity.x *= (1 - (1 - cfg.auraSlow) * delta / 1000 * 5);
          e.body.velocity.y *= (1 - (1 - cfg.auraSlow) * delta / 1000 * 5);
        }
      } else if (e._slowed) {
        e.clearTint();
        e._slowed = false;
      }
    });

    // --- Magnet powerups ---
    this.powerups.getChildren().forEach((pu) => {
      if (!pu.active || pu._magnetized) return;
      const dist = Phaser.Math.Distance.Between(pu.x, pu.y, this.player.x, this.player.y);
      if (dist < cfg.auraRadius * 1.2) {
        const angle = Phaser.Math.Angle.Between(pu.x, pu.y, this.player.x, this.player.y);
        pu.body.velocity.x += Math.cos(angle) * 8;
        pu.body.velocity.y += Math.sin(angle) * 8;
        const maxSpeed = 300;
        const spd = Math.sqrt(pu.body.velocity.x ** 2 + pu.body.velocity.y ** 2);
        if (spd > maxSpeed) {
          pu.body.velocity.x *= maxSpeed / spd;
          pu.body.velocity.y *= maxSpeed / spd;
        }
      }
    });

    // --- Auto heal ---
    if (!this._lastHealTime) this._lastHealTime = time;
    if (time - this._lastHealTime > cfg.autoHealInterval) {
      this._lastHealTime = time;
      const maxHP = cfg.shield;
      if (this.player.health < maxHP) {
        this.player.health++;
        this.updateHealthDisplay();
        this.showFloatingText('+1 HP', '#ff6666', this.player.x, this.player.y - 40);
        soundManager.play('powerup');
      }
    }

    // --- Shield regen ---
    if (!this.hasShield && !this._shieldRegenTimer) {
      this._shieldRegenTimer = time;
    }
    if (this.hasShield) {
      this._shieldRegenTimer = null;
    }
    if (!this.hasShield && this._shieldRegenTimer && time - this._shieldRegenTimer > cfg.shieldRegen) {
      this.hasShield = true;
      this._shieldRegenTimer = null;
      this.showFloatingText('护盾恢复!', '#4488ff', this.player.x, this.player.y - 60);
      soundManager.play('powerup');
      this.updateHUD();
    }

    // --- Death save counter reset per scene ---
    if (!this._deathSaveUsed) this._deathSaveUsed = false;
  }

  // --- Red Nova: piercing bullets ---
  applyPiercing(bullet, hitEnemy) {
    if (this.shipKey !== 'rednova') return false;
    bullet._pierceCount = (bullet._pierceCount || 0) + 1;
    if (bullet._pierceCount <= this.shipConfig.piercingShots) {
      // Don't deactivate bullet — keep it alive
      // Give it a tiny nudge past the enemy
      bullet.y = hitEnemy.y - 10;
      return true; // bullet survived
    }
    return false;
  }

  // --- Red Nova: bullet reflect ---
  tryReflect(enemyBullet) {
    if (this.shipKey !== 'rednova') return false;
    if (Math.random() >= this.shipConfig.reflectChance) return false;
    // Turn enemy bullet into player bullet
    enemyBullet.setActive(false);
    enemyBullet.setVisible(false);
    enemyBullet.body.stop();

    const b = this.playerBullets.get(enemyBullet.x, enemyBullet.y, 'bullet-blue');
    if (!b) return true;
    b.setActive(true); b.setVisible(true); b.setDepth(3);
    b.body.setSize(8, 8);
    b._isReflected = true;
    const angle = Phaser.Math.Angle.Between(enemyBullet.x, enemyBullet.y, enemyBullet.x, enemyBullet.y + 200);
    b.setVelocity(Math.cos(angle + Math.PI) * 600, Math.sin(angle + Math.PI) * 600);
    this.showFloatingText('反击!', '#4488ff', enemyBullet.x, enemyBullet.y);
    soundManager.play('shoot');
    return true;
  }

  // === ELITE ENEMIES ===

  spawnElite() {
    const types = ['basic', 'fast', 'tank', 'sniper'];
    const type = Phaser.Utils.Array.GetRandom(types);
    const cfg = ENEMY_CONFIGS[type];
    const x = Phaser.Math.Between(80, GAME_WIDTH - 80);
    const e = this.enemies.create(x, -50, cfg.texture);
    e.setScale(ELITE_SCALE);
    e.health = cfg.health * ELITE_HP_MULT + this.level;
    e.points = cfg.points * ELITE_POINTS_MULT * this.level;
    e.enemyType = type;
    e.isElite = true;
    e.body.setSize(cfg.bodyW, cfg.bodyH);
    e.body.setOffset((cfg.texture === 'enemy-basic' ? 40 : cfg.texture === 'enemy-fast' ? 32 : cfg.texture === 'enemy-tank' ? 48 : 32) * 0.3, (cfg.texture === 'enemy-basic' ? 40 : cfg.texture === 'enemy-fast' ? 32 : cfg.texture === 'enemy-tank' ? 48 : 40) * 0.3);
    e.setVelocity(Phaser.Math.Between(-20, 20), 50 + this.level * 3);
    e.setDepth(3);

    // Elite glow ring
    const glow = this.add.image(x, -50, 'elite-glow').setScale(ELITE_SCALE * 1.5).setDepth(2);
    glow._follow = e;
    e._glowSprite = glow;

    // Elite attack pattern
    const et = this.time.addEvent({
      delay: 800, loop: true,
      callback: () => {
        if (!e.active) return;
        for (let i = -2; i <= 2; i++) {
          const a = Phaser.Math.Angle.Between(e.x, e.y, this.player.x, this.player.y) + i * 0.2;
          this.createEnemyBullet(e.x, e.y, 0, 'aimed', a);
        }
      },
    });
    if (!e._timers) e._timers = []; e._timers.push(et);

    this.showFloatingText('ELITE!', '#ffcc00', e.x, e.y - 30);
  }

  // === FORMATIONS ===

  spawnFormation() {
    const fm = Phaser.Utils.Array.GetRandom(FORMATIONS);
    const baseX = Phaser.Math.Between(200, GAME_WIDTH - 200);
    const baseY = -80;

    switch (fm.name) {
      case 'vshape': {
        for (let i = 0; i < fm.count; i++) {
          const offset = (i - Math.floor(fm.count / 2)) * fm.offset;
          const y = baseY - Math.abs(offset) * 1.5;
          const e = this.enemies.create(baseX + offset, y, ENEMY_CONFIGS[fm.type].texture);
          e.enemyType = fm.type;
          e.health = ENEMY_CONFIGS[fm.type].health + Math.floor(this.level / 3);
          e.points = ENEMY_CONFIGS[fm.type].points * this.level;
          e.setScale(1.2);
          e.body.setSize(ENEMY_CONFIGS[fm.type].bodyW, ENEMY_CONFIGS[fm.type].bodyH);
          e.setVelocity(0, 100 + this.level * 8);
        }
        break;
      }
      case 'line': {
        for (let i = 0; i < fm.count; i++) {
          const x = baseX + (i - fm.count / 2) * fm.offset;
          const e = this.enemies.create(x, baseY, ENEMY_CONFIGS[fm.type].texture);
          e.enemyType = fm.type;
          e.health = ENEMY_CONFIGS[fm.type].health;
          e.points = ENEMY_CONFIGS[fm.type].points * this.level;
          e.setScale(1.1);
          e.body.setSize(ENEMY_CONFIGS[fm.type].bodyW, ENEMY_CONFIGS[fm.type].bodyH);
          e.setVelocity(Phaser.Math.Between(-30, 30), 130 + this.level * 10);
        }
        break;
      }
      case 'circle': {
        for (let i = 0; i < fm.count; i++) {
          const a = (Math.PI * 2 / fm.count) * i;
          const r = fm.offset * 2;
          const e = this.enemies.create(baseX + Math.cos(a) * r, baseY + Math.sin(a) * r, ENEMY_CONFIGS[fm.type].texture);
          e.enemyType = fm.type;
          e.health = ENEMY_CONFIGS[fm.type].health + 1;
          e.points = ENEMY_CONFIGS[fm.type].points * this.level;
          e.setScale(1);
          e.body.setSize(ENEMY_CONFIGS[fm.type].bodyW, ENEMY_CONFIGS[fm.type].bodyH);
          e.setVelocity(Math.cos(a) * 40, 60 + this.level * 5);
        }
        break;
      }
      case 'columns': {
        for (let col = 0; col < 2; col++) {
          for (let row = 0; row < fm.count / 2; row++) {
            const x = col === 0 ? baseX - 150 : baseX + 150;
            const y = baseY - row * fm.offset;
            const e = this.enemies.create(x, y, ENEMY_CONFIGS[fm.type].texture);
            e.enemyType = fm.type;
            e.health = ENEMY_CONFIGS[fm.type].health;
            e.points = ENEMY_CONFIGS[fm.type].points * this.level;
            e.setScale(1.1);
            e.body.setSize(ENEMY_CONFIGS[fm.type].bodyW, ENEMY_CONFIGS[fm.type].bodyH);
            e.setVelocity(col === 0 ? 30 : -30, 90 + this.level * 6);
          }
        }
        break;
      }
    }
  }

  // === ASTEROIDS ===

  spawnAsteroids(count) {
    for (let i = 0; i < count; i++) {
      const a = this.asteroids.create(
        Phaser.Math.Between(60, GAME_WIDTH - 60),
        Phaser.Math.Between(-100, -30),
        'asteroid'
      );
      a.setScale(Phaser.Math.FloatBetween(0.8, 2.0));
      a.health = Phaser.Math.Between(2, 4);
      a.points = 20;
      a.setVelocity(Phaser.Math.Between(-20, 20), Phaser.Math.Between(30, 80));
      a.setDepth(1);
      // Slow rotation
      this.tweens.add({ targets: a, angle: 360, duration: Phaser.Math.Between(3000, 8000), repeat: -1 });
    }
  }

  asteroidHitPlayer(player, asteroid) {
    if (!asteroid.active || this.isInvincible) return;
    asteroid.setActive(false);
    asteroid.setVisible(false);
    asteroid.body.stop();
    this.createExplosion(asteroid.x, asteroid.y, 0.3);
    this.handlePlayerDamage();
  }

  bulletHitAsteroid(bullet, asteroid) {
    if (!bullet.active || !asteroid.active) return;
    bullet.setActive(false);
    bullet.setVisible(false);
    bullet.body.stop();
    asteroid.health--;
    if (asteroid.health <= 0) {
      this.score += asteroid.points;
      asteroid.setActive(false);
      asteroid.setVisible(false);
      asteroid.body.stop();
      this.createExplosion(asteroid.x, asteroid.y, 0.5);
    } else {
      this.tweens.add({ targets: asteroid, alpha: 0.4, duration: 50, yoyo: true });
    }
  }

  // === UTILS ===

  cleanupOffscreen() {
    const m = 60;
    [this.playerBullets, this.enemyBullets, this.powerups, this.enemies, this.asteroids].forEach((group) => {
      group.getChildren().forEach((o) => {
        if (o.active && (o.y < -m || o.y > GAME_HEIGHT + m || o.x < -m || o.x > GAME_WIDTH + m)) {
          o.setActive(false); o.setVisible(false); if (o.body) o.body.stop();
        }
      });
    });
  }

}