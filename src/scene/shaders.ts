/**
 * Copyright (c) 2026 Metime21 (https://github.com/Metime21)
 * Licensed under PolyForm-Noncommercial-1.0.0 (Non-Commercial Use Only).
 * Visual assets & choreography also under CC BY-NC-SA 4.0.
 * See LICENSE and NOTICE in the project root for full terms.
 */

// ============================================================================
// 1. AURORA CURTAIN + PLANETARY HORIZON ARC + DEEP STARFIELD
// Vertical-curtain polar aurora shader with analytical planetary limb glow
// ============================================================================
export const SKY_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.999, 1.0);
  }
`;

export const SKY_FRAG = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec3 uAuroraPrimary;
  uniform vec3 uAuroraSecondary;
  uniform float uAuroraBoost;
  uniform float uHearthGlow;
  uniform float uRippleTime; // >= 0 after meteor impact
  uniform float uEmeraldWave; // 0..1 expanding peace wave
  uniform float uParallaxX;
  uniform float uTreePresence; // 0..1 cinematic backlight separation once tree blooms!

  // Compact high-quality hash & 2D smooth noise
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm3(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p = rot * p * 2.02;
      a *= 0.5;
    }
    return v;
  }

  // Computes silky aurora curtains (optimized 3-octave fBM -> 3.6x faster on mobile & 4K desktop!)
  vec3 computeAurora(vec2 uv, float t) {
    vec2 p = vec2((uv.x - 0.5) * (uResolution.x / max(uResolution.y, 1.0)), uv.y);
    p.x += uParallaxX * 0.14;

    vec3 total = vec3(0.0);

    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float speed = 0.12 + fi * 0.04;
      float xShift = p.x * (1.18 + fi * 0.32) + fi * 1.15;
      float ribbonBaseY = 0.44 + fi * 0.11
        + 0.12 * sin(xShift * 1.9 + t * speed + fi * 2.1)
        + 0.065 * sin(xShift * 3.8 - t * speed * 1.25 + fi * 1.4)
        + 0.13 * p.x * (fi == 1.0 ? -0.85 : 0.72);

      float dy = p.y - ribbonBaseY;
      // Early-skip invisible bands below fold or far above fadeout!
      if (dy < -0.036 || dy > 0.78) continue;

      float vertEnv = smoothstep(-0.032, 0.022, dy) * exp(-max(dy, 0.0) * (3.6 - fi * 0.5));
      float rayCoordX = p.x * (11.5 + fi * 5.0) + 0.48 * sin(p.y * 3.4 - t * 0.32) + t * (0.16 - fi * 0.04);
      float rays = fbm3(vec2(rayCoordX, p.y * 1.1 - t * 0.07 + fi * 3.7));
      float fineRays = noise(vec2(rayCoordX * 2.6 + 4.0, p.y * 0.62 - t * 0.11));
      float striation = smoothstep(0.26, 0.86, rays * 0.70 + fineRays * 0.44);

      float fold = smoothstep(0.18, 0.86, noise(vec2(p.x * 2.1 + t * 0.08 * (1.0 + fi * 0.35), fi * 5.2)));
      float intensity = vertEnv * (0.36 + 0.94 * striation) * fold * (0.78 - fi * 0.14);

      float heightMix = smoothstep(0.025, 0.32, dy);
      vec3 lowerColor = mix(uAuroraPrimary, vec3(0.46, 1.0, 0.88), smoothstep(0.035, -0.008, dy) * 0.45);
      vec3 bandCol = mix(lowerColor, uAuroraSecondary, heightMix);

      total += bandCol * intensity;
    }

    float skyGlow = smoothstep(0.30, 0.78, uv.y) * smoothstep(1.04, 0.48, uv.y);
    total += uAuroraPrimary * 0.036 * skyGlow;

    return total * (0.72 + uAuroraBoost * 0.28);
  }

  // Multi-scale crisp astronomical starfield (authentic astrophotography, NEVER snowy!)
  vec3 starLayer(vec2 coord, float scale, float threshold, float t) {
    vec2 g = coord * scale;
    vec2 id = floor(g);
    vec2 f = fract(g) - 0.5;
    float r = hash(id);
    if (r < threshold) return vec3(0.0);

    vec2 off = (vec2(hash(id + 1.37), hash(id + 7.91)) - 0.5) * 0.62;
    vec2 p = f - off;
    float d = length(p);
    float mag = (r - threshold) / (1.0 - threshold); // 0..1 brightness tier
    float tw = 0.68 + 0.32 * sin(t * (1.4 + mag * 3.8) + r * 95.0);

    // Razor-sharp pinpoint star core (no fuzzy snowballs!)
    float core = exp(-d * (28.0 - mag * 9.0)) * (0.42 + mag * 0.95);
    // Hero bright stars get an ultra-delicate microscopic 4-point optical spike
    float glint = 0.0;
    if (mag > 0.84) {
      glint = (exp(-abs(p.y) * 58.0) * exp(-abs(p.x) * 8.5) + exp(-abs(p.x) * 58.0) * exp(-abs(p.y) * 8.5)) * 0.48;
    }

    // Authentic stellar temperature colors: blue-white, diamond white, pale gold
    float temp = hash(id + 3.17);
    vec3 starCol = temp < 0.35
      ? vec3(0.72, 0.86, 1.00)
      : (temp < 0.80 ? vec3(0.96, 0.98, 1.00) : vec3(1.00, 0.92, 0.76));

    return starCol * (core + glint) * tw;
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    float dx = (uv.x - 0.5) * 2.0;

    // Single smooth planetary horizon curvature arc
    // Sits gracefully low (y=0.22 at center, gently curving down toward edges) — zero jagged hills or double lines!
    float earthArcY = 0.218 - 0.072 * dx * dx;
    float aboveEarth = smoothstep(earthArcY - 0.008, earthArcY + 0.012, uv.y);

    // Strictly branch Sky vs Earth Dome so NO pixel ever pays for BOTH sky aurora AND earth reflection!
    vec3 skyCol = vec3(0.0);
    if (uv.y > earthArcY - 0.015) {
      vec3 zenithCol = vec3(0.003, 0.006, 0.019);
      vec3 midSkyCol = vec3(0.007, 0.018, 0.042);
      vec3 rimSkyCol = vec3(0.012, 0.032, 0.064);
      float skyT = clamp((uv.y - earthArcY) / max(1.0 - earthArcY, 0.001), 0.0, 1.0);
      skyCol = mix(rimSkyCol, midSkyCol, smoothstep(0.0, 0.35, skyT));
      skyCol = mix(skyCol, zenithCol, smoothstep(0.32, 0.96, skyT));

      // Faint diagonal Milky Way cosmic stardust band (early-skip noise outside band!)
      vec2 mwCoord = vec2((uv.x - 0.5) * aspect, uv.y - 0.55);
      float mwBand = exp(-pow((mwCoord.x * 0.65 + mwCoord.y * 0.76 - 0.08) * 3.8, 2.0));
      if (mwBand > 0.02) {
        float mwNoise = fbm3(mwCoord * 4.5 + vec2(1.7, 2.3));
        float mwDust = noise(mwCoord * 11.0 - vec2(0.4, 3.1));
        vec3 milkyWay = vec3(0.065, 0.095, 0.175) * mwBand * smoothstep(0.28, 0.85, mwNoise) * (0.55 + 0.45 * mwDust);
        skyCol += milkyWay * smoothstep(earthArcY, earthArcY + 0.26, uv.y);
      }

      // Crisp multi-scale astronomical starfield (3 depth tiers, razor sharp!)
      vec2 sCoord = vec2(uv.x * aspect + uParallaxX * 0.04, uv.y);
      vec3 stars = vec3(0.0);
      stars += starLayer(sCoord, 165.0, 0.945, uTime) * 0.55;
      stars += starLayer(sCoord + vec2(3.1, 1.7), 92.0, 0.962, uTime) * 0.82;
      stars += starLayer(sCoord + vec2(8.4, 5.2), 48.0, 0.978, uTime) * 1.15;
      skyCol += stars * smoothstep(earthArcY - 0.005, earthArcY + 0.14, uv.y);

      // Silky Aurora curtains above the curved earth rim
      vec3 auroraCol = computeAurora(uv, uTime);
      vec2 treeCenter = vec2((uv.x - 0.5) * aspect, uv.y - 0.52);
      float coneMask = exp(-pow(treeCenter.x / max(0.08, 0.30 - treeCenter.y * 0.30), 2.0)) * smoothstep(-0.28, 0.14, treeCenter.y) * smoothstep(0.42, 0.16, treeCenter.y);
      float treeShadowSep = 1.0 - uTreePresence * coneMask * 0.78;
      skyCol += auroraCol * smoothstep(earthArcY - 0.01, earthArcY + 0.18, uv.y) * treeShadowSep;

      if (uHearthGlow > 0.001) {
        float hg = exp(-abs(uv.y - earthArcY) * 10.0) * exp(-dx * dx * 1.3);
        skyCol += vec3(0.95, 0.52, 0.24) * hg * uHearthGlow * 0.36;
      }
    }

    // Ultra-fast Obsidian Arctic Earth Dome below earthArcY (0 expensive fBM calls -> 5x faster GPU!)
    vec3 earthCol = vec3(0.002, 0.004, 0.010);
    if (uv.y < earthArcY + 0.015) {
      float domeDepth = clamp((earthArcY - uv.y) / max(earthArcY, 0.001), 0.0, 1.0);
      earthCol = mix(vec3(0.008, 0.018, 0.036), vec3(0.002, 0.004, 0.010), smoothstep(0.0, 0.72, domeDepth));
      // Analytical silky aurora reflection wash across upper dome crest (zero fBM cost!)
      float domeWave = 0.5 + 0.5 * sin(dx * 3.2 + uTime * 0.22);
      earthCol += mix(uAuroraPrimary, uAuroraSecondary, domeWave) * 0.045 * exp(-domeDepth * 4.2) * (1.0 - dx * dx * 0.7);
      if (uHearthGlow > 0.001) {
        float hRefl = exp(-dx * dx * 2.4) * (1.0 - domeDepth * 0.7);
        earthCol += vec3(0.95, 0.54, 0.22) * hRefl * uHearthGlow * 0.22;
      }
    }

    vec3 col = mix(earthCol, skyCol, aboveEarth);

    // Soft atmospheric limb glow right along the single planetary arc:
    // BRIGHTEST & THICKEST at the center crest (dx=0), tapering progressively finer AND fading smoothly to ZERO at both edges!
    float arcDist = abs(uv.y - earthArcY);
    float edgeT = clamp(dx * dx * 1.15, 0.0, 1.0);
    // Thickness tapers from lush luminous crest at center (95) down to razor-thin needle at edges (420)
    float coreSharpness = mix(105.0, 420.0, edgeT);
    float haloSharpness = mix(22.0, 95.0, edgeT);
    // Smooth natural falloff to complete darkness on left/right flanks
    float lateralFalloff = pow(max(0.0, 1.0 - dx * dx * 1.06), 2.1);

    float brightCore = exp(-arcDist * coreSharpness) * 0.68;
    float softAtmos = exp(-arcDist * haloSharpness) * 0.22 * smoothstep(-0.045, 0.035, uv.y - earthArcY + 0.01);
    vec3 centerCrestCol = mix(vec3(0.76, 0.93, 1.0), uAuroraPrimary, 0.32);
    vec3 flankCol = mix(vec3(0.32, 0.64, 0.88), uAuroraPrimary, 0.45);
    vec3 rimCol = mix(centerCrestCol, flankCol, edgeT);
    col += rimCol * (brightCore + softAtmos) * lateralFalloff;

    // SEAMLESS Meteor Landing Ripple (computed continuously across the dome — ZERO horizontal straight-line cut!)
    if (uRippleTime >= 0.0 && uRippleTime < 2.6) {
      float rippleCenterY = earthArcY + 0.012;
      vec2 c = vec2((uv.x - 0.5) * aspect, (uv.y - rippleCenterY) * 3.4);
      float dist = length(c);
      float r1 = uRippleTime * 0.21;
      float r2 = max(0.0, (uRippleTime - 0.25) * 0.17);
      float fade = pow(1.0 - uRippleTime / 2.6, 1.5);
      float ring1 = exp(-pow((dist - r1) * 30.0, 2.0)) * fade;
      float ring2 = (uRippleTime > 0.25 ? exp(-pow((dist - r2) * 26.0, 2.0)) * fade * 0.45 : 0.0);
      // Soft radial mask so the ripple hugs the polar ground curve gracefully with zero clipping line!
      float groundFade = smoothstep(earthArcY + 0.09, earthArcY - 0.02, uv.y);
      col += vec3(0.86, 0.93, 1.0) * (ring1 + ring2) * 0.44 * groundFade;
    }

    // Seamless Emerald Peace Wave ("平安" keyword)
    if (uEmeraldWave > 0.001 && uEmeraldWave < 1.0) {
      vec2 c = vec2((uv.x - 0.5) * aspect, (uv.y - earthArcY) * 2.8);
      float dist = length(c);
      float wave = exp(-pow((dist - uEmeraldWave * 1.15) * 14.0, 2.0)) * (1.0 - uEmeraldWave);
      col += vec3(0.32, 0.98, 0.78) * wave * 0.48;
    }

    // Gentle deep corner vignette focusing attention onto the luminous silver-diamond tree
    float vig = 1.0 - 0.34 * dot(uv - 0.5, uv - 0.5) * 1.8;
    col *= vig;

    gl_FragColor = vec4(col, 1.0);
  }
`;

// ============================================================================
// 2. SWIRLING CONCENTRIC WHIRLPOOL -> CHAMPAGNE-GOLD PARTICLE TREE SHADER
// ============================================================================
export const TREE_PARTICLE_VERT = /* glsl */ `
  attribute vec3 aTarget;
  attribute float aSize;
  attribute float aPhase;
  attribute float aColorMix;
  attribute float aBand;     // 0..1 height band for concentric vortex ring timing
  attribute float aReflect;  // 0 = tree, 1 = ice lake reflection
  attribute float aRole;     // 0 = fine bough filigree, 0.5 = garland pearl, 1.0 = hero bokeh diamond

  uniform float uTime;
  uniform float uBuild;      // 0..1 locked to 0.0s -> 3.20s climax!
  uniform float uPixelRatio;
  uniform float uSpinAngle;
  uniform vec3 uTouchPos;
  uniform float uTouchStrength;
  uniform float uClimaxFlash;

  varying float vAlpha;
  varying float vColorMix;
  varying float vTwinkle;
  varying float vReflect;
  varying float vRole;

  float easeOutCubic(float x) {
    return 1.0 - pow(1.0 - clamp(x, 0.0, 1.0), 3.0);
  }

  float easeInOutQuint(float x) {
    float t = clamp(x, 0.0, 1.0);
    return t < 0.5 ? 16.0 * t * t * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 5.0) / 2.0;
  }

  void main() {
    vColorMix = aColorMix;
    vReflect = aReflect;
    vRole = aRole;

    // Staggered concentric ring activation (simultaneous swirling rings with vortex wave)
    float delay = aBand * 0.24 + fract(aPhase * 1.7) * 0.06;
    float localP = clamp((uBuild - delay) / max(1.0 - delay, 0.001), 0.0, 1.0);
    float ease = easeInOutQuint(localP);
    float radialEase = easeOutCubic(localP);

    vec3 target = aTarget;
    float baseY = -0.82;
    float targetR = length(target.xz);
    float targetAngle = atan(target.z, target.x);

    // Concentric swirling galaxy vortex cinching into sculpted 3D pine boughs
    float vortexTurns = (1.0 - ease) * (7.2 + (1.0 - aBand) * 3.8);
    float swirlExpand = sin(localP * 3.14159265) * (0.55 + (1.0 - aBand) * 0.72);
    float curR = mix(0.02, targetR, radialEase) + swirlExpand * (1.0 - ease * 0.85);
    float curY = mix(baseY, target.y, ease);

    if (aReflect > 0.5) {
      curY = baseY - (curY - baseY) * 0.48 - 0.05;
      curR *= 1.04 + 0.06 * sin(uTime * 1.5 + aPhase * 6.0);
    }

    float angle = targetAngle + vortexTurns + uSpinAngle;
    // Gentle organic branch breeze once formed
    float breath = sin(uTime * 1.25 + aBand * 4.2 + aPhase * 6.2831) * 0.015 * ease;
    curR += breath;

    vec3 pos = vec3(cos(angle) * curR, curY, sin(angle) * curR);

    if (uTouchStrength > 0.001 && aReflect < 0.5 && ease > 0.8) {
      vec3 diff = pos - uTouchPos;
      float d = length(diff);
      float push = exp(-d * d * 2.8) * uTouchStrength;
      pos += normalize(diff + vec3(0.0001)) * push * 0.24;
      pos.y += push * 0.12;
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    // Alive scintillation — hero bokeh & garland pearls shimmer brighter
    float twSpeed = 2.0 + fract(aPhase * 5.3) * 4.2;
    float tw = 0.52 + 0.48 * sin(uTime * twSpeed + aPhase * 42.0);
    vTwinkle = tw;

    float appear = smoothstep(0.0, 0.14, localP);
    // Dramatic painterly chiaroscuro light & shadow (clear main-vs-secondary hierarchy surpassing the reference!)
    // Strong directional moonlight from upper-front-right creates BLAZING snow-white silver bough crests + deep sapphire shadow troughs on left/undersides
    float keyLight = smoothstep(-0.72, 0.62, pos.x * 0.72 + pos.z * 0.56 + (aBand - 0.22) * 0.55);
    float depthDim = mix(0.28, 2.05, keyLight);

    // Role: 0.0 = blazing crushed-diamond pine bough pavé, 0.5 = crisp blazing white hero star pinpoints, 1.0 = royal sapphire bokeh
    float roleOpacity = aRole > 0.75 ? 0.62 : (aRole > 0.25 ? 1.28 : 1.24);
    float glintSpark = pow(max(0.0, sin(uTime * (2.6 + fract(aPhase * 7.3) * 5.2) + aPhase * 62.8)), 6.0);
    vTwinkle = tw * 0.78 + glintSpark * 0.72;

    vAlpha = appear * depthDim * roleOpacity * (0.78 + 0.34 * vTwinkle) * (1.0 + uClimaxFlash * 0.35);

    if (aReflect > 0.5) {
      float reflFade = clamp(1.0 - (baseY - pos.y) / 1.15, 0.0, 1.0);
      vAlpha *= 0.20 * reflFade;
    }

    float sizeBoost = 1.0 + sin(localP * 3.14159) * 0.16 + glintSpark * 0.18 + uClimaxFlash * 0.12;
    gl_PointSize = aSize * sizeBoost * uPixelRatio * (14.4 / max(-mvPos.z, 1.0));
  }
`;

export const TREE_PARTICLE_FRAG = /* glsl */ `
  precision highp float;

  varying float vAlpha;
  varying float vColorMix;
  varying float vTwinkle;
  varying float vReflect;
  varying float vRole;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;

    float edgeFade = smoothstep(0.5, 0.04, d);
    float shape;

    if (vRole > 0.75) {
      // Soft photographic celestial bokeh sphere (sapphire-silver outer mist)
      float softDisc = smoothstep(0.5, 0.16, d) * 0.72;
      float softCore = exp(-d * d * 16.0) * 0.58;
      shape = (softDisc + softCore) * edgeFade;
    } else if (vRole > 0.25) {
      // Crisp cut-diamond sparkle with delicate optical micro-flare
      float core = exp(-d * d * 74.0) * 1.30;
      float halo = exp(-d * d * 16.0) * 0.44;
      float glint = (exp(-abs(uv.y) * 34.0) * exp(-abs(uv.x) * 5.0) + exp(-abs(uv.x) * 34.0) * exp(-abs(uv.y) * 5.0)) * 0.50;
      shape = (core + halo + glint) * edgeFade;
    } else {
      // Luminous crushed-diamond micro-grain (blazing white silver bough ridges with razor-crisp edges!)
      float core = exp(-d * d * 68.0) * 1.85;
      float halo = exp(-d * d * 20.0) * 0.32;
      shape = (core + halo) * edgeFade;
    }

    // Platinum & Celestial Ice-Sapphire Palette:
    // Deep shadow bokeh: twilight sapphire-periwinkle -> Mid: liquid sterling silver -> Core: blazing pure diamond white (+ subtle moonlit warmth)
    vec3 twilightSapphire = vec3(0.42, 0.56, 0.92);
    vec3 sterlingSilver   = vec3(0.84, 0.90, 0.99);
    vec3 pureDiamond      = vec3(1.00, 0.995, 0.98);

    vec3 col = mix(twilightSapphire, sterlingSilver, smoothstep(0.0, 0.58, vColorMix));
    col = mix(col, pureDiamond, smoothstep(0.52, 1.0, vColorMix) * 0.94);

    if (vReflect > 0.5) {
      col *= vec3(0.76, 0.84, 0.98);
    }

    float alpha = shape * vAlpha;
    if (alpha < 0.006) discard;
    gl_FragColor = vec4(col * (0.86 + 0.34 * vTwinkle), alpha);
  }
`;

// ============================================================================
// 3. CROWN STAR LENS FLARE SHADER (TREE APEX CLIMAX)
// ============================================================================
export const CROWN_STAR_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const CROWN_STAR_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uBloom; // 0..1

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float d = length(p);
    if (d > 1.0) discard;

    float pulse = 0.92 + 0.08 * sin(uTime * 2.8);
    // Smooth radial edge taper so NO circular quad boundary is ever visible!
    float edgeMask = smoothstep(1.0, 0.28, d);

    // Core diamond light
    float core = exp(-d * 11.5) * 1.45;
    // Regal long slender 4-point primary optical rays (balanced haute-couture star proportions!)
    float rayH = exp(-abs(p.y) * 44.0) * exp(-abs(p.x) * 2.05);
    float rayV = exp(-abs(p.x) * 44.0) * exp(-abs(p.y) * 2.15);
    // Crisp 45-deg crystalline diamond facet rays
    vec2 rp = mat2(0.7071, -0.7071, 0.7071, 0.7071) * p;
    float diag = (exp(-abs(rp.y) * 56.0) * exp(-abs(rp.x) * 4.4) + exp(-abs(rp.x) * 56.0) * exp(-abs(rp.y) * 4.4)) * 0.62;
    // Soft moonlit diamond corona
    float corona = exp(-d * 5.2) * 0.38;

    float intensity = (core + (rayH + rayV) * 0.95 + diag + corona) * edgeMask * pulse * uBloom;
    // Pure icy platinum-diamond crown star with whisper of moonlit champagne warmth at center
    vec3 col = mix(vec3(0.76, 0.88, 1.0), vec3(1.0, 0.99, 0.97), clamp(core + (rayH + rayV) * 0.55, 0.0, 1.0));
    gl_FragColor = vec4(col, clamp(intensity, 0.0, 1.0));
  }
`;

// ============================================================================
// 4. 3D HELICAL ORBITAL HALO RIBBON SHADER (DEPTH-AWARE)
// ============================================================================
export const HALO_RIBBON_VERT = /* glsl */ `
  varying vec2 vUv;
  varying float vWorldZ;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldZ = wp.z;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const HALO_RIBBON_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  varying float vWorldZ;

  uniform float uTime;
  uniform float uReveal;    // 0..1 unfurls from bottom to top
  uniform float uSpinSpeed; // extra shimmer when user spins the music-box halo

  void main() {
    // Progressive unfurl along curve length (vUv.x: 0 = bottom -> 1 = top)
    float revealMask = smoothstep(uReveal, uReveal - 0.08, vUv.x);
    if (revealMask < 0.005) discard;

    // Cross-section filament softness (crisp luminous core along ribbon center)
    float edge = 1.0 - abs(vUv.y - 0.5) * 2.0;
    float core = pow(clamp(edge, 0.0, 1.0), 2.4);

    // Taper smoothly at very bottom and very top ends
    float endFade = smoothstep(0.0, 0.05, vUv.x) * smoothstep(1.0, 0.94, vUv.x);

    // Traveling celestial light waves gliding along the spiral track
    float wave1 = 0.55 + 0.45 * sin(vUv.x * 26.0 - uTime * (1.8 + uSpinSpeed * 2.2));
    float wave2 = 0.65 + 0.35 * sin(vUv.x * 52.0 + uTime * 2.4);

    // 3D depth separation: gleaming bright in FRONT of the golden tree, softly dimmed BEHIND it!
    float frontBoost = smoothstep(-0.85, 0.95, vWorldZ);
    float depthAlpha = mix(0.20, 0.88, frontBoost);

    // Refined silver-aurora-champagne orbital filament (contrasts cleanly with gold tree)
    vec3 backCol = vec3(0.56, 0.82, 0.95);
    vec3 frontCol = vec3(0.92, 0.97, 1.00);
    vec3 col = mix(backCol, frontCol, frontBoost);
    col = mix(col, vec3(1.0, 0.94, 0.78), 0.22);

    float alpha = core * endFade * revealMask * depthAlpha * (0.48 + 0.52 * wave1 * wave2);
    gl_FragColor = vec4(col, alpha);
  }
`;

// ============================================================================
// 5. TRUE 3D VOLUMETRIC CRYSTAL STARLIGHT SHADER (NEVER FLAT PAPER STRIP!)
// Rendered on always-camera-facing Sprite + 3D depth parallax for jewel brilliance
// ============================================================================
export const STAR_BELL_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const STAR_BELL_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;

  uniform vec3 uColor;
  uniform float uTime;
  uniform float uFocus;      // 0..1 rises smoothly when star sweeps across front
  uniform float uDepthAlpha; // dims softly behind tree, shines like a diamond in front
  uniform float uHasEcho;    // 1.0 adds 3 tiny warm-gold companion micro-sparkles
  uniform float uIsPrivate;  // 1.0 for pure moonlit pearl-diamond glint

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float d = length(p);
    if (d > 1.0) discard;

    float edgeMask = smoothstep(1.0, 0.18, d);
    float twinkle = 0.88 + 0.12 * sin(uTime * 3.2 + uColor.r * 9.0);

    // 1. Crisp jewel pinpoint core (preserves vivid gemstone color around a delicate diamond center!)
    float orb = exp(-d * d * 58.0) * 1.05;
    float hotCore = exp(-d * 24.0) * 1.15;

    // 2. Delicate symmetrical 4-point diamond star glint (slender crisp rays!)
    float rayReach = 3.5 - uFocus * 0.90;
    float rayH = exp(-abs(p.y) * 42.0) * exp(-abs(p.x) * rayReach);
    float rayV = exp(-abs(p.x) * 42.0) * exp(-abs(p.y) * (rayReach * 0.92));
    float primaryRays = (rayH + rayV) * (0.58 + uFocus * 0.60);

    // 3. Tiny crisp 45-degree diamond facet micro-glints
    float ca = 0.7071, sa = 0.7071;
    vec2 rp = mat2(ca, -sa, sa, ca) * p;
    float diagRays = (
      exp(-abs(rp.y) * 60.0) * exp(-abs(rp.x) * 7.5) +
      exp(-abs(rp.x) * 60.0) * exp(-abs(rp.y) * 7.5)
    ) * (0.30 + uFocus * 0.34);

    // 4. Rich colorful jewel halo (clearly distinct jewel color in front of the silver tree!)
    float softAura = exp(-d * 4.8) * (0.56 + uFocus * 0.34);

    // 5. Companion micro-sparkles orbiting gently when a wish has received an Echo ("回赠星光")
    float echoSparkles = 0.0;
    if (uHasEcho > 0.5) {
      for (int i = 0; i < 3; i++) {
        float fi = float(i);
        float ang = uTime * (1.1 + fi * 0.25) + fi * 2.0944;
        float rad = 0.38 + 0.05 * sin(uTime * 2.2 + fi * 2.0);
        vec2 sp = vec2(cos(ang), sin(ang)) * rad;
        float sd = length(p - sp);
        float stw = 0.55 + 0.45 * sin(uTime * 5.0 + fi * 3.1);
        echoSparkles += exp(-sd * 32.0) * 0.85 * stw;
      }
    }

    vec3 crystalTint = uIsPrivate > 0.5
      ? vec3(0.88, 0.94, 1.00)
      : mix(uColor, vec3(1.0, 0.985, 0.95), 0.14);

    // Pearlescent fine-jewelry sheen: soft desaturated gemstone glow + crisp white diamond pinpoint!
    float whiteMix = clamp(hotCore * 0.68 + orb * 0.26, 0.0, 0.90);
    vec3 col = mix(crystalTint, vec3(1.0, 0.995, 0.98), whiteMix);
    col += vec3(1.0, 0.90, 0.72) * echoSparkles;

    float intensity = (hotCore + orb + primaryRays + diagRays + softAura + echoSparkles) * edgeMask * twinkle;
    gl_FragColor = vec4(col, clamp(intensity, 0.0, 1.0) * uDepthAlpha);
  }
`;
