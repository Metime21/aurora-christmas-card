/**
 * Copyright (c) 2026 Metime21 (https://github.com/Metime21)
 * Licensed under PolyForm-Noncommercial-1.0.0 (Non-Commercial Use Only).
 * Visual assets & choreography also under CC BY-NC-SA 4.0.
 * See LICENSE and NOTICE in the project root for full terms.
 */

import type { KeywordMagicId } from '../types/wish';
import { MOTIF_POINT_CLOUDS } from './motifPointClouds';

export type MotifId =
  | 'sleigh'
  | 'reindeer'
  | 'bells'
  | 'bouquet'
  | 'heart'
  | 'bird'
  | 'crescent'
  | 'constellation'
  | 'snowflake'
  | 'wreath'
  | 'apple'
  | 'meteor_shower'
  | 'compass'
  | 'wings'
  | 'crown';

export interface MotifConfig {
  id: MotifId;
  name: string;
  enName: string;
  symbolism: string;      // Poetic meaning displayed in gallery & hints
  subtitle: string;
  keywords: string[];     // Primary emotional/adjective/wish triggers (high weight)
  softKeywords?: string[]; // Generic holiday/broad mood triggers (lower weight so specific emotion wins!)
  primaryRgb: [number, number, number];
  accentRgb: [number, number, number];
  auroraMood: KeywordMagicId;
  framing: 'crown' | 'embrace';
}

/**
 * 15 Haute-Couture Christmas & Winter Firework Motifs
 * Reverse-mapped from each emblem's poetic symbolism to REAL high-frequency adjectives,
 * emotional wishes, daily care phrases, and heartfelt verbs people write to loved ones.
 */
export const MOTIF_CATALOG: MotifConfig[] = [
  {
    id: 'bouquet',
    name: '星光玫瑰花束',
    enName: 'Couture Bouquet',
    symbolism: '浪漫偏爱 · 柔情蜜意 · 被世界温柔宠爱',
    subtitle: '一束雾粉玫瑰在星光里层层舒展绽放',
    keywords: [
      '浪漫', '偏爱', '温柔', '心动', '迷人', '惊艳', '精致', '优雅',
      '宠爱', '被爱', '爱自己', '芬芳', '绽放', '如花', '漂亮', '美丽',
      '暴美', '变美', '越来越美', '颜值', '告白', '喜欢你', '玫瑰', '鲜花', '花束', 'romantic', 'rose',
    ],
    primaryRgb: [255, 162, 198],
    accentRgb: [255, 234, 194],
    auroraMood: 'love',
    framing: 'crown',
  },
  {
    id: 'reindeer',
    name: '踏雪圣洁神鹿',
    enName: 'Celestial Stag',
    symbolism: '纯粹清澈 · 灵动轻盈 · 保持热爱与冬日美好',
    subtitle: '银晶神鹿踏雪跃空，鹿角绽出星座微光',
    keywords: [
      '纯粹', '清澈', '灵动', '轻盈', '如初', '澄澈', '干净', '纯真',
      '暴瘦', '瘦十斤', '吃不胖', '童心', '眼里有光', '保持热爱', '美好', '明媚', '初雪', '下雪',
      '飘雪', '冬日', '浪漫冬日', '神鹿', '麋鹿', '驯鹿', 'reindeer',
    ],
    primaryRgb: [228, 240, 255],
    accentRgb: [255, 218, 148],
    auroraMood: 'default',
    framing: 'crown',
  },
  {
    id: 'bird',
    name: '衔星飞鸟',
    enName: 'Starlight Dove',
    symbolism: '跨越山海的牵挂 · 久别重逢的期盼',
    subtitle: '银翼飞鸟衔着炽亮星钻，跨越山海奔赴你',
    keywords: [
      '想念', '想你', '思念', '挂念', '惦记', '牵挂', '好久不见',
      '见面', '见你', '重逢', '约饭', '一起吃饭', '山海', '远方',
      '异地', '距离', '盼你', '早点见', '飞鸟', 'miss',
    ],
    primaryRgb: [176, 224, 255],
    accentRgb: [255, 232, 174],
    auroraMood: 'miss',
    framing: 'crown',
  },
  {
    id: 'apple',
    name: '晶莹平安圣果',
    enName: 'Crystal Apple',
    symbolism: '岁岁安稳 · 顺遂踏实 · 远离烦恼',
    subtitle: '通透星尘凝成平安圣果，护你岁岁安稳顺遂',
    keywords: [
      '平安', '平平安安', '安稳', '踏实', '安心', '顺遂', '顺顺利利',
      '平顺', '稳稳', '无灾', '少些烦恼', '一切都好', '平安夜',
      '平安果', '苹果', 'peace',
    ],
    primaryRgb: [255, 188, 176],
    accentRgb: [255, 234, 176],
    auroraMood: 'reunion',
    framing: 'crown',
  },
  {
    id: 'wreath',
    name: '暖冬烛光花环',
    enName: 'Hearth Wreath',
    symbolism: '人间烟火 · 归家团圆 · 暖心叮嘱与陪伴',
    subtitle: '松枝花环托起温暖烛光，愿归家团圆常伴',
    keywords: [
      '温暖', '暖和', '团圆', '回家', '陪伴', '相聚', '多穿', '保暖',
      '天冷', '好好吃饭', '按时吃饭', '照顾好自己', '家人', '爸妈',
      '爸爸', '妈妈', '父母', '烟火', '常相见', '花环',
    ],
    primaryRgb: [148, 240, 206],
    accentRgb: [255, 210, 134],
    auroraMood: 'reunion',
    framing: 'crown',
  },
  {
    id: 'meteor_shower',
    name: '流星许愿雨',
    enName: 'Meteor Shower',
    symbolism: '好运爆棚 · 心想事成 · 接住所有奇迹与如愿',
    subtitle: '漫天极光流星齐掠夜空，替你接住所有好运与心愿',
    keywords: [
      '好运', '幸运', '如愿', '心想事成', '得偿所愿', '愿望成真',
      '奇迹', '上岸', '考过', '逢考必过', '顺利通过', '锦鲤',
      '好消息', '万事顺意', '顺心', '许愿', '流星', 'lucky', 'wish',
    ],
    primaryRgb: [212, 236, 255],
    accentRgb: [255, 224, 150],
    auroraMood: 'joy',
    framing: 'embrace',
  },
  {
    id: 'crown',
    name: '璀璨加冕星冠',
    enName: 'Starlight Tiara',
    symbolism: '闪闪发光 · 事业腾飞 · 暴富高光与底气十足',
    subtitle: '璀璨碎钻星冠凌空加冕，愿新岁光芒万丈',
    keywords: [
      '闪闪发光', '闪耀', '耀眼', '璀璨', '优秀', '出众', '厉害',
      '暴富', '发财', '财源', '赚钱', '升职', '加薪', '大卖', '躺赢', '有钱有颜',
      '事业', '成功', '独立', '底气', '高光', '主角', '顶峰', '女王',
    ],
    primaryRgb: [255, 222, 138],
    accentRgb: [255, 252, 242],
    auroraMood: 'joy',
    framing: 'crown',
  },
  {
    id: 'heart',
    name: '双环心之星印',
    enName: 'Twin Star Heart',
    symbolism: '深情笃定 · 长长久久 · 双向奔赴的挚爱',
    subtitle: '双道星尘光带交织成永恒温柔心印',
    keywords: [
      '爱你', '深爱', '挚爱', '永远', '余生', '在一起', '双向奔赴',
      '不离不弃', '满眼都是你', '陪你', '依赖', '恋人', '恋爱',
      '长长久久', '白头', '相守', 'love', 'forever',
    ],
    softKeywords: ['爱'],
    primaryRgb: [255, 174, 210],
    accentRgb: [255, 240, 206],
    auroraMood: 'love',
    framing: 'crown',
  },
  {
    id: 'constellation',
    name: '双子星座徽章',
    enName: 'Gemini Brooch',
    symbolism: '灵魂默契 · 并肩同行 · 互相照亮的一生挚友',
    subtitle: '两颗恒星在星河丝带中彼此绕转，照亮岁岁年年',
    keywords: [
      '谢谢', '感谢', '感恩', '有你真好', '认识你', '遇见你',
      '并肩', '同行', '默契', '懂我', '知己', '挚友', '闺蜜',
      '兄弟', '朋友', '友谊', '一辈子', '搭子', '互相照亮', 'friend',
    ],
    primaryRgb: [164, 218, 255],
    accentRgb: [255, 204, 224],
    auroraMood: 'miss',
    framing: 'crown',
  },
  {
    id: 'crescent',
    name: '新月伴双星',
    enName: 'Lunar Twin Stars',
    symbolism: '松弛治愈 · 远离内耗 · 静谧安眠与温柔守护',
    subtitle: '雕塑银月怀抱星辉，守护每一个静谧好梦',
    keywords: [
      '治愈', '松弛', '别太累', '不累', '好好休息', '早点睡', '少熬夜',
      '好梦', '晚安', '睡个好觉', '安静', '宁静', '平静', '慢下来',
      '不焦虑', '内耗', '放轻松', '温柔以待', '月亮', '新月', 'moon',
    ],
    primaryRgb: [224, 238, 255],
    accentRgb: [255, 224, 156],
    auroraMood: 'miss',
    framing: 'crown',
  },
  {
    id: 'wings',
    name: '圣光守护双翼',
    enName: 'Celestial Wings',
    symbolism: '勇敢无畏 · 自在如风 · 突破束缚与坚定守护',
    subtitle: '双翼星光轻扇展开，托起明年的每一场奔赴',
    keywords: [
      '勇敢', '无畏', '自由', '自在', '洒脱', '坚定', '力量',
      '加油', '突破', '成长', '守护', '乘风破浪', '不被定义',
      '奔赴', '越来越好', '展翅', '腾飞', '毕业', '希望', '向前',
    ],
    primaryRgb: [238, 246, 255],
    accentRgb: [255, 222, 156],
    auroraMood: 'peace',
    framing: 'embrace',
  },
  {
    id: 'snowflake',
    name: '六瓣祈愿雪晶',
    enName: 'Nordic Crystal',
    symbolism: '身体健康 · 四季安康 · 清澈明朗无忧虑',
    subtitle: '六瓣霜花在极光星空下缓缓旋转，护佑四季健康安康',
    keywords: [
      '健康', '安康', '身体健康', '平安喜乐', '无忧', '无忧无虑',
      '舒心', '明朗', '长乐', '百病不侵', '活力', '元气', '健健康康',
      '四季', '岁岁', 'health',
    ],
    primaryRgb: [184, 242, 255],
    accentRgb: [255, 255, 255],
    auroraMood: 'peace',
    framing: 'crown',
  },
  {
    id: 'sleigh',
    name: '皇家星尘雪橇',
    enName: 'Royal Sleigh',
    symbolism: '童话奇遇 · 满载而归 · 满满节日惊喜与丰盛',
    subtitle: '雕花雪橇载满星光礼物，踏云掠过极光夜空',
    keywords: [
      '惊喜', '满载而归', '收获满满', '丰盛', '仪式感', '童话',
      '奇妙', '缤纷', '礼物', '圣诞老人', '雪橇', 'santa', 'sleigh', 'gift',
    ],
    softKeywords: ['圣诞快乐', '圣诞节', '圣诞', 'merry christmas', '节日快乐'],
    primaryRgb: [255, 224, 154],
    accentRgb: [236, 246, 255],
    auroraMood: 'joy',
    framing: 'embrace',
  },
  {
    id: 'bells',
    name: '冬日星光双铃',
    enName: 'Holiday Bells',
    symbolism: '明快欢喜 · 笑口常开 · 甜蜜轻快的小确幸',
    subtitle: '雕花星光双铃伴缎带轻响，满载欢喜与甜蜜',
    keywords: [
      '开心', '欢喜', '笑口常开', '爱笑', '甜蜜', '轻松', '愉快',
      '愉悦', '小确幸', '甜甜蜜蜜', '舒畅', '乐呵呵', '哈哈',
      '顺心如意', '天天开心', '幸福', 'happy', 'joy',
    ],
    softKeywords: ['快乐'],
    primaryRgb: [255, 226, 152],
    accentRgb: [232, 244, 255],
    auroraMood: 'joy',
    framing: 'crown',
  },
  {
    id: 'compass',
    name: '巴黎星辰罗盘',
    enName: 'Rose des Vents',
    symbolism: '心有方向 · 步履从容 · 奔赴锦绣前程与新岁',
    subtitle: '八芒星辰罗盘缓转，指引前方所有灿烂方向',
    keywords: [
      '方向', '未来', '前程', '锦绣', '梦想', '理想', '初心',
      '笃定', '从容', '不迷茫', '新岁', '新年', '跨年', '元旦',
      '新起点', '旅程', '探索', '扬帆', '2026', '2027', '祈愿',
    ],
    primaryRgb: [232, 242, 255],
    accentRgb: [255, 222, 154],
    auroraMood: 'default',
    framing: 'crown',
  },
];

/**
 * Weighted Semantic & Emotional Scoring:
 * Evaluates ALL 15 motifs against the entire blessing text so specific heartfelt adjectives,
 * wishes, and daily care phrases always win over generic holiday sign-offs like "圣诞快乐"!
 * For ultra-short generic blessings with zero keyword hits, deterministically hashes into a
 * curated pool of universally auspicious winter emblems so every card sparks delight.
 */
export function detectMotif(text: string): MotifConfig {
  const lower = text.trim().toLowerCase();

  // Bestie "all-in Queen's Coronation" combo: if 2+ of 暴富 / 暴瘦 / 暴美 appear together -> Starlight Tiara Crown!
  const queenComboHits = ['暴富', '暴瘦', '暴美'].filter((w) => lower.includes(w)).length;
  if (queenComboHits >= 2) {
    return getMotifById('crown');
  }

  let bestMotif: MotifConfig | null = null;
  let bestScore = 0;

  for (const motif of MOTIF_CATALOG) {
    let score = 0;
    for (const kw of motif.keywords) {
      if (lower.includes(kw)) {
        // Longer specific poetic phrases ("闪闪发光", "好久不见", "好好吃饭") score higher!
        score += 3.0 + Math.min(kw.length, 5) * 0.35;
      }
    }
    if (motif.softKeywords) {
      for (const skw of motif.softKeywords) {
        if (lower.includes(skw)) {
          score += 1.1;
        }
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestMotif = motif;
    }
  }

  if (bestMotif && bestScore > 0) {
    return bestMotif;
  }

  // Deterministic auspicious surprise pool when blessing has no explicit trigger words
  const fallbackPool: MotifId[] = ['sleigh', 'reindeer', 'bells', 'meteor_shower', 'snowflake', 'compass'];
  let hash = 0;
  for (let i = 0; i < lower.length; i++) {
    hash = (hash * 31 + lower.charCodeAt(i)) >>> 0;
  }
  return getMotifById(fallbackPool[hash % fallbackPool.length]);
}

export function getMotifById(id: MotifId): MotifConfig {
  return MOTIF_CATALOG.find((m) => m.id === id) || MOTIF_CATALOG[MOTIF_CATALOG.length - 1];
}

export interface MotifSamplePoint {
  x: number; // normalized -1..1
  y: number; // normalized -1..1 (positive UP)
  z: number; // subtle 3D sculptural depth
  isAccent: boolean;
  size: number;
  meta?: number; // extra param e.g. meteor lane index
}

/**
 * Converts pre-extracted museum-grade haute-couture engraving point clouds
 * into 3D sculptural crushed-diamond particle targets with crisp contour hierarchy.
 */
function sampleFromPointCloud(id: string, count: number): MotifSamplePoint[] {
  const cloud = MOTIF_POINT_CLOUDS[id];
  if (!cloud || cloud.length === 0) return [];

  const total = cloud.length;
  const out: MotifSamplePoint[] = [];
  const take = Math.min(count, total);
  const step = total / take;

  for (let i = 0; i < take; i++) {
    const [xm, ym, role] = cloud[Math.min(total - 1, Math.floor(i * step))];
    const x = xm / 1000;
    const y = ym / 1000;
    // Gentle convex holographic relief so slow 3D sway feels sculpted, never flat
    const z = (Math.cos(Math.min(1.5, Math.abs(x) * 1.15)) * 0.10) + (Math.random() - 0.5) * 0.06;
    const isAccent = role === 2;
    const size =
      role === 2
        ? 0.82 + Math.random() * 0.42
        : role === 1
          ? 0.58 + Math.random() * 0.34
          : 0.42 + Math.random() * 0.28;
    out.push({ x, y, z, isAccent, size });
  }
  return out;
}

/**
 * Draws a miniature monochrome champagne-gold line hallmark for the Midnight Velvet Couture Card!
 */
export function drawMotifHallmark(
  ctx: CanvasRenderingContext2D,
  motifId: MotifId,
  cx: number,
  cy: number,
  radius: number,
  color: string
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.05;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Delicate outer couture seal ring
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();

  const r = radius * 0.58;
  ctx.beginPath();
  switch (motifId) {
    case 'bouquet':
    case 'heart': {
      ctx.moveTo(0, r * 0.65);
      ctx.bezierCurveTo(-r * 1.05, r * 0.1, -r * 0.9, -r * 0.85, 0, -r * 0.28);
      ctx.bezierCurveTo(r * 0.9, -r * 0.85, r * 1.05, r * 0.1, 0, r * 0.65);
      break;
    }
    case 'crescent': {
      ctx.arc(-r * 0.12, 0, r * 0.78, -Math.PI * 0.55, Math.PI * 0.55, true);
      ctx.arc(r * 0.22, 0, r * 0.58, Math.PI * 0.45, -Math.PI * 0.45, false);
      break;
    }
    case 'snowflake': {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      break;
    }
    case 'crown': {
      ctx.moveTo(-r * 0.75, r * 0.42);
      ctx.lineTo(-r * 0.82, -r * 0.28);
      ctx.lineTo(-r * 0.32, r * 0.05);
      ctx.lineTo(0, -r * 0.55);
      ctx.lineTo(r * 0.32, r * 0.05);
      ctx.lineTo(r * 0.82, -r * 0.28);
      ctx.lineTo(r * 0.75, r * 0.42);
      ctx.closePath();
      break;
    }
    case 'meteor_shower': {
      ctx.moveTo(-r * 0.72, r * 0.45); ctx.lineTo(r * 0.68, -r * 0.52);
      ctx.moveTo(-r * 0.38, r * 0.72); ctx.lineTo(r * 0.52, r * 0.02);
      ctx.moveTo(-r * 0.65, -r * 0.05); ctx.lineTo(r * 0.18, -r * 0.65);
      break;
    }
    default: {
      // Classic 8-point compass rose star emblem
      ctx.moveTo(0, -r); ctx.lineTo(0, r);
      ctx.moveTo(-r, 0); ctx.lineTo(r, 0);
      ctx.moveTo(-r * 0.55, -r * 0.55); ctx.lineTo(r * 0.55, r * 0.55);
      ctx.moveTo(r * 0.55, -r * 0.55); ctx.lineTo(-r * 0.55, r * 0.55);
      break;
    }
  }
  ctx.stroke();
  ctx.restore();
}

export function sampleMotifPoints(id: MotifId, count = 1320): MotifSamplePoint[] {
  // 9 figurative haute-couture sculptures sourced from precision engraving point clouds!
  if (id in MOTIF_POINT_CLOUDS) {
    return sampleFromPointCloud(id, count);
  }

  const j = (amp: number) => (Math.random() - 0.5) * amp;

  switch (id) {
    // ⑤ 双环心之星印
    case 'heart': {
      const pts: MotifSamplePoint[] = [];
      for (let i = 0; i < count; i++) {
        if (i < count * 0.84) {
          const t = (i / (count * 0.84)) * Math.PI * 2;
          const layer = i % 3 === 0 ? 1.02 : i % 3 === 1 ? 0.86 : 0.72;
          const tilt = i % 3 === 1 ? 0.08 : -0.05;
          const rawX = (16 * Math.pow(Math.sin(t), 3)) / 18 * layer;
          const rawY = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 18 * layer + 0.08;
          const x = rawX * Math.cos(tilt) - rawY * Math.sin(tilt) + j(0.024);
          const y = rawX * Math.sin(tilt) + rawY * Math.cos(tilt) + j(0.024);
          pts.push({ x, y, z: Math.sin(t * 2) * 0.14 + j(0.05), isAccent: i % 3 === 2, size: 0.62 + Math.random() * 0.55 });
        } else {
          const a = Math.random() * Math.PI * 2;
          const r = 0.94 + Math.random() * 0.24;
          pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * 0.78, z: j(0.20), isAccent: true, size: 0.62 + Math.random() * 0.62 });
        }
      }
      return pts;
    }

    // ⑨ 六瓣北欧祈愿雪晶
    case 'snowflake': {
      const pts: MotifSamplePoint[] = [];
      const perArm = Math.floor(count / 6);
      for (let arm = 0; arm < 6; arm++) {
        const a = (arm * Math.PI) / 3;
        const ca = Math.cos(a), sa = Math.sin(a);
        const px = -sa, py = ca;
        for (let k = 0; k < perArm; k++) {
          const rType = Math.random();
          if (rType < 0.38) {
            const d = Math.random() * 0.94;
            pts.push({ x: ca * d + j(0.014), y: sa * d + j(0.014), z: j(0.05), isAccent: d > 0.78, size: 0.62 + Math.random() * 0.50 });
          } else if (rType < 0.76) {
            const node = rType < 0.50 ? 0.34 : rType < 0.64 ? 0.60 : 0.80;
            const branchLen = node === 0.34 ? 0.32 : node === 0.60 ? 0.27 : 0.16;
            const side = Math.random() < 0.5 ? 1 : -1;
            const u = Math.random() * branchLen;
            pts.push({
              x: ca * (node + u * 0.62) + px * side * u * 0.78 + j(0.012),
              y: sa * (node + u * 0.62) + py * side * u * 0.78 + j(0.012),
              z: j(0.05),
              isAccent: u > branchLen * 0.72,
              size: 0.60 + Math.random() * 0.48,
            });
          } else {
            const d = rType < 0.88 ? 0.26 : 0.48;
            const t = Math.random();
            const a2 = ((arm + 1) * Math.PI) / 3;
            pts.push({
              x: (ca * (1 - t) + Math.cos(a2) * t) * d + j(0.011),
              y: (sa * (1 - t) + Math.sin(a2) * t) * d + j(0.011),
              z: j(0.04),
              isAccent: true,
              size: 0.68,
            });
          }
        }
      }
      return pts;
    }

    // ⑫ 流星许愿雨 (Perseid / Geminid Wide-Angle Astrophotography Radiant Meteor Shower!)
    // Radiant point sits upper-right (1.42, 1.18): meteors fan out organically at realistic perspective angles
    // with varied lengths, needle-thin ionization tails, blazing diamond fireball heads & twinkling Milky Way backdrop!
    case 'meteor_shower': {
      const pts: MotifSamplePoint[] = [];
      // 11 organically staggered photographic meteors fanning from upper-right radiant
      const lanes: {
        x0: number;
        y0: number;
        ang: number; // flight direction in radians (sweeping down-left from radiant)
        len: number;
        hero: boolean;
      }[] = [
        { x0: 0.72, y0: 0.84, ang: -2.42, len: 0.54, hero: false }, // short steep meteor near radiant
        { x0: 0.34, y0: 0.92, ang: -2.56, len: 0.88, hero: true },  // bright upper fireball
        { x0: -0.18, y0: 0.82, ang: -2.66, len: 0.72, hero: false },
        { x0: 0.96, y0: 0.42, ang: -2.30, len: 0.62, hero: false },
        { x0: 0.56, y0: 0.46, ang: -2.48, len: 1.18, hero: true },  // GRAND HERO FIREBALL across sky center!
        { x0: 0.04, y0: 0.48, ang: -2.60, len: 0.94, hero: false },
        { x0: -0.44, y0: 0.44, ang: -2.72, len: 0.76, hero: false },
        { x0: 0.84, y0: -0.02, ang: -2.36, len: 0.82, hero: false },
        { x0: 0.36, y0: 0.04, ang: -2.52, len: 1.08, hero: true },  // dramatic lower sweeping fireball
        { x0: -0.16, y0: 0.02, ang: -2.64, len: 0.84, hero: false },
        { x0: 0.62, y0: -0.34, ang: -2.44, len: 0.64, hero: false },
      ];

      // 1. Delicate deep-sky twinkling starfield backdrop (18% of particles, meta = -1 = stationary stars)
      const bgStars = Math.floor(count * 0.18);
      for (let i = 0; i < bgStars; i++) {
        pts.push({
          x: (Math.random() * 2 - 1) * 1.28,
          y: (Math.random() * 2 - 1) * 0.96,
          z: -0.15 + j(0.12),
          isAccent: i % 5 === 0,
          size: 0.32 + Math.pow(Math.random(), 2.2) * 0.68,
          meta: -1,
        });
      }

      // 2. 11 Photographic Radiant Meteors (razor-needle ionization wake -> incandescent diamond head!)
      const meteorPts = count - bgStars;
      for (let i = 0; i < meteorPts; i++) {
        // Hero fireballs get ~1.4x more particles so they blaze unmistakably brighter
        const laneIdx = i % lanes.length;
        const lane = lanes[laneIdx];
        const dx = Math.cos(lane.ang);
        const dy = Math.sin(lane.ang);
        const px = -dy;
        const py = dx;

        // Concentrate particles toward the bright front half & blazing diamond head (u: 0=needle tail -> 1=fireball head)
        const u = Math.pow(Math.random(), 0.56);
        const isHead = u > 0.91;
        // True photographic taper: razor-thin at u=0, swelling subtly near the blazing head
        const width = isHead
          ? (lane.hero ? 0.024 : 0.016)
          : (0.002 + Math.pow(u, 1.8) * (lane.hero ? 0.015 : 0.009));
        const lateral = (Math.random() - 0.5) * 2.0 * width;

        const x = lane.x0 + dx * (u * lane.len) + px * lateral;
        const y = lane.y0 + dy * (u * lane.len) + py * lateral;

        // Encode both lane index and longitudinal u (0..999) into meta for live photographic streak animation!
        const metaCode = laneIdx * 1000 + Math.min(999, Math.floor(u * 1000));
        pts.push({
          x,
          y,
          z: (u - 0.5) * 0.10,
          isAccent: isHead || (lane.hero && u > 0.65),
          size: isHead
            ? (lane.hero ? 1.35 + Math.random() * 0.55 : 1.05 + Math.random() * 0.40)
            : (0.28 + Math.pow(u, 1.35) * (lane.hero ? 0.82 : 0.58)),
          meta: metaCode,
        });
      }
      return pts;
    }

    // ⑬ 巴黎星辰罗盘 (8-Point Celestial Compass)
    case 'compass':
    default: {
      const pts: MotifSamplePoint[] = [];
      const ringN = Math.floor(count * 0.30);
      for (let i = 0; i < ringN; i++) {
        const a = (i / ringN) * Math.PI * 2;
        const r = (i % 5 === 0 ? 0.60 : 0.86) + j(0.014);
        pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r, z: j(0.05), isAccent: i % 5 === 0, size: 0.64 });
      }
      while (pts.length < count) {
        const idx = pts.length - ringN;
        const isCardinal = idx % 3 !== 0;
        const rayIdx = idx % 4;
        const ang = isCardinal ? (rayIdx * Math.PI) / 2 : (rayIdx * Math.PI) / 2 + Math.PI / 4;
        const maxLen = isCardinal ? 0.96 : 0.56;
        const d = Math.pow(Math.random(), 1.15) * maxLen;
        const taper = (1 - d / maxLen) * (isCardinal ? 0.105 : 0.068);
        const perp = ang + Math.PI / 2;
        const side = (Math.random() * 2 - 1) * taper;
        pts.push({
          x: Math.cos(ang) * d + Math.cos(perp) * side,
          y: Math.sin(ang) * d + Math.sin(perp) * side,
          z: j(0.07),
          isAccent: isCardinal && d > maxLen * 0.52,
          size: 0.66 + (1 - d / maxLen) * 0.58,
        });
      }
      return pts;
    }
  }
}
