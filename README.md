# 星域征途 · Starfield Odyssey

2D 纵版飞行射击游戏，基于 Phaser.js 构建，运行在浏览器中。

![screenshot](https://img.shields.io/badge/platform-Chrome%20%7C%20Mac%20%7C%20Windows-blue)
![tech](https://img.shields.io/badge/tech-Phaser.js%203%20%7C%20WebGL%20%7C%20Web%20Audio-orange)

## 快速开始

```bash
npm install
npm run dev
```

浏览器打开 `http://localhost:3000`，选择战机，按空格开始。

## 操控

| 按键 | 功能 |
|------|------|
| `← → ↑ ↓` | 移动 |
| `Space` | 射击 |
| `Shift` | 特殊技能 |
| `B` | 全屏炸弹 |
| `P` | 暂停 |
| `ESC` | 返回 |

## 三台战机

| 战机 | 类型 | 技能 | 特色 |
|------|------|------|------|
| **星芒 Starflare** | 平衡型 | 能量脉冲 · 360° 清弹 | 扇形弹，新手友好 |
| **赤焰 · 破坏神** | 全能型 | 超载激光 · 穿透清屏 | 全属性拉满，自带 8 个被动 |
| **幻影 Void Phantom** | 速度型 | 相位闪现 · 无敌突进 | 追踪弹，极速闪避 |

赤焰专属被动：敌缓光环 · 穿透弹 · 弹幕反制 · 不死之身 · 护盾再生 · 自愈 · 磁铁吸星 · 满级起步

## 游戏系统

- **波次制关卡** — 5 关递增难度，敌机并行生成，弹幕密度逐关翻倍
- **6 种敌机** — 基础 / 快速 / 坦克 / 狙击 / 环绕 / 冲刺，各有专属弹幕与死亡动画
- **精英敌机** — 金色巨型，扇形+追踪混合弹幕，击杀必掉道具
- **4 种编队** — V 字俯冲 / 一字横排 / 圆圈包围 / 双纵列夹击
- **太空陨石** — 可击碎障碍物，撞到扣血
- **Boss 战** — 每 2 关关底，三阶段递增，4 种配色变体
- **5 种道具** — 武器升级 / 护盾 / 炸弹 / 加速 / 分数倍率
- **连击系统** — 快速击杀累积 COMBO，5/10/20 阈值触发全屏播报（DOUBLE KILL → MONSTER KILL）
- **擦弹** — 贴近敌弹加分
- **5 套背景主题** — 深蓝星云 → 紫色暗域 → 红色熔岩 → 绿色离子 → 金色银河
- **动态背景** — 流星、远景星球剪影、星云团漂移
- **排行榜** — localStorage 持久化，支持名字录入

## 技术架构

```
src/
├── main.js              # Phaser 入口，WebGL 渲染
├── data/constants.js     # 战机/敌机/波次/主题配置
├── scenes/
│   ├── BootScene.js      # 程序化纹理生成
│   ├── MenuScene.js      # 主菜单 + 操控说明
│   ├── SelectScene.js    # 战机选择（属性条对比）
│   ├── GameScene.js      # 核心玩法（1600+ 行）
│   ├── BossScene.js      # Boss 战（三阶段 + 变体）
│   ├── GameOverScene.js  # 结算 + 名字录入
│   └── LeaderboardScene.js # 排行榜
└── utils/
    └── SoundManager.js   # Web Audio 程序化音效
```

- **引擎**: Phaser 3.x (WebGL)
- **构建**: Vite
- **分辨率**: 1080×1920 竖屏，FIT 自适应缩放
- **音效**: Web Audio API 实时合成，零外部音频文件
- **纹理**: 全部程序化生成，零外部图片资源
- **存储**: localStorage（排行榜 Top 20）

## 构建部署

```bash
npm run build    # 输出到 dist/
npm run preview  # 预览构建产物
```

## License

MIT
