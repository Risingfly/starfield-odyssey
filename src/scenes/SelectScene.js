import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, SHIPS } from '../data/constants.js';
import { soundManager } from '../utils/SoundManager.js';

export class SelectScene extends Phaser.Scene {
  constructor() {
    super('Select');
  }

  create() {
    this.selectedIndex = 0;
    this.shipKeys = ['starflare', 'rednova', 'voidphantom'];

    // Background
    const bg = this.add.graphics();
    for (let i = 0; i < 20; i++) {
      const t = i / 20;
      bg.fillStyle(Phaser.Display.Color.GetColor(
        Math.floor(5 + t * 12), Math.floor(3 + t * 6), Math.floor(18 + t * 30)
      ), 0.5);
      bg.fillRect(0, (GAME_HEIGHT / 20) * i, GAME_WIDTH, GAME_HEIGHT / 20 + 1);
    }

    for (let i = 0; i < 60; i++) {
      this.add.circle(
        Phaser.Math.Between(0, GAME_WIDTH), Phaser.Math.Between(0, GAME_HEIGHT),
        Phaser.Math.FloatBetween(0.5, 2), 0x666699, Phaser.Math.FloatBetween(0.2, 0.6)
      );
    }

    this.add.text(GAME_WIDTH / 2, 100, '选择你的战机', {
      fontSize: '60px', fontFamily: 'Arial', color: '#ffffff', fontStyle: 'bold',
      stroke: '#3366aa', strokeThickness: 4,
    }).setOrigin(0.5);

    // --- Card layout ---
    const cardW = 300, cardH = 540, gap = 24;
    const totalW = cardW * 3 + gap * 2;
    const startX = (GAME_WIDTH - totalW) / 2 + cardW / 2;
    const startY = 370; // container center Y

    const textures = ['ship-balance', 'ship-power', 'ship-speed'];
    const typeNames = ['平衡型', '全能型', '速度型'];
    const statLabels = ['火力', '护盾', '速度'];

    this.cards = [];

    this.shipKeys.forEach((key, i) => {
      const x = startX + i * (cardW + gap);
      const ship = SHIPS[key];
      const container = this.add.container(x, startY);

      // Card background
      const cardBg = this.add.graphics();
      cardBg.fillStyle(0x0d0d33, 0.85);
      cardBg.fillRect(-cardW / 2, -cardH / 2, cardW, cardH);
      cardBg.lineStyle(2, 0x223355, 0.8);
      cardBg.strokeRect(-cardW / 2, -cardH / 2, cardW, cardH);
      container.add(cardBg);

      // Ship preview area (top of card)
      const displayBg = this.add.graphics();
      displayBg.fillStyle(ship.color, 0.08);
      displayBg.fillRect(-cardW / 2 + 10, -cardH / 2 + 10, cardW - 20, 220);
      container.add(displayBg);

      // Ship sprite — scale 2.5 = 160×180, fits in 220px preview area
      const sprite = this.add.image(0, -110, textures[i]);
      sprite.setScale(2.5);
      container.add(sprite);

      // Ship name
      container.add(this.add.text(0, 30, ship.name.split(' ')[0], {
        fontSize: '34px', fontFamily: 'Arial', color: '#ffffff', fontStyle: 'bold',
      }).setOrigin(0.5));

      // Type
      container.add(this.add.text(0, 62, typeNames[i], {
        fontSize: '20px', fontFamily: 'Arial', color: '#' + ship.color.toString(16).padStart(6, '0'),
      }).setOrigin(0.5));

      // Description
      container.add(this.add.text(0, 88, ship.description, {
        fontSize: '18px', fontFamily: 'Arial', color: '#8888bb',
      }).setOrigin(0.5));

      // Skill
      container.add(this.add.text(0, 112, `[Shift] ${ship.skill.name}`, {
        fontSize: '16px', fontFamily: 'Arial', color: '#' + ship.color.toString(16).padStart(6, '0'),
      }).setOrigin(0.5));

      // Stat bars — 3 bars, 40px apart
      const stats = [ship.firepower, ship.shield, Math.round(ship.speed / 100)];
      const barY0 = 152;
      stats.forEach((val, si) => {
        const by = barY0 + si * 40;
        // Label (left of bar)
        container.add(this.add.text(-120, by - 8, statLabels[si], {
          fontSize: '18px', fontFamily: 'Arial', color: '#8888aa',
        }).setOrigin(0, 0.5));
        // Background bar
        const barBg = this.add.graphics();
        barBg.fillStyle(0x1a1a44, 1);
        barBg.fillRect(-40, by - 7, 160, 14);
        container.add(barBg);
        // Filled portion
        const barFill = this.add.graphics();
        barFill.fillStyle(ship.color, 0.9);
        const maxW = 160;
        barFill.fillRect(-40, by - 7, (val / 6) * maxW, 14);
        container.add(barFill);
      });

      // Bottom hint
      container.add(this.add.text(0, cardH / 2 - 16, '← → 浏览  空格 确认', {
        fontSize: '16px', fontFamily: 'Arial', color: '#556688',
      }).setOrigin(0.5));

      container.setData('cardBg', cardBg);
      container.setData('displayBg', displayBg);
      container.setData('cardW', cardW);
      container.setData('cardH', cardH);
      this.cards.push(container);
    });

    this.cursors = this.input.keyboard.createCursorKeys();
    this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 50, '按 ESC 返回主菜单', {
      fontSize: '22px', color: '#556688',
    }).setOrigin(0.5);

    this.updateSelection();
    this.cameras.main.fadeIn(400, 10, 10, 46);
  }

  updateSelection() {
    this.cards.forEach((card, i) => {
      const cardBg = card.getData('cardBg');
      const displayBg = card.getData('displayBg');
      const cw = card.getData('cardW');
      const ch = card.getData('cardH');
      cardBg.clear();
      displayBg.clear();
      const ship = SHIPS[this.shipKeys[i]];

      if (i === this.selectedIndex) {
        cardBg.fillStyle(0x152055, 0.95);
        cardBg.fillRect(-cw / 2, -ch / 2, cw, ch);
        cardBg.lineStyle(3, 0x4488ff, 1);
        cardBg.strokeRect(-cw / 2, -ch / 2, cw, ch);
        displayBg.fillStyle(ship.color, 0.15);
        displayBg.fillRect(-cw / 2 + 10, -ch / 2 + 10, cw - 20, 220);
        this.tweens.add({ targets: card, scaleX: 1.04, scaleY: 1.04, duration: 180, ease: 'Back.easeOut' });
      } else {
        cardBg.fillStyle(0x0d0d33, 0.7);
        cardBg.fillRect(-cw / 2, -ch / 2, cw, ch);
        cardBg.lineStyle(1, 0x223355, 0.5);
        cardBg.strokeRect(-cw / 2, -ch / 2, cw, ch);
        displayBg.fillStyle(ship.color, 0.05);
        displayBg.fillRect(-cw / 2 + 10, -ch / 2 + 10, cw - 20, 220);
        this.tweens.add({ targets: card, scaleX: 1, scaleY: 1, duration: 180 });
      }
    });
  }

  update() {
    if (Phaser.Input.Keyboard.JustDown(this.cursors.left)) {
      this.selectedIndex = Math.max(0, this.selectedIndex - 1);
      soundManager.play('select');
      this.updateSelection();
    }
    if (Phaser.Input.Keyboard.JustDown(this.cursors.right)) {
      this.selectedIndex = Math.min(2, this.selectedIndex + 1);
      soundManager.play('select');
      this.updateSelection();
    }
    if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
      soundManager.play('start');
      this.cameras.main.fadeOut(500, 0, 0, 0);
      this.time.delayedCall(700, () => {
        try { this.scene.start('Game', { ship: this.shipKeys[this.selectedIndex] }); } catch (e) { this.scene.start('Menu'); }
      });
    }
    if (Phaser.Input.Keyboard.JustDown(this.escKey)) {
      this.scene.start('Menu');
    }
  }
}
