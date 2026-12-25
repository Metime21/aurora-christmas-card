/**
 * Optional Settlement Deadline & Content Safety Guard
 *
 * By default, the open-source edition stays permanently open so anyone can deploy
 * or remix it year-round. To automatically seal a tree into read-only mode after
 * a specific holiday cutoff, set `VITE_DEADLINE_ISO` at build time (ISO-8601 UTC,
 * e.g. `2026-12-26T12:00:00.000Z`).
 */
const RAW_DEADLINE_ISO = (
  (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_DEADLINE_ISO || ''
).trim();
export const CHRISTMAS_DEADLINE_ISO = RAW_DEADLINE_ISO;
export const CHRISTMAS_DEADLINE_MS = RAW_DEADLINE_ISO ? Date.parse(RAW_DEADLINE_ISO) : Number.NaN;

/**
 * Optimal visual capacity on the 3.35-turn 3D helical starlight halo:
 * Arc-length uniform placement holds 36 crisp colorful jewel starlight points.
 * Once wishes exceed 36, extra wishes are automatically fetched in batches from the backend
 * and seamlessly rotated onto the 36 slots behind the tree every revolution.
 */
export const MAX_ORBITAL_STARS = 36;
export const MAX_CONTENT_LENGTH = 1500;
export const MAX_NAME_LENGTH = 16;

export function isTreeSealedNow(serverSealed?: boolean): boolean {
  if (serverSealed === true) return true;
  if (!Number.isFinite(CHRISTMAS_DEADLINE_MS)) return false;
  return Date.now() >= CHRISTMAS_DEADLINE_MS;
}

// Strip zero-width characters, control chars, and collapse evasion punctuation for safety check
function normalizeForSafety(raw: string): string {
  return raw
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\u200B-\u200F\uFEFF\u00AD\u0000-\u001F\u007F]/g, '')
    .replace(/[\s\-_.*·•/|\\~`!@#$%^&()+=[\]{};:'",<>?，。！？、；：“”‘’（）【】《》]/g, '');
}

// Compact baseline profanity, abuse, hate, and spam-solicitation guard (backend adds full TMS + IP rate limiting)
const BLOCKED_TERMS = [
  '傻逼', '煞笔', '沙比', '妈逼', '草泥马', '操你妈', '肏你', '去死', '死全家', '脑残',
  '废物', '贱人', '婊子', '滚蛋', '他妈的', '尼玛', '操蛋', '狗日', '杂种', '畜生',
  'fuck', 'bitch', 'shit', 'asshole', 'cunt', 'whore', 'slut', 'kill yourself', 'kys',
  '加微信', '加v信', '兼职刷单', '日赚', '赌博', '博彩', '裸聊', '代孕', '办证', '发票代开',
  '色情', '约炮', '卖片', '毒品', '冰毒', '炸弹', '恐怖袭击',
];

const SPAM_URL_REGEX = /(https?:\/\/|www\.|[a-z0-9-]+\.(com|cn|net|org|vip|xyz|top|cc|io)\b)/i;

export function sanitizeUserText(raw: string, maxLen: number): string {
  return raw
    .replace(/[\u200B-\u200F\uFEFF\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function checkWishSafety(input: {
  to: string;
  from: string;
  content: string;
}): { ok: boolean; reason?: string } {
  if (input.content.length > MAX_CONTENT_LENGTH) {
    return { ok: false, reason: `祝福正文字数请控制在 ${MAX_CONTENT_LENGTH} 字以内` };
  }
  const combinedRaw = `${input.to} ${input.from} ${input.content}`;
  if (SPAM_URL_REGEX.test(combinedRaw)) {
    return { ok: false, reason: '为保护星树纯净，祝福中不支持附带外部网址链接' };
  }
  const norm = normalizeForSafety(combinedRaw);
  for (const term of BLOCKED_TERMS) {
    if (norm.includes(term.replace(/\s+/g, ''))) {
      return { ok: false, reason: '愿这棵星树只承载温暖真诚的祝福，请修改措辞后再放飞' };
    }
  }
  return { ok: true };
}
