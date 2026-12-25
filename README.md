<div align="center">

# 极光星树 · Aurora Christmas Card

一张可以在手机上打开、传给朋友的 3D 粒子圣诞互动贺卡。<br/>
以**高定珠宝光影与极光夜空**为视觉基调——碎钻银松、三色珠宝星轨、纯粒子水晶礼盒与墨蓝烫金贺卡，让每一句节日祝福都像拆开一份珍藏礼物。

*A mobile-first interactive 3D particle Christmas greeting card crafted to be passed among friends.*<br/>
*Styled with **haute-joaillerie light & polar aurora aesthetics** — a crushed-diamond silver fir, three-tone jewel starlight orbits, a pure-particle crystal gift box, and a midnight ink-blue foil keepsake card.*

[![License](https://img.shields.io/badge/License-Non--Commercial_(Free)-c8a96a?style=flat-square)](./LICENSE)
[![Attribution](https://img.shields.io/badge/Attribution-Required-1c2942?style=flat-square)](./NOTICE)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL-0e182c?style=flat-square)](#)
[![TypeScript](https://img.shields.io/badge/TypeScript-Vite-0e182c?style=flat-square)](#)

</div>

---

### 画面预览 · Preview

| 祝福烟花 · Firework & Blessing Card | 银钻星树 · 36-Star Orbit & Crystal Gift | 墨蓝烫金贺卡 · Numbered Keepsake Card |
| :---: | :---: | :---: |
| <img src="./docs/preview/01-starlight-tiara.png" width="240" alt="拆开水晶礼盒触发璀璨加冕星冠粒子烟花与祝福气泡 / Unwrapped Crystal Gift & Starlight Tiara Firework" /> | <img src="./docs/preview/02-starlight-tree.png" width="240" alt="36 颗三色珠宝星光全点亮的 3D 银钻圣诞树与水晶礼盒 / 36-Star Silver Diamond Tree & Crystal Gift Box" /> | <img src="./docs/preview/03-keepsake-card.png" width="240" alt="深邃墨蓝烫金专属编号纪念贺卡 / Midnight Ink-Blue Numbered Keepsake Card" /> |

---

### 玩法与小彩蛋

- **圣诞启程**：轻触悬浮雪花开启极光夜空，等流星落到地球弧线上，再轻点这颗星光，粒子会伴随《圣诞快乐》旋律旋舞长成一棵银钻圣诞树。
- **拨动星树**：左右滑动可以像旋转八音盒一样拨动整棵树与星环；祝福星光滑到正前方时会闪亮并响起轻柔铃音，点一下即可拆阅。
- **轻点夜空召流星**：点树顶上方的极光夜空，会有一颗许愿流星划过；轻触圣诞树树身，星尘会随指尖荡开涟漪。
- **祝福密语触发不同情绪烟花**：写祝福时随心写下浪漫、想念、安稳、温暖、暴富、勇敢、治愈、开心等心意，朋友拆开礼盒时，夜空会自动绽放对应寓意的粒子烟花，背景极光也会随之变色。
- **回赠星光**：点开任意祝福后可以「回赠星光」，收到回响的那颗星周围会亮起 3 颗绕转闪烁的小金星。
- **公开星轨 / 仅 TA 可见**：可以公开点亮星环（最多同时环绕 36 颗星光，超过后随转动自动轮替），也可以折成「仅 TA 可见」的悄悄话，只凭专属链接或二维码解封。
- **专属纪念贺卡**：送出祝福或点右上角「贺卡」，都能实时生成一张深邃墨蓝烫金纪念卡片——**每张贺卡都定格当下独属的圣诞树星轨画面，带有专属递进编号（`N° 01`、`N° 02`…）与对应的祝福微缩印记**，长按即可保存或发给朋友。

### How to Play & Easter Eggs

- **Opening Curtain**: Tap the floating snowflake to awaken the polar aurora sky. Once the shooting star lands on the Earth horizon arc, tap it to watch silver diamond particles swirl into a Christmas tree in sync with the orchestral melody.
- **Spin Like a Music Box**: Drag horizontally to spin the 3D tree and starlight halo; each wish star chimes softly and glows brighter as it glides across the front.
- **Tap the Night Sky**: Tap the aurora sky above the crown star to summon a wishing shooting star, or stroke the tree branches to send stardust ripples with soft chimes.
- **Secret Wish-Triggered Fireworks**: Words of love, longing, peace, warmth, luck, courage, comfort, or joy automatically trigger matching 3D particle firework sculptures and shift the aurora palette when your friend unwraps the gift.
- **Echo a Star**: Tap *Echo* on any blessing to send warmth back — echoed stars gain 3 tiny golden companion sparkles orbiting gently around them.
- **Public Orbit or Private Whisper**: Light a public star on the shared halo (up to 36 visible stars at once, rotating smoothly behind the tree when more arrive), or seal a private whisper unlocked only via the recipient's personal link or QR code.
- **Numbered Keepsake Card**: Save a 900×1440 midnight ink-blue champagne-foil holiday card anytime — **each card captures its own unique live moment of the starlight tree with an exclusive sequential edition number (`N° 01`, `N° 02`…) and engraved motif hallmark**.

---

### 本地运行与自托管 · Quick Start & Self-Hosting

需要 Node.js 18+ / Requires Node.js 18+:

```bash
npm install
npm run dev      # 本地预览 / Local dev server
npm run build    # 构建纯静态产物 / Production static build -> dist/
```

编译后的 `dist/` 为纯静态文件，可直接部署到个人云服务器（Nginx）、GitHub Pages、Vercel 或任意静态托管空间。支持两种运行模式：

1. **纯静态模式（默认，零后端开箱即用）**：
   直接托管 `dist/` 即可使用。支持 1 对 1 写祝福并生成专属链接发给亲友，对方在手机上可直接拆开水晶礼盒、触发粒子烟花并保存纪念贺卡（祝福数据通过浏览器本地存储与紧凑 URL 编码传递，各设备之间不汇总共享同一棵树）。
2. **共享星树模式（接入自有数据库，解锁全员共享 36 星光轮替与累计编号）**：
   本仓库不绑定任何特定云厂商或私有数据库。如需让所有朋友点亮同一棵共享星树并同步全网递进编号，可按 **[通用数据库与后端接口规范（docs/BACKEND_API.md）](./docs/BACKEND_API.md)** 用任意后端与数据库（SQLite / PostgreSQL / MySQL 等）实现 2 张表与 3 个接口，构建时传入 `VITE_API_BASE` 即可：

The built `dist/` folder is pure static HTML/JS/CSS and supports two deployment modes:

1. **Pure Static Mode (default, zero backend)**:
   Host `dist/` on any static server or personal host. Supports 1-to-1 gifting out of the box (recipients unwrap the crystal box, trigger particle fireworks, and save their keepsake card via compact URL payloads, without cross-device shared tree counts).
2. **Shared Tree Mode (bring your own database for the shared 36-star orbit & global numbering)**:
   This repo stays 100% vendor-neutral. To sync a shared multi-user tree across devices, implement the 2-table schema and 3 REST endpoints in **[docs/BACKEND_API.md](./docs/BACKEND_API.md)** on any database (SQLite / PostgreSQL / MySQL / etc.) and build with `VITE_API_BASE`:

```bash
VITE_API_BASE=https://your-api.example.com npm run build
```

如需在特定日期后自动封存为只读纪念态，可在构建时额外传入可选环境变量 `VITE_DEADLINE_ISO`（默认永久开放，不锁死）：

```bash
VITE_DEADLINE_ISO=2026-12-26T12:00:00.000Z npm run build
```

---

### 目录结构 · Project Structure

```text
├── index.html                        # Entry HTML & opening curtain
├── public/audio/                     # Procedurally synthesized prelude & holiday BGM (Public Domain melody)
├── docs/
│   ├── BACKEND_API.md                # Vendor-neutral SQL schema & REST API spec (optional shared tree)
│   └── preview/                      # Gallery preview screenshots
└── src/
    ├── main.ts                       # Interactive choreography & share flow
    ├── scene/                        # 3D particle tree, aurora shaders & firework engine
    ├── components/ParticleGiftBox.ts # Zero-dependency pure Canvas 2D crystal gift box
    ├── config/                       # Palette, particle point clouds & semantic triggers
    ├── audio/soundEngine.ts          # Mobile audio unlock & harmonic chimes
    └── services/                     # Keepsake card renderer, moderation & storage adapter
```

---

### 许可协议与使用边界 · License & Usage Terms

Copyright (c) 2026 [Metime21](https://github.com/Metime21)

#### 中文说明
本项目代码采用 **PolyForm Noncommercial 1.0.0**，视觉美术、粒子点云与音频采用 **CC BY-NC-SA 4.0**（完整正文见 [LICENSE](./LICENSE) 与 [NOTICE](./NOTICE)）：

- **允许**：个人学习研究；自行部署到个人云服务器或静态空间免费发给亲友（**贺卡页面保持干净，无需挂作者水印**）；非营利二次创作与风格改造（欢迎改成新年、七夕、生日等主题——**页面同样免水印，只需保留源码中的许可文件，并在公开发布的仓库 README 或发帖说明中注明原作者 `Metime21` 与本仓库链接**，公开二创须沿用相同非商用协议）。
- **未经授权禁止商用**：未经作者书面授权，禁止搬运售卖源码或模板、收费代做或代部署、用于商业引流 / 广告变现 / 付费解锁，或删除原作者版权声明。
- **商业授权与品牌节日定制**：如需商业使用授权，或为品牌定制节日限定视觉（专属色系、定制粒子意象与互动贺卡），请在本仓库提交标题带 `[Commercial]` 的 Issue 联系原作者。
- **免责声明**：本项目按原样（AS-IS）提供，不附带任何担保。自行部署产生的服务器费用及站点内容合规责任由部署者自行承担。

#### English Terms
Source code is licensed under **PolyForm Noncommercial 1.0.0**; original visual art, particle point clouds, and synthesized audio are additionally licensed under **CC BY-NC-SA 4.0** (see [LICENSE](./LICENSE) and [NOTICE](./NOTICE)):

- **Permitted**: Personal study, self-hosting freely for family and friends (**no visible author watermark required on the greeting card UI**), and non-commercial remixes or seasonal adaptations (**no on-screen watermark required — simply retain the source license files and credit `Metime21` with a link to this repository in your public README or post**, keeping public derivatives under the same non-commercial terms).
- **Prohibited Without Commercial License**: Without prior written permission from the author, reselling source code or templates, paid deployment services, commercial marketing / lead generation, ad monetization, paywalls, or removing original copyright notices are prohibited.
- **Commercial Licensing & Bespoke Brand Editions**: For commercial licensing or custom holiday brand editions (bespoke color palettes, custom particle motifs, and interactive cards), please open a GitHub Issue prefixed with `[Commercial]` on this repository.
- **Disclaimer**: Provided "AS IS" without warranty of any kind. Self-hosters are solely responsible for their own hosting costs and site content compliance.
