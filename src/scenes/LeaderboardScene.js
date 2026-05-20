import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../data/constants.js';

export class LeaderboardScene extends Phaser.Scene {
  constructor() {
    super('Leaderboard');
  }

  init(data) {
    this.lastScore = data.score || 0;
  }

  create() {
    // Background
    const bg = this.add.graphics();
    for (let i = 0; i < 16; i++) {
      const t = i / 16;
      bg.fillStyle(Phaser.Display.Color.GetColor(
        Math.floor(5 + t * 12), Math.floor(3 + t * 6), Math.floor(18 + t * 28)
      ), 0.5);
      bg.fillRect(0, (GAME_HEIGHT / 16) * i, GAME_WIDTH, GAME_HEIGHT / 16 + 1);
    }

    // Stars
    for (let i = 0; i < 50; i++) {
      this.add.circle(
        Phaser.Math.Between(0, GAME_WIDTH), Phaser.Math.Between(0, GAME_HEIGHT),
        Phaser.Math.FloatBetween(0.5, 1.5), 0x555588, Phaser.Math.FloatBetween(0.2, 0.5)
      );
    }

    this.add.text(GAME_WIDTH / 2, 120, '🏆  排 行 榜  🏆', {
      fontSize: '64px', fontFamily: 'Arial', color: '#ffcc00', fontStyle: 'bold',
      stroke: '#000', strokeThickness: 4,
    }).setOrigin(0.5);

    const lb = JSON.parse(localStorage.getItem('starfield_leaderboard') || '[]');

    if (lb.length === 0) {
      this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2, '暂无记录', {
        fontSize: '36px', color: '#666688',
      }).setOrigin(0.5);
    } else {
      // Table
      const headerY = 280;
      const headerStyle = { fontSize: '22px', fontFamily: 'Arial, monospace', color: '#8888cc' };
      this.add.text(100, headerY, '排名', headerStyle);
      this.add.text(260, headerY, '名字', headerStyle);
      this.add.text(GAME_WIDTH - 420, headerY, '分数', headerStyle);
      this.add.text(GAME_WIDTH - 170, headerY, '关卡', headerStyle);

      const sep = this.add.graphics();
      sep.lineStyle(1, 0x334488, 0.6);
      sep.lineBetween(80, headerY + 30, GAME_WIDTH - 80, headerY + 30);

      const top10 = lb.slice(0, 10);
      top10.forEach((entry, i) => {
        const y = headerY + 65 + i * 48;
        const colors = ['#ffcc00', '#cccccc', '#cc8844'];
        const rankColor = i < 3 ? colors[i] : '#ffffff';

        this.add.text(100, y, `${i + 1}.`, {
          fontSize: '28px', fontFamily: 'Arial, monospace', color: rankColor, fontStyle: 'bold',
        });
        this.add.text(260, y, entry.name, {
          fontSize: '28px', fontFamily: 'Arial, monospace', color: '#ffffff',
        });
        this.add.text(GAME_WIDTH - 420, y, entry.score.toLocaleString(), {
          fontSize: '28px', fontFamily: 'Arial, monospace', color: '#ffcc00',
        });
        this.add.text(GAME_WIDTH - 170, y, `Lv.${entry.level}`, {
          fontSize: '28px', fontFamily: 'Arial, monospace', color: '#4488ff',
        });

        // Highlight top entry
        if (i === 0) {
          const hl = this.add.rectangle(GAME_WIDTH / 2, y + 14, GAME_WIDTH - 140, 44, 0xffcc00, 0.05);
          hl.setDepth(-1);
        }
      });
    }

    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 200, '空格键  再来一局', {
      fontSize: '36px', color: '#ffffff',
    }).setOrigin(0.5);
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT - 140, 'ESC  返回主菜单', {
      fontSize: '26px', color: '#666688',
    }).setOrigin(0.5);

    this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    this.escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
  }

  update() {
    if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
      this.scene.start('Select');
    }
    if (Phaser.Input.Keyboard.JustDown(this.escKey)) {
      this.scene.start('Menu');
    }
  }
}
