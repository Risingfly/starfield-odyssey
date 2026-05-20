import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../data/constants.js';
import { soundManager } from '../utils/SoundManager.js';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create() {
    // Gradient background
    const bg = this.add.graphics();
    for (let i = 0; i < 24; i++) {
      const t = i / 24;
      bg.fillStyle(Phaser.Display.Color.GetColor(
        Math.floor(5 + t * 15), Math.floor(3 + t * 8), Math.floor(20 + t * 35)
      ), 0.6);
      bg.fillRect(0, (GAME_HEIGHT / 24) * i, GAME_WIDTH, GAME_HEIGHT / 24 + 1);
    }

    // Parallax stars
    this.stars = [];
    for (let i = 0; i < 150; i++) {
      const star = this.add.circle(
        Phaser.Math.Between(0, GAME_WIDTH), Phaser.Math.Between(0, GAME_HEIGHT),
        Phaser.Math.FloatBetween(0.5, 2.5),
        Phaser.Display.Color.GetColor(
          Phaser.Math.Between(100, 200), Phaser.Math.Between(100, 200), Phaser.Math.Between(150, 255)
        ),
        Phaser.Math.FloatBetween(0.3, 1)
      );
      star._speed = Phaser.Math.FloatBetween(0.3, 2.5);
      star._twinkle = Math.random() * Math.PI * 2;
      star._twinkleSpeed = Phaser.Math.FloatBetween(0.005, 0.02);
      this.stars.push(star);
    }

    // Title with glow
    const titleGlow = this.add.text(GAME_WIDTH / 2 + 2, GAME_HEIGHT * 0.20 + 2, '星域征途', {
      fontSize: '100px', fontFamily: 'Arial', color: '#2255aa', fontStyle: 'bold',
    }).setOrigin(0.5).setAlpha(0.5);

    const title = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.20, '星域征途', {
      fontSize: '100px', fontFamily: 'Arial', color: '#ffffff', fontStyle: 'bold',
      stroke: '#4488ff', strokeThickness: 6,
    }).setOrigin(0.5);

    const subtitle = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.28, 'S T A R F I E L D   O D Y S S E Y', {
      fontSize: '32px', fontFamily: 'Arial', color: '#6688bb', letterSpacing: 14,
    }).setOrigin(0.5);

    // Decorative ships
    const ships = [
      { x: GAME_WIDTH * 0.22, y: GAME_HEIGHT * 0.42, key: 'ship-balance', scale: 1.8, delay: 0 },
      { x: GAME_WIDTH * 0.50, y: GAME_HEIGHT * 0.44, key: 'ship-power', scale: 2.0, delay: 300 },
      { x: GAME_WIDTH * 0.78, y: GAME_HEIGHT * 0.42, key: 'ship-speed', scale: 1.8, delay: 600 },
    ];

    ships.forEach((s) => {
      const sprite = this.add.image(s.x, s.y, s.key).setScale(s.scale);
      this.tweens.add({
        targets: sprite, y: s.y - 25, duration: 1800, yoyo: true,
        repeat: -1, ease: 'Sine.easeInOut', delay: s.delay,
      });
    });

    // Start prompt
    const startText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.58, '按 空格键 开始游戏', {
      fontSize: '44px', fontFamily: 'Arial', color: '#ffffff',
      stroke: '#335599', strokeThickness: 3,
    }).setOrigin(0.5);
    this.tweens.add({ targets: startText, alpha: 0.3, duration: 700, yoyo: true, repeat: -1 });

    // Controls panel
    const panelY = GAME_HEIGHT * 0.70;
    const panelBg = this.add.graphics();
    panelBg.fillStyle(0x111144, 0.6);
    panelBg.fillRect(GAME_WIDTH / 2 - 250, panelY - 20, 500, 340);
    panelBg.lineStyle(1, 0x334488, 0.5);
    panelBg.strokeRect(GAME_WIDTH / 2 - 250, panelY - 20, 500, 340);

    this.add.text(GAME_WIDTH / 2, panelY + 5, '操 控 方 式', {
      fontSize: '28px', fontFamily: 'Arial', color: '#88aacc',
    }).setOrigin(0.5);

    const controls = [
      ['← → ↑ ↓', '移动飞船'],
      ['空格键', '射击'],
      ['Shift 键', '特殊技能'],
      ['B 键', '全屏炸弹'],
      ['P 键', '暂停'],
    ];
    controls.forEach(([key, desc], i) => {
      this.add.text(GAME_WIDTH / 2 - 160, panelY + 58 + i * 48, key, {
        fontSize: '24px', fontFamily: 'Arial, monospace', color: '#ffcc44',
      });
      this.add.text(GAME_WIDTH / 2 - 20, panelY + 58 + i * 48, desc, {
        fontSize: '24px', fontFamily: 'Arial', color: '#aaaacc',
      });
    });

    // Version
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 40, 'v1.0  ·  Chrome  ·  Mac', {
      fontSize: '18px', fontFamily: 'Arial', color: '#334466',
    }).setOrigin(0.5);

    // Audio init on any key
    this.input.keyboard.on('keydown', () => {
      soundManager.init();
      soundManager.resume();
    }, { once: true });

    this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
  }

  update() {
    for (const star of this.stars) {
      star.y += star._speed;
      if (star.y > GAME_HEIGHT + 5) { star.y = -5; star.x = Phaser.Math.Between(0, GAME_WIDTH); }
      star._twinkle += star._twinkleSpeed;
      star.setAlpha(Phaser.Math.Clamp(star.alpha * 0.95 + (0.2 + Math.sin(star._twinkle) * 0.3) * 0.05, 0.1, 0.9));
    }

    if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
      soundManager.play('start');
      this.cameras.main.fadeOut(400, 0, 0, 0);
      this.time.delayedCall(600, () => {
        try { this.scene.start('Select'); } catch (e) { this.scene.start('Menu'); }
      });
    }
  }
}
