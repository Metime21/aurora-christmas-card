<div align="center">

# 极光星树 · Aurora Christmas Card

一张可以在手机上打开、传给朋友的 3D 粒子圣诞互动贺卡。

[![License](https://img.shields.io/badge/License-Non--Commercial_Only-c8a96a?style=flat-square)](./LICENSE)
[![Attribution](https://img.shields.io/badge/Attribution-Required-1c2942?style=flat-square)](./NOTICE)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL-0e182c?style=flat-square)](#)
[![TypeScript](https://img.shields.io/badge/TypeScript-Vite-0e182c?style=flat-square)](#)

</div>

---

### 画面预览

| 圣诞启程 · 极光开屏 | 银钻星树 · 星轨与水晶礼盒 | 墨蓝烫金纪念贺卡 |
| :---: | :---: | :---: |
| <img src="./docs/preview/01-opening.png" width="240" alt="圣诞启程开屏" /> | <img src="./docs/preview/02-starlight-tree.png" width="240" alt="3D 银钻圣诞树与水晶礼盒" /> | <img src="./docs/preview/03-keepsake-card.png" width="240" alt="深邃墨蓝烫金纪念贺卡" /> |

---

### 玩法与小彩蛋

- **圣诞启程**：轻触悬浮雪花开启极光夜空，等流星落到地球弧线上，再轻点这颗星光，粒子会伴随《圣诞快乐》旋律旋舞长成一棵银钻圣诞树。
- **拨动星树**：左右滑动可以像旋转八音盒一样拨动整棵树与星环；祝福星光滑到正前方时会闪亮并响起轻柔铃音，点一下即可拆阅。
- **轻点夜空召流星**：点树顶上方的极光夜空，会有一颗许愿流星划过；轻触圣诞树树身，星尘会随指尖荡开涟漪。
- **15 种隐藏情绪烟花**：写祝福时随心写下浪漫、想念、安稳、温暖、暴富、勇敢、治愈、开心等心意，朋友拆开礼盒时，夜空会自动绽放对应寓意的粒子烟花，背景极光也会随之变色。
- **回赠星光**：点开任意祝福后可以「回赠星光」，收到回响的那颗星周围会亮起 3 颗绕转闪烁的小金星。
- **公开星轨 / 仅 TA 可见**：可以公开点亮星环（最多同时环绕 36 颗星光，超过后随转动自动轮替），也可以折成「仅 TA 可见」的悄悄话，只凭专属链接或二维码解封。
- **专属纪念贺卡**：送出祝福或点右上角「贺卡」，都能生成一张深邃墨蓝烫金纪念卡片，长按即可保存或发给朋友。

---

### 本地运行与自托管

需要 Node.js 18+：

```bash
npm install
npm run dev      # 本地预览
npm run build    # 生成静态文件到 dist/
```

编译后的 `dist/` 是纯静态文件，可以直接放到你自己的云服务器（Nginx）、GitHub Pages、Vercel 或任意静态空间里打开使用。

默认情况下采用本地存储 + 链接携带礼盒参数，零后端即可跑起来。如果你想多人实时共享同一棵云端圣诞树，在编译前配置后端地址环境变量即可（接口格式见 `src/services/storage.ts`）：

```bash
VITE_API_BASE=https://your-api.example.com npm run build
```

---

### 目录结构

```text
├── index.html                        # 入口页面与「圣诞启程」首屏
├── public/audio/                     # 原创自合成圣诞前奏与主配乐（公有领域旋律）
├── docs/preview/                     # 展示截图
└── src/
    ├── main.ts                       # 交互编排与分享流程
    ├── scene/                        # 3D 粒子圣诞树、极光着色器、15 套粒子烟花引擎
    ├── components/ParticleGiftBox.ts # 零依赖纯 Canvas 2D 水晶礼盒组件
    ├── config/                       # 节日配色、15 套粒子点云与语义匹配规则
    ├── audio/soundEngine.ts          # 移动端音频解锁与交互音效
    └── services/                     # 纪念贺卡生成、内容过滤与存储适配
```

---

### 许可协议与使用边界

Copyright (c) 2026 [Metime21](https://github.com/Metime21)

本项目代码采用 **PolyForm Noncommercial 1.0.0**，视觉美术、粒子点云与音频采用 **CC BY-NC-SA 4.0**（全文见 [LICENSE](./LICENSE) 与 [NOTICE](./NOTICE)）：

- **可以**：个人学习研究；自行部署到你的云服务器或静态空间免费送给亲友；保留原作者署名（`Metime21`）与原仓库链接的非营利二次改造（公开分享须继续保持非商用协议）。
- **不可以**：售卖源码或模板、收费代做或代部署、用于商业引流/广告变现/付费解锁，或删除原作者版权声明。

**商业授权与品牌节日定制（Commercial Licensing & Brand Editions）**
如需商业使用授权，或为品牌定制节日限定视觉（专属色系、定制粒子意象与互动贺卡），请在本仓库提交标题带 `[Commercial]` 的 Issue 联系原作者。

**免责声明**：本项目按原样（AS-IS）提供，不附带任何担保。自行部署产生的服务器费用及站点内容合规责任由部署者自行承担。
