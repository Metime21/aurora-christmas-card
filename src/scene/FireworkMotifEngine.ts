/**
 * Copyright (c) 2026 Metime21 (https://github.com/Metime21)
 * Licensed under PolyForm-Noncommercial-1.0.0 (Non-Commercial Use Only).
 * Visual assets & choreography also under CC BY-NC-SA 4.0.
 * See LICENSE and NOTICE in the project root for full terms.
 */

import { getMotifById, sampleMotifPoints, type MotifConfig, type MotifId } from '../config/motifs';

interface SparkParticle {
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
  rx: number;
  ry: number;
  // Snapshot at start of return flight
  retStartX: number;
  retStartY: number;
}

type EngineState = 'idle' | 'rising' | 'burst_to_sculpt' | 'returning' | 'celebration';

interface CelebrationShell {
  delay: number;
  burstX: number;
  burstY: number;
  rgb: [number, number, number];
  burstFired: boolean;
  sparks: { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; size: number; phase: number }[];
}

/**
 * 5-Step Haute-Couture Firework-to-Sculpture Particle Engine:
 * 1) Launches a luminous comet from the exact tapped Gift Box or 3D Orbital Star coordinate
 * 2) Bursts into a Parisian champagne-sparkler bloom in the upper sky (BEFORE card appears!)
 * 3) Magnetically weaves ~1,200 crushed-diamond particles into 1 of 15 high-art Christmas sculptures
 * 4) Lives & breathes above the frosted glass bubble (ripples playfully under your fingertip)
 * 5) On close, sweeps gracefully back in a cohesive stream of stardust to the Gift Box or 3D Star!
 */
export class FireworkMotifEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private animId = 0;
  private lastTime = 0;
  private state: EngineState = 'idle';
  private stageTime = 0;
  private globalTime = 0;

  private activeMotif: MotifConfig | null = null;
  private particles: SparkParticle[] = [];

  // Rocket ascent coordinates
  private originX = 0;
  private originY = 0;
  private apexX = 0;
  private apexY = 0;
  private rocketTrail: { x: number; y: number }[] = [];

  // Return-to-orbit / return-to-gift target
  private returnTargetFn: (() => { x: number; y: number }) | null = null;
  private returnOnArrive?: () => void;

  // Grand Full-Tree Celebration Fireworks (triggered when >= 20 wishes fill the starlight halo!)
  private celebShells: CelebrationShell[] = [];

  // Fingertip ripple interaction
  private pointerX = -9999;
  private pointerY = -9999;
  private pointerActive = false;

  private onBloomCallback?: () => void;

  constructor(canvas: HTMLCanvasElement, onBloom?: () => void) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Firework canvas 2D unavailable');
    this.ctx = ctx;
    this.onBloomCallback = onBloom;

    this.resize();
    window.addEventListener('resize', this.resize);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.onPointerUp);
  }

  private resize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = window.innerWidth * dpr;
    this.canvas.height = window.innerHeight * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private onPointerDown = (e: PointerEvent): void => {
    this.pointerActive = true;
    this.pointerX = e.clientX;
    this.pointerY = e.clientY;
  };

  private onPointerMove = (e: PointerEvent): void => {
    this.pointerX = e.clientX;
    this.pointerY = e.clientY;
  };

  private onPointerUp = (): void => {
    this.pointerActive = false;
  };

  public triggerMotif(motifId: MotifId, startClientX?: number, startClientY?: number): void {
    const motif = getMotifById(motifId);
    this.activeMotif = motif;
    this.returnTargetFn = null;
    this.returnOnArrive = undefined;

    const W = window.innerWidth;
    const H = window.innerHeight;
    this.originX = startClientX ?? W * 0.5;
    this.originY = startClientY ?? H * 0.72;

    this.apexX = W * 0.5;
    this.apexY = motif.framing === 'embrace' ? H * 0.27 : H * 0.235;

    this.rocketTrail = [];
    this.state = 'rising';
    this.stageTime = 0;

    // Full precision engraving density (1,280..1,420 fine diamond grains) for razor-sharp haute-couture sculptures
    const count = W < 600 ? 1280 : 1420;
    const samples = sampleMotifPoints(motifId, count);
    this.particles = samples.map((s) => {
      const a = Math.random() * Math.PI * 2;
      const spd = 85 + Math.random() * 230;
      return {
        x: this.apexX,
        y: this.apexY,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 16,
        tx: s.x,
        ty: s.y,
        tz: s.z,
        isAccent: s.isAccent,
        size: s.size,
        phase: Math.random() * Math.PI * 2,
        meta: s.meta ?? 0,
        rx: 0,
        ry: 0,
        retStartX: this.apexX,
        retStartY: this.apexY,
      };
    });

    if (!this.animId) {
      this.lastTime = performance.now();
      this.animId = requestAnimationFrame(this.loop);
    }
  }

  /** Step 5: Gracefully collapses the sculpted particles back to the Gift Box or exact 3D Orbital Star! */
  public returnToOrigin(getTargetPos: () => { x: number; y: number }, onArrive?: () => void): void {
    if (this.state === 'idle') {
      onArrive?.();
      return;
    }
    this.state = 'returning';
    this.stageTime = 0;
    this.returnTargetFn = getTargetPos;
    this.returnOnArrive = onArrive;
    for (const pt of this.particles) {
      pt.retStartX = pt.x + pt.rx;
      pt.retStartY = pt.y + pt.ry;
    }
  }

  /**
   * Grand Full-Tree Celebration Fireworks:
   * - >= 32 stars: 5 staggered haute-couture champagne-gold & aurora-diamond bursts flanking the tree!
   * - >= 100 stars (百星盛典): 9-shell double-wave royal gala finale lighting up the entire aurora sky!
   */
  public triggerGrandTreeCelebration(isHundredGala = false): void {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const shellSpecs: { delay: number; rx: number; ry: number; rgb: [number, number, number] }[] = isHundredGala
      ? [
          { delay: 0.04, rx: 0.20, ry: 0.28, rgb: [255, 224, 152] },
          { delay: 0.24, rx: 0.80, ry: 0.26, rgb: [184, 236, 255] },
          { delay: 0.56, rx: 0.14, ry: 0.46, rgb: [255, 184, 214] },
          { delay: 0.78, rx: 0.86, ry: 0.45, rgb: [148, 252, 226] },
          { delay: 1.12, rx: 0.34, ry: 0.18, rgb: [255, 234, 174] },
          { delay: 1.32, rx: 0.66, ry: 0.18, rgb: [212, 198, 255] },
          { delay: 1.68, rx: 0.24, ry: 0.36, rgb: [255, 214, 148] },
          { delay: 1.88, rx: 0.76, ry: 0.36, rgb: [196, 240, 255] },
          { delay: 2.22, rx: 0.50, ry: 0.15, rgb: [246, 250, 255] }, // Grand Hundred-Star Crown Finale!
        ]
      : [
          { delay: 0.05, rx: 0.22, ry: 0.26, rgb: [255, 224, 152] }, // Upper-left Champagne Gold
          { delay: 0.42, rx: 0.78, ry: 0.24, rgb: [184, 236, 255] }, // Upper-right Aurora Diamond
          { delay: 0.85, rx: 0.16, ry: 0.45, rgb: [255, 184, 214] }, // Mid-left Rose Pearl
          { delay: 1.25, rx: 0.84, ry: 0.44, rgb: [255, 230, 168] }, // Mid-right Warm Champagne
          { delay: 1.72, rx: 0.50, ry: 0.16, rgb: [236, 246, 255] }, // Grand Crown Platinum Finale!
        ];
    this.celebShells = shellSpecs.map((s) => ({
      delay: s.delay,
      burstX: W * s.rx,
      burstY: H * s.ry,
      rgb: s.rgb,
      burstFired: false,
      sparks: [],
    }));
    this.state = 'celebration';
    this.stageTime = 0;
    if (!this.animId) {
      this.lastTime = performance.now();
      this.animId = requestAnimationFrame(this.loop);
    }
  }

  public clearImmediate(): void {
    this.state = 'idle';
    this.particles = [];
    this.celebShells = [];
    this.ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  }

  private loop = (now: number): void => {
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;
    this.stageTime += dt;
    this.globalTime += dt;

    this.render(dt);

    if (this.state !== 'idle') {
      this.animId = requestAnimationFrame(this.loop);
    } else {
      this.animId = 0;
      this.ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  };

  private render(dt: number): void {
    const ctx = this.ctx;
    const W = window.innerWidth;
    const H = window.innerHeight;
    ctx.clearRect(0, 0, W, H);

    // ------------------------------------------------------------------
    // GRAND CELEBRATION MODE: 5 Staggered Couture Firework Shells Flanking the Tree!
    // ------------------------------------------------------------------
    if (this.state === 'celebration') {
      let anyAlive = false;
      ctx.globalCompositeOperation = 'lighter';
      for (const sh of this.celebShells) {
        if (this.stageTime < sh.delay) {
          anyAlive = true;
          continue;
        }
        if (!sh.burstFired) {
          sh.burstFired = true;
          this.onBloomCallback?.();
          const count = 95;
          for (let i = 0; i < count; i++) {
            const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.12;
            const ring = i % 3 === 0 ? 1.0 : i % 3 === 1 ? 0.68 : 0.42;
            const spd = (55 + Math.random() * 115) * ring;
            sh.sparks.push({
              x: sh.burstX,
              y: sh.burstY,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd - 12,
              life: 0,
              maxLife: 1.55 + Math.random() * 0.75,
              size: ring > 0.8 ? 1.45 : 0.95,
              phase: Math.random() * Math.PI * 2,
            });
          }
        }
        const [r, g, b] = sh.rgb;
        const burstAge = this.stageTime - sh.delay;
        if (burstAge < 0.35) {
          const bp = burstAge / 0.35;
          const flash = ctx.createRadialGradient(sh.burstX, sh.burstY, 0, sh.burstX, sh.burstY, 48 + bp * 42);
          flash.addColorStop(0, `rgba(255,255,250,${((1 - bp) * 0.65).toFixed(3)})`);
          flash.addColorStop(0.45, `rgba(${r},${g},${b},${((1 - bp) * 0.32).toFixed(3)})`);
          flash.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = flash;
          ctx.beginPath();
          ctx.arc(sh.burstX, sh.burstY, 90, 0, Math.PI * 2);
          ctx.fill();
        }
        for (const sp of sh.sparks) {
          sp.life += dt;
          if (sp.life >= sp.maxLife) continue;
          anyAlive = true;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.vx *= Math.pow(0.24, dt);
          sp.vy *= Math.pow(0.24, dt);
          sp.vy += 38 * dt; // Gentle weeping-willow cascade
          const fade = Math.pow(1 - sp.life / sp.maxLife, 1.35);
          const tw = 0.68 + 0.32 * Math.sin(this.globalTime * 7.0 + sp.phase);
          const a = fade * tw;
          ctx.fillStyle = `rgba(${r},${g},${b},${(a * 0.35).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.size * 2.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(255,253,246,${Math.min(0.96, a * 0.92).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, Math.max(0.45, sp.size * 0.68), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      if (!anyAlive && this.stageTime > 2.2) {
        this.state = 'idle';
        this.celebShells = [];
      }
      return;
    }

    if (!this.activeMotif) return;

    const [pr, pg, pb] = this.activeMotif.primaryRgb;
    const [ar, ag, ab] = this.activeMotif.accentRgb;

    // ------------------------------------------------------------------
    // STEP 1: SWIFT LUMINOUS COMET LAUNCH ASCENT (0.00s -> 0.40s)
    // ------------------------------------------------------------------
    if (this.state === 'rising') {
      const dur = 0.40;
      const p = Math.min(1, this.stageTime / dur);
      const ease = 1 - Math.pow(1 - p, 2.5);
      const curveArc = Math.sin(p * Math.PI) * (this.originX > W * 0.5 ? 28 : -28);
      const cx = this.originX + (this.apexX - this.originX) * ease + curveArc;
      const cy = this.originY + (this.apexY - this.originY) * ease;

      this.rocketTrail.unshift({ x: cx, y: cy });
      if (this.rocketTrail.length > 22) this.rocketTrail.pop();

      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < this.rocketTrail.length; i++) {
        const pt = this.rocketTrail[i];
        const fade = 1 - i / this.rocketTrail.length;
        ctx.fillStyle = `rgba(${ar}, ${ag}, ${ab}, ${(fade * 0.78).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 1.2 + fade * 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      const hg = ctx.createRadialGradient(cx, cy, 0, cx, cy, 20);
      hg.addColorStop(0, 'rgba(255,255,255,1)');
      hg.addColorStop(0.32, `rgba(${pr}, ${pg}, ${pb}, 0.75)`);
      hg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(cx, cy, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';

      if (p >= 1) {
        this.state = 'burst_to_sculpt';
        this.stageTime = 0;
        this.onBloomCallback?.();
      }
      return;
    }

    // ------------------------------------------------------------------
    // STEP 2–4: SPARKLER BURST -> MAGNETIC SCULPTED ARTWORK + LIVING MOTION
    // ------------------------------------------------------------------
    if (this.state === 'burst_to_sculpt') {
      const t = this.stageTime;
      const motifId = this.activeMotif.id;
      const isEmbrace = this.activeMotif.framing === 'embrace';
      const baseScale = isEmbrace
        ? Math.min(W * 0.34, 148)
        : Math.min(W * 0.32, 136);

      const rotY = motifId === 'snowflake' || motifId === 'compass'
        ? Math.sin(this.globalTime * 0.5) * 0.24
        : Math.sin(this.globalTime * 0.55) * 0.16;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const spinZ = motifId === 'snowflake' || motifId === 'compass' ? this.globalTime * 0.14 : 0;
      const cosZ = Math.cos(spinZ);
      const sinZ = Math.sin(spinZ);
      const wingFlap = motifId === 'wings' || motifId === 'bird' ? Math.sin(this.globalTime * 3.2) * 0.22 : 0;

      // Subtle radiant celestial halo behind the sculpture (zero artificial outline ring!)
      const glowAlpha = Math.min(0.22, t * 0.24);
      const agGrad = ctx.createRadialGradient(this.apexX, this.apexY, 4, this.apexX, this.apexY, baseScale * 1.18);
      agGrad.addColorStop(0, `rgba(${pr}, ${pg}, ${pb}, ${glowAlpha.toFixed(3)})`);
      agGrad.addColorStop(0.55, `rgba(${ar}, ${ag}, ${ab}, ${(glowAlpha * 0.32).toFixed(3)})`);
      agGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = agGrad;
      ctx.fillRect(0, 0, W, H);

      const pullStrength = t < 0.22 ? 0 : Math.min(1, (t - 0.22) / 0.46);
      const springRate = 6.5 + pullStrength * 8.2;

      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < this.particles.length; i++) {
        const pt = this.particles[i];
        let lx = pt.tx;
        let ly = pt.ty;
        let lz = pt.tz;

        if (wingFlap !== 0) {
          const fold = Math.abs(lx);
          lz += fold * wingFlap * 0.65;
          lx *= 1 - Math.abs(wingFlap) * 0.12;
        }

        // Live photographic Perseid/Geminid radiant meteor shower choreography!
        // Each meteor shoots swiftly outward along its exact radiant angle, flares at peak, then fades as glowing ion dust!
        let meteorAlpha = 1.0;
        let meteorSizeMul = 1.0;
        if (motifId === 'meteor_shower') {
          if (pt.meta >= 0) {
            const laneIdx = Math.floor(pt.meta / 1000);
            const u = (pt.meta % 1000) / 1000;
            const period = 2.1 + (laneIdx % 4) * 0.42;
            const phase = ((this.globalTime / period) + laneIdx * 0.37) % 1.0;
            // Shooting sweep (0..0.52) -> peak ionization flare (0.52..0.78) -> gentle vanish (0.78..0.95)
            const sweep = Math.min(1.0, phase / 0.54);
            const easeSweep = 1.0 - Math.pow(1.0 - sweep, 2.2);
            const ang = -2.30 - (laneIdx % 5) * 0.095;
            const travel = (easeSweep - 0.45) * 0.52;
            lx += Math.cos(ang) * travel;
            ly += Math.sin(ang) * travel;
            // Head ignites first and tail follows organically; entire streak dissolves smoothly at end of cycle
            const headPass = Math.max(0, Math.min(1, (phase * 1.9 - (1.0 - u) * 0.35) * 2.2));
            const tailFade = phase < 0.62 ? 1.0 : Math.max(0, 1.0 - (phase - 0.62) / 0.32);
            meteorAlpha = headPass * tailFade * (0.28 + 0.72 * Math.pow(u, 0.85));
            meteorSizeMul = u > 0.90 ? 1.25 : 0.92;
          } else {
            // Stationary deep-sky background Milky Way pinpoints twinkle serenely
            meteorAlpha = 0.55 + 0.45 * Math.sin(this.globalTime * 2.4 + pt.phase);
          }
        }

        // Subtle swaying holiday bells
        if (motifId === 'bells') {
          const sway = Math.sin(this.globalTime * 2.6) * 0.08;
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

        const persp = 3.8 / (3.8 - z1 * 0.6);
        const bobY = Math.sin(this.globalTime * 1.55 + pt.phase * 0.35) * 2.6;
        const targetX = this.apexX + x1 * baseScale * persp;
        const targetY = this.apexY - y0 * baseScale * persp + bobY;

        if (pullStrength === 0) {
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.vx *= Math.pow(0.18, dt);
          pt.vy *= Math.pow(0.18, dt);
          pt.vy += 42 * dt;
        } else {
          const k = 1 - Math.exp(-springRate * dt);
          pt.x += (targetX - pt.x) * k + pt.vx * dt * (1 - pullStrength);
          pt.y += (targetY - pt.y) * k + pt.vy * dt * (1 - pullStrength);
          pt.vx *= Math.pow(0.08, dt);
          pt.vy *= Math.pow(0.08, dt);
        }

        // Playful fingertip ripple on the hovering sculpture
        if (pullStrength > 0.65) {
          const dx = pt.x + pt.rx - this.pointerX;
          const dy = pt.y + pt.ry - this.pointerY;
          const dist = Math.hypot(dx, dy);
          const radius = this.pointerActive ? 54 : 36;
          if (dist < radius && dist > 0.1) {
            const push = (1 - dist / radius) * (this.pointerActive ? 22 : 9);
            pt.rx += (dx / dist) * push * dt * 8;
            pt.ry += (dy / dist) * push * dt * 8;
          }
          pt.rx *= Math.pow(0.04, dt);
          pt.ry *= Math.pow(0.04, dt);
        }

        const drawX = pt.x + pt.rx;
        const drawY = pt.y + pt.ry;
        const twinkle = 0.68 + 0.32 * Math.sin(this.globalTime * 3.8 + pt.phase);
        const depthA = 0.72 + 0.28 * Math.max(-1, Math.min(1, z1 + 0.5));
        const alpha = depthA * twinkle * meteorAlpha;
        if (alpha < 0.03) continue;
        const r = pt.size * persp * meteorSizeMul * (t < 0.25 ? 1.22 : 0.88);

        const cr = pt.isAccent ? ar : pr;
        const cg = pt.isAccent ? ag : pg;
        const cb = pt.isAccent ? ab : pb;

        // Ultra-tight halo preserves razor-sharp engraving details (rose petals, deer antlers, sleigh bows!)
        ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${(alpha * 0.28).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(drawX, drawY, r * 1.48, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(255, 253, 248, ${Math.min(0.98, alpha * 0.96).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(drawX, drawY, Math.max(0.45, r * 0.62), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalCompositeOperation = 'source-over';
      return;
    }

    // ------------------------------------------------------------------
    // STEP 5: POETIC STARLIGHT RETURN BACK TO GIFT BOX OR 3D ORBITAL STAR!
    // ------------------------------------------------------------------
    if (this.state === 'returning') {
      const dur = 0.68;
      const p = Math.min(1, this.stageTime / dur);
      const target = this.returnTargetFn ? this.returnTargetFn() : { x: W * 0.5, y: H * 0.55 };

      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < this.particles.length; i++) {
        const pt = this.particles[i];
        // Stagger each particle slightly so they stream home like a silky comet ribbon!
        const delay = (i / this.particles.length) * 0.26;
        const lp = Math.max(0, Math.min(1, (p - delay) / (1 - delay)));
        const ease = lp < 0.5 ? 4 * lp * lp * lp : 1 - Math.pow(-2 * lp + 2, 3) / 2;

        // Graceful inward swirl curve as particles stream back into the Gift / Star
        const swirl = Math.sin(lp * Math.PI) * 42 * (pt.isAccent ? 1 : -1);
        const cx = pt.retStartX + (target.x - pt.retStartX) * ease + swirl * Math.cos(pt.phase);
        const cy = pt.retStartY + (target.y - pt.retStartY) * ease + swirl * 0.5 * Math.sin(pt.phase);
        const fade = lp < 0.85 ? 0.85 : (1 - (lp - 0.85) / 0.15) * 0.85;

        const cr = pt.isAccent ? ar : pr;
        const cg = pt.isAccent ? ag : pg;
        const cb = pt.isAccent ? ab : pb;

        ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${(fade * 0.42).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(0.6, pt.size * (1.4 - ease * 0.6)), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';

      if (p >= 1) {
        this.state = 'idle';
        this.particles = [];
        const cb = this.returnOnArrive;
        this.returnOnArrive = undefined;
        cb?.();
      }
    }
  }

  public dispose(): void {
    cancelAnimationFrame(this.animId);
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointerup', this.onPointerUp);
  }
}
