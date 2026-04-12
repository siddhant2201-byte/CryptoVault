import axios from 'axios';

const BASE = 'https://api.coingecko.com/api/v3';

const api = axios.create({ baseURL: BASE, timeout: 15000, headers: { 'x-cg-demo-api-key': 'CG-DdKtkQseM9BysKiofUD2tMX9' } });

// ─── TTL-based in-memory cache ───────────────────────────────────────────────
const CACHE_TTL = {
  markets: 30_000,   // 30s — price data changes fast
  trending: 120_000,   // 2 min
  global: 60_000,   // 1 min
  marketChart: 60_000,
  ohlc: 60_000,
  coinDetail: 120_000,
  search: 60_000,
};

const _store = {};

export const cache = {
  get(key) {
    const entry = _store[key];
    if (!entry) return null;
    const ttl = CACHE_TTL[key.split(':')[0]] ?? 60_000;
    if (Date.now() - entry.ts > ttl) { delete _store[key]; return null; }
    return entry.data;
  },
  set(key, data) { _store[key] = { data, ts: Date.now() }; },
  age(key) {
    const entry = _store[key];
    return entry ? Math.round((Date.now() - entry.ts) / 1000) : null;
  },
  invalidate(key) { delete _store[key]; },
  clear() { Object.keys(_store).forEach(k => delete _store[k]); },
};

// ─── Cached fetch helper ─────────────────────────────────────────────────────
// Returns { data, fromCache, cacheAge } so callers can report cache status
async function cachedGet(cacheKey, url, params = {}) {
  const hit = cache.get(cacheKey);
  if (hit) return { data: hit, fromCache: true, cacheAge: cache.age(cacheKey) };
  const res = await api.get(url, { params });
  cache.set(cacheKey, res.data);
  return { data: res.data, fromCache: false, cacheAge: 0 };
}

// ─── API methods (drop-in replacements for the originals) ────────────────────

export const getMarkets = (page = 1, perPage = 100) =>
  cachedGet('markets', '/coins/markets', {
    vs_currency: 'usd',
    order: 'market_cap_desc',
    per_page: perPage,
    page,
    sparkline: true,
    price_change_percentage: '1h,24h,7d',
  });

export const getMarketChart = (coinId, days = 1) =>
  cachedGet(`marketChart:${coinId}:${days}`, `/coins/${coinId}/market_chart`, {
    vs_currency: 'usd',
    days,
    interval: days <= 1 ? 'minutely' : days <= 90 ? 'hourly' : 'daily',
  });

export const getOHLC = (coinId, days = 1) =>
  cachedGet(`ohlc:${coinId}:${days}`, `/coins/${coinId}/ohlc`, {
    vs_currency: 'usd', days,
  });

export const getTrending = () =>
  cachedGet('trending', '/search/trending');

export const searchCoins = (query) =>
  cachedGet(`search:${query}`, '/search', { query });

export const getCoinDetail = (coinId) =>
  cachedGet(`coinDetail:${coinId}`, `/coins/${coinId}`, {
    localization: false, tickers: false, community_data: false, developer_data: false,
  });

export const getGlobal = () =>
  cachedGet('global', '/global');

export const getTopGainers = () =>
  cachedGet('gainers', '/coins/markets', {
    vs_currency: 'usd',
    order: 'percent_change_24h_desc',
    per_page: 20,
    page: 1,
    sparkline: false,
    price_change_percentage: '24h',
  });

export const DAYS_MAP = { '1D': 1, '1W': 7, '1M': 30, '3M': 90, '1Y': 365 };