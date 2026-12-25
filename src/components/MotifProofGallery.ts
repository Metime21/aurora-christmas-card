import { MOTIF_CATALOG, sampleMotifPoints, type MotifConfig, type MotifSamplePoint } from '../config/motifs';

interface TileParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  tz: number;
  isAccent: boolean;
  size: number;
  phase: number;
  meta: number;
}

interface MotifTileState {
  motif: MotifConfig;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  particles: TileParticle[];
  burstTime: number;
}

/**
 * Museum-Grade Interactive 15-Motif Visual Proof Gallery (`/?proof=motifs`)
 * Displays all 15 haute-couture keyword firework particle sculptures live at 60fps
 * on deep midnight velvet cardstock, with click-to-replay firework bloom on every tile!
 */
export function mountMotifProofGallery(): void {
  const app = document.getElementById('app');
  if (!app) return;

  // Allow natural vertical scrolling for the 15-card gallery
  document.documentElement.style.overflow = 'auto';
  document.body.style.overflow = 'auto';
  document.body.style.height = 'auto';
  app.style.overflow = 'visible';
  app.style.height = 'auto';
  app.style.minHeight = '100vh';

  app.innerHTML = `
    <div class="proof-gallery-root">
      <header class="proof-header">
        <div class="proof-eyebrow">NUIT D'AURORE · MMXXVI</div>
        <h1 class="proof-title">15 套粒子烟花图案 · 实时动态样张</h1>
        <p class="proof-sub">每一套均按真实高频圣诞祝福关键词自动触发；点击任意卡片可实时重放「烟花绽放 → 粒子塑形」过程</p>
        <div class="proof-nav-row">
          <a class="proof-back-btn" href="./?preview=rich">← 返回极光星树主场景</a>
        </div>
      </header>
      <main id="proof-grid" class="proof-grid"></main>
    </div>
  `;

  const style = document.createElement('style');
  style.textContent = `
    .proof-gallery-root {
      min-height: 100vh;
      background: radial-gradient(ellipse 100% 45% at 50% 0%, #0b1630 0%, #040916 55%, #02050d 100%);
      color: #f3f5fa;
      padding: 28px 16px 56px;
      font-family: 'Noto Serif SC', 'PingFang SC', serif;
      user-select: text;
      -webkit-user-select: text;
    }
    .proof-header {
      max-width: 1120px;
      margin: 0 auto 24px;
      text-align: center;
    }
    .proof-eyebrow {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-size: 11px;
      letter-spacing: 0.34em;
      color: rgba(235, 206, 146, 0.78);
      margin-bottom: 8px;
    }
    .proof-title {
      font-size: clamp(20px, 4.4vw, 30px);
      font-weight: 400;
      letter-spacing: 0.08em;
      color: #fdf6e4;
      margin-bottom: 8px;
    }
    .proof-sub {
      font-size: 13px;
      color: rgba(206, 218, 238, 0.72);
      line-height: 1.65;
      max-width: 620px;
      margin: 0 auto 16px;
    }
    .proof-nav-row {
      display: flex;
      justify-content: center;
    }
    .proof-back-btn {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 18px;
      border-radius: 999px;
      border: 1px solid rgba(235, 206, 146, 0.38);
      background: rgba(14, 24, 46, 0.65);
      color: #f4dca0;
      font-size: 12px;
      letter-spacing: 0.08em;
      text-decoration: none;
      transition: background 0.2s ease;
    }
    .proof-back-btn:hover {
      background: rgba(244, 211, 140, 0.16);
    }
    .proof-grid {
      max-width: 1120px;
      margin: 0 auto;
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;
    }
    @media (max-width: 820px) {
      .proof-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
      }
    }
    @media (max-width: 480px) {
      .proof-grid {
        grid-template-columns: repeat(1, minmax(0, 1fr));
        gap: 14px;
      }
    }
    .proof-card {
      position: relative;
      border-radius: 18px;
      background: linear-gradient(165deg, rgba(10, 18, 36, 0.94), rgba(5, 10, 22, 0.98));
      border: 1px solid rgba(232, 205, 148, 0.20);
      box-shadow: 0 14px 36px rgba(0, 0, 0, 0.48), inset 0 1px 0 rgba(255, 248, 232, 0.06);
      overflow: hidden;
      cursor: pointer;
      transition: transform 0.22s ease, border-color 0.22s ease;
    }
    .proof-card:hover {
      transform: translateY(-2px);
      border-color: rgba(235, 206, 146, 0.45);
    }
    .proof-canvas-wrap {
      position: relative;
      width: 100%;
      aspect-ratio: 4 / 3;
      background: radial-gradient(circle at 50% 48%, rgba(16, 28, 56, 0.55) 0%, rgba(4, 8, 18, 0.96) 72%);
    }
    .proof-canvas {
      width: 100%;
      height: 100%;
      display: block;
    }
    .proof-idx {
      position: absolute;
      top: 10px;
      left: 12px;
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-size: 12px;
      letter-spacing: 0.16em;
      color: rgba(235, 206, 146, 0.72);
    }
    .proof-replay-hint {
      position: absolute;
      top: 10px;
      right: 12px;
      font-size: 10px;
      color: rgba(210, 224, 246, 0.45);
      letter-spacing: 0.06em;
    }
    .proof-meta {
      padding: 12px 14px 14px;
      border-top: 1px solid rgba(255, 255, 255, 0.06);
    }
    .proof-name-row {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 4px;
    }
    .proof-name {
      font-size: 15px;
      font-weight: 500;
      color: #fdf6e6;
      letter-spacing: 0.04em;
    }
    .proof-en {
      font-family: 'Cormorant Garamond', Georgia, serif;
      font-style: italic;
      font-size: 13px;
      color: rgba(235, 206, 146, 0.76);
    }
    .proof-symbolism {
      font-size: 11.5px;
      color: rgba(242, 217, 162, 0.84);
      margin-bottom: 4px;
      line-height: 1.45;
    }
    .proof-keywords {
      font-size: 11px;
      color: rgba(188, 206, 232, 0.66);
      line-height: 1.5;
    }
  `;
  document.head.appendChild(style);

  const grid = document.getElementById('proof-grid')!;
  const tiles: MotifTileState[] = [];

  const createParticles = (samples: MotifSamplePoint[], cx: number, cy: number): TileParticle[] =>
    samples.map((s) => ({
      x: cx + s.x * 80,
      y: cy - s.y * 80,
      vx: 0,
      vy: 0,
      tx: s.x,
      ty: s.y,
      tz: s.z,
      isAccent: s.isAccent,
      size: s.size,
      phase: Math.random() * Math.PI * 2,
      meta: s.meta ?? 0,
    }));

  const triggerBurst = (tile: MotifTileState) => {
    const W = tile.canvas.clientWidth || 320;
    const H = tile.canvas.clientHeight || 240;
    tile.burstTime = 0;
    for (const pt of tile.particles) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 190;
      pt.x = W * 0.5;
      pt.y = H * 0.5;
      pt.vx = Math.cos(a) * spd;
      pt.vy = Math.sin(a) * spd;
    }
  };

  MOTIF_CATALOG.forEach((motif, idx) => {
    const card = document.createElement('article');
    card.className = 'proof-card';
    card.innerHTML = `
      <div class="proof-canvas-wrap">
        <canvas class="proof-canvas"></canvas>
        <span class="proof-idx">N° ${String(idx + 1).padStart(2, '0')}</span>
        <span class="proof-replay-hint">点击重放烟花</span>
      </div>
      <div class="proof-meta">
        <div class="proof-name-row">
          <span class="proof-name">${motif.name}</span>
          <span class="proof-en">${motif.enName}</span>
        </div>
        <div class="proof-symbolism">寓意：${motif.symbolism}</div>
        <div class="proof-keywords">常见触发词：${motif.keywords.slice(0, 8).join(' · ')}</div>
      </div>
    `;
    grid.appendChild(card);

    const canvas = card.querySelector('canvas') as HTMLCanvasElement;
    const ctx = canvas.getContext('2d')!;
    const samples = sampleMotifPoints(motif.id, 1180);
    const tile: MotifTileState = {
      motif,
      canvas,
      ctx,
      particles: createParticles(samples, 160, 120),
      burstTime: 10.0, // start settled & razor-sharp immediately on load!
    };
    tiles.push(tile);

    card.addEventListener('click', () => triggerBurst(tile));
  });

  const resizeAll = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (const tile of tiles) {
      const w = tile.canvas.clientWidth || 320;
      const h = tile.canvas.clientHeight || 240;
      tile.canvas.width = w * dpr;
      tile.canvas.height = h * dpr;
      tile.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  };
  resizeAll();
  window.addEventListener('resize', resizeAll);

  let last = performance.now();
  let globalT = 0;

  const tick = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    globalT += dt;

    for (const tile of tiles) {
      tile.burstTime += dt;
      const t = tile.burstTime;
      const ctx = tile.ctx;
      const W = tile.canvas.clientWidth || 320;
      const H = tile.canvas.clientHeight || 240;
      const cx = W * 0.5;
      const cy = H * 0.5;

      ctx.clearRect(0, 0, W, H);

      const [pr, pg, pb] = tile.motif.primaryRgb;
      const [ar, ag, ab] = tile.motif.accentRgb;
      const motifId = tile.motif.id;
      const baseScale = Math.min(W * 0.31, H * 0.42);

      // Soft nocturnal glow aura behind sculpture
      const bg = ctx.createRadialGradient(cx, cy, 4, cx, cy, baseScale * 1.15);
      bg.addColorStop(0, `rgba(${pr}, ${pg}, ${pb}, 0.14)`);
      bg.addColorStop(0.6, `rgba(${ar}, ${ag}, ${ab}, 0.04)`);
      bg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      const rotY = motifId === 'snowflake' || motifId === 'compass'
        ? Math.sin(globalT * 0.5) * 0.22
        : Math.sin(globalT * 0.55) * 0.14;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const spinZ = motifId === 'snowflake' || motifId === 'compass' ? globalT * 0.14 : 0;
      const cosZ = Math.cos(spinZ);
      const sinZ = Math.sin(spinZ);
      const wingFlap = motifId === 'wings' || motifId === 'bird' ? Math.sin(globalT * 3.0) * 0.20 : 0;

      const pull = t < 0.20 ? 0 : Math.min(1, (t - 0.20) / 0.45);
      const k = 1 - Math.exp(-(7.0 + pull * 8.0) * dt);

      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < tile.particles.length; i++) {
        const pt = tile.particles[i];
        let lx = pt.tx;
        let ly = pt.ty;
        let lz = pt.tz;

        if (wingFlap !== 0) {
          lz += Math.abs(lx) * wingFlap * 0.55;
          lx *= 1 - Math.abs(wingFlap) * 0.10;
        }

        let mAlpha = 1.0;
        let mSize = 1.0;
        if (motifId === 'meteor_shower') {
          if (pt.meta >= 0) {
            const laneIdx = Math.floor(pt.meta / 1000);
            const u = (pt.meta % 1000) / 1000;
            const period = 2.1 + (laneIdx % 4) * 0.42;
            const phase = ((globalT / period) + laneIdx * 0.37) % 1.0;
            const sweep = Math.min(1.0, phase / 0.54);
            const easeSweep = 1.0 - Math.pow(1.0 - sweep, 2.2);
            const ang = -2.30 - (laneIdx % 5) * 0.095;
            const travel = (easeSweep - 0.45) * 0.52;
            lx += Math.cos(ang) * travel;
            ly += Math.sin(ang) * travel;
            const headPass = Math.max(0, Math.min(1, (phase * 1.9 - (1.0 - u) * 0.35) * 2.2));
            const tailFade = phase < 0.62 ? 1.0 : Math.max(0, 1.0 - (phase - 0.62) / 0.32);
            mAlpha = headPass * tailFade * (0.28 + 0.72 * Math.pow(u, 0.85));
            mSize = u > 0.90 ? 1.25 : 0.90;
          } else {
            mAlpha = 0.55 + 0.45 * Math.sin(globalT * 2.4 + pt.phase);
          }
        }

        if (motifId === 'bells') {
          const sway = Math.sin(globalT * 2.4) * 0.07;
          const cs = Math.cos(sway), ss = Math.sin(sway);
          const bx = lx * cs - (ly - 0.4) * ss;
          const by = lx * ss + (ly - 0.4) * cs + 0.4;
          lx = bx;
          ly = by;
        }

        const x0 = lx * cosZ - ly * sinZ;
        const y0 = lx * sinZ + ly * cosZ;
        const x1 = x0 * cosY - lz * sinY;
        const z1 = x0 * sinY + lz * cosY;
        const persp = 3.8 / (3.8 - z1 * 0.55);
        const targetX = cx + x1 * baseScale * persp;
        const targetY = cy - y0 * baseScale * persp;

        if (t >= 3.0) {
          pt.x = targetX;
          pt.y = targetY;
        } else if (pull === 0) {
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.vx *= Math.pow(0.18, dt);
          pt.vy *= Math.pow(0.18, dt);
        } else {
          pt.x += (targetX - pt.x) * k + pt.vx * dt * (1 - pull);
          pt.y += (targetY - pt.y) * k + pt.vy * dt * (1 - pull);
          pt.vx *= Math.pow(0.08, dt);
          pt.vy *= Math.pow(0.08, dt);
        }

        const twinkle = 0.72 + 0.28 * Math.sin(globalT * 3.6 + pt.phase);
        const alpha = twinkle * mAlpha;
        if (alpha < 0.03) continue;

        const r = pt.size * mSize * 0.92;
        const cr = pt.isAccent ? ar : pr;
        const cg = pt.isAccent ? ag : pg;
        const cb = pt.isAccent ? ab : pb;

        ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${(alpha * 0.30).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r * 1.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(255, 253, 248, ${Math.min(0.98, alpha * 0.94).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, Math.max(0.45, r * 0.62), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    }

    requestAnimationFrame(tick);
  };

  requestAnimationFrame(tick);
}
