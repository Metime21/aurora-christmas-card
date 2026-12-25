/**
 * Copyright (c) 2026 Metime21 (https://github.com/Metime21)
 * Licensed under PolyForm-Noncommercial-1.0.0 (Non-Commercial Use Only).
 * Visual assets & choreography also under CC BY-NC-SA 4.0.
 * See LICENSE and NOTICE in the project root for full terms.
 */

/**
 * Haute-Couture Pure-Particle Silver Crystal Gift Box (ZERO plastic polygon fill!)
 * Sculpted exclusively from ~980 ultra-fine platinum-silver diamond-cut particles,
 * 8 optical corner diamond-fire glints, a hollow crystalline heart star, and a
 * whisper-fine champagne & rose-pearl filigree silk ribbon + airy 3D bow.
 */
interface GiftParticle {
  x: number;
  y: number;
  z: number;
  size: number;
  phase: number;
  role: 'facet' | 'edge' | 'ribbon' | 'bow' | 'mote';
  colorRgb: [number, number, number];
  burstVx: number;
  burstVy: number;
  burstVz: number;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export class ParticleGiftBox {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private particles: GiftParticle[] = [];
  private corners: Vec3[] = [];
  private animId = 0;
  private elapsed = 0;
  private lastTime = 0;
  private burstEnergy = 0;
  private isOpened = false;
  private readonly logicalSize = 124;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable');
    this.ctx = ctx;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = this.logicalSize * dpr;
    this.canvas.height = this.logicalSize * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const s = 0.86;
    const h = 0.78;
    this.corners = [
      { x: -s, y: -h, z: -s }, { x: s, y: -h, z: -s },
      { x: s, y: h, z: -s },   { x: -s, y: h, z: -s },
      { x: -s, y: -h, z: s },  { x: s, y: -h, z: s },
      { x: s, y: h, z: s },    { x: -s, y: h, z: s },
    ];

    this.generateCrystalParticles();
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  private generateCrystalParticles(): void {
    const s = 0.86;
    const h = 0.78;
    const lidSeamY = h - 0.22;

    const push = (
      x: number,
      y: number,
      z: number,
      role: GiftParticle['role'],
      size: number,
      rgb: [number, number, number]
    ) => {
      const len = Math.hypot(x, y, z) || 1;
      const spd = 0.55 + Math.random() * 1.0;
      this.particles.push({
        x,
        y,
        z,
        size,
        phase: Math.random() * Math.PI * 2,
        role,
        colorRgb: rgb,
        burstVx: (x / len) * spd,
        burstVy: (y / len) * spd + 0.25,
        burstVz: (z / len) * spd,
      });
    };

    // Crystalline fine-jewelry palette: Platinum Silver, Ice Diamond, Champagne-Gold & Pale Rose Filigree
    const iceDiamond: [number, number, number] = [212, 236, 255];
    const sterlingSilver: [number, number, number] = [235, 242, 255];
    const sapphireMist: [number, number, number] = [142, 182, 248];
    const champagneGold: [number, number, number] = [255, 222, 152];
    const rosePearl: [number, number, number] = [255, 198, 218];

    // 1. Razor-fine Frosted Crystal Facet Micro-Dust (320 tiny shimmering points giving pure crystal volume — ZERO plastic fill!)
    for (let i = 0; i < 320; i++) {
      const face = i % 6;
      const u = (Math.random() * 2 - 1) * s * 0.96;
      const v = (Math.random() * 2 - 1) * h * 0.96;
      const w = (Math.random() * 2 - 1) * s * 0.96;
      let x = u, y = v, z = w;
      if (face === 0) z = s;
      else if (face === 1) z = -s;
      else if (face === 2) x = s;
      else if (face === 3) x = -s;
      else if (face === 4) { y = h; x = u; z = w; }
      else { y = -h; x = u; z = w; }

      // Bias slightly denser near beveled edges like real cut crystal refraction!
      const col = Math.random() < 0.35 ? sapphireMist : sterlingSilver;
      push(x, y, z, 'facet', 0.45 + Math.random() * 0.45, col);
    }

    // 2. Diamond-Cut Beveled Crystal Edges + Delicate Lid Seam (280 crisp micro-diamond grains!)
    const edges: [[number, number, number], [number, number, number]][] = [
      [[-s, -h, -s], [s, -h, -s]], [[s, -h, -s], [s, -h, s]],
      [[s, -h, s], [-s, -h, s]], [[-s, -h, s], [-s, -h, -s]],
      [[-s, h, -s], [s, h, -s]], [[s, h, -s], [s, h, s]],
      [[s, h, s], [-s, h, s]], [[-s, h, s], [-s, h, -s]],
      [[-s, -h, -s], [-s, h, -s]], [[s, -h, -s], [s, h, -s]],
      [[s, -h, s], [s, h, s]], [[-s, -h, s], [-s, h, s]],
      // Precision crystal lid seam
      [[-s * 1.02, lidSeamY, -s * 1.02], [s * 1.02, lidSeamY, -s * 1.02]],
      [[s * 1.02, lidSeamY, -s * 1.02], [s * 1.02, lidSeamY, s * 1.02]],
      [[s * 1.02, lidSeamY, s * 1.02], [-s * 1.02, lidSeamY, s * 1.02]],
      [[-s * 1.02, lidSeamY, s * 1.02], [-s * 1.02, lidSeamY, -s * 1.02]],
    ];
    for (const [a, b] of edges) {
      const steps = 17;
      for (let k = 0; k <= steps; k++) {
        const t = k / steps;
        push(
          a[0] + (b[0] - a[0]) * t + (Math.random() - 0.5) * 0.014,
          a[1] + (b[1] - a[1]) * t + (Math.random() - 0.5) * 0.014,
          a[2] + (b[2] - a[2]) * t + (Math.random() - 0.5) * 0.014,
          'edge',
          0.65 + Math.random() * 0.48,
          Math.random() < 0.5 ? iceDiamond : sterlingSilver
        );
      }
    }

    // 3. Whisper-Fine Champagne-Gold & Rose-Pearl Filigree Particle Ribbon (200 fine luminous strands!)
    const ribbonW = 0.085;
    for (let i = 0; i < 200; i++) {
      const band = i % 2;
      const seg = Math.floor(Math.random() * 3);
      const offset = (Math.random() * 2 - 1) * ribbonW;
      let x = 0, y = 0, z = 0;
      if (band === 0) {
        x = offset;
        if (seg === 0) { z = s * 1.025; y = (Math.random() * 2 - 1) * h; }
        else if (seg === 1) { z = -s * 1.025; y = (Math.random() * 2 - 1) * h; }
        else { y = h * 1.025; z = (Math.random() * 2 - 1) * s; }
      } else {
        z = offset;
        if (seg === 0) { x = s * 1.025; y = (Math.random() * 2 - 1) * h; }
        else if (seg === 1) { x = -s * 1.025; y = (Math.random() * 2 - 1) * h; }
        else { y = h * 1.025; x = (Math.random() * 2 - 1) * s; }
      }
      const col = Math.random() < 0.28 ? rosePearl : champagneGold;
      push(x, y, z, 'ribbon', 0.72 + Math.random() * 0.52, col);
    }

    // 4. Airy Sculpted Filigree 3D Ribbon Bow (160 delicate champagne-pearl micro-particles — NEVER clumpy!)
    for (let i = 0; i < 160; i++) {
      const loop = i % 4;
      const t = (i / 160) * Math.PI * 2;
      const baseAngle = (loop * Math.PI) / 2 + Math.PI / 4;
      const r = 0.56 * Math.sin(t * 2) * (loop % 2 === 0 ? 1.0 : 0.85);
      const lift = Math.abs(Math.sin(t)) * 0.42;
      const lx = Math.cos(baseAngle) * Math.abs(r);
      const lz = Math.sin(baseAngle) * Math.abs(r);
      const ly = h + 0.04 + lift;
      const col = Math.random() < 0.35 ? rosePearl : champagneGold;
      push(
        lx + (Math.random() - 0.5) * 0.025,
        ly + (Math.random() - 0.5) * 0.025,
        lz + (Math.random() - 0.5) * 0.025,
        'bow',
        0.68 + Math.random() * 0.52,
        col
      );
    }

    // 5. Floating crystalline stardust motes orbiting gracefully around the crystal box
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2;
      const rad = 1.15 + Math.random() * 0.38;
      push(
        Math.cos(a) * rad,
        (Math.random() - 0.35) * 1.5,
        Math.sin(a) * rad,
        'mote',
        0.55 + Math.random() * 0.65,
        Math.random() < 0.5 ? iceDiamond : champagneGold
      );
    }
  }

  public triggerUnwrapBurst(): void {
    this.burstEnergy = 1.0;
    this.isOpened = true;
  }

  private loop = (now: number): void => {
    this.animId = requestAnimationFrame(this.loop);
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.elapsed += dt;

    if (this.burstEnergy > 0) {
      this.burstEnergy = Math.max(0, this.burstEnergy - dt * 1.65);
    }

    this.render();
  };

  private project(v: Vec3, cosY: number, sinY: number, cosX: number, sinX: number, cx: number, cy: number, scale: number, fov: number) {
    const x1 = v.x * cosY - v.z * sinY;
    const z1 = v.x * sinY + v.z * cosY;
    const y2 = v.y * cosX - z1 * sinX;
    const z2 = v.y * sinX + z1 * cosX;
    const persp = fov / Math.max(3.2, fov - z2);
    return { sx: cx + x1 * scale * persp, sy: cy - y2 * scale * persp, z: z2, persp };
  }

  private drawDiamondFlare(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, alpha: number, tint: string): void {
    if (alpha <= 0.02) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    // Razor-thin 4-point optical crystal glint
    const drawRay = (w: number, h: number) => {
      const g = ctx.createLinearGradient(-w, -h, w, h);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, tint);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-w, -h);
      ctx.lineTo(w, h);
      ctx.stroke();
    };
    drawRay(len, 0);
    drawRay(0, len * 1.15);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 1.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private render(): void {
    const ctx = this.ctx;
    const W = this.logicalSize;
    const H = this.logicalSize;
    ctx.clearRect(0, 0, W, H);

    const cx = W * 0.5;
    const cy = H * 0.56 + Math.sin(this.elapsed * 2.0) * 2.8;
    const rotY = this.elapsed * 0.54 + this.burstEnergy * 1.1;
    const rotX = 0.35 + Math.sin(this.elapsed * 0.85) * 0.05;
    const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
    const cosX = Math.cos(rotX), sinX = Math.sin(rotX);
    const scale = 25.5;
    const fov = 6.2;

    // 1. Whisper-soft crystal light core hovering inside the hollow silver-crystal box
    const pulse = 0.78 + 0.22 * Math.sin(this.elapsed * 2.8);
    const coreGlow = ctx.createRadialGradient(cx, cy + 2, 0.5, cx, cy + 2, 26);
    coreGlow.addColorStop(0, `rgba(255, 246, 224, ${(0.55 * pulse).toFixed(3)})`);
    coreGlow.addColorStop(0.35, `rgba(255, 210, 152, ${(0.22 * pulse).toFixed(3)})`);
    coreGlow.addColorStop(0.70, `rgba(168, 218, 255, ${(0.08 * pulse).toFixed(3)})`);
    coreGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = coreGlow;
    ctx.fillRect(0, 0, W, H);

    // 2. Render 980 Pure High-Jewelry Crystal & Filigree Particles (ZERO plastic solid fill!)
    const burst = Math.sin(this.burstEnergy * Math.PI) * 0.18;
    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      let px = p.x;
      let py = p.y;
      let pz = p.z;

      if (p.role === 'mote') {
        const lift = ((this.elapsed * 0.4 + p.phase) % 1.4) - 0.5;
        py += lift * 0.34;
      }
      if (burst > 0.001) {
        px += p.burstVx * burst;
        py += p.burstVy * burst;
        pz += p.burstVz * burst;
      }

      const pr = this.project({ x: px, y: py, z: pz }, cosY, sinY, cosX, sinX, cx, cy, scale, fov);
      const edgeDist = Math.hypot(pr.sx - cx, pr.sy - cy) / (W * 0.46);
      const edgeFade = Math.max(0, 1 - Math.max(0, edgeDist - 0.72) / 0.28);
      if (edgeFade <= 0.01) continue;

      const depthAlpha = Math.max(0.18, Math.min(1.0, (pr.z + 1.35) / 2.55));
      const twinkle = 0.62 + 0.38 * Math.sin(this.elapsed * 3.8 + p.phase);
      const roleBoost =
        p.role === 'ribbon' || p.role === 'bow' ? 0.76
        : p.role === 'edge' ? 0.68
        : p.role === 'facet' ? 0.30
        : 0.44;
      const alpha = depthAlpha * twinkle * roleBoost * edgeFade * (this.isOpened ? 0.90 : 1.0);
      const r = Math.min(1.85, p.size * pr.persp);

      const [cr, cg, cb] = p.colorRgb;
      // Soft diamond halo
      ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${(alpha * 0.30).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(pr.sx, pr.sy, r * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // Razor-crisp diamond grain pinpoint
      ctx.fillStyle = `rgba(255, 253, 248, ${Math.min(0.95, alpha * 0.88).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(pr.sx, pr.sy, Math.max(0.42, r * 0.56), 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Delicate optical diamond-fire star glints catching the front-most beveled crystal corners!
    for (let i = 0; i < this.corners.length; i++) {
      const pr = this.project(this.corners[i], cosY, sinY, cosX, sinX, cx, cy, scale, fov);
      if (pr.z > 0.35) {
        const glint = Math.pow(Math.max(0, Math.sin(this.elapsed * 2.4 + i * 1.7)), 4.0);
        if (glint > 0.15) {
          this.drawDiamondFlare(ctx, pr.sx, pr.sy, 5.5 + glint * 4.5, glint * 0.78, 'rgba(220, 242, 255, 0.95)');
        }
      }
    }
    // Delicate hollow inner diamond heart flare
    this.drawDiamondFlare(ctx, cx, cy + 2, 7.5 * pulse, 0.65 * pulse, 'rgba(255, 232, 178, 0.95)');

    ctx.globalCompositeOperation = 'source-over';
  }

  public dispose(): void {
    cancelAnimationFrame(this.animId);
  }
}
