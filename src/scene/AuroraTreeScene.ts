/**
 * Copyright (c) 2026 Metime21 (https://github.com/Metime21)
 * Licensed under PolyForm-Noncommercial-1.0.0 (Non-Commercial Use Only).
 * Visual assets & choreography also under CC BY-NC-SA 4.0.
 * See LICENSE and NOTICE in the project root for full terms.
 */

import * as THREE from 'three';
import { CHRISTMAS_THEME } from '../config/theme';
import { MAX_ORBITAL_STARS } from '../services/moderation';
import type { KeywordMagicId, WishItem } from '../types/wish';
import {
  CROWN_STAR_FRAG,
  CROWN_STAR_VERT,
  HALO_RIBBON_FRAG,
  HALO_RIBBON_VERT,
  SKY_FRAG,
  SKY_VERT,
  STAR_BELL_FRAG,
  STAR_BELL_VERT,
  TREE_PARTICLE_FRAG,
  TREE_PARTICLE_VERT,
} from './shaders';

export type ScenePhase = 'intro_meteor' | 'seed_waiting' | 'building' | 'interactive';

export interface SceneCallbacks {
  /** 是否把开场流星延迟到第一次用户手势后再播（iOS / 社交 App 内置浏览器只有手势后才能出声） */
  deferIntro?: boolean;
  onIntroMeteorStart?: () => void;
  onIntroMeteorLand?: () => void;
  onSeedClicked: () => void;
  onClimaxReached: () => void;
  onTreeReady: () => void;
  onStarTapped: (wish: WishItem) => void;
  onStarFocused: (wish: WishItem | null, wasSpinning: boolean) => void;
  onTreeDustTouched: (normY: number) => void;
  onRequestMoreWishes?: (loadedCount: number) => void;
}

interface StarBellNode {
  wish: WishItem;
  tCurve: number;       // 0.05..0.93 arc-length uniform position along the helical halo
  basePt: THREE.Vector3; // Pre-cached 3D curve anchor (eliminates per-frame O(200) curve lookup!)
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  lastFrontState: boolean;
  lastSwapRev: number;  // Tracks revolution count for seamless behind-the-tree batch rotation!
}

interface FlyingComet {
  active: boolean;
  progress: number;
  targetT: number;
  targetSlotIndex: number; // >= 0 when landing directly onto an existing slot on a full 36-star ring!
  wish?: WishItem;
  color: THREE.Color;
  onArrive?: () => void;
}

interface AmbientMeteor {
  active: boolean;
  progress: number;
  start: THREE.Vector3;
  end: THREE.Vector3;
  color: THREE.Color;
}

export class AuroraTreeScene {
  private canvas: HTMLCanvasElement;
  private callbacks: SceneCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private animFrameId = 0;
  private introDeferred = false;
  private introOffsetElapsed = 0;

  // Phase & synchronized timing
  private phase: ScenePhase = 'intro_meteor';
  private elapsed = 0;
  private meteorSfxFired = false;
  private buildFallbackStart = 0;
  private getAudioTimeFn: (() => number) | null = null;
  private climaxTriggered = false;
  private readyTriggered = false;
  private climaxFlash = 0;

  // Aurora & Sky
  private skyMat!: THREE.ShaderMaterial;
  private targetAuroraPrimary = new THREE.Color(...CHRISTMAS_THEME.magics.default.auroraPrimary);
  private targetAuroraSecondary = new THREE.Color(...CHRISTMAS_THEME.magics.default.auroraSecondary);
  private currentAuroraPrimary = new THREE.Color(...CHRISTMAS_THEME.magics.default.auroraPrimary);
  private currentAuroraSecondary = new THREE.Color(...CHRISTMAS_THEME.magics.default.auroraSecondary);
  private auroraColorTimer = 0;
  private targetHearthGlow = 0;
  private currentHearthGlow = 0;
  private emeraldWaveProgress = -1;

  // Intro Meteor & Breathing Star Seed (locked pixel-exact onto Earth horizon arc crest!)
  private introMeteorGroup!: THREE.Group;
  private introMeteorHead!: THREE.Mesh;
  private introMeteorTrail!: THREE.Line;
  private introMeteorPosHistory: THREE.Vector3[] = [];
  private seedGroup!: THREE.Group;
  private seedCore!: THREE.Mesh;
  private seedMat!: THREE.ShaderMaterial;
  private seedMotes!: THREE.Points;
  private horizonSeedY = -1.73;

  // Tree Particles & Crown Star
  private treePoints!: THREE.Points;
  private treeMat!: THREE.ShaderMaterial;
  private crownStar!: THREE.Mesh;
  private crownStarMat!: THREE.ShaderMaterial;

  // 3D Orbital Halo & Embedded Colorful Jewel Star-Bells (capped at 36 stars with behind-tree backend batch rotation!)
  private haloGroup!: THREE.Group;
  private haloRibbonMat!: THREE.ShaderMaterial;
  private haloCurve!: THREE.CatmullRomCurve3;
  private starNodes: StarBellNode[] = [];
  private allWishesPool: WishItem[] = [];
  private totalWishCount = 0;
  private pinnedWishIds = new Set<string>();
  private poolRotationCursor = 0;
  private lastRequestedOffset = -1;
  private currentFocusedId: string | null = null;

  // Reusable scratch math objects (zero per-frame GC allocations -> locked 60fps!)
  private _tmpVecA = new THREE.Vector3();
  private _tmpVecB = new THREE.Vector3();
  private _tmpQuat = new THREE.Quaternion();

  // Magic burst / floating snow / flying launch comet / twin sky meteors
  private softGlowTexture!: THREE.CanvasTexture;
  private snowPoints!: THREE.Points;
  private burstPoints!: THREE.Points;
  private burstVelocities: THREE.Vector3[] = [];
  private burstLife = 0;
  private burstMat!: THREE.PointsMaterial;
  private flyingCometMesh!: THREE.Mesh;
  private flyingCometMat!: THREE.ShaderMaterial;
  private flyingComet: FlyingComet = { active: false, progress: 0, targetT: 0.5, targetSlotIndex: -1, color: new THREE.Color('#f4d794') };
  private skyMeteors: { line: THREE.Line; head: THREE.Mesh; state: AmbientMeteor }[] = [];

  // Tactile physics for spinning the 3D tree + orbital halo music box
  private spinAngle = 0;
  private spinVelocity = 0;
  private baseAutoSpin = 0.24; // Graceful constant orbit speed (rad/sec)
  private tiltX = 0;
  private targetTiltX = 0;
  private parallaxX = 0;
  private touchPos3D = new THREE.Vector3(0, 0, 10);
  private touchStrength = 0;
  private lastDustSoundAt = 0;

  // Pointer tracking
  private isPointerDown = false;
  private pointerStartX = 0;
  private pointerStartY = 0;
  private pointerLastX = 0;
  private pointerMovedDist = 0;
  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();

  constructor(canvas: HTMLCanvasElement, callbacks: SceneCallbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.introDeferred = Boolean(callbacks.deferIntro);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false, // Particle shaders & soft radial glow AA natively; disabling MSAA gives huge 60fps GPU gain!
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false, // Zero-copy swap chain! captureCanvasDataUrl() renders synchronously before toDataURL.
    });
    const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth > 1024 ? 1.5 : 1.75);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.setClearColor(0x020612, 1);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 60);
    this.updateCameraFraming();

    this.softGlowTexture = this.createSoftGlowTexture();
    this.buildSkyBackdrop();
    this.buildIntroMeteorAndSeed();
    this.buildParticleTree();
    this.buildCrownStar();
    this.buildOrbitalHalo();
    this.buildSnowAndEffects();
    this.bindEvents();

    this.clock.start();
    this.animate();
  }

  private computeHorizonSeedY(zPlane = 0.15): number {
    // Exact inverse projection of SKY_FRAG earthBaseY = 0.215 (the glowing planetary horizon arc crest!)
    const ndcY = 0.215 * 2.0 - 1.0;
    const rayOrigin = this.camera.position.clone();
    const rayPoint = new THREE.Vector3(0, ndcY, 0.5).unproject(this.camera);
    const dir = rayPoint.sub(rayOrigin).normalize();
    const t = (zPlane - rayOrigin.z) / dir.z;
    return rayOrigin.y + dir.y * t;
  }

  private updateCameraFraming(): void {
    const aspect = window.innerWidth / Math.max(window.innerHeight, 1);
    this.camera.aspect = aspect;
    // Frame the silver fir tree gracefully ABOVE the curved planetary arc, leaving clean space below the arc for the centered Crystal Gift Box & Merry Christmas!
    if (aspect < 0.75) {
      this.camera.position.set(0, 0.08, 7.55);
      this.camera.lookAt(0, -0.06, 0);
    } else {
      this.camera.position.set(0, 0.12, 6.65);
      this.camera.lookAt(0, -0.02, 0);
    }
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
    this.horizonSeedY = this.computeHorizonSeedY(0.15);
    if (this.seedGroup) {
      this.seedGroup.position.set(0, this.horizonSeedY, 0.15);
    }
  }

  private createSoftGlowTexture(): THREE.CanvasTexture {
    const size = 64;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(255, 255, 255, 1)');
    g.addColorStop(0.28, 'rgba(255, 245, 215, 0.82)');
    g.addColorStop(0.62, 'rgba(255, 224, 150, 0.22)');
    g.addColorStop(1, 'rgba(255, 224, 150, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  private buildSkyBackdrop(): void {
    const geo = new THREE.PlaneGeometry(2, 2);
    this.skyMat = new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
        uAuroraPrimary: { value: this.currentAuroraPrimary.clone() },
        uAuroraSecondary: { value: this.currentAuroraSecondary.clone() },
        uAuroraBoost: { value: 0.0 },
        uHearthGlow: { value: 0.0 },
        uRippleTime: { value: -1.0 },
        uEmeraldWave: { value: -1.0 },
        uParallaxX: { value: 0.0 },
        uTreePresence: { value: 0.0 },
      },
    });
    const mesh = new THREE.Mesh(geo, this.skyMat);
    mesh.frustumCulled = false;
    mesh.renderOrder = -100;
    this.scene.add(mesh);
  }

  private buildIntroMeteorAndSeed(): void {
    // 1. Swift golden shooting star
    this.introMeteorGroup = new THREE.Group();
    const headGeo = new THREE.PlaneGeometry(0.44, 0.44);
    const headMat = new THREE.ShaderMaterial({
      vertexShader: CROWN_STAR_VERT,
      fragmentShader: CROWN_STAR_FRAG,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uBloom: { value: 1.0 },
      },
    });
    this.introMeteorHead = new THREE.Mesh(headGeo, headMat);
    this.introMeteorGroup.add(this.introMeteorHead);

    const trailGeo = new THREE.BufferGeometry();
    const trailPos = new Float32Array(26 * 3);
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
    const trailMat = new THREE.LineBasicMaterial({
      color: 0xffefc2,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
    });
    this.introMeteorTrail = new THREE.Line(trailGeo, trailMat);
    this.introMeteorGroup.add(this.introMeteorTrail);
    this.introMeteorGroup.visible = false;
    this.scene.add(this.introMeteorGroup);

    // 2. Breathing Diamond Star Seed resting DIRECTLY ON the planetary Earth horizon arc crest!
    this.seedGroup = new THREE.Group();
    this.seedGroup.position.set(0, this.horizonSeedY, 0.15);

    this.seedMat = new THREE.ShaderMaterial({
      vertexShader: CROWN_STAR_VERT,
      fragmentShader: CROWN_STAR_FRAG,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uBloom: { value: 0.0 },
      },
    });
    this.seedCore = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.96), this.seedMat);
    this.seedGroup.add(this.seedCore);

    // Delicate orbiting motes spaced cleanly around the diamond star seed (never clumping over center!)
    const moteCount = 26;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      const a = (i / moteCount) * Math.PI * 2;
      const r = 0.26 + Math.random() * 0.34;
      motePos[i * 3] = Math.cos(a) * r;
      motePos[i * 3 + 1] = (Math.random() - 0.5) * 0.14;
      motePos[i * 3 + 2] = Math.sin(a) * r;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      color: 0xe6f2ff,
      map: this.softGlowTexture,
      size: 0.048,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.seedMotes = new THREE.Points(moteGeo, moteMat);
    this.seedGroup.add(this.seedMotes);

    this.seedGroup.visible = false;
    this.scene.add(this.seedGroup);
  }

  private buildParticleTree(): void {
    // Haute-Couture 9-Tier Sculpted Platinum-Silver Crushed-Diamond Fir Tree:
    // Directly honors & elevates the reference silhouette:
    //  1) 9 unmistakable sweeping tiered pine-bough levels separated by clean dark negative-space shadow troughs!
    //  2) Ultra-fine crushed-diamond micro-grain density (clean sparkle hierarchy, no flat cone)
    //  3) Dramatic directional chiaroscuro (blazing snow-white right/upper crests vs cool sterling-sapphire left/under shadows!)
    //  4) Crisp scattered white pinpoint stars & sparse deep-sapphire outer mist bokeh framing the tree!
    const isMobile = window.innerWidth < 768;
    const treeCount = isMobile ? 9800 : 13200;
    const reflCount = Math.floor(treeCount * 0.07);
    const total = treeCount + reflCount;

    const positions = new Float32Array(total * 3);
    const targets = new Float32Array(total * 3);
    const sizes = new Float32Array(total);
    const phases = new Float32Array(total);
    const colorMix = new Float32Array(total);
    const bands = new Float32Array(total);
    const reflects = new Float32Array(total);
    const roles = new Float32Array(total);

    const baseY = -0.80;
    const height = 3.16;
    const maxRadius = 1.36;

    const writePoint = (
      idx: number,
      tx: number,
      ty: number,
      tz: number,
      hNorm: number,
      sz: number,
      colM: number,
      role: number,
      isRefl: boolean
    ) => {
      positions[idx * 3] = 0;
      positions[idx * 3 + 1] = baseY;
      positions[idx * 3 + 2] = 0;

      targets[idx * 3] = tx;
      targets[idx * 3 + 1] = ty;
      targets[idx * 3 + 2] = tz;

      sizes[idx] = isRefl ? sz * 1.08 : sz;
      phases[idx] = Math.random();
      colorMix[idx] = colM;
      bands[idx] = THREE.MathUtils.clamp(hNorm, 0, 1);
      reflects[idx] = isRefl ? 1.0 : 0.0;
      roles[idx] = role;
    };

    const gauss = () => ((Math.random() + Math.random() + Math.random()) / 3 - 0.5) * 2.0;

    // Build 9 distinct architectural conifer bough tiers (0 = broad sweeping base -> 8 = crisp spire tip)
    // Deliberate dark shadow spacing between adjacent tiers creates the crisp unmistakable evergreen skeleton!
    interface PineBough {
      tier: number;
      h: number;
      angle: number;
      length: number;
      droop: number;
      weight: number;
    }
    const boughs: PineBough[] = [];
    const tierCount = 9;
    let totalWeight = 0;

    for (let tier = 0; tier < tierCount; tier++) {
      const t = tier / (tierCount - 1); // 0 = bottom tier -> 1 = crown spire tier
      // Slight graceful non-linear tier spacing (broader spacing at base, crisp compact tiers near spire)
      const tierH = 0.07 + Math.pow(t, 0.94) * 0.89;
      // Classic regal conical silhouette with sweeping wide lower skirt & razor-sharp top spire
      const tierRadius = maxRadius * Math.pow(1.0 - t * 0.89, 0.96);
      const branchesInTier = tier < 3 ? 8 : tier < 6 ? 7 : 5;
      const tierPhase = tier * 0.48; // Stagger azimuth between tiers so 3D rotation looks organic & botanical!

      for (let k = 0; k < branchesInTier; k++) {
        const angle = tierPhase + (k / branchesInTier) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
        const length = tierRadius * (0.86 + Math.random() * 0.24);
        const droop = (0.20 + (1.0 - t) * 0.14) * (0.88 + Math.random() * 0.24);
        // Balance particle density so upper spire glows intensely bright while lower broad boughs stay crisp & rich!
        const weight = (0.65 + (1.0 - t * 0.55) * 0.95) / branchesInTier;
        totalWeight += weight;
        boughs.push({
          tier,
          h: tierH + (Math.random() - 0.5) * 0.016,
          angle,
          length,
          droop,
          weight,
        });
      }
    }

    const pickBough = (): PineBough => {
      let r = Math.random() * totalWeight;
      for (let i = 0; i < boughs.length; i++) {
        r -= boughs[i].weight;
        if (r <= 0) return boughs[i];
      }
      return boughs[boughs.length - 1];
    };

    const generateTreePoint = (idx: number, isRefl: boolean) => {
      const pick = Math.random();

      if (pick < 0.74) {
        // --- 1. CRISP SCULPTED 9-TIER PINE BOUGH RIDGES (THE UNMISTAKABLE SKELETON!) ---
        const b = pickBough();
        // Pack particles densely along the snow-dusted upper sweep of each bough
        const along = Math.pow(Math.random(), 0.62);
        const r = (0.06 + along * 0.94) * b.length;
        // Graceful arch sweeping outward & drooping downward, then feathering delicately at the tip
        const yArch = -b.droop * Math.pow(along, 1.45) + 0.035 * Math.pow(along, 3.0);

        // Fan needles laterally along the bough spine (keeps clear dark negative space between adjacent tiers!)
        const side = Math.random() < 0.5 ? -1 : 1;
        const frondWidth = (0.04 + (1.0 - along * 0.35) * 0.19 * (1.0 - b.h * 0.55)) * Math.pow(Math.random(), 0.78);
        const perp = b.angle + side * (Math.PI * 0.45);

        const tx = Math.cos(b.angle) * r + Math.cos(perp) * frondWidth;
        const tz = Math.sin(b.angle) * r + Math.sin(perp) * frondWidth;

        // Asymmetric vertical profile: razor-sharp snow-white TOP ridge, soft dim shadow fringe underneath!
        const isUpperCrest = Math.random() < 0.68;
        const yOff = isUpperCrest
          ? Math.abs(gauss()) * 0.032
          : -Math.abs(gauss()) * (0.068 * (1.0 - b.h * 0.45));
        const ty = baseY + b.h * height + yArch + yOff;

        // Upper snow-dusted ridge & inner-upper tiers blaze pure platinum white; outer/lower underside cools to sterling blue
        const colM = THREE.MathUtils.clamp(
          (isUpperCrest ? 0.62 : 0.24) + (1.0 - along * 0.45) * 0.26 + b.h * 0.28 + gauss() * 0.09,
          0,
          1
        );
        const sz = isUpperCrest ? (0.46 + Math.random() * 0.56) : (0.38 + Math.random() * 0.46);
        writePoint(idx, tx, ty, tz, (ty - baseY) / height, sz, colM, 0.0, isRefl);
      } else if (pick < 0.86) {
        // --- 2. ORGANIC UPPER SPIRE & INNER HEART FILL (binds tiers into a cohesive noble silhouette without a vertical pole!) ---
        const h = 0.22 + Math.pow(Math.random(), 0.55) * 0.77; // concentrated naturally toward the luminous upper crown!
        const coneR = maxRadius * Math.pow(1.0 - h * 0.94, 1.05);
        const r = coneR * Math.pow(Math.random(), 1.15) * 0.58;
        const angle = Math.random() * Math.PI * 2;
        const tx = Math.cos(angle) * r;
        const tz = Math.sin(angle) * r;
        const ty = baseY + h * height + gauss() * 0.04;
        const colM = THREE.MathUtils.clamp(0.58 + h * 0.40 + gauss() * 0.08, 0, 1);
        writePoint(idx, tx, ty, tz, h, 0.44 + Math.random() * 0.52, colM, 0.0, isRefl);
      } else if (pick < 0.94) {
        // --- 3. CRISP PURE-WHITE HERO DIAMOND PINPOINTS (signature twinkling star-dust on bough tips & outer air!) ---
        const b = pickBough();
        const along = 0.35 + Math.random() * 0.88; // extends slightly beyond tips into surrounding dark air!
        const r = along * b.length;
        const ty = baseY + b.h * height - b.droop * Math.pow(Math.min(along, 1.1), 1.45) + gauss() * 0.09;
        const a = b.angle + gauss() * 0.28;
        writePoint(
          idx,
          Math.cos(a) * r,
          ty,
          Math.sin(a) * r,
          (ty - baseY) / height,
          1.05 + Math.random() * 0.92,
          0.90 + Math.random() * 0.10,
          0.5,
          isRefl
        );
      } else {
        // --- 4. DEEP ROYAL-SAPPHIRE & ICE-SILVER OUTER BOKEH PEARLS ---
        const h = Math.pow(Math.random(), 1.05);
        const angle = Math.random() * Math.PI * 2;
        const maxR = maxRadius * Math.pow(1.0 - h * 0.88, 0.94);
        const r = maxR * (0.82 + Math.random() * 0.52);
        const ty = baseY + h * height + gauss() * 0.16;
        writePoint(
          idx,
          Math.cos(angle) * r,
          ty,
          Math.sin(angle) * r,
          h,
          1.45 + Math.random() * 1.85,
          0.04 + Math.random() * 0.34,
          1.0,
          isRefl
        );
      }
    };

    for (let i = 0; i < treeCount; i++) generateTreePoint(i, false);
    for (let i = 0; i < reflCount; i++) generateTreePoint(treeCount + i, true);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aTarget', new THREE.BufferAttribute(targets, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geo.setAttribute('aColorMix', new THREE.BufferAttribute(colorMix, 1));
    geo.setAttribute('aBand', new THREE.BufferAttribute(bands, 1));
    geo.setAttribute('aReflect', new THREE.BufferAttribute(reflects, 1));
    geo.setAttribute('aRole', new THREE.BufferAttribute(roles, 1));

    this.treeMat = new THREE.ShaderMaterial({
      vertexShader: TREE_PARTICLE_VERT,
      fragmentShader: TREE_PARTICLE_FRAG,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uBuild: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uSpinAngle: { value: 0 },
        uTouchPos: { value: this.touchPos3D },
        uTouchStrength: { value: 0 },
        uClimaxFlash: { value: 0 },
      },
    });

    this.treePoints = new THREE.Points(geo, this.treeMat);
    this.treePoints.frustumCulled = false;
    this.treePoints.renderOrder = 10;
    this.treePoints.visible = false;
    this.scene.add(this.treePoints);
  }

  private buildCrownStar(): void {
    this.crownStarMat = new THREE.ShaderMaterial({
      vertexShader: CROWN_STAR_VERT,
      fragmentShader: CROWN_STAR_FRAG,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uBloom: { value: 0 },
      },
    });
    // Majestic couture crown star proportioned generously to balance the sculpted tree spire!
    this.crownStar = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 1.96), this.crownStarMat);
    this.crownStar.position.set(0, 2.46, 0.06);
    this.crownStar.renderOrder = 22;
    this.scene.add(this.crownStar);
  }

  private buildOrbitalHalo(): void {
    this.haloGroup = new THREE.Group();
    this.scene.add(this.haloGroup);

    // 3.35 graceful turns spiraling cleanly outside the silver tree contour
    const points: THREE.Vector3[] = [];
    const samples = 140;
    const turns = 3.35;
    const yBottom = -0.64;
    const yTop = 2.12;
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const angle = t * Math.PI * 2 * turns - 0.6;
      // Generous orbital margin outside the golden pine silhouette so stars stand out distinctly
      const radius = (1.52 * Math.pow(1.0 - t * 0.86, 0.88)) + 0.14;
      const y = yBottom + t * (yTop - yBottom) + Math.sin(t * Math.PI * 2 * turns) * 0.04;
      points.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
    }

    this.haloCurve = new THREE.CatmullRomCurve3(points);
    // Ultra-slender silky stardust filament along the helical orbital track
    const tubeGeo = new THREE.TubeGeometry(this.haloCurve, 220, 0.0085, 6, false);
    this.haloRibbonMat = new THREE.ShaderMaterial({
      vertexShader: HALO_RIBBON_VERT,
      fragmentShader: HALO_RIBBON_FRAG,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uReveal: { value: 0 },
        uSpinSpeed: { value: 0 },
      },
    });

    const haloMesh = new THREE.Mesh(tubeGeo, this.haloRibbonMat);
    haloMesh.renderOrder = 14;
    this.haloGroup.add(haloMesh);

    // Flying wish launch comet
    this.flyingCometMat = new THREE.ShaderMaterial({
      vertexShader: STAR_BELL_VERT,
      fragmentShader: STAR_BELL_FRAG,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        uColor: { value: new THREE.Color('#5ff5e0') },
        uTime: { value: 0 },
        uFocus: { value: 1.0 },
        uDepthAlpha: { value: 1.0 },
        uHasEcho: { value: 0.0 },
        uIsPrivate: { value: 0.0 },
      },
    });
    this.flyingCometMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.46), this.flyingCometMat);
    this.flyingCometMesh.visible = false;
    this.flyingCometMesh.renderOrder = 30;
    this.scene.add(this.flyingCometMesh);
  }

  private buildSnowAndEffects(): void {
    // Subtle cosmic dust motes (kept off during opening so opening is 100% pure crisp starfield — NEVER falling snow!)
    const snowCount = 28;
    const pos = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 5.0;
      pos[i * 3 + 1] = -0.8 + Math.random() * 3.2;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 2.5;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const snowMat = new THREE.PointsMaterial({
      color: 0xd8ecff,
      map: this.softGlowTexture,
      size: 0.032,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.snowPoints = new THREE.Points(snowGeo, snowMat);
    this.scene.add(this.snowPoints);

    // Reusable celebratory stardust burst pool (vivid, graceful sky phenomena!)
    const burstCount = 220;
    const bPos = new Float32Array(burstCount * 3);
    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
    this.burstMat = new THREE.PointsMaterial({
      color: 0xffe8a6,
      map: this.softGlowTexture,
      size: 0.16,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.burstPoints = new THREE.Points(bGeo, this.burstMat);
    this.burstPoints.visible = false;
    this.burstPoints.renderOrder = 25;
    this.scene.add(this.burstPoints);
    for (let i = 0; i < burstCount; i++) {
      this.burstVelocities.push(new THREE.Vector3());
    }

    // Vivid sky shooting-stars pool (for "想念" twin meteors + interactive tap-the-sky wishing star!)
    for (let i = 0; i < 3; i++) {
      const lGeo = new THREE.BufferGeometry();
      lGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(2 * 3), 3));
      const lMat = new THREE.LineBasicMaterial({
        color: i === 0 ? 0xa3d8ff : i === 1 ? 0xffd7f0 : 0xfff3cc,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
      });
      const line = new THREE.Line(lGeo, lMat);
      const hMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
      });
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), hMat);
      line.visible = false;
      head.visible = false;
      line.renderOrder = 26;
      head.renderOrder = 27;
      this.scene.add(line);
      this.scene.add(head);
      this.skyMeteors.push({
        line,
        head,
        state: {
          active: false,
          progress: 0,
          start: new THREE.Vector3(),
          end: new THREE.Vector3(),
          color: new THREE.Color(i === 0 ? '#7ebeff' : i === 1 ? '#ff9bd2' : '#ffe8a6'),
        },
      });
    }
  }

  // ============================================================================
  // PUBLIC API FOR CONTROLLER
  // ============================================================================

  public beginIntro(): void {
    if (!this.introDeferred) return;
    this.introOffsetElapsed = this.elapsed;
    this.introDeferred = false;
  }

  public startTreeBuild(getAudioTime: () => number): void {
    if (this.phase !== 'seed_waiting' && this.phase !== 'intro_meteor') return;
    this.phase = 'building';
    this.treePoints.visible = true;
    this.getAudioTimeFn = getAudioTime;
    this.buildFallbackStart = this.elapsed;
    this.seedGroup.visible = false;
    this.introMeteorGroup.visible = false;
  }

  public syncWishes(wishes: WishItem[], pinnedIds: string[] = [], totalCount?: number): void {
    // Dispose old nodes cleanly
    for (const node of this.starNodes) {
      this.haloGroup.remove(node.mesh);
      node.mesh.geometry.dispose();
      node.material.dispose();
    }
    this.starNodes = [];
    this.allWishesPool = [...wishes];
    this.totalWishCount = Math.max(wishes.length, totalCount ?? wishes.length);
    this.pinnedWishIds = new Set(pinnedIds);
    this.lastRequestedOffset = -1;

    const total = wishes.length;
    if (total === 0) return;

    // Select optimal <= MAX_ORBITAL_STARS (36) wishes for initial ring:
    // Priority: pinned VIP wishes (user's gift / newly sent) -> most recent wishes -> fill remaining slots cleanly!
    const selected: WishItem[] = [];
    const seen = new Set<string>();
    for (const w of wishes) {
      if (this.pinnedWishIds.has(w.id) && !seen.has(w.id) && selected.length < MAX_ORBITAL_STARS) {
        selected.push(w);
        seen.add(w.id);
      }
    }
    // Newest wishes fill remaining slots up to 36
    for (let i = wishes.length - 1; i >= 0 && selected.length < MAX_ORBITAL_STARS; i--) {
      const w = wishes[i];
      if (!seen.has(w.id)) {
        selected.push(w);
        seen.add(w.id);
      }
    }
    this.poolRotationCursor = 0;

    const count = selected.length;
    const currentRev = Math.floor(Math.abs(this.spinAngle) / (Math.PI * 2));

    selected.forEach((wish, idx) => {
      // Arc-length uniform placement along the 3.35-turn orbital halo:
      // getPointAt() maps uniform arc-length so wide lower turns naturally hold more stars & upper spire NEVER crowds!
      const tCurve = count === 1
        ? 0.42
        : 0.04 + (idx / Math.max(count - 1, 1)) * 0.89;

      const mat = new THREE.ShaderMaterial({
        vertexShader: STAR_BELL_VERT,
        fragmentShader: STAR_BELL_FRAG,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        uniforms: {
          uColor: { value: new THREE.Color(wish.color) },
          uTime: { value: 0 },
          uFocus: { value: 0 },
          uDepthAlpha: { value: 1 },
          uHasEcho: { value: wish.echoes.length > 0 ? 1.0 : 0.0 },
          uIsPrivate: { value: wish.isPrivate ? 1.0 : 0.0 },
        },
      });

      // Uniform 0.50 jewel starlight scale — identically luminous & distinct from tree dots whether 1 star or 36 stars!
      const geo = new THREE.PlaneGeometry(0.50, 0.50);
      const mesh = new THREE.Mesh(geo, mat);
      const basePt = this.haloCurve.getPointAt(tCurve);
      mesh.position.copy(basePt);
      mesh.renderOrder = 20;
      this.haloGroup.add(mesh);

      this.starNodes.push({
        wish,
        tCurve,
        basePt,
        mesh,
        material: mat,
        lastFrontState: false,
        lastSwapRev: currentRev,
      });
    });
  }

  /** Appends newly fetched backend batch wishes into the live rotation pool without resetting the spin! */
  public appendWishesToPool(moreWishes: WishItem[], totalCount?: number): void {
    const existing = new Set(this.allWishesPool.map((w) => w.id));
    for (const w of moreWishes) {
      if (!existing.has(w.id)) {
        this.allWishesPool.push(w);
        existing.add(w.id);
      }
    }
    if (typeof totalCount === 'number') {
      this.totalWishCount = Math.max(this.allWishesPool.length, totalCount);
    }
  }

  /** Picks the next unseen wish from allWishesPool & triggers automatic background backend fetch when needed! */
  private pickNextRotatingWish(): WishItem | null {
    // Auto-pull next batch from backend whenever server has more wishes than currently loaded in memory!
    if (
      this.totalWishCount > this.allWishesPool.length &&
      this.allWishesPool.length !== this.lastRequestedOffset &&
      this.poolRotationCursor >= Math.max(0, this.allWishesPool.length - MAX_ORBITAL_STARS)
    ) {
      this.lastRequestedOffset = this.allWishesPool.length;
      this.callbacks.onRequestMoreWishes?.(this.allWishesPool.length);
    }

    if (this.allWishesPool.length <= MAX_ORBITAL_STARS) return null;
    const activeIds = new Set(this.starNodes.map((n) => n.wish.id));
    for (let tries = 0; tries < this.allWishesPool.length; tries++) {
      const idx = this.poolRotationCursor % this.allWishesPool.length;
      this.poolRotationCursor = (this.poolRotationCursor + 1) % this.allWishesPool.length;
      const cand = this.allWishesPool[idx];
      if (!activeIds.has(cand.id)) {
        return cand;
      }
    }
    return null;
  }

  /**
   * Picks the best front-facing non-pinned slot on a full 36-star ring so the user clearly
   * sees the comet land right in front of them and can tap THAT EXACT star immediately!
   */
  private pickVisibleLandingSlot(): number {
    let bestIdx = -1;
    let bestScore = -Infinity;
    const wp = this._tmpVecA;
    for (let i = 0; i < this.starNodes.length; i++) {
      const node = this.starNodes[i];
      if (this.pinnedWishIds.has(node.wish.id)) continue;
      node.mesh.getWorldPosition(wp);
      const radialLen = Math.max(0.001, Math.hypot(wp.x, wp.z));
      const frontCos = wp.z / radialLen;
      // Favor front-center mid-height stars (easy to see & tap right where the comet lands!)
      const midHeightBonus = 1.0 - Math.abs(node.tCurve - 0.45) * 0.9;
      const score = frontCos * 2.2 + midHeightBonus;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    return bestIdx >= 0 ? bestIdx : 0;
  }

  private createStarBellNode(wish: WishItem, tCurve: number, currentRev: number): StarBellNode {
    const mat = new THREE.ShaderMaterial({
      vertexShader: STAR_BELL_VERT,
      fragmentShader: STAR_BELL_FRAG,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        uColor: { value: new THREE.Color(wish.color) },
        uTime: { value: 0 },
        uFocus: { value: 0 },
        uDepthAlpha: { value: 1 },
        uHasEcho: { value: wish.echoes.length > 0 ? 1.0 : 0.0 },
        uIsPrivate: { value: wish.isPrivate ? 1.0 : 0.0 },
      },
    });

    const geo = new THREE.PlaneGeometry(0.50, 0.50);
    const mesh = new THREE.Mesh(geo, mat);
    const basePt = this.haloCurve.getPointAt(tCurve);
    mesh.position.copy(basePt);
    mesh.renderOrder = 20;
    this.haloGroup.add(mesh);

    return {
      wish,
      tCurve,
      basePt,
      mesh,
      material: mat,
      lastFrontState: false,
      lastSwapRev: currentRev,
    };
  }

  /**
   * Finds a front-facing open orbital tCurve for a newly added star (< 36 stars)
   * so even the very 1st star lands dead-front in full jewel brilliance instead of hiding behind the tree!
   */
  private pickFrontOpenCurveT(): number {
    // Predict spin angle ~1.05s later when comet finishes its flight
    const predictedSpin = this.spinAngle + (this.baseAutoSpin + 0.42) * 1.05;
    const cosA = Math.cos(predictedSpin);
    const sinA = Math.sin(predictedSpin);
    let bestT = 0.42;
    let bestScore = -Infinity;

    for (let i = 0; i < 64; i++) {
      const t = 0.08 + (i / 63) * 0.78;
      // Avoid crowding existing stars on the ribbon
      if (this.starNodes.some((n) => Math.abs(n.tCurve - t) < 0.024)) continue;
      const pt = this.haloCurve.getPointAt(t);
      const wx = pt.x * cosA + pt.z * sinA;
      const wz = -pt.x * sinA + pt.z * cosA;
      const rLen = Math.max(0.001, Math.hypot(wx, wz));
      const frontCos = wz / rLen;
      const midBonus = 1.0 - Math.abs(t - 0.42) * 0.75;
      const score = frontCos * 2.5 + midBonus;
      if (score > bestScore) {
        bestScore = score;
        bestT = t;
      }
    }
    return bestT;
  }

  public launchNewWishAnimation(wish: WishItem, onArrive: () => void): void {
    let targetT: number;
    let targetSlotIndex = -1;

    if (this.starNodes.length >= MAX_ORBITAL_STARS) {
      // Ring already at 36-star cap: land directly onto a visible front-facing slot (no 37th star added!)
      targetSlotIndex = this.pickVisibleLandingSlot();
      targetT = this.starNodes[targetSlotIndex].tCurve;
    } else {
      // Under 36 stars (including the very 1st star!): land on an open FRONT-FACING spot so it shines at full jewel size!
      targetT = this.pickFrontOpenCurveT();
    }

    this.flyingComet = {
      active: true,
      progress: 0,
      targetT,
      targetSlotIndex,
      wish,
      color: new THREE.Color(wish.color),
      onArrive,
    };
    this.flyingCometMat.uniforms.uColor.value.copy(this.flyingComet.color);
    this.flyingCometMesh.visible = true;
    // Gentle celebratory swirl impulse (subtle enough so the landing slot stays clearly visible!)
    this.spinVelocity += 0.65;
  }

  /**
   * Commits a newly landed wish right onto the EXACT orbital position where the comet arrived!
   * - If < 36 stars: adds 1 new star at the exact landing tCurve (no jump!).
   * - If == 36 stars: replaces THAT exact landed slot in-place (never adds a 37th star!),
   *   pins the newly sent wish so it stays visible & directly tappable right where it landed!
   */
  public commitLandedWish(wish: WishItem, pinnedIds: string[], totalCount: number): void {
    this.pinnedWishIds = new Set(pinnedIds);
    this.totalWishCount = Math.max(this.allWishesPool.length + 1, totalCount);
    if (!this.allWishesPool.some((w) => w.id === wish.id)) {
      this.allWishesPool.push(wish);
    }

    const currentRev = Math.floor(Math.abs(this.spinAngle) / (Math.PI * 2));
    const slotIdx = this.flyingComet.targetSlotIndex;

    if (this.starNodes.length >= MAX_ORBITAL_STARS && slotIdx >= 0 && slotIdx < this.starNodes.length) {
      const node = this.starNodes[slotIdx];
      node.wish = wish;
      node.material.uniforms.uColor.value.set(wish.color);
      node.material.uniforms.uHasEcho.value = wish.echoes.length > 0 ? 1.0 : 0.0;
      node.material.uniforms.uIsPrivate.value = wish.isPrivate ? 1.0 : 0.0;
      node.lastSwapRev = currentRev;
      this.currentFocusedId = null; // Force immediate focus pill refresh if front-facing
    } else if (this.starNodes.length < MAX_ORBITAL_STARS) {
      const node = this.createStarBellNode(wish, this.flyingComet.targetT, currentRev);
      this.starNodes.push(node);
      this.currentFocusedId = null;
    }
  }

  public triggerKeywordMagic(magic: KeywordMagicId): void {
    const cfg = CHRISTMAS_THEME.magics[magic] || CHRISTMAS_THEME.magics.default;
    this.targetAuroraPrimary.setRGB(...cfg.auroraPrimary);
    this.targetAuroraSecondary.setRGB(...cfg.auroraSecondary);
    this.auroraColorTimer = 14.0;
    this.climaxFlash = 0.72; // Noticeable luminous pulse across the entire tree & aurora!

    if (cfg.burstType === 'hearts_glow') {
      // Dramatic Rose-Pink Aurora bloom + swirling rose-gold stardust rising around the tree
      this.spawnBurst(new THREE.Vector3(0, 0.7, 0.5), 0xff85c0, 1.85);
    } else if (cfg.burstType === 'emerald_ripple') {
      // Dramatic emerald wave across water + jade-cyan stardust crown
      this.emeraldWaveProgress = 0.0;
      this.spawnBurst(new THREE.Vector3(0, 0.2, 0.4), 0x4ef7c4, 1.65);
    } else if (cfg.burstType === 'twin_meteors') {
      // Dramatic crisscrossing Twin Shooting Stars streaking high across the aurora!
      this.triggerTwinMeteors();
      this.spawnBurst(new THREE.Vector3(0, 1.6, 0.4), 0x8cc8ff, 1.55);
    } else if (cfg.burstType === 'warm_hearth') {
      // Sunset-amber aurora + warm hearth glow reflected on obsidian lake + rising fireflies
      this.targetHearthGlow = 1.0;
      this.spawnBurst(new THREE.Vector3(0, -0.3, 0.6), 0xffb86b, 1.75);
    } else if (cfg.burstType === 'champagne_burst') {
      // Radiant champagne-gold starburst above the Crown Star
      this.spawnBurst(new THREE.Vector3(0, 2.25, 0.3), 0xffe7a0, 2.1);
    } else {
      this.spawnBurst(new THREE.Vector3(0, 0.8, 0.4), 0x9ef7e8, 1.3);
    }
  }

  public launchInteractiveSkyMeteor(normX: number, normY: number): void {
    const m = this.skyMeteors[2];
    if (!m) return;
    const startX = (normX - 0.5) * 4.2 + (normX > 0.5 ? 1.2 : -1.2);
    const startY = 1.2 + normY * 2.2;
    const endX = startX + (normX > 0.5 ? -3.4 : 3.4);
    const endY = startY - 1.5;
    m.state.active = true;
    m.state.progress = 0;
    m.state.start.set(startX, startY, -1.6);
    m.state.end.set(endX, endY, -1.6);
    m.line.visible = true;
    m.head.visible = true;
  }

  public getStarScreenPosition(wishId: string): { x: number; y: number } | null {
    const node = this.starNodes.find((n) => n.wish.id === wishId);
    if (!node) return null;
    const wp = new THREE.Vector3();
    node.mesh.getWorldPosition(wp);
    const proj = wp.clone().project(this.camera);
    return {
      x: (proj.x * 0.5 + 0.5) * window.innerWidth,
      y: (-proj.y * 0.5 + 0.5) * window.innerHeight,
    };
  }

  public pulseStarArrival(wishId: string): void {
    const node = this.starNodes.find((n) => n.wish.id === wishId);
    if (!node) return;
    const wp = new THREE.Vector3();
    node.mesh.getWorldPosition(wp);
    this.spawnBurst(wp, new THREE.Color(node.wish.color).getHex(), 0.72);
  }

  public pulseEchoOnWish(wishId: string): void {
    const node = this.starNodes.find((n) => n.wish.id === wishId);
    if (node) {
      node.material.uniforms.uHasEcho.value = 1.0;
      const worldPos = new THREE.Vector3();
      node.mesh.getWorldPosition(worldPos);
      this.spawnBurst(worldPos, 0xffd28e, 0.85);
    } else {
      this.spawnBurst(new THREE.Vector3(0, 0.6, 0.6), 0xffd28e, 0.9);
    }
  }

  public spawnBurst(origin: THREE.Vector3, hexColor: number, power = 1.0): void {
    const posAttr = this.burstPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < this.burstVelocities.length; i++) {
      posAttr.setXYZ(i, origin.x, origin.y, origin.z);
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const spd = (0.45 + Math.random() * 1.45) * power;
      this.burstVelocities[i].set(
        Math.sin(phi) * Math.cos(theta) * spd,
        Math.cos(phi) * spd * 0.85 + 0.35,
        Math.sin(phi) * Math.sin(theta) * spd
      );
    }
    posAttr.needsUpdate = true;
    this.burstMat.color.setHex(hexColor);
    this.burstMat.opacity = 0.95;
    this.burstLife = 1.0;
    this.burstPoints.visible = true;
  }

  private triggerTwinMeteors(): void {
    const configs = [
      { s: new THREE.Vector3(-2.6, 2.9, -1.5), e: new THREE.Vector3(2.4, 0.8, -1.5) },
      { s: new THREE.Vector3(2.6, 3.1, -1.5), e: new THREE.Vector3(-2.4, 1.0, -1.5) },
    ];
    for (let i = 0; i < 2; i++) {
      const m = this.skyMeteors[i];
      if (!m) continue;
      m.state.active = true;
      m.state.progress = i * -0.15;
      m.state.start.copy(configs[i].s);
      m.state.end.copy(configs[i].e);
      m.line.visible = true;
      m.head.visible = true;
    }
  }

  public captureCanvasDataUrl(): string {
    this.renderer.render(this.scene, this.camera);
    return this.canvas.toDataURL('image/png');
  }

  // ============================================================================
  // INTERACTION EVENTS (TOUCH / DRAG / SPIN / TAP STAR)
  // ============================================================================

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
  }

  private onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, w > 1024 ? 1.5 : 1.75);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.skyMat.uniforms.uResolution.value.set(w, h);
    if (this.treeMat) this.treeMat.uniforms.uPixelRatio.value = dpr;
    this.updateCameraFraming();
  };

  private onPointerDown = (e: PointerEvent): void => {
    this.isPointerDown = true;
    this.pointerStartX = e.clientX;
    this.pointerStartY = e.clientY;
    this.pointerLastX = e.clientX;
    this.pointerMovedDist = 0;

    if (this.phase === 'interactive') {
      this.updateTouchRipple(e.clientX, e.clientY, 0.65);
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    // Subtle horizon parallax
    const nx = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
    this.targetTiltX = nx * 0.08;

    if (!this.isPointerDown) return;
    const dx = e.clientX - this.pointerLastX;
    this.pointerLastX = e.clientX;
    this.pointerMovedDist += Math.hypot(e.clientX - this.pointerStartX, e.clientY - this.pointerStartY) * 0.1;

    if (this.phase === 'interactive') {
      // Tactile music-box spin impulse!
      const impulse = (dx / Math.max(window.innerWidth, 320)) * 5.2;
      this.spinAngle += impulse;
      this.spinVelocity = THREE.MathUtils.clamp(impulse * 16.0, -5.5, 5.5);

      this.updateTouchRipple(e.clientX, e.clientY, 0.85);
      // Gentle stardust sound when stroking tree if there are no stars yet
      if (this.starNodes.length === 0 && performance.now() - this.lastDustSoundAt > 260 && Math.abs(dx) > 4) {
        this.lastDustSoundAt = performance.now();
        const normY = 1.0 - e.clientY / Math.max(window.innerHeight, 1);
        this.callbacks.onTreeDustTouched(normY);
      }
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (!this.isPointerDown) return;
    this.isPointerDown = false;

    const totalMove = Math.hypot(e.clientX - this.pointerStartX, e.clientY - this.pointerStartY);
    if (totalMove > 14) return; // Was a swipe/spin gesture, not a tap

    // Tap during intro / waiting seed -> start orchestral score & swirling tree bloom!
    if (this.phase === 'seed_waiting' || (this.phase === 'intro_meteor' && !this.introDeferred && this.elapsed - this.introOffsetElapsed > 0.7)) {
      this.callbacks.onSeedClicked();
      return;
    }

    // Tap during interactive phase -> hit-test 3D orbital star-bells, OR summon a shooting star in upper sky / ripple gold tree!
    if (this.phase === 'interactive') {
      if (this.starNodes.length > 0) {
        const hitWish = this.pickStarAtScreenPoint(e.clientX, e.clientY);
        if (hitWish) {
          this.callbacks.onStarTapped(hitWish);
          return;
        }
      }
      const normX = e.clientX / Math.max(window.innerWidth, 1);
      const normY = 1.0 - e.clientY / Math.max(window.innerHeight, 1);
      if (normY > 0.62) {
        // Tapping the northern aurora sky summons a live wishing shooting star!
        this.launchInteractiveSkyMeteor(normX, normY);
      } else {
        this.updateTouchRipple(e.clientX, e.clientY, 1.0);
      }
      this.callbacks.onTreeDustTouched(normY);
    }
  };

  private updateTouchRipple(clientX: number, clientY: number, strength: number): void {
    this.ndc.set(
      (clientX / window.innerWidth) * 2 - 1,
      -(clientY / window.innerHeight) * 2 + 1
    );
    this.raycaster.setFromCamera(this.ndc, this.camera);
    // Project onto plane z = 0.25
    const t = (0.25 - this.raycaster.ray.origin.z) / this.raycaster.ray.direction.z;
    if (t > 0) {
      this.touchPos3D.copy(this.raycaster.ray.origin).addScaledVector(this.raycaster.ray.direction, t);
      this.touchStrength = Math.max(this.touchStrength, strength);
    }
  }

  private pickStarAtScreenPoint(clientX: number, clientY: number): WishItem | null {
    // Screen-space closest-star hit testing with generous mobile finger radius (44px)
    // and front-hemisphere preference so users never accidentally tap a star behind the tree!
    let bestWish: WishItem | null = null;
    let bestScore = Infinity;
    const worldPos = new THREE.Vector3();
    const proj = new THREE.Vector3();

    for (const node of this.starNodes) {
      node.mesh.getWorldPosition(worldPos);
      proj.copy(worldPos).project(this.camera);
      const sx = (proj.x * 0.5 + 0.5) * window.innerWidth;
      const sy = (-proj.y * 0.5 + 0.5) * window.innerHeight;
      const distPx = Math.hypot(sx - clientX, sy - clientY);
      if (distPx < 48) {
        // Prefer front-facing stars (higher worldPos.z)
        const score = distPx - worldPos.z * 10;
        if (score < bestScore) {
          bestScore = score;
          bestWish = node.wish;
        }
      }
    }
    return bestWish;
  }

  // ============================================================================
  // MAIN 60FPS ANIMATION LOOP
  // ============================================================================

  private animate = (): void => {
    this.animFrameId = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;
    const introElapsed = this.introDeferred ? 0 : Math.max(0, this.elapsed - this.introOffsetElapsed);

    // 1. Update Sky & Dynamic Keyword Aurora Palette
    this.skyMat.uniforms.uTime.value = this.elapsed;
    if (this.auroraColorTimer > 0) {
      this.auroraColorTimer -= dt;
      if (this.auroraColorTimer <= 0) {
        this.targetAuroraPrimary.setRGB(...CHRISTMAS_THEME.magics.default.auroraPrimary);
        this.targetAuroraSecondary.setRGB(...CHRISTMAS_THEME.magics.default.auroraSecondary);
        this.targetHearthGlow = 0;
      }
    }
    this.currentAuroraPrimary.lerp(this.targetAuroraPrimary, dt * 1.4);
    this.currentAuroraSecondary.lerp(this.targetAuroraSecondary, dt * 1.4);
    this.skyMat.uniforms.uAuroraPrimary.value.copy(this.currentAuroraPrimary);
    this.skyMat.uniforms.uAuroraSecondary.value.copy(this.currentAuroraSecondary);

    this.currentHearthGlow = THREE.MathUtils.lerp(this.currentHearthGlow, this.targetHearthGlow, dt * 1.8);
    this.skyMat.uniforms.uHearthGlow.value = this.currentHearthGlow;

    if (this.emeraldWaveProgress >= 0) {
      this.emeraldWaveProgress += dt * 0.55;
      this.skyMat.uniforms.uEmeraldWave.value = this.emeraldWaveProgress;
      if (this.emeraldWaveProgress >= 1.0) {
        this.emeraldWaveProgress = -1;
        this.skyMat.uniforms.uEmeraldWave.value = -1;
      }
    }

    this.tiltX = THREE.MathUtils.lerp(this.tiltX, this.targetTiltX, dt * 3.0);
    this.parallaxX = THREE.MathUtils.lerp(this.parallaxX, this.tiltX * 1.6, dt * 2.5);
    this.skyMat.uniforms.uParallaxX.value = this.parallaxX;

    // 2. Act 0: Intro Swift Meteor -> Breathing Star Seed
    if (this.phase === 'intro_meteor') {
      const mStart = 0.35;
      const mDur = 0.85;
      if (introElapsed >= mStart && introElapsed <= mStart + mDur) {
        if (!this.meteorSfxFired) {
          this.meteorSfxFired = true;
          this.callbacks.onIntroMeteorStart?.();
        }
        this.introMeteorGroup.visible = true;
        const p = (introElapsed - mStart) / mDur;
        const ease = 1.0 - Math.pow(1.0 - p, 2.2);
        // Sweeping diagonal arc landing DIRECTLY ON the planetary Earth horizon arc crest!
        const x = THREE.MathUtils.lerp(2.45, 0.0, ease) + Math.sin(p * Math.PI) * 0.25;
        const y = THREE.MathUtils.lerp(3.55, this.horizonSeedY, ease) + Math.sin(p * Math.PI) * 0.42;
        const z = THREE.MathUtils.lerp(-1.2, 0.15, ease);
        this.introMeteorHead.position.set(x, y, z);
        this.introMeteorPosHistory.unshift(new THREE.Vector3(x, y, z));
        if (this.introMeteorPosHistory.length > 26) this.introMeteorPosHistory.pop();

        const attr = this.introMeteorTrail.geometry.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < 26; i++) {
          const pt = this.introMeteorPosHistory[Math.min(i, this.introMeteorPosHistory.length - 1)];
          attr.setXYZ(i, pt.x, pt.y, pt.z);
        }
        attr.needsUpdate = true;
      } else if (introElapsed > mStart + mDur) {
        this.introMeteorGroup.visible = false;
        this.phase = 'seed_waiting';
        this.seedGroup.position.set(0, this.horizonSeedY, 0.15);
        this.seedGroup.visible = true;
        this.skyMat.uniforms.uRippleTime.value = 0.0;
        this.callbacks.onIntroMeteorLand?.();
      }
    }

    if (this.skyMat.uniforms.uRippleTime.value >= 0) {
      this.skyMat.uniforms.uRippleTime.value += dt;
    }

    if (this.phase === 'seed_waiting') {
      this.seedMat.uniforms.uTime.value = this.elapsed;
      // Graceful breathing sparkle & scale pulse (no extra ring circles!)
      const pulse = 0.72 + 0.28 * Math.sin(this.elapsed * 3.1);
      const scaleBreath = 0.86 + 0.24 * (0.5 + 0.5 * Math.sin(this.elapsed * 3.1));
      this.seedMat.uniforms.uBloom.value = THREE.MathUtils.lerp(this.seedMat.uniforms.uBloom.value, pulse, dt * 5.0);
      this.seedCore.scale.setScalar(scaleBreath);
      this.seedMotes.rotation.y += dt * 0.9;
      (this.seedMotes.material as THREE.PointsMaterial).opacity = 0.65 * pulse;
    }

    // 3. Act 1 & Act 2: Audio-Locked Swirling Tree Choreography (0.0s -> 3.20s Climax -> 4.65s Ready)
    if (this.phase === 'building' || this.phase === 'interactive') {
      const audioTime = this.getAudioTimeFn ? this.getAudioTimeFn() : 0;
      const fallbackTime = this.elapsed - this.buildFallbackStart;
      const scoreTime = audioTime > 0.02 ? audioTime : fallbackTime;

      const climaxSec = CHRISTMAS_THEME.climaxDropSec; // 3.20s
      const buildP = Math.min(1.0, scoreTime / climaxSec);
      this.treeMat.uniforms.uBuild.value = buildP;
      // Smoothly deepen aurora directly behind the tree cone so the silver-diamond tree pops dramatically in 3D!
      this.skyMat.uniforms.uTreePresence.value = THREE.MathUtils.lerp(
        this.skyMat.uniforms.uTreePresence.value,
        buildP,
        dt * 2.8
      );
      (this.snowPoints.material as THREE.PointsMaterial).opacity = buildP * 0.22;

      // Climax hit at T = 3.20s!
      if (scoreTime >= climaxSec && !this.climaxTriggered) {
        this.climaxTriggered = true;
        this.climaxFlash = 1.0;
        this.spawnBurst(new THREE.Vector3(0, 2.26, 0.1), 0xfff1c4, 1.45);
        this.callbacks.onClimaxReached();
      }

      // Crown star spring bloom right on the 3.20s downbeat
      if (this.climaxTriggered) {
        const crownTarget = 1.0;
        this.crownStarMat.uniforms.uBloom.value = THREE.MathUtils.lerp(
          this.crownStarMat.uniforms.uBloom.value,
          crownTarget,
          dt * 6.5
        );
        this.skyMat.uniforms.uAuroraBoost.value = THREE.MathUtils.lerp(
          this.skyMat.uniforms.uAuroraBoost.value,
          0.35 + this.climaxFlash * 0.55,
          dt * 3.5
        );
      }

      // Unfurl the 3D Orbital Halo gracefully from T = 3.35s -> 4.55s
      if (scoreTime >= climaxSec + 0.12) {
        const haloP = Math.min(1.0, (scoreTime - (climaxSec + 0.12)) / 1.15);
        this.haloRibbonMat.uniforms.uReveal.value = haloP;
      }

      if (scoreTime >= climaxSec + 1.15 && !this.readyTriggered) {
        this.readyTriggered = true;
        this.phase = 'interactive';
        this.callbacks.onTreeReady();
      }
    }

    // 4. Update Tree, Spin Physics & Orbital Star-Bells
    this.climaxFlash = Math.max(0, this.climaxFlash - dt * 1.4);
    this.touchStrength = Math.max(0, this.touchStrength - dt * 2.4);

    if (this.phase === 'interactive') {
      // Smooth inertia + gentle auto-orbit music-box motion
      this.spinAngle += (this.baseAutoSpin + this.spinVelocity) * dt;
      this.spinVelocity *= Math.pow(0.14, dt); // Silky friction decay
      if (Math.abs(this.spinVelocity) < 0.005) this.spinVelocity = 0;
    } else if (this.phase === 'building') {
      this.spinAngle += 0.18 * dt;
    }

    this.treeMat.uniforms.uTime.value = this.elapsed;
    this.treeMat.uniforms.uSpinAngle.value = this.spinAngle;
    this.treeMat.uniforms.uTouchStrength.value = this.touchStrength;
    this.treeMat.uniforms.uClimaxFlash.value = this.climaxFlash;
    this.crownStarMat.uniforms.uTime.value = this.elapsed;

    // Rotate orbital halo group smoothly with spinAngle
    this.haloGroup.rotation.y = this.spinAngle;
    this.haloRibbonMat.uniforms.uTime.value = this.elapsed;
    this.haloRibbonMat.uniforms.uSpinSpeed.value = Math.min(2.0, Math.abs(this.spinVelocity));

    this.updateStarBells();
    this.updateFlyingComet(dt);
    this.updateParticlesAndSkyMeteors(dt);

    // Subtle camera breathing & pointer parallax
    this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, this.tiltX * 1.5, dt * 3.0);
    this.camera.lookAt(0, 0.1, 0);

    this.renderer.render(this.scene, this.camera);
  };

  private updateStarBells(): void {
    const haloReveal = this.haloRibbonMat.uniforms.uReveal.value;
    const worldPos = this._tmpVecA;
    const invParentQuat = this._tmpQuat.copy(this.haloGroup.quaternion).invert();
    let bestFrontNode: StarBellNode | null = null;
    let bestFrontScore = 0.86; // Must be clearly facing front center
    const currentRev = Math.floor(Math.abs(this.spinAngle) / (Math.PI * 2));

    for (const node of this.starNodes) {
      // Reveal each star as the orbital ribbon sweeps past its position!
      const starReveal = THREE.MathUtils.smoothstep(haloReveal, node.tCurve - 0.08, node.tCurve + 0.04);
      node.mesh.visible = starReveal > 0.01;
      if (!node.mesh.visible) continue;

      // TRUE WORLD-SPACE BILLBOARDING: cancel haloGroup's Y-spin so the crystal star NEVER turns sideways like a flat card!
      node.mesh.quaternion.copy(invParentQuat).multiply(this.camera.quaternion);
      // Gentle living bobbing on pre-cached orbital curve anchor (zero per-frame Catmull-Rom recalculation!)
      node.mesh.position.set(
        node.basePt.x,
        node.basePt.y + Math.sin(this.elapsed * 2.2 + node.tCurve * 15.0) * 0.024,
        node.basePt.z
      );

      node.mesh.getWorldPosition(worldPos);
      const radialLen = Math.max(0.001, Math.hypot(worldPos.x, worldPos.z));
      // frontCos = 1 when directly in front of the tree facing the viewer, -1 behind
      const frontCos = worldPos.z / radialLen;
      const focus = Math.pow(Math.max(0, frontCos), 3.0);

      // Depth-aware scale & brightness: unmistakable sparkle across full orbit, blazing jewel in front!
      const scale = (0.82 + focus * 0.56) * starReveal;
      node.mesh.scale.setScalar(scale);

      // Seamless behind-the-tree batch rotation once tree exceeds 32 wishes (auto-pulls fresh backend batches too!)
      if (
        (this.allWishesPool.length > MAX_ORBITAL_STARS || this.totalWishCount > this.allWishesPool.length) &&
        frontCos < -0.72 &&
        currentRev > node.lastSwapRev &&
        !this.pinnedWishIds.has(node.wish.id)
      ) {
        const nextWish = this.pickNextRotatingWish();
        if (nextWish) {
          node.wish = nextWish;
          node.material.uniforms.uColor.value.set(nextWish.color);
          node.material.uniforms.uHasEcho.value = nextWish.echoes.length > 0 ? 1.0 : 0.0;
          node.material.uniforms.uIsPrivate.value = nextWish.isPrivate ? 1.0 : 0.0;
        }
        node.lastSwapRev = currentRev;
      }

      const depthAlpha = THREE.MathUtils.lerp(0.45, 1.0, THREE.MathUtils.smoothstep(frontCos, -0.5, 0.65)) * starReveal;
      node.material.uniforms.uTime.value = this.elapsed;
      node.material.uniforms.uFocus.value = focus;
      node.material.uniforms.uDepthAlpha.value = depthAlpha;

      if (frontCos > bestFrontScore) {
        bestFrontScore = frontCos;
        bestFrontNode = node;
      }
    }

    // Notify controller when a new star sweeps into the front center spotlight!
    const nextFocusId = bestFrontNode ? bestFrontNode.wish.id : null;
    if (nextFocusId !== this.currentFocusedId) {
      this.currentFocusedId = nextFocusId;
      if (bestFrontNode && this.phase === 'interactive') {
        const isUserSpinning = Math.abs(this.spinVelocity) > 0.25 || this.isPointerDown;
        this.callbacks.onStarFocused(bestFrontNode.wish, isUserSpinning);
      } else {
        this.callbacks.onStarFocused(null, false);
      }
    }
  }

  private updateFlyingComet(dt: number): void {
    if (!this.flyingComet.active) return;
    this.flyingComet.progress += dt * 0.92;
    const p = Math.min(1.0, this.flyingComet.progress);
    const ease = 1.0 - Math.pow(1.0 - p, 3.0);

    const targetLocal = this.haloCurve.getPointAt(this.flyingComet.targetT);
    const targetWorld = targetLocal.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), this.spinAngle);

    // Sweeping upward spiral arc from bottom launchpad onto the orbital halo
    const start = new THREE.Vector3(0, -2.5, 2.2);
    const swirlAngle = (1.0 - ease) * Math.PI * 2.2;
    const pos = new THREE.Vector3().lerpVectors(start, targetWorld, ease);
    pos.x += Math.sin(swirlAngle) * (1.0 - ease) * 1.1;
    pos.z += Math.cos(swirlAngle) * (1.0 - ease) * 0.65;

    this.flyingCometMesh.position.copy(pos);
    this.flyingCometMesh.quaternion.copy(this.camera.quaternion);
    this.flyingCometMesh.scale.setScalar(1.35 - ease * 0.35);
    this.flyingCometMat.uniforms.uTime.value = this.elapsed;

    if (p >= 1.0) {
      this.flyingComet.active = false;
      this.flyingCometMesh.visible = false;
      this.spawnBurst(targetWorld, this.flyingComet.color.getHex(), 1.1);
      const cb = this.flyingComet.onArrive;
      this.flyingComet.onArrive = undefined;
      cb?.();
    }
  }

  private updateParticlesAndSkyMeteors(dt: number): void {
    // Gentle snow / frost drift
    const sAttr = this.snowPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < sAttr.count; i++) {
      let y = sAttr.getY(i) - dt * (0.14 + (i % 5) * 0.03);
      let x = sAttr.getX(i) + Math.sin(this.elapsed * 0.6 + i) * dt * 0.08;
      if (y < -2.2) {
        y = 3.4;
        x = (Math.random() - 0.5) * 9.0;
      }
      sAttr.setXYZ(i, x, y, sAttr.getZ(i));
    }
    sAttr.needsUpdate = true;

    // Celebratory burst particles
    if (this.burstLife > 0) {
      this.burstLife = Math.max(0, this.burstLife - dt * 0.62);
      const bAttr = this.burstPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < this.burstVelocities.length; i++) {
        const v = this.burstVelocities[i];
        v.multiplyScalar(Math.pow(0.28, dt));
        v.y -= dt * 0.16;
        bAttr.setXYZ(i, bAttr.getX(i) + v.x * dt, bAttr.getY(i) + v.y * dt, bAttr.getZ(i) + v.z * dt);
      }
      bAttr.needsUpdate = true;
      this.burstMat.opacity = this.burstLife * 0.92;
      if (this.burstLife <= 0) this.burstPoints.visible = false;
    }

    // Twin sky meteors ("想念")
    for (const m of this.skyMeteors) {
      if (!m.state.active) continue;
      m.state.progress += dt * 0.85;
      if (m.state.progress < 0) continue;
      const p = Math.min(1.0, m.state.progress);
      const headPos = this._tmpVecA.lerpVectors(m.state.start, m.state.end, p);
      const tailPos = this._tmpVecB.lerpVectors(m.state.start, m.state.end, Math.max(0, p - 0.22));
      const attr = m.line.geometry.getAttribute('position') as THREE.BufferAttribute;
      attr.setXYZ(0, tailPos.x, tailPos.y, tailPos.z);
      attr.setXYZ(1, headPos.x, headPos.y, headPos.z);
      attr.needsUpdate = true;
      m.head.position.copy(headPos);
      const alpha = Math.sin(p * Math.PI);
      (m.line.material as THREE.LineBasicMaterial).opacity = alpha * 0.85;
      (m.head.material as THREE.MeshBasicMaterial).opacity = alpha;
      if (p >= 1.0) {
        m.state.active = false;
        m.line.visible = false;
        m.head.visible = false;
      }
    }
  }

  public dispose(): void {
    cancelAnimationFrame(this.animFrameId);
    window.removeEventListener('resize', this.onResize);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    this.renderer.dispose();
  }
}
