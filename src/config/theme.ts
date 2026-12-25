import type { FestivalThemeConfig, KeywordMagicConfig, KeywordMagicId } from '../types/wish';

export const CHRISTMAS_THEME: FestivalThemeConfig = {
  id: 'christmas_aurora_2026',
  title: 'Merry Christmas',
  // Beloved polyphonic orchestral Merry Christmas / Jingle Bells arrangement (climaxDropSec locked at exact 3.20s downbeat!)
  bgmUrl: './audio/christmas-bgm.mp3',
  climaxDropSec: 3.2,
  loopStartSec: 3.2,
  loopEndSec: 37.333,
  // Cohesive 3-tone haute-jewelry palette harmonizing with the platinum-silver tree, glacier Earth arc & champagne-gold typography
  jewelPalette: [
    '#f4d794', // Warm Champagne Gold
    '#a6e4f7', // Glacier Ice-Blue Diamond
    '#eabcc4', // Muted Parisian Rose-Gold
  ],
  magics: {
    love: {
      id: 'love',
      label: '极光粉韵',
      poeticDesc: '玫瑰极光在夜空缓缓漫开',
      keywords: ['爱', '喜欢', '永远', '浪漫', '心动', '余生', '偏爱', '爱你', 'love'],
      starColor: '#eabcc4',
      auroraPrimary: [0.95, 0.36, 0.68],
      auroraSecondary: [0.62, 0.28, 0.96],
      burstType: 'hearts_glow',
    },
    peace: {
      id: 'peace',
      label: '翡翠守护',
      poeticDesc: '澄澈极光环绕星树，岁岁平安',
      keywords: ['平安', '健康', '顺遂', '无忧', '安康', '平安夜', '岁岁', '顺利', 'peace'],
      starColor: '#a6e4f7',
      auroraPrimary: [0.16, 0.96, 0.68],
      auroraSecondary: [0.22, 0.72, 0.95],
      burstType: 'emerald_ripple',
    },
    miss: {
      id: 'miss',
      label: '双星赴约',
      poeticDesc: '两颗流星划过极光，替你奔赴想念',
      keywords: ['想念', '想你', '见你', '见面', '重逢', '异地', '惦记', '思念', 'miss'],
      starColor: '#a6e4f7',
      auroraPrimary: [0.26, 0.68, 1.0],
      auroraSecondary: [0.64, 0.36, 0.98],
      burstType: 'twin_meteors',
    },
    reunion: {
      id: 'reunion',
      label: '暖夜团圆',
      poeticDesc: '冰湖泛起温暖炉火微光，如归家般安心',
      keywords: ['团圆', '回家', '家人', '陪伴', '一起', '温暖', '相聚', '身边'],
      starColor: '#f4d794',
      auroraPrimary: [1.0, 0.66, 0.34],
      auroraSecondary: [0.88, 0.36, 0.56],
      burstType: 'warm_hearth',
    },
    joy: {
      id: 'joy',
      label: '星尘礼赞',
      poeticDesc: '树顶绽开流金星尘，好运随风而来',
      keywords: ['开心', '快乐', '好运', '幸福', '发财', '暴富', '如愿', '顺心', 'merry', 'happy'],
      starColor: '#f4d794',
      auroraPrimary: [0.35, 0.94, 0.85],
      auroraSecondary: [0.98, 0.76, 0.38],
      burstType: 'champagne_burst',
    },
    default: {
      id: 'default',
      label: '极光星空',
      poeticDesc: '一颗新的星光被点亮在星轨上',
      keywords: [],
      starColor: '#f4d794',
      auroraPrimary: [0.14, 0.92, 0.72],
      auroraSecondary: [0.54, 0.26, 0.88],
      burstType: 'none',
    },
  },
};

export function detectKeywordMagic(text: string): KeywordMagicConfig {
  const lower = text.toLowerCase();
  const priority: KeywordMagicId[] = ['love', 'miss', 'reunion', 'peace', 'joy'];
  for (const id of priority) {
    const cfg = CHRISTMAS_THEME.magics[id];
    if (cfg.keywords.some((kw) => lower.includes(kw))) {
      return cfg;
    }
  }
  return CHRISTMAS_THEME.magics.default;
}

export function pickWishColor(magic: KeywordMagicId, index: number): string {
  if (magic !== 'default') {
    return CHRISTMAS_THEME.magics[magic].starColor;
  }
  const pal = CHRISTMAS_THEME.jewelPalette;
  return pal[index % pal.length];
}
