/**
 * Copyright (c) 2026 Metime21 (https://github.com/Metime21)
 * Licensed under PolyForm-Noncommercial-1.0.0 (Non-Commercial Use Only).
 * Visual assets & choreography also under CC BY-NC-SA 4.0.
 * See LICENSE and NOTICE in the project root for full terms.
 */

import './styles/main.css';
import { soundEngine } from './audio/soundEngine';
import { ParticleGiftBox } from './components/ParticleGiftBox';
import { detectMotif, type MotifConfig } from './config/motifs';
import { CHRISTMAS_THEME } from './config/theme';
import { AuroraTreeScene } from './scene/AuroraTreeScene';
import { FireworkMotifEngine } from './scene/FireworkMotifEngine';
import { renderInvitationPoster } from './services/poster';
import {
  checkWishSafety,
  isTreeSealedNow,
  sanitizeUserText,
  MAX_CONTENT_LENGTH,
  MAX_NAME_LENGTH,
} from './services/moderation';
import {
  buildGiftShareUrl,
  decodeGiftPayload,
  localStorageEngine,
  parseRouteContext,
  treeStorage,
} from './services/storage';
import type { TreeState, WishItem } from './types/wish';

// ============================================================================
// APP STATE
// ============================================================================
const route = parseRouteContext();
let treeState: TreeState = {
  treeId: route.treeId,
  festival: CHRISTMAS_THEME.id,
  wishes: [],
  createdAt: Date.now(),
};

let personalGift: WishItem | null = null;
let personalGiftOpened = false;
let personalGiftArchivedToHalo = false;
let activeReaderWish: WishItem | null = null;
let latestSentWish: WishItem | null = null;
let latestShareUrl = window.location.href;
let latestPosterDataUrl = '';
let focusedWish: WishItem | null = null;
let isPrivateChoice = false;
const echoedWishIds = new Set<string>();
const myAuthoredWishIds = new Set<string>();
let magicBannerTimer = 0;
let toastTimer = 0;

// ============================================================================
// DOM ELEMENTS
// ============================================================================
const canvas = document.getElementById('scene-canvas') as HTMLCanvasElement;
const fireworkDimmer = document.getElementById('firework-dimmer')!;
const fireworkCanvas = document.getElementById('firework-canvas') as HTMLCanvasElement;
const fireworkEngine = new FireworkMotifEngine(fireworkCanvas, () => {
  soundEngine.playFireworkBloom();
});
let activeReaderMotif: MotifConfig | null = null;
let activeReaderSource: 'gift' | 'star' = 'star';
let bubbleRevealTimer = 0;
const topBar = document.getElementById('top-bar')!;
const bottomStage = document.getElementById('bottom-stage')!;
const treeMeta = document.getElementById('tree-meta')!;
const btnAudio = document.getElementById('btn-audio')!;
const btnMyGiftMini = document.getElementById('btn-my-gift-mini')!;
const btnPosterQuick = document.getElementById('btn-poster-quick')!;

const focusWhisper = document.getElementById('focus-whisper')!;
const seedTapHint = document.getElementById('seed-tap-hint')!;
const whisperDot = focusWhisper.querySelector('.whisper-dot') as HTMLElement;
const whisperText = focusWhisper.querySelector('.whisper-text')!;
const magicBanner = document.getElementById('magic-banner')!;

const giftStage = document.getElementById('gift-stage')!;
const giftBoxBtn = document.getElementById('gift-box-btn')!;
const giftParticleCanvas = document.getElementById('gift-particle-canvas') as HTMLCanvasElement;
const giftRecipientName = document.getElementById('gift-recipient-name')!;
let particleGiftBox: ParticleGiftBox | null = null;

const btnCompose = document.getElementById('btn-compose')!;
const btnComposeLabel = document.getElementById('btn-compose-label')!;

// Translucent Glass Chat Bubble Reader
const modalReader = document.getElementById('modal-reader')!;
const readerStarGem = document.getElementById('reader-star-gem') as HTMLElement;
const readerAvatarChar = document.getElementById('reader-avatar-char')!;
const readerBadge = document.getElementById('reader-badge')!;
const readerTo = document.getElementById('reader-to')!;
const readerContent = document.getElementById('reader-content')!;
const readerFrom = document.getElementById('reader-from')!;
const readerMagicChip = document.getElementById('reader-magic-chip')!;
const btnEcho = document.getElementById('btn-echo')!;
const echoLabel = document.getElementById('echo-label')!;
const echoCount = document.getElementById('echo-count')!;
const btnPassOn = document.getElementById('btn-pass-on')!;

// Compose Modal
const modalCompose = document.getElementById('modal-compose')!;
const stepForm = document.getElementById('compose-step-form')!;
const stepLaunch = document.getElementById('compose-step-launch')!;
const inputTo = document.getElementById('input-to') as HTMLInputElement;
const inputContent = document.getElementById('input-content') as HTMLTextAreaElement;
const inputFrom = document.getElementById('input-from') as HTMLInputElement;
const composeMagicHint = document.getElementById('compose-magic-hint')!;
const charCount = document.getElementById('char-count')!;
const optPublic = document.getElementById('opt-public')!;
const optPrivate = document.getElementById('opt-private')!;
const btnToLaunch = document.getElementById('btn-to-launch')!;
const launchPreviewTo = document.getElementById('launch-preview-to')!;
const launchPreviewMsg = document.getElementById('launch-preview-msg')!;
const launchPreviewFrom = document.getElementById('launch-preview-from')!;
const launchTrack = document.getElementById('launch-track')!;
const launchStarHandle = document.getElementById('launch-star-handle')!;
const btnLaunchBack = document.getElementById('btn-launch-back')!;

// Share Modal
const modalShare = document.getElementById('modal-share')!;
const shareTitle = document.getElementById('share-title')!;
const shareSubtitle = document.getElementById('share-subtitle')!;
const posterImg = document.getElementById('poster-img') as HTMLImageElement;
const posterLoading = document.getElementById('poster-loading')!;
const btnCopyLink = document.getElementById('btn-copy-link')!;
const btnDownloadPoster = document.getElementById('btn-download-poster')!;
const btnPreviewRecipient = document.getElementById('btn-preview-recipient')!;
const toastEl = document.getElementById('toast')!;

// ============================================================================
// INITIALIZE 3D SCENE & PRELOAD ORCHESTRAL BGM
// ============================================================================
let starChimeCounter = 0;
const soundGate = document.getElementById('sound-gate');

const scene = new AuroraTreeScene(canvas, {
  deferIntro: Boolean(soundGate),
  onIntroMeteorStart: () => {
    soundEngine.tryStartOpeningAmbient();
    soundEngine.playMeteorStreakSfx();
  },
  onIntroMeteorLand: () => {
    soundEngine.playMeteorLandingSfx();
    seedTapHint.classList.remove('hidden');
  },
  onSeedClicked: () => {
    seedTapHint.classList.add('hidden');
    soundEngine.startOrchestralScore();
    scene.startTreeBuild(() => soundEngine.getScoreTime());
  },
  onClimaxReached: () => {
    // Crown star bloom synced exactly to orchestral drop!
  },
  onTreeReady: () => {
    topBar.classList.remove('hidden');
    bottomStage.classList.remove('hidden');
    refreshTreeMetaUI();
    if (personalGift && !personalGiftArchivedToHalo) {
      showPersonalGiftOrb(personalGift);
    }
  },
  onRequestMoreWishes: (loadedCount) => {
    void fetchNextWishBatch(loadedCount);
  },
  onStarTapped: (wish) => {
    soundEngine.playStarChime(starChimeCounter++, 0.85);
    const origin = scene.getStarScreenPosition(wish.id) ?? undefined;
    openWishReader(wish, false, origin);
  },
  onStarFocused: (wish, wasSpinning) => {
    focusedWish = wish;
    if (!wish) {
      focusWhisper.classList.add('hidden');
      return;
    }
    if (wasSpinning) {
      soundEngine.playStarChime(starChimeCounter++, 0.6);
    }
    whisperDot.style.background = wish.color;
    whisperDot.style.color = wish.color;
    whisperText.textContent = wish.isPrivate
      ? `悄悄话 · To ${wish.to}`
      : `From ${wish.from} · To ${wish.to}`;
    focusWhisper.classList.remove('hidden');
  },
  onTreeDustTouched: (normY) => {
    soundEngine.playDustSparkle(normY);
  },
});

// Preload orchestral MP3 immediately so tap-to-bloom has zero latency
void soundEngine.preload();

// 首次手势门帘（雪花 + 圣诞启程）：pointerdown 内同步解锁音频，然后让开场流星与音效一同启程
if (soundGate) {
  const enterFromGate = (e: Event) => {
    e.preventDefault();
    soundGate.classList.add('gate-out');
    window.setTimeout(() => soundGate.remove(), 700);
    soundEngine.unlockFromGesture();
    soundEngine.tryStartOpeningAmbient();
    scene.beginIntro();
  };
  soundGate.addEventListener('pointerdown', enterFromGate, { once: true });
}

// ============================================================================
// DATA HYDRATION (STRICTLY ZERO FAKE DATA BY DEFAULT!)
// ============================================================================
function getTotalWishCount(): number {
  return Math.max(treeState.wishes.length, treeState.totalCount ?? 0);
}

function getPinnedStarIds(): string[] {
  const ids: string[] = [];
  if (personalGift) ids.push(personalGift.id);
  if (latestSentWish) ids.push(latestSentWish.id);
  return ids;
}

let isFetchingMoreWishes = false;
async function fetchNextWishBatch(loadedOffset: number): Promise<void> {
  if (isFetchingMoreWishes) return;
  if (loadedOffset >= getTotalWishCount()) return;
  isFetchingMoreWishes = true;
  try {
    const page = await treeStorage.loadMoreWishes(route.treeId, loadedOffset, 64, {
      giftId: route.giftId,
      secretKey: route.secretKey,
    });
    if (page.wishes.length > 0) {
      const existing = new Set(treeState.wishes.map((w) => w.id));
      for (const w of page.wishes) {
        if (!existing.has(w.id)) {
          treeState.wishes.push(w);
          existing.add(w.id);
        }
      }
      treeState.totalCount = Math.max(getTotalWishCount(), page.totalCount);
      scene.appendWishesToPool(page.wishes, treeState.totalCount);
    }
  } catch {
    // Silent background retry next revolution
  } finally {
    isFetchingMoreWishes = false;
  }
}

async function hydrateTree(): Promise<void> {
  try {
    treeState = await treeStorage.loadTree(route.treeId, {
      giftId: route.giftId,
      secretKey: route.secretKey,
      offset: 0,
      limit: 64,
    });
  } catch {
    treeState = {
      treeId: route.treeId,
      festival: CHRISTMAS_THEME.id,
      wishes: [],
      totalCount: 0,
      sealed: isTreeSealedNow(),
      createdAt: Date.now(),
    };
  }
  // If opened via static gift share link with encoded payload (?d=...), merge into local tree
  if (route.encodedGift) {
    const decoded = decodeGiftPayload(route.treeId, route.encodedGift);
    if (decoded) {
      treeState = localStorageEngine.upsertExternalWish(route.treeId, decoded);
    }
  }
  if (route.giftId) {
    personalGift = treeState.wishes.find((w) => w.id === route.giftId) || null;
  }

  scene.syncWishes(treeState.wishes, getPinnedStarIds(), getTotalWishCount());
  refreshTreeMetaUI();
}

void hydrateTree();

// ============================================================================
// UI HELPERS
// ============================================================================
function showToast(msg: string): void {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastEl.classList.add('hidden');
  }, 2400);
}

function showMotifBanner(motif: MotifConfig): void {
  magicBanner.textContent = `✦ ${motif.name} · ${motif.subtitle}`;
  magicBanner.classList.remove('hidden');
  focusWhisper.classList.add('hidden');
  window.clearTimeout(magicBannerTimer);
  magicBannerTimer = window.setTimeout(() => {
    magicBanner.classList.add('hidden');
  }, 4200);
}

function refreshTreeMetaUI(): void {
  const total = getTotalWishCount();
  const sealed = isTreeSealedNow(treeState.sealed);
  if (sealed) {
    treeMeta.textContent = total > 0
      ? `✦ 2026 圣诞星光已封存 · 第 ${total} 颗星光祝福定格`
      : '✦ 2026 圣诞星光已封存';
    treeMeta.classList.remove('hidden');
    btnComposeLabel.textContent = '保存 2026 圣诞纪念贺卡';
    return;
  }
  if (total === 0) {
    treeMeta.classList.add('hidden');
    btnComposeLabel.textContent = '点亮第一颗星光';
  } else {
    treeMeta.textContent = `✦ 第 ${total} 颗星光祝福传递`;
    treeMeta.classList.remove('hidden');
    btnComposeLabel.textContent = personalGift ? '写下祝福并传递' : '点亮一颗星光';
  }
}

function showPersonalGiftOrb(gift: WishItem): void {
  giftRecipientName.textContent = gift.to;
  giftStage.classList.remove('hidden');
  if (!particleGiftBox) {
    particleGiftBox = new ParticleGiftBox(giftParticleCanvas);
  }
  if (personalGiftOpened) {
    giftBoxBtn.classList.add('opened');
  }
}

function canReadPrivateWish(wish: WishItem): boolean {
  if (!wish.isPrivate) return true;
  if (myAuthoredWishIds.has(wish.id)) return true;
  if (personalGift && personalGift.id === wish.id) {
    if (!wish.secretKey) return true;
    return route.secretKey === wish.secretKey;
  }
  return false;
}

// ============================================================================
// WISH READER & ECHO RESONANCE
// ============================================================================
function openWishReader(wish: WishItem, isUnwrappingGift: boolean, launchOrigin?: { x: number; y: number }): void {
  window.clearTimeout(bubbleRevealTimer);
  activeReaderWish = wish;
  activeReaderSource = isUnwrappingGift ? 'gift' : 'star';
  const unlocked = canReadPrivateWish(wish);

  readerStarGem.style.setProperty('--avatar-glow', wish.color);
  readerStarGem.style.borderColor = `${wish.color}88`;
  readerAvatarChar.textContent = wish.from.trim().slice(0, 1) || '✦';
  readerTo.textContent = wish.to;
  readerFrom.textContent = wish.from;

  if (isUnwrappingGift) {
    readerBadge.textContent = wish.isPrivate ? '专属悄悄话' : '真挚祝福';
  } else {
    readerBadge.textContent = wish.isPrivate ? '悄悄话' : '真挚祝福';
  }

  updateEchoButtonUI(wish);

  if (isUnwrappingGift && !personalGiftArchivedToHalo && !isTreeSealedNow(treeState.sealed)) {
    btnPassOn.classList.remove('hidden');
  } else {
    btnPassOn.classList.add('hidden');
  }

  const revealGlassBubble = () => {
    readerContent.classList.remove('mist-reveal');
    void readerContent.offsetWidth; // Force reflow so starMistReveal replays cleanly!
    readerContent.classList.add('mist-reveal');
    modalReader.classList.remove('hidden');
    modalReader.setAttribute('aria-hidden', 'false');
  };

  if (unlocked) {
    const motif = detectMotif(wish.content);
    activeReaderMotif = motif;
    readerContent.classList.remove('locked-body');
    readerContent.textContent = wish.content;
    readerMagicChip.textContent = `✦ 粒子烟花 · ${motif.name}`;
    readerMagicChip.classList.remove('hidden');

    // Step 1 & 2: Dim the background tree into nocturnal bokeh -> Launch comet -> Firework bursts -> Sculpted motif condenses!
    fireworkDimmer.classList.add('active');
    giftStage.classList.add('receded');
    scene.triggerKeywordMagic(motif.auroraMood);
    showMotifBanner(motif);
    fireworkEngine.triggerMotif(motif.id, launchOrigin?.x, launchOrigin?.y);

    // Step 3 (0.76s): Glass chat bubble glides smoothly in with gentle Blur-to-Sharp star-mist text reveal!
    bubbleRevealTimer = window.setTimeout(revealGlassBubble, 760);
  } else {
    activeReaderMotif = null;
    readerContent.classList.add('locked-body');
    readerContent.textContent = `这是一份写给 ${wish.to} 的秘密悄悄话，只有 TA 打开专属链接才能拆阅，但它已化作星光一起照亮这棵树。`;
    readerMagicChip.classList.add('hidden');
    fireworkEngine.clearImmediate();
    fireworkDimmer.classList.add('active');
    giftStage.classList.add('receded');
    revealGlassBubble();
  }
}

function updateEchoButtonUI(wish: WishItem): void {
  const already = echoedWishIds.has(wish.id);
  btnEcho.classList.toggle('echoed', already);
  echoLabel.textContent = already ? '已回赠星光' : '回赠星光';
  const n = wish.echoes.length;
  echoCount.textContent = n > 0 ? `${n}` : '';
}

function closeModal(id: string): void {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add('hidden');
  el.setAttribute('aria-hidden', 'true');
  if (id === 'modal-reader') {
    window.clearTimeout(bubbleRevealTimer);
    fireworkDimmer.classList.remove('active');
    const closingWish = activeReaderWish;
    const source = activeReaderSource;

    // Step 5: Sculpted particles sweep home cleanly to EITHER the Silver Crystal Gift Box OR the exact 3D Orbital Star!
    fireworkEngine.returnToOrigin(
      () => {
        if (source === 'gift' && !personalGiftArchivedToHalo) {
          const rect = giftBoxBtn.getBoundingClientRect();
          return { x: rect.left + rect.width * 0.5, y: rect.top + rect.height * 0.45 };
        }
        if (closingWish) {
          const pos = scene.getStarScreenPosition(closingWish.id);
          if (pos) return pos;
        }
        return { x: window.innerWidth * 0.5, y: window.innerHeight * 0.48 };
      },
      () => {
        giftStage.classList.remove('receded');
        if (source === 'gift') {
          particleGiftBox?.triggerUnwrapBurst();
        } else if (closingWish) {
          scene.pulseStarArrival(closingWish.id);
        }
      }
    );
  }
}

// ============================================================================
// EVENT BINDINGS
// ============================================================================

// Close buttons & backdrop clicks
document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const id = btn.getAttribute('data-close');
    if (id) closeModal(id);
  });
});

[modalReader, modalCompose, modalShare].forEach((backdrop) => {
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal(backdrop.id);
  });
});

// Audio mute/unmute (3-bar breathing champagne-gold equalizer)
btnAudio.addEventListener('click', () => {
  const muted = soundEngine.toggleMute();
  btnAudio.classList.toggle('muted', muted);
});

// Focus whisper pill tap -> launch firework directly from that star's live 3D position!
focusWhisper.addEventListener('click', () => {
  if (focusedWish) {
    soundEngine.playStarChime(starChimeCounter++, 0.9);
    const origin = scene.getStarScreenPosition(focusedWish.id) ?? undefined;
    openWishReader(focusedWish, false, origin);
  }
});

// Tap the motif tag inside the bubble to replay the firework bloom anytime!
readerMagicChip.addEventListener('click', () => {
  if (activeReaderMotif) {
    fireworkEngine.triggerMotif(activeReaderMotif.id, window.innerWidth * 0.5, window.innerHeight * 0.62);
  }
});

// Unwrap 3D Silver Crystal Particle Gift Box -> launch firework directly from the gift box!
giftBoxBtn.addEventListener('click', () => {
  if (!personalGift) return;
  personalGiftOpened = true;
  giftBoxBtn.classList.add('opened');
  particleGiftBox?.triggerUnwrapBurst();
  soundEngine.playUnwrapMagic();
  const rect = giftBoxBtn.getBoundingClientRect();
  openWishReader(personalGift, true, {
    x: rect.left + rect.width * 0.5,
    y: rect.top + rect.height * 0.4,
  });
});

// Top-left mini envelope (re-open your personal gift anytime even after passing it onward!)
btnMyGiftMini.addEventListener('click', () => {
  if (!personalGift) return;
  soundEngine.playStarChime(2, 0.8);
  openWishReader(personalGift, true);
});

// Echo resonance ("回赠一束星光")
btnEcho.addEventListener('click', async () => {
  if (!activeReaderWish) return;
  if (echoedWishIds.has(activeReaderWish.id)) {
    showToast('你已经给这颗星送过回响啦 ✦');
    return;
  }
  echoedWishIds.add(activeReaderWish.id);
  soundEngine.playEchoChord();
  const updated = await treeStorage.addEcho(treeState.treeId, activeReaderWish.id);
  if (updated) {
    activeReaderWish.echoes = updated.echoes;
  } else {
    activeReaderWish.echoes.push({ at: Date.now() });
  }
  updateEchoButtonUI(activeReaderWish);
  scene.pulseEchoOnWish(activeReaderWish.id);
  showToast('已向这颗星回赠一束温柔星光 ✦');
});

// Pass on directly from Gift Reader
btnPassOn.addEventListener('click', () => {
  closeModal('modal-reader');
  openComposeModal();
});

// Open Compose Sheet (or Memorial Keepsake Card once sealed after 12/25 24:00 UTC-12!)
btnCompose.addEventListener('click', () => {
  if (isTreeSealedNow(treeState.sealed)) {
    void openShareModal(latestSentWish || personalGift, window.location.href);
    return;
  }
  openComposeModal();
});

function openComposeModal(): void {
  stepForm.classList.remove('hidden');
  stepLaunch.classList.add('hidden');
  resetLaunchHandle();
  modalCompose.classList.remove('hidden');
  modalCompose.setAttribute('aria-hidden', 'false');
}

// Live 18-motif firework preview detection + smooth auto-growing unlimited-length letter input
inputContent.addEventListener('input', () => {
  const val = inputContent.value;
  charCount.textContent = val.length > 0 ? `${val.length} 字` : '';
  inputContent.style.height = 'auto';
  inputContent.style.height = `${Math.min(inputContent.scrollHeight, Math.round(window.innerHeight * 0.34))}px`;

  if (val.trim().length > 0) {
    const motif = detectMotif(val);
    composeMagicHint.textContent = `✦ 拆开将绽放「${motif.name}」粒子烟花`;
  } else {
    composeMagicHint.textContent = '';
  }
});

// Public / Private toggle
optPublic.addEventListener('click', () => {
  isPrivateChoice = false;
  optPublic.classList.add('active');
  optPrivate.classList.remove('active');
});

optPrivate.addEventListener('click', () => {
  isPrivateChoice = true;
  optPrivate.classList.add('active');
  optPublic.classList.remove('active');
});

// Step 1 -> Step 2 (Fold into Wish Star Launchpad — with safety moderation guard!)
btnToLaunch.addEventListener('click', () => {
  if (isTreeSealedNow(treeState.sealed)) {
    showToast('2026 圣诞星光已于全球最晚圣诞夜封存，无法新增祝福');
    return;
  }
  const to = sanitizeUserText(inputTo.value, MAX_NAME_LENGTH);
  const content = sanitizeUserText(inputContent.value, MAX_CONTENT_LENGTH);
  const from = sanitizeUserText(inputFrom.value, MAX_NAME_LENGTH);

  if (!to) {
    showToast('请填上对方的名字（To）');
    inputTo.focus();
    return;
  }
  if (!content) {
    showToast('写一句送给 TA 的圣诞祝福吧');
    inputContent.focus();
    return;
  }
  if (!from) {
    showToast('请留下你的名字（From）');
    inputFrom.focus();
    return;
  }

  const safety = checkWishSafety({ to, from, content });
  if (!safety.ok) {
    showToast(safety.reason || '请修改祝福措辞后再放飞');
    return;
  }

  launchPreviewTo.textContent = to;
  launchPreviewMsg.textContent = content;
  launchPreviewFrom.textContent = from;

  stepForm.classList.add('hidden');
  stepLaunch.classList.remove('hidden');
  resetLaunchHandle();
});

btnLaunchBack.addEventListener('click', () => {
  stepLaunch.classList.add('hidden');
  stepForm.classList.remove('hidden');
});

// ============================================================================
// INTERACTIVE SWIPE-UP STAR LAUNCHPAD (With tap fallback!)
// ============================================================================
let launchDragging = false;
let launchStartY = 0;
let launchOffsetY = 0;
let isLaunchingNow = false;

function resetLaunchHandle(): void {
  launchDragging = false;
  launchOffsetY = 0;
  isLaunchingNow = false;
  launchStarHandle.style.transform = 'translateY(0px)';
}

launchStarHandle.addEventListener('pointerdown', (e) => {
  if (isLaunchingNow) return;
  launchDragging = true;
  launchStartY = e.clientY;
  launchStarHandle.setPointerCapture(e.pointerId);
});

launchStarHandle.addEventListener('pointermove', (e) => {
  if (!launchDragging || isLaunchingNow) return;
  const dy = e.clientY - launchStartY;
  const maxLift = launchTrack.clientHeight - 78;
  launchOffsetY = Math.max(-maxLift, Math.min(0, dy));
  launchStarHandle.style.transform = `translateY(${launchOffsetY}px) scale(${1 + Math.abs(launchOffsetY) / maxLift * 0.14})`;
  if (Math.abs(launchOffsetY) >= maxLift * 0.62) {
    launchDragging = false;
    void commitAndLaunchWish();
  }
});

launchStarHandle.addEventListener('pointerup', () => {
  if (!launchDragging || isLaunchingNow) return;
  launchDragging = false;
  // Gentle tap fallback: tapping the glowing star also launches it smoothly!
  if (Math.abs(launchOffsetY) < 8) {
    launchStarHandle.style.transform = 'translateY(-92px) scale(1.16)';
    void commitAndLaunchWish();
  } else {
    launchStarHandle.style.transform = 'translateY(0px)';
    launchOffsetY = 0;
  }
});

async function commitAndLaunchWish(): Promise<void> {
  if (isLaunchingNow) return;
  isLaunchingNow = true;

  const to = sanitizeUserText(inputTo.value, MAX_NAME_LENGTH);
  const content = sanitizeUserText(inputContent.value, MAX_CONTENT_LENGTH);
  const from = sanitizeUserText(inputFrom.value, MAX_NAME_LENGTH);

  let created: WishItem;
  let newTotalCount: number;
  try {
    const res = await treeStorage.addWish(treeState.treeId, {
      to,
      from,
      content,
      isPrivate: isPrivateChoice,
    });
    created = res.wish;
    newTotalCount = res.totalCount;
  } catch (err) {
    isLaunchingNow = false;
    resetLaunchHandle();
    const msg = err instanceof Error ? err.message : '';
    if (msg === 'SEALED') {
      treeState.sealed = true;
      refreshTreeMetaUI();
      closeModal('modal-compose');
      showToast('2026 圣诞星光已永久封存，可保存纪念贺卡 ✦');
    } else {
      showToast(msg || '星光放飞遇阻，请稍后再试');
    }
    return;
  }

  const prevTotal = getTotalWishCount();
  myAuthoredWishIds.add(created.id);
  treeState.wishes.push(created);
  treeState.totalCount = Math.max(prevTotal + 1, newTotalCount);
  latestSentWish = created;
  latestShareUrl = buildGiftShareUrl(created);

  // Close compose sheet so the user watches the full 3D comet flight onto the orbital halo!
  closeModal('modal-compose');
  soundEngine.playLaunchWish();

  // Archive the previous received gift cleanly into the corner keepsake envelope once passed onward!
  if (personalGift && !personalGiftArchivedToHalo) {
    personalGiftArchivedToHalo = true;
    giftStage.classList.add('hidden');
    btnMyGiftMini.classList.remove('hidden');
  }

  // Trigger 3D flying star comet -> lands on EXACT visible slot (adds 1st..36th star OR updates in-place at 36-star cap!)
  scene.launchNewWishAnimation(created, () => {
    const total = getTotalWishCount();
    scene.commitLandedWish(created, getPinnedStarIds(), total);
    refreshTreeMetaUI();
    const motif = detectMotif(created.content);
    scene.triggerKeywordMagic(motif.auroraMood);
    showMotifBanner(motif);
    window.setTimeout(() => {
      void openShareModal(created, latestShareUrl);
    }, 1150);
  });

  // Reset form inputs for future sends
  inputTo.value = '';
  inputContent.value = '';
  inputContent.style.height = '';
  charCount.textContent = '';
  composeMagicHint.textContent = '';
}

// ============================================================================
// WECHAT SHARE & REAL-TIME CINEMATIC POSTER MODAL
// ============================================================================
async function openShareModal(highlightWish: WishItem | null, shareUrl: string): Promise<void> {
  magicBanner.classList.add('hidden');
  latestShareUrl = shareUrl;
  shareTitle.textContent = highlightWish
    ? `送给 ${highlightWish.to} 的星光已点亮`
    : '分享此刻的极光星树';
  shareSubtitle.textContent = '长按海报即可保存转发给好友，或复制专属祝福链接';
  btnPreviewRecipient.classList.toggle('hidden', !highlightWish);

  posterImg.style.opacity = '0';
  posterLoading.classList.remove('hidden');
  modalShare.classList.remove('hidden');
  modalShare.setAttribute('aria-hidden', 'false');

  try {
    const rawWebGL = scene.captureCanvasDataUrl();
    latestPosterDataUrl = await renderInvitationPoster({
      sceneDataUrl: rawWebGL,
      shareUrl,
      wishCount: getTotalWishCount(),
      highlightWish,
    });
    posterImg.src = latestPosterDataUrl;
    posterImg.style.opacity = '1';
  } catch {
    showToast('海报生成失败，可直接复制链接分享');
  } finally {
    posterLoading.classList.add('hidden');
  }
}

btnPosterQuick.addEventListener('click', () => {
  if (latestSentWish) {
    // You already wrote a wish to someone -> show the gift invitation card for TA (QR unlocks TA's gift!)
    void openShareModal(latestSentWish, buildGiftShareUrl(latestSentWish));
    return;
  }
  if (personalGift) {
    // Viewing a gift received from a friend (haven't passed onward yet) -> show your keepsake card!
    // Safety: strip secretKey (?k=) if it was a private whisper so posting this card to Moments never leaks your secret!
    const safeUrl = new URL(window.location.href);
    safeUrl.searchParams.delete('k');
    safeUrl.searchParams.delete('d');
    void openShareModal(personalGift, safeUrl.toString());
    return;
  }
  // Empty/shared tree overview keepsake card
  void openShareModal(null, window.location.href);
});

btnCopyLink.addEventListener('click', async () => {
  const copyText = latestSentWish
    ? `✨ ${latestSentWish.from} 在极光星空下为你点亮了一颗圣诞星光，点开拆收给 ${latestSentWish.to} 的专属礼物：${latestShareUrl}`
    : `✨ 在极光星空下点亮一颗圣诞星光，把温暖一路传下去：${latestShareUrl}`;

  try {
    await navigator.clipboard.writeText(copyText);
    showToast('已复制专属祝福文案与链接 ✦');
  } catch {
    // Fallback for restricted mobile WebViews
    const ta = document.createElement('textarea');
    ta.value = copyText;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast('已复制专属祝福链接 ✦');
  }
});

btnDownloadPoster.addEventListener('click', () => {
  if (!latestPosterDataUrl) return;
  const a = document.createElement('a');
  a.href = latestPosterDataUrl;
  a.download = `christmas-aurora-${Date.now()}.png`;
  a.click();
  showToast('海报已保存，也可直接长按上方图片转发给好友 ✦');
});

btnPreviewRecipient.addEventListener('click', () => {
  if (!latestSentWish) return;
  // Instant zero-reload live switch into recipient (TA)'s exact perspective!
  // Keeps audio & 3D scene alive, places the 3D Crystal Gift Box "To <TA>" right under the tree so you can test-unwrap it immediately!
  const previewGift = latestSentWish;
  personalGift = previewGift;
  personalGiftOpened = false;
  personalGiftArchivedToHalo = false;
  btnMyGiftMini.classList.add('hidden');
  giftBoxBtn.classList.remove('opened');
  closeModal('modal-share');
  showPersonalGiftOrb(previewGift);
  if (latestShareUrl) {
    try {
      window.history.replaceState(null, '', latestShareUrl);
    } catch {
      // Ignore if cross-origin restricted
    }
  }
  showToast(`已切换为 ${previewGift.to} 的收礼视角，点击树下水晶礼盒即可试拆 ✦`);
});
