import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { getMarkets, getTrending, getGlobal } from '../api/coingecko';
import { useWatchlist } from '../context/WatchlistContext';
import { useAlerts }    from '../context/AlertContext';
import { useCache }     from '../context/CacheContext';
import { fmt }          from '../utils/indicators';
import SearchBar        from '../components/SearchBar';
import StatCard         from '../components/StatCard';
import CoinRow          from '../components/CoinRow';
import PriceAlerts      from '../components/PriceAlerts';

const TABLE_HEADERS = [
  { label: '',          key: null,                                    width: 30 },
  { label: '#',         key: 'market_cap_rank',                       width: 40 },
  { label: 'Asset',     key: null },
  { label: 'Price',     key: 'current_price',                         align: 'right' },
  { label: '24H %',     key: 'price_change_percentage_24h',           align: 'right' },
  { label: '7D %',      key: 'price_change_percentage_7d_in_currency',align: 'right', hideSmall: true },
  { label: 'Market Cap',key: 'market_cap',                            align: 'right', hideMed: true },
  { label: 'Volume 24H',key: 'total_volume',                          align: 'right', hideMed: true },
  { label: '7D Chart',  key: null,                                    align: 'right', width: 100 },
];

export default function Dashboard() {
  const [coins,      setCoins]      = useState([]);
  const [trending,   setTrending]   = useState([]);
  const [globalData, setGlobalData] = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [filter,     setFilter]     = useState('all');
  const [sortKey,    setSortKey]    = useState('market_cap_rank');
  const [sortDir,    setSortDir]    = useState('asc');
  const [search,     setSearch]     = useState('');

  const { watchlist, isWatched } = useWatchlist();
  const { checkAlerts }          = useAlerts();
  const { reportFetch }          = useCache();
  const navigate = useNavigate();

  // ── Data loading ──────────────────────────────────────────────────────────
  const load = useCallback(async (isRefresh = false) => {
    try {
      const [marketsRes, trendingRes, globalRes] = await Promise.allSettled([
        getMarkets(1, 10),
        getTrending(),
        getGlobal(),
      ]);

      if (marketsRes.status === 'fulfilled') {
        const result = marketsRes.value;
        setCoins(result.data);
        checkAlerts(result.data);
        reportFetch(result);           // updates cache badge in Navbar
      }
      if (trendingRes.status === 'fulfilled') {
        setTrending(trendingRes.value.data.coins?.slice(0, 7) ?? []);
      }
      if (globalRes.status === 'fulfilled') {
        setGlobalData(globalRes.value.data.data);
      }
    } finally {
      if (!isRefresh) setLoading(false);
    }
  }, [checkAlerts, reportFetch]);

  useEffect(() => {
    load();
    const t = setInterval(() => load(true), 60_000);
    return () => clearInterval(t);
  }, [load]);

  // ── Sorting ───────────────────────────────────────────────────────────────
  const handleSort = (key) => {
    if (!key) return;
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  };

  // ── Filtering + sorting ───────────────────────────────────────────────────
  const filteredCoins = coins
    .filter(c => {
      if (search) {
        const q = search.toLowerCase();
        return c.name.toLowerCase().includes(q) || c.symbol.toLowerCase().includes(q);
      }
      if (filter === 'watchlist') return isWatched(c.id);
      if (filter === 'gainers')   return (c.price_change_percentage_24h ?? 0) > 0;
      if (filter === 'losers')    return (c.price_change_percentage_24h ?? 0) < 0;
      return true;
    })
    .sort((a, b) => {
      const va = a[sortKey] ?? 0, vb = b[sortKey] ?? 0;
      return sortDir === 'asc' ? (va > vb ? 1 : -1) : (va < vb ? 1 : -1);
    });

  const topGainers = [...coins]
    .sort((a, b) => (b.price_change_percentage_24h ?? 0) - (a.price_change_percentage_24h ?? 0))
    .slice(0, 5);

  const change = globalData?.market_cap_change_percentage_24h_usd;

  // ── Stat card data ────────────────────────────────────────────────────────
  const statCards = [
    {
      label: 'Total Market Cap',
      value: fmt.large(globalData?.total_market_cap?.usd),
      sub:   change !== undefined ? `${change > 0 ? '▲' : '▼'} ${Math.abs(change).toFixed(2)}% (24h)` : null,
      color: (change ?? 0) >= 0 ? 'var(--green)' : 'var(--red)',
    },
    { label: '24H Volume',    value: fmt.large(globalData?.total_volume?.usd),                          icon: '◈' },
    { label: 'BTC Dominance', value: `${globalData?.market_cap_percentage?.btc?.toFixed(1) ?? '—'}%`, color: 'var(--amber)',  icon: '₿' },
    { label: 'ETH Dominance', value: `${globalData?.market_cap_percentage?.eth?.toFixed(1) ?? '—'}%`, color: 'var(--purple)', icon: '◆' },
    { label: 'Active Cryptos',value: globalData?.active_cryptocurrencies?.toLocaleString() ?? '—',     icon: '◉' },
    { label: 'Markets',       value: globalData?.markets?.toLocaleString() ?? '—',                     icon: '⊞' },
  ];

  return (
    <motion.div
      style={styles.page}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      {/* Header */}
      <motion.div
        style={styles.header}
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1,  y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div>
          <h1 style={styles.title}>Market Overview</h1>
          <p style={{ color: 'var(--text-2)', fontSize: '12px', marginTop: '2px' }}>
            Live data · updates every 60s
          </p>
        </div>
        <SearchBar value={search} onChange={setSearch} />
      </motion.div>

      {/* Stats grid */}
      <div style={styles.statsGrid}>
        {statCards.map((card, i) => (
          <StatCard key={card.label} {...card} index={i} />
        ))}
      </div>

      <div style={styles.body}>
        {/* Left column — table + alerts */}
        <div>
          <motion.div
            style={styles.mainSection}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1,  y: 0 }}
            transition={{ delay: 0.15, duration: 0.4 }}
          >
            {/* Filter tabs */}
            <div style={styles.tableHeader}>
              <div style={styles.filters}>
                {[
                  { key: 'all',       label: 'All Assets' },
                  { key: 'watchlist', label: `⋆ Watchlist (${watchlist.length})` },
                  { key: 'gainers',   label: '▲ Gainers' },
                  { key: 'losers',    label: '▼ Losers' },
                ].map(f => (
                  <motion.button
                    key={f.key}
                    className={`btn${filter === f.key ? ' active' : ''}`}
                    onClick={() => setFilter(f.key)}
                    style={{ fontSize: '11px', padding: '4px 10px' }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                  >
                    {f.label}
                  </motion.button>
                ))}
              </div>
              <span style={{ color: 'var(--text-2)', fontSize: '11px' }}>
                {!loading && `${filteredCoins.length} coins`}
              </span>
            </div>

            <div style={{ overflowX: 'auto' }}>
              <table style={styles.table}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {TABLE_HEADERS.map((h, i) => (
                      <th
                        key={i}
                        style={{ ...styles.th, textAlign: h.align || 'left', width: h.width, cursor: h.key ? 'pointer' : 'default' }}
                        onClick={() => handleSort(h.key)}
                        className={h.hideSmall ? 'col-hide-sm' : h.hideMed ? 'col-hide-md' : ''}
                      >
                        {h.label}
                        {h.key && sortKey === h.key && (
                          <span style={{ fontSize: '9px', marginLeft: '3px' }}>
                            {sortDir === 'asc' ? '▲' : '▼'}
                          </span>
                        )}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence mode="popLayout">
                    {loading
                      ? Array(12).fill(0).map((_, i) => (
                        <motion.tr
                          key={`sk-${i}`}
                          style={{ borderBottom: '1px solid var(--border)' }}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: i * 0.03 }}
                        >
                          {[...Array(9)].map((_, j) => (
                            <td key={j} style={{ padding: '12px 8px' }}>
                              <div className="skeleton" style={{ height: '14px', width: j === 2 ? '120px' : '60px' }} />
                            </td>
                          ))}
                        </motion.tr>
                      ))
                      : filteredCoins.map((coin, i) => (
                        <CoinRow key={coin.id} coin={coin} rank={i} />
                      ))
                    }
                  </AnimatePresence>
                </tbody>
              </table>

              <AnimatePresence>
                {!loading && filteredCoins.length === 0 && (
                  <motion.div
                    style={styles.empty}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{   opacity: 0 }}
                  >
                    {filter === 'watchlist'
                      ? 'No watchlist items yet. Click ☆ on any coin to add it.'
                      : 'No coins match your search.'}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>

          {/* Price Alerts section */}
          <PriceAlerts coins={coins} />
        </div>

        {/* Right sidebar */}
        <motion.div
          style={styles.sidebar}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1,  x: 0 }}
          transition={{ delay: 0.25, duration: 0.4 }}
        >
          {/* Top Gainers */}
          <div className="card" style={styles.sideCard}>
            <div style={styles.sideHeader}>
              <span style={{ color: 'var(--green)', fontSize: '11px', letterSpacing: '0.06em' }}>▲ TOP GAINERS</span>
              <span style={{ color: 'var(--text-2)', fontSize: '11px' }}>24H</span>
            </div>
            {topGainers.map((coin, i) => (
              <motion.div
                key={coin.id}
                style={styles.sideRow}
                onClick={() => navigate(`/charts/${coin.id}`)}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1,  x: 0 }}
                transition={{ delay: 0.3 + i * 0.06 }}
                whileHover={{ background: 'var(--bg-2)' }}
              >
                <span style={{ color: 'var(--text-2)', fontSize: '11px', width: '20px' }}>{i + 1}</span>
                <img src={coin.image} alt={coin.name}
                  style={{ width: 20, height: 20, borderRadius: '50%' }}
                  onError={e => { e.target.style.display = 'none'; }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '12px', color: 'var(--text-0)', fontFamily: 'var(--font-display)', fontWeight: 600 }}>
                    {coin.symbol?.toUpperCase()}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-2)' }}>{fmt.price(coin.current_price)}</div>
                </div>
                <span className="tag tag-green">{fmt.pct(coin.price_change_percentage_24h)}</span>
              </motion.div>
            ))}
          </div>

          {/* Trending */}
          <div className="card" style={styles.sideCard}>
            <div style={styles.sideHeader}>
              <span style={{ color: 'var(--accent)', fontSize: '11px', letterSpacing: '0.06em' }}>◈ TRENDING</span>
              <span style={{ color: 'var(--text-2)', fontSize: '11px' }}>24H</span>
            </div>
            {trending.map((item, i) => {
              const coin = item.item;
              return (
                <motion.div
                  key={coin.id}
                  style={styles.sideRow}
                  onClick={() => navigate(`/charts/${coin.id}`)}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1,  x: 0 }}
                  transition={{ delay: 0.35 + i * 0.06 }}
                  whileHover={{ background: 'var(--bg-2)' }}
                >
                  <span style={{ color: 'var(--text-2)', fontSize: '11px', width: '20px' }}>{i + 1}</span>
                  <img src={coin.thumb} alt={coin.name}
                    style={{ width: 20, height: 20, borderRadius: '50%' }}
                    onError={e => { e.target.style.display = 'none'; }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '12px', color: 'var(--text-0)', fontFamily: 'var(--font-display)', fontWeight: 600 }}>
                      {coin.name}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-2)' }}>#{coin.market_cap_rank}</div>
                  </div>
                  <span className="tag tag-accent">#{i + 1}</span>
                </motion.div>
              );
            })}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

const styles = {
  page:        { padding: '24px', maxWidth: '1600px', margin: '0 auto' },
  header:      { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px', gap: '16px', flexWrap: 'wrap' },
  title:       { fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 800, color: 'var(--text-0)', letterSpacing: '-0.01em' },
  statsGrid:   { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '10px', marginBottom: '20px' },
  body:        { display: 'grid', gridTemplateColumns: '1fr 280px', gap: '16px', alignItems: 'start' },
  mainSection: { background: 'var(--bg-1)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', overflow: 'hidden' },
  tableHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 12px 0' },
  filters:     { display: 'flex', gap: '4px', flexWrap: 'wrap' },
  table:       { width: '100%', borderCollapse: 'collapse', tableLayout: 'auto' },
  th:          { padding: '8px', color: 'var(--text-2)', fontFamily: 'var(--font-mono)', fontSize: '11px', letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 400, whiteSpace: 'nowrap' },
  sidebar:     { display: 'flex', flexDirection: 'column', gap: '12px' },
  sideCard:    { padding: '14px', display: 'flex', flexDirection: 'column', gap: '2px' },
  sideHeader:  { display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '10px', borderBottom: '1px solid var(--border)', marginBottom: '6px' },
  sideRow:     { display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 4px', cursor: 'pointer', borderRadius: 'var(--radius)' },
  empty:       { padding: '40px', textAlign: 'center', color: 'var(--text-2)', fontSize: '13px' },
};