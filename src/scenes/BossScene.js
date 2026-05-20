import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, SHIPS, BOSS_VARIANTS } from '../data/constants.js';
import { soundManager } from '../utils/SoundManager.js';

export class BossScene extends Phaser.Scene {
  constructor() {
    super('Boss');
  }

  init(data) {
    this.shipKey = data.ship || 'starflare';
    this.shipConfig = SHIPS[this.shipKey];
    this.bossVariant = Phaser.Utils.Array.GetRandom(BOSS_VARIANTS);
    this.carryScore = data.score || 0;
    this.level = data.level || 2;
    this.weaponLevel = data.weaponLevel || 1;
    this.bombs = data.bombs || 1;
    this.hasShield = data.hasShield || false;
    this.playerHealth = data.playerHealth || this.shipConfig.shield;
  }

  create() {
    // Background gradient
    const bg = this.add.graphics().setDepth(-10);
    for (let i = 0; i < 16; i++) {
      const t = i / 16;
      bg.fillStyle(Phaser.Display.Color.GetColor(
        Math.floor(15 + t * 5), Math.floor(2 + t * 2), Math.floor(8 + t * 12)
      ), 0.7);
      bg.fillRect(0, (GAME_HEIGHT / 16) * i, GAME_WIDTH, GAME_HEIGHT / 16 + 1);
    }

    // Stars
    this.stars = [];
    for (let i = 0; i < 40; i++) {
      const s = this.add.circle(
        Phaser.Math.Between(0, GAME_WIDTH), Phaser.Math.Between(0, GAME_HEIGHT),
        Phaser.Math.FloatBetween(0.5, 2), 0x664466, Phaser.Math.FloatBetween(0.3, 0.8)
      );
      s._speed = Phaser.Math.FloatBetween(0.2, 1);
      this.stars.push(s);
    }

    // Warning text
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.4, 'W A R N I N G', {
      fontSize: '64px', fontFamily: 'Arial', color: '#ff4444', fontStyle: 'bold',
      stroke: '#440000', strokeThickness: 8,
    }).setOrigin(0.5).setDepth(50);

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.48, 'BOSS 袭来', {
      fontSize: '40px', fontFamily: 'Arial', color: '#ff8888',
    }).setOrigin(0.5).setDepth(50);

    // Use timer instead of tween for reliable transition
    this.warningTimer = 0;
    this.warningPhase = 0;
    this.warningVisible = true;
  }

  update(time, delta) {
    // Handle warning sequence before fight starts
    if (!this.fightActive) {
      this.warningTimer += delta;
      // Flash effect: toggle visibility every 400ms
      const flashOn = Math.floor(this.warningTimer / 400) % 2 === 0;
      if (flashOn !== this.warningVisible) {
        this.warningVisible = flashOn;
        // Actually we can't toggle text visibility easily after creation,
        // but the timer still counts down.
        // After ~3.2 seconds (8 flashes of 400ms), start the fight
      }
      if (this.warningTimer >= 3200) {
        this.startBossFight();
      }
      // Still update stars during warning
      for (const s of this.stars) {
        s.y += s._speed;
        if (s.y > GAME_HEIGHT + 5) { s.y = -5; s.x = Phaser.Math.Between(0, GAME_WIDTH); }
      }
      return;
    }

    // Normal gameplay update
    for (const s of this.stars) {
      s.y += s._speed;
      if (s.y > GAME_HEIGHT + 5) { s.y = -5; s.x = Phaser.Math.Between(0, GAME_WIDTH); }
    }
    this.handleInput(time);
    this.updateEngineTrail();
    this.updateHomingBullets();
    this.cleanup();
  }

  startBossFight() {
    try {
      this.fightActive = true;
      this.cameras.main.fadeIn(400, 10, 0, 16);

      // Player
      this.player = this.physics.add.image(GAME_WIDTH / 2, GAME_HEIGHT - 250, `ship-${this.shipConfig.type}`);
      this.player.setCollideWorldBounds(true);
      this.player.health = this.playerHealth;
      this.player.setScale(2);
      this.player.body.setSize(32, 40);
      this.player.body.setOffset(16, 16);
      this.player.setDepth(5);

      // Engine trail - no blendMode ADD for Canvas compatibility
      this.engineTrail = this.add.particles(0, 0, 'particle', {
        x: this.player.x,
        y: this.player.y + 34,
        speed: { min: 10, max: 40 },
        scale: { start: 0.6, end: 0 },
        alpha: { start: 0.6, end: 0 },
        tint: this.shipConfig.color,
        lifespan: 300,
        frequency: 30,
        emitting: true,
      });
      this.engineTrail.setDepth(4);

      this.playerBullets = this.physics.add.group({ maxSize: 60 });
      this.enemyBullets = this.physics.add.group({ maxSize: 250 });

      // Boss
      this.createBoss();

      this.physics.add.overlap(this.playerBullets, [this.boss], this.bulletHitBoss, null, this);
      this.physics.add.overlap(this.enemyBullets, this.player, this.bulletHitPlayer, null, this);

      this.cursors = this.input.keyboard.createCursorKeys();
      this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      this.bKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.B);
      this.lastFired = 0;

      this.createHUD();
      this.bossPhase = 1;
      this.setupBossAttacks();
    } catch (e) {
      // Fallback: if boss fight fails to start, go back to game
      this.scene.start('Game', {
        ship: this.shipKey, score: this.carryScore, level: this.level + 1,
        weaponLevel: this.weaponLevel, bombs: this.bombs,
        hasShield: this.hasShield, playerHealth: this.playerHealth,
      });
    }
  }

  updateEngineTrail() {
    if (this.engineTrail && this.player) {
      this.engineTrail.setPosition(this.player.x, this.player.y + 34);
    }
  }

  createBoss() {
    this.boss = this.physics.add.image(GAME_WIDTH / 2, -100, this.bossVariant.key);
    this.boss.setScale(2.2);
    this.boss.maxHealth = Math.min(200, 50 + this.level * 15);
    this.boss.health = this.boss.maxHealth;
    this.boss.body.setSize(100, 100);
    this.boss.body.setOffset(30, 30);
    this.boss.setDepth(3);

    this.tweens.add({
      targets: this.boss, y: 300, duration: 2500, ease: 'Bounce.easeOut',
      onComplete: () => {
        if (!this.fightActive || !this.boss.active) return;
        this.bossMoveTimer = this.time.addEvent({
          delay: 3500,
          callback: () => {
            if (!this.fightActive || !this.boss.active) return;
            this.tweens.add({
              targets: this.boss,
              x: Phaser.Math.Between(200, GAME_WIDTH - 200),
              duration: 2000,
              ease: 'Sine.easeInOut',
            });
          },
          loop: true,
        });
      },
    });
  }

  setupBossAttacks() {
    this.bossAttackTimer = this.time.addEvent({
      delay: 2500,
      callback: () => {
        if (!this.fightActive || !this.boss.active) return;
        this.bossAttack();
      },
      loop: true,
    });
  }

  bossAttack() {
    if (!this.boss || !this.boss.active) return;
    const hpPct = this.boss.health / this.boss.maxHealth;
    let phase;
    const prevPhase = this.bossPhase;
    if (hpPct > 0.6) phase = 1;
    else if (hpPct > 0.3) phase = 2;
    else phase = 3;

    if (phase !== prevPhase) {
      this.bossPhase = phase;
      this.cameras.main.shake(150, 0.01);
      const labels = ['', 'PHASE 2', 'RAGE MODE'];
      const colors = ['', '#ffaa00', '#ff0000'];
      const t = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.35, labels[phase], {
        fontSize: '64px', fontFamily: 'Arial', color: colors[phase], fontStyle: 'bold',
        stroke: '#000', strokeThickness: 6,
      }).setOrigin(0.5).setDepth(50);
      this.tweens.add({ targets: t, y: t.y - 80, alpha: 0, scale: 1.5, duration: 2000, onComplete: () => t.destroy() });
      // Boss flash
      if (phase === 3) this.boss.setTint(0xff6666);
      else this.boss.clearTint();
    }

    if (phase === 3) {
      this.boss.setTint(this.time.now % 400 < 200 ? 0xff4444 : 0xff8888);
    }

    // Variant multipliers
    const styleMult = {
      spiral: [1.3, 0.7, 0.7],
      tracking: [0.7, 1.3, 0.7],
      spread: [0.7, 0.7, 1.3],
      mixed: [1.0, 1.0, 1.0],
    }[this.bossVariant.style] || [1, 1, 1];

    // Spiral
    const baseCount = phase === 1 ? 14 : phase === 2 ? 20 : 28;
    const count = Math.floor(baseCount * styleMult[0]);
    const speed = (phase === 1 ? 200 : phase === 2 ? 240 : 280);
    const baseAngle = this.time.now * (phase === 3 ? 0.0015 : 0.0008);
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 / count) * i + baseAngle;
      const b = this.enemyBullets.get(this.boss.x, this.boss.y, 'bullet-enemy');
      if (b) {
        b.setActive(true); b.setVisible(true); b.setDepth(2);
        b.body.setSize(6, 6);
        b.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed + 40);
      }
    }

    // Aimed (phase 2+)
    if (phase >= 2) {
      const baseN = phase === 2 ? 5 : 9;
      const n = Math.floor(baseN * styleMult[2]);
      for (let i = -Math.floor(n / 2); i <= Math.floor(n / 2); i++) {
        const a = Phaser.Math.Angle.Between(this.boss.x, this.boss.y, this.player.x, this.player.y) + i * 0.1;
        const b = this.enemyBullets.get(this.boss.x, this.boss.y, 'bullet-enemy');
        if (b) {
          b.setActive(true); b.setVisible(true); b.setDepth(2);
          b.setVelocity(Math.cos(a) * 280, Math.sin(a) * 280);
        }
      }
    }

    // Tracking (phase 2+)
    if (phase >= 2) {
      const baseT = phase === 2 ? 2 : 4;
      const tCount = Math.floor(baseT * styleMult[1]);
      for (let i = 0; i < tCount; i++) {
        const b = this.enemyBullets.get(this.boss.x + Phaser.Math.Between(-30, 30), this.boss.y, 'bullet-enemy');
        if (b) {
          b.setActive(true); b.setVisible(true); b.setDepth(2);
          b._homing = true;
          b._homingStrength = phase === 2 ? 0.02 : 0.04;
          b.setVelocity(Phaser.Math.Between(-50, 50), 100);
        }
      }
    }

    // 360 burst (phase 3)
    if (phase === 3) {
      this.time.delayedCall(600, () => {
        if (!this.fightActive || !this.boss || !this.boss.active) return;
        for (let i = 0; i < 36; i++) {
          const a = (Math.PI * 2 / 36) * i;
          const b = this.enemyBullets.get(this.boss.x, this.boss.y, 'bullet-enemy');
          if (b) {
            b.setActive(true); b.setVisible(true); b.setDepth(2);
            b.setVelocity(Math.cos(a) * 200, Math.sin(a) * 200);
          }
        }
      });
    }
  }

  createHUD() {
    const hud = this.add.graphics().setDepth(9);
    hud.fillStyle(0x000011, 0.6);
    hud.fillRect(0, 0, GAME_WIDTH, 55);

    this.add.text(30, 12, 'BOSS', {
      fontSize: '24px', fontFamily: 'Arial', color: '#ff4444', fontStyle: 'bold',
    }).setDepth(10);

    this.bossHealthBg = this.add.rectangle(140, 28, 500, 14, 0x441111).setOrigin(0, 0.5).setDepth(10);
    this.bossHealthBar = this.add.rectangle(140, 28, 500, 14, 0xff4444).setOrigin(0, 0.5).setDepth(10);

    this.scoreLabel = this.add.text(GAME_WIDTH - 30, 10, `SCORE: ${this.carryScore.toLocaleString()}`, {
      fontSize: '22px', fontFamily: 'Arial', color: '#ffffff',
    }).setOrigin(1, 0).setDepth(10);

    this.healthLabel = this.add.text(GAME_WIDTH / 2, 38, '', {
      fontSize: '18px', fontFamily: 'Arial', color: '#ff4466',
    }).setOrigin(0.5, 0).setDepth(10);

    this.bombLabel = this.add.text(GAME_WIDTH - 30, 38, `B x${this.bombs}`, {
      fontSize: '18px', fontFamily: 'Arial', color: '#ffaa00',
    }).setOrigin(1, 0).setDepth(10);

    this.updateHUD();
  }

  updateHUD() {
    if (!this.boss) return;
    const pct = Math.max(0, this.boss.health / this.boss.maxHealth);
    this.bossHealthBar.setDisplaySize(500 * pct, 14);
    this.scoreLabel.setText(`SCORE: ${this.carryScore.toLocaleString()}`);
    this.healthLabel.setText('♥'.repeat(this.player.health));
    this.bombLabel.setText(`B x${this.bombs}`);
  }

  handleInput(time) {
    const spd = this.shipConfig.speed;
    let vx = 0, vy = 0;
    if (this.cursors.left.isDown) vx = -spd;
    else if (this.cursors.right.isDown) vx = spd;
    if (this.cursors.up.isDown) vy = -spd;
    else if (this.cursors.down.isDown) vy = spd;
    if (vx && vy) { vx *= 0.7071; vy *= 0.7071; }
    this.player.setVelocity(vx, vy);

    if (this.spaceKey.isDown && time > this.lastFired + this.shipConfig.fireRate) {
      soundManager.play('shoot');
      this.fireBullets(time);
    }

    if (Phaser.Input.Keyboard.JustDown(this.bKey) && this.bombs > 0) {
      this.useBomb();
    }
  }

  fireBullets(time) {
    this.lastFired = time;
    const isRed = this.shipKey === 'rednova';
    const bk = isRed ? 'bolt-red' :
      this.shipConfig.type === 'speed' ? 'bolt-green' : 'bolt-blue';
    const x = this.player.x, y = this.player.y - 20;
    for (let i = 0; i < this.weaponLevel; i++) {
      const ox = (i - (this.weaponLevel - 1) / 2) * 16;
      const b = this.playerBullets.get(x + ox, y, bk);
      if (b) {
        b.setActive(true); b.setVisible(true); b.setDepth(3);
        b.body.setSize(8, 8);
        b.setVelocity(0, -750);
      }
    }
  }

  useBomb() {
    this.bombs--;
    soundManager.play('bomb');
    this.cameras.main.flash(400, 255, 200, 80);
    this.cameras.main.shake(200, 0.01);
    this.boss.health -= 12;
    this.carryScore += 500;
    this.createExplosion(this.boss.x, this.boss.y, 2.5);
    this.enemyBullets.getChildren().forEach((b) => {
      if (b.active) { b.setActive(false); b.setVisible(false); b.body.stop(); }
    });
    this.updateHUD();
    this.checkBossDefeat();
  }

  bulletHitBoss(boss, bullet) {
    if (!bullet.active || !boss.active) return;
    bullet.setActive(false); bullet.setVisible(false); bullet.body.stop();

    boss.health--;
    soundManager.play('bossHit');
    this.carryScore += 50;

    const px = boss.x + Phaser.Math.Between(-50, 50);
    const py = boss.y + Phaser.Math.Between(-50, 50);
    const p = this.add.circle(px, py, 3, 0xff8844, 0.9).setDepth(5);
    this.tweens.add({ targets: p, alpha: 0, scale: 2, duration: 250, onComplete: () => p.destroy() });

    this.updateHUD();
    this.checkBossDefeat();
  }

  bulletHitPlayer(player, bullet) {
    if (!bullet.active) return;
    bullet.setActive(false); bullet.setVisible(false); bullet.body.stop();

    if (this.hasShield) {
      this.hasShield = false;
      soundManager.play('hit');
      this.updateHUD();
      return;
    }

    this.player.health--;
    soundManager.play('hit');
    this.cameras.main.shake(100, 0.008);
    this.updateHUD();

    if (this.player.health <= 0) {
      this.defeat();
      return;
    }

    this.tweens.add({
      targets: player, alpha: 0.2, duration: 80, yoyo: true, repeat: 4,
      onComplete: () => player.setAlpha(1),
    });
  }

  updateHomingBullets() {
    this.enemyBullets.getChildren().forEach((b) => {
      if (!b.active || !b._homing) return;
      const targetAngle = Phaser.Math.Angle.Between(b.x, b.y, this.player.x, this.player.y);
      const curAngle = Math.atan2(b.body.velocity.y, b.body.velocity.x);
      let newAngle = curAngle + (targetAngle - curAngle) * b._homingStrength;
      while (newAngle > Math.PI) newAngle -= Math.PI * 2;
      while (newAngle < -Math.PI) newAngle += Math.PI * 2;
      const sp = Math.sqrt(b.body.velocity.x ** 2 + b.body.velocity.y ** 2);
      b.setVelocity(Math.cos(newAngle) * sp, Math.sin(newAngle) * sp);
    });
  }

  checkBossDefeat() {
    if (this.boss.health <= 0 && !this._bossDefeated) {
      this._bossDefeated = true;
      this.fightActive = false;
      this.boss.setActive(false);
      this.boss.setVisible(false);
      if (this.bossAttackTimer) this.bossAttackTimer.remove();
      if (this.bossMoveTimer) this.bossMoveTimer.remove();
      if (this.engineTrail) this.engineTrail.stop();

      // Staged boss destruction
      this.bossDestruction();

      this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'V I C T O R Y', {
        fontSize: '88px', fontFamily: 'Arial', color: '#ffcc00', fontStyle: 'bold',
        stroke: '#000', strokeThickness: 8,
      }).setOrigin(0.5).setDepth(50);

      // Desaturate → slowmo → white flash → transition
      this.cameras.main.flash(300, 255, 255, 255);
      this.triggerSlowmo(1500);
      const bossNextData = {
        ship: this.shipKey, score: this.carryScore, level: this.level + 1,
        weaponLevel: this.weaponLevel, bombs: this.bombs,
        hasShield: this.hasShield, playerHealth: this.player.health,
        enemySpawnDelay: Math.max(200, 1200 - this.level * 80),
      };
      this.time.delayedCall(3000, () => {
        try { this.scene.start('Game', bossNextData); } catch (e) { this.scene.start('Menu'); }
      });
    }
  }

  defeat() {
    if (this._defeated) return;
    this._defeated = true;
    this.fightActive = false;
    if (this.engineTrail) this.engineTrail.stop();
    this.createExplosion(this.player.x, this.player.y, 2.5);
    soundManager.play('gameOver');
    this.player.setVisible(false);
    if (this.bossAttackTimer) this.bossAttackTimer.remove();
    if (this.bossMoveTimer) this.bossMoveTimer.remove();
    this.cameras.main.shake(300, 0.015);
    this.time.delayedCall(2000, () => {
      try { this.scene.start('GameOver', { score: this.carryScore, level: this.level, ship: this.shipKey }); } catch (e) { this.scene.start('Menu'); }
    });
  }

  bossDestruction() {
    // Stage 1: outer armor rings fly off
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 / 12) * i;
      const r = Phaser.Math.Between(40, 70);
      const px = this.boss.x + Math.cos(a) * r;
      const py = this.boss.y + Math.sin(a) * r;
      const p = this.add.circle(px, py, Phaser.Math.Between(4, 10), 0xcc2244, 0.9).setDepth(5);
      this.tweens.add({
        targets: p, x: px + Math.cos(a) * 150, y: py + Math.sin(a) * 150,
        alpha: 0, scale: 0, duration: Phaser.Math.Between(600, 1000), ease: 'Quad.easeOut', delay: 200,
        onComplete: () => p.destroy(),
      });
    }
    // Stage 2: core implosion + massive explosion
    this.time.delayedCall(500, () => {
      for (let i = 0; i < 20; i++) {
        const p = this.add.circle(this.boss.x, this.boss.y, Phaser.Math.Between(3, 12),
          Phaser.Utils.Array.GetRandom([0xff4422, 0xff8833, 0xffcc44, 0xffffff]), 0.9).setDepth(5);
        const a = Phaser.Math.FloatBetween(0, Math.PI * 2);
        const d = Phaser.Math.Between(50, 200);
        this.tweens.add({
          targets: p, x: this.boss.x + Math.cos(a) * d, y: this.boss.y + Math.sin(a) * d,
          alpha: 0, scale: 0, duration: Phaser.Math.Between(400, 800), ease: 'Quad.easeOut',
          onComplete: () => p.destroy(),
        });
      }
      // Expanding shockwave
      const ring = this.add.circle(this.boss.x, this.boss.y, 20, 0xff8844, 0.1)
        .setStrokeStyle(4, 0xffcc44, 0.7).setDepth(4);
      this.tweens.add({ targets: ring, scale: 12, alpha: 0, duration: 800, ease: 'Quad.easeOut', onComplete: () => ring.destroy() });
      this.cameras.main.shake(200, 0.012);
      soundManager.play('explosionBig');
    });
  }

  triggerSlowmo(duration) {
    this.time.timeScale = 0.3;
    this.time.delayedCall(duration, () => { this.time.timeScale = 1; });
  }

  createExplosion(x, y, scale = 1) {
    const colors = [0xff4422, 0xff8833, 0xffcc44, 0xffffff];
    for (let i = 0; i < Math.floor(14 * scale); i++) {
      const p = this.add.circle(x, y, Phaser.Math.Between(2, 9) * scale,
        Phaser.Utils.Array.GetRandom(colors), 0.9).setDepth(5);
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const dist = Phaser.Math.Between(40, 150) * scale;
      this.tweens.add({
        targets: p, x: x + Math.cos(angle) * dist, y: y + Math.sin(angle) * dist,
        alpha: 0, scale: 0, duration: Phaser.Math.Between(300, 600),
        ease: 'Quad.easeOut', onComplete: () => p.destroy(),
      });
    }
    this.cameras.main.shake(60 * scale, 0.004 * scale);
  }

  cleanup() {
    const m = 60;
    [this.playerBullets, this.enemyBullets].forEach((group) => {
      group.getChildren().forEach((o) => {
        if (o.active && (o.y < -m || o.y > GAME_HEIGHT + m || o.x < -m || o.x > GAME_WIDTH + m)) {
          o.setActive(false); o.setVisible(false); if (o.body) o.body.stop();
        }
      });
    });
  }
}
