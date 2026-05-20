import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../data/constants.js';
import { soundManager } from '../utils/SoundManager.js';

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOver');
  }

  init(data) {
    this.finalScore = data.score || 0;
    this.finalLevel = data.level || 1;
    this.shipKey = data.ship || 'starflare';
  }

  create() {
    // Background
    const bg = this.add.graphics();
    for (let i = 0; i < 16; i++) {
      const t = i / 16;
      bg.fillStyle(Phaser.Display.Color.GetColor(
        Math.floor(8 + t * 5), Math.floor(2 + t * 3), Math.floor(10 + t * 15)
      ), 0.6);
      bg.fillRect(0, (GAME_HEIGHT / 16) * i, GAME_WIDTH, GAME_HEIGHT / 16 + 1);
    }

    // Game Over text
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.22, 'GAME OVER', {
      fontSize: '88px', fontFamily: 'Arial', color: '#ff4444', fontStyle: 'bold',
      stroke: '#000', strokeThickness: 8,
    }).setOrigin(0.5);

    // Stats panel
    const panel = this.add.graphics();
    panel.fillStyle(0x0d0d33, 0.7);
    panel.fillRect(GAME_WIDTH / 2 - 200, GAME_HEIGHT * 0.30, 400, 200, 12);
    panel.lineStyle(1, 0x334488, 0.5);
    panel.strokeRect(GAME_WIDTH / 2 - 200, GAME_HEIGHT * 0.30, 400, 200, 12);

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.33, '最终得分', {
      fontSize: '24px', color: '#8888aa',
    }).setOrigin(0.5);

    const scoreText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.39, '0', {
      fontSize: '64px', fontFamily: 'Arial', color: '#ffcc00', fontStyle: 'bold',
      stroke: '#000', strokeThickness: 4,
    }).setOrigin(0.5);

    // Count up
    this.tweens.addCounter({
      from: 0, to: this.finalScore, duration: 1500, ease: 'Quad.easeOut',
      onUpdate: (t) => { scoreText.setText(Math.floor(t.getValue()).toLocaleString()); },
    });

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.46, `到达关卡: ${this.finalLevel}`, {
      fontSize: '28px', color: '#aaaacc',
    }).setOrigin(0.5);

    // Name entry
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.56, '请输入你的名字', {
      fontSize: '26px', color: '#8888aa',
    }).setOrigin(0.5);

    this.nameInput = '';
    this.nameText = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.62, '___', {
      fontSize: '48px', fontFamily: 'Arial, monospace', color: '#ffffff',
    }).setOrigin(0.5);

    this.input.keyboard.on('keydown', (event) => {
      if (event.key === 'Enter') this.submitScore();
      else if (event.key === 'Backspace') this.nameInput = this.nameInput.slice(0, -1);
      else if (event.key.length === 1 && this.nameInput.length < 12) this.nameInput += event.key.toUpperCase();
      this.nameText.setText(this.nameInput || '___');
    });

    const submitBtn = this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.74, '[ 回车键 提交分数 ]', {
      fontSize: '32px', color: '#44ff88',
    }).setOrigin(0.5);
    this.tweens.add({ targets: submitBtn, alpha: 0.3, duration: 600, yoyo: true, repeat: -1 });

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.82, 'ESC  跳过', {
      fontSize: '22px', color: '#666688',
    }).setOrigin(0.5);

    this.escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    this.cameras.main.fadeIn(800, 10, 10, 46);
  }

  submitScore() {
    const name = this.nameInput || 'PLAYER';
    const lb = JSON.parse(localStorage.getItem('starfield_leaderboard') || '[]');
    lb.push({ name, score: this.finalScore, level: this.finalLevel, ship: this.shipKey, date: new Date().toISOString() });
    lb.sort((a, b) => b.score - a.score);
    localStorage.setItem('starfield_leaderboard', JSON.stringify(lb.slice(0, 20)));
    this.scene.start('Leaderboard', { score: this.finalScore });
  }

  update() {
    if (Phaser.Input.Keyboard.JustDown(this.escKey)) {
      this.scene.start('Menu');
    }
  }
}
