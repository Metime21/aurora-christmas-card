export type KeywordMagicId = 'love' | 'peace' | 'miss' | 'reunion' | 'joy' | 'default';

export interface WishEcho {
  at: number;
  by?: string;
}

export interface WishItem {
  id: string;
  treeId: string;
  seqNumber?: number;
  to: string;
  from: string;
  content: string;
  isPrivate: boolean;
  secretKey?: string;
  magic: KeywordMagicId;
  color: string;
  echoes: WishEcho[];
  createdAt: number;
}

export interface TreeState {
  treeId: string;
  festival: string;
  wishes: WishItem[];
  totalCount?: number;
  sealed?: boolean;
  deadlineIso?: string;
  createdAt: number;
}

export interface KeywordMagicConfig {
  id: KeywordMagicId;
  label: string;
  poeticDesc: string;
  keywords: string[];
  starColor: string;
  auroraPrimary: [number, number, number];   // 0..1 RGB
  auroraSecondary: [number, number, number]; // 0..1 RGB
  burstType: 'hearts_glow' | 'emerald_ripple' | 'twin_meteors' | 'warm_hearth' | 'champagne_burst' | 'none';
}

export interface FestivalThemeConfig {
  id: string;
  title: string;
  bgmUrl: string;
  climaxDropSec: number;
  loopStartSec: number;
  loopEndSec: number;
  jewelPalette: string[];
  magics: Record<KeywordMagicId, KeywordMagicConfig>;
}
