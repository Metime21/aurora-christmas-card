import { CHRISTMAS_THEME, detectKeywordMagic, pickWishColor } from '../config/theme';
import { CHRISTMAS_DEADLINE_ISO, isTreeSealedNow } from './moderation';
import type { TreeState, WishItem } from '../types/wish';

/**
 * Storage adapter interface.
 * - Default (static hosting): LocalStorage + compact URL gift payload (`?d=...`).
 * - Optional self-hosted backend: set `VITE_API_BASE` (e.g. "/api" or "https://your-api.example.com")
 *   to connect your own persistent server & shared tree database.
 */
export interface WishStorageAdapter {
  loadTree(
    treeId: string,
    opts?: { giftId?: string | null; secretKey?: string | null; offset?: number; limit?: number }
  ): Promise<TreeState>;
  loadMoreWishes(
    treeId: string,
    offset: number,
    limit: number,
    opts?: { giftId?: string | null; secretKey?: string | null }
  ): Promise<{ wishes: WishItem[]; totalCount: number; hasMore: boolean }>;
  addWish(treeId: string, input: {
    to: string;
    from: string;
    content: string;
    isPrivate: boolean;
  }): Promise<{ wish: WishItem; totalCount: number }>;
  addEcho(treeId: string, wishId: string, by?: string): Promise<WishItem | null>;
  hideWish?(treeId: string, wishId: string, adminToken: string): Promise<boolean>;
}

const STORAGE_PREFIX = 'aurora_tree_v1_';

function randomId(len = 7): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

// Compact UTF-8 safe Base64URL encoding for serverless static fallback gift sharing
export function encodeGiftPayload(wish: WishItem): string {
  const slim = {
    i: wish.id,
    t: wish.to,
    f: wish.from,
    c: wish.content,
    p: wish.isPrivate ? 1 : 0,
    k: wish.secretKey || '',
    m: wish.magic,
    col: wish.color,
    at: wish.createdAt,
  };
  const json = JSON.stringify(slim);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function decodeGiftPayload(treeId: string, encoded: string): WishItem | null {
  try {
    const pad = encoded.length % 4 === 0 ? '' : '='.repeat(4 - (encoded.length % 4));
    const b64 = encoded.replace(/-/g, '+').replace(/_/g, '/') + pad;
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const slim = JSON.parse(new TextDecoder().decode(bytes));
    return {
      id: slim.i || randomId(),
      treeId,
      to: slim.t || '你',
      from: slim.f || '好友',
      content: slim.c || '',
      isPrivate: Boolean(slim.p),
      secretKey: slim.k || undefined,
      magic: slim.m || 'default',
      color: slim.col || '#5ff5e0',
      echoes: [],
      createdAt: slim.at || Date.now(),
    };
  } catch {
    return null;
  }
}

class LocalTreeStorage implements WishStorageAdapter {
  private read(treeId: string): TreeState {
    const raw = localStorage.getItem(STORAGE_PREFIX + treeId);
    if (raw) {
      try {
        return JSON.parse(raw) as TreeState;
      } catch {
        // fall through
      }
    }
    return {
      treeId,
      festival: CHRISTMAS_THEME.id,
      wishes: [],
      createdAt: Date.now(),
    };
  }

  private write(state: TreeState): void {
    localStorage.setItem(STORAGE_PREFIX + state.treeId, JSON.stringify(state));
  }

  async loadTree(treeId: string): Promise<TreeState> {
    const state = this.read(treeId);
    state.totalCount = state.wishes.length;
    state.sealed = isTreeSealedNow();
    state.deadlineIso = CHRISTMAS_DEADLINE_ISO || undefined;
    return state;
  }

  async loadMoreWishes(
    treeId: string,
    offset: number,
    limit: number
  ): Promise<{ wishes: WishItem[]; totalCount: number; hasMore: boolean }> {
    const state = this.read(treeId);
    const total = state.wishes.length;
    const rev = [...state.wishes].reverse();
    const slice = rev.slice(offset, offset + limit).reverse();
    return { wishes: slice, totalCount: total, hasMore: offset + limit < total };
  }

  async addWish(treeId: string, input: {
    to: string;
    from: string;
    content: string;
    isPrivate: boolean;
  }): Promise<{ wish: WishItem; totalCount: number }> {
    const state = this.read(treeId);
    if (isTreeSealedNow()) {
      throw new Error('SEALED');
    }
    const magicCfg = detectKeywordMagic(input.content);
    const seqNumber = state.wishes.length + 1;
    const wish: WishItem = {
      id: randomId(8),
      treeId,
      seqNumber,
      to: input.to.trim(),
      from: input.from.trim(),
      content: input.content.trim(),
      isPrivate: input.isPrivate,
      secretKey: input.isPrivate ? randomId(6) : undefined,
      magic: magicCfg.id,
      color: pickWishColor(magicCfg.id, state.wishes.length),
      echoes: [],
      createdAt: Date.now(),
    };
    state.wishes.push(wish);
    state.totalCount = state.wishes.length;
    this.write(state);
    return { wish, totalCount: state.wishes.length };
  }

  async addEcho(treeId: string, wishId: string, by?: string): Promise<WishItem | null> {
    const state = this.read(treeId);
    const target = state.wishes.find((w) => w.id === wishId);
    if (!target) return null;
    target.echoes.push({ at: Date.now(), by });
    this.write(state);
    return target;
  }

  upsertExternalWish(treeId: string, wish: WishItem): TreeState {
    const state = this.read(treeId);
    if (!state.wishes.some((w) => w.id === wish.id)) {
      state.wishes.push(wish);
      this.write(state);
    }
    return state;
  }
}

class RemoteApiTreeStorage implements WishStorageAdapter {
  constructor(private readonly baseUrl: string) {}

  private buildEndpoint(path: string): string {
    if (this.baseUrl === '/api') return `/api${path}`;
    return `${this.baseUrl}/api${path}`;
  }

  private async fetchWithTimeout(url: string, init?: RequestInit, timeoutMs = 10000): Promise<Response> {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      return await fetch(url, { ...init, signal: ctrl.signal });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw new Error('网络连接超时，请重试放飞 ✦');
      }
      throw new Error('网络开小差啦，请稍后重试 ✦');
    } finally {
      window.clearTimeout(timer);
    }
  }

  async loadTree(
    treeId: string,
    opts?: { giftId?: string | null; secretKey?: string | null; offset?: number; limit?: number }
  ): Promise<TreeState> {
    const qs = new URLSearchParams();
    if (opts?.giftId) qs.set('giftId', opts.giftId);
    if (opts?.secretKey) qs.set('secretKey', opts.secretKey);
    if (typeof opts?.offset === 'number' && opts.offset > 0) qs.set('offset', String(opts.offset));
    if (typeof opts?.limit === 'number' && opts.limit > 0) qs.set('limit', String(opts.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    const res = await this.fetchWithTimeout(`${this.buildEndpoint(`/trees/${encodeURIComponent(treeId)}`)}${suffix}`);
    if (!res.ok) throw new Error('Failed to load tree');
    return (await res.json()) as TreeState;
  }

  async loadMoreWishes(
    treeId: string,
    offset: number,
    limit: number,
    opts?: { giftId?: string | null; secretKey?: string | null }
  ): Promise<{ wishes: WishItem[]; totalCount: number; hasMore: boolean }> {
    const data = await this.loadTree(treeId, { ...opts, offset, limit });
    const totalCount = data.totalCount ?? data.wishes.length;
    return {
      wishes: data.wishes || [],
      totalCount,
      hasMore: offset + (data.wishes?.length || 0) < totalCount,
    };
  }

  async addWish(treeId: string, input: {
    to: string;
    from: string;
    content: string;
    isPrivate: boolean;
  }): Promise<{ wish: WishItem; totalCount: number }> {
    const res = await this.fetchWithTimeout(this.buildEndpoint(`/trees/${encodeURIComponent(treeId)}/wishes`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.message || data.error || 'Failed to add wish');
    }
    const wish = (data.wish ?? data) as WishItem;
    const totalCount = typeof data.totalCount === 'number' ? data.totalCount : (wish.seqNumber ?? 1);
    return { wish, totalCount };
  }

  async addEcho(treeId: string, wishId: string, by?: string): Promise<WishItem | null> {
    const res = await this.fetchWithTimeout(
      this.buildEndpoint(`/trees/${encodeURIComponent(treeId)}/wishes/${encodeURIComponent(wishId)}/echo`),
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ by }),
      }
    );
    if (!res.ok) return null;
    return (await res.json()) as WishItem;
  }

  async hideWish(treeId: string, wishId: string, adminToken: string): Promise<boolean> {
    const res = await this.fetchWithTimeout(this.buildEndpoint(`/trees/${encodeURIComponent(treeId)}/admin/hide`), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Token': adminToken },
      body: JSON.stringify({ wishId }),
    });
    return res.ok;
  }
}

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined)?.trim();

export const localStorageEngine = new LocalTreeStorage();
export const treeStorage: WishStorageAdapter = API_BASE
  ? new RemoteApiTreeStorage(API_BASE.replace(/\/$/, ''))
  : localStorageEngine;

export interface RouteContext {
  treeId: string;
  giftId: string | null;
  secretKey: string | null;
  encodedGift: string | null;
  adminToken: string | null;
}

export function parseRouteContext(): RouteContext {
  const params = new URLSearchParams(window.location.search);
  let treeId = params.get('t') || '';
  if (!treeId) {
    treeId = 'aurora-2026';
  }
  return {
    treeId,
    giftId: params.get('g'),
    secretKey: params.get('k'),
    encodedGift: params.get('d'),
    adminToken: params.get('admin'),
  };
}

export function buildGiftShareUrl(wish: WishItem): string {
  const url = new URL(window.location.href);
  url.search = '';
  url.searchParams.set('t', wish.treeId);
  url.searchParams.set('g', wish.id);
  if (wish.isPrivate && wish.secretKey) {
    url.searchParams.set('k', wish.secretKey);
  }
  // When running in static mode without remote API, embed compact payload so cross-phone sharing works out of the box!
  if (!API_BASE) {
    url.searchParams.set('d', encodeGiftPayload(wish));
  }
  return url.toString();
}
