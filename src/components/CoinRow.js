import React, { useRef, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useWatchlist } from '../context/WatchlistContext';
import { fmt } from '../utils/indicators';
import { LineChart, Line, ResponsiveContainer } from 'recharts';
 
export default function CoinRow({ coin, rank }) {
  const navigate = useNavigate();
  const { isWatched, toggleWatchlist } = useWatchlist();
  const watched  = isWatched(coin.id);
  const change   = coin.price_change_percentage_24h;
  const isPos    = (change ?? 0) >= 0;
  const sparkData = coin.sparkline_in_7d?.price?.map(p => ({ p })) ?? [];
 
  // ── Price flash animation ─────────────────────────────────────────────────
  const prevPrice  = useRef(coin.current_price);
  const [flashCls, setFlashCls] = useState('');
 
  useEffect(() => {
    if (prevPrice.current !== undefined && prevPrice.current !== coin.current_price) {
      const cls = coin.current_price > prevPrice.current ? 'price-flash-green' : 'price-flash-red';
      setFlashCls(cls);
      const t = setTimeout(() => setFlashCls(''), 700);
      prevPrice.current = coin.current_price;
      return () => clearTimeout(t);
    }
    prevPrice.current = coin.current_price;
  }, [coin.current_price]);
 
  return (
    <motion.tr
      style={styles.row}
      onClick={() => navigate(`/charts/${coin.id}`)}
      // Staggered entrance — first 20 rows get a delay; beyond that instant
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        delay:    rank < 20 ? rank * 0.025 : 0,
        duration: 0.3,
        ease: [0.4, 0, 0.2, 1],
      }}
      whileHover={{ backgroundColor: 'var(--bg-2)' }}
    >
      {/* Watchlist star */}
      <td style={styles.td}>
        <motion.button
          style={{ ...styles.starBtn, color: watched ? 'var(--amber)' : 'var(--text-3)' }}
          onClick={e => { e.stopPropagation(); toggleWatchlist(coin.id); }}
          whileTap={{ scale: 1.45 }}
          title={watched ? 'Remove from watchlist' : 'Add to watchlist'}
        >
          {watched ? '★' : '☆'}
        </motion.button>
      </td>
 
      {/* Rank */}
      <td style={{ ...styles.td, color: 'var(--text-2)', width: '40px' }}>
        {coin.market_cap_rank}
      </td>
 
      {/* Coin info */}
      <td style={styles.td}>
        <div style={styles.coinInfo}>
          <img
            src={coin.image}
            alt={coin.name}
            style={styles.icon}
            onError={e => { e.target.style.display = 'none'; }}
          />
          <div>
            <div style={styles.coinName}>{coin.name}</div>
            <div style={styles.coinSymbol}>{coin.symbol?.toUpperCase()}</div>
          </div>
        </div>
      </td>
 
      {/* Price (with flash) */}
      <td style={{ ...styles.tdRight, fontWeight: 500, fontFamily: 'var(--font-mono)' }}
          className={flashCls}>
        {fmt.price(coin.current_price)}
      </td>
 
      {/* 24H % */}
      <td style={styles.tdRight}>
        <motion.span
          key={change}
          style={{ color: isPos ? 'var(--green)' : 'var(--red)', fontFamily: 'var(--font-mono)' }}
          initial={{ opacity: 0.5 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.4 }}
        >
          {fmt.pct(change)}
        </motion.span>
      </td>
 
      {/* 7D % */}
      <td style={{ ...styles.tdRight, color: 'var(--text-1)' }} className="col-hide-sm">
        {fmt.pct(coin.price_change_percentage_7d_in_currency)}
      </td>
 
      {/* Market cap */}
      <td style={{ ...styles.tdRight, color: 'var(--text-1)' }} className="col-hide-md">
        {fmt.large(coin.market_cap)}
      </td>
 
      {/* Volume */}
      <td style={{ ...styles.tdRight, color: 'var(--text-1)' }} className="col-hide-md">
        {fmt.large(coin.total_volume)}
      </td>
 
      {/* Sparkline */}
      <td style={{ ...styles.tdRight, width: '100px' }}>
        {sparkData.length > 0 && (
          <ResponsiveContainer width={90} height={32}>
            <LineChart data={sparkData}>
              <Line
                type="monotone"
                dataKey="p"
                stroke={isPos ? 'var(--green)' : 'var(--red)'}
                dot={false}
                strokeWidth={1.5}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </td>
    </motion.tr>
  );
}
 
const styles = {
  row:      { cursor: 'pointer', borderBottom: '1px solid var(--border)' },
  td:       { padding: '10px 8px', verticalAlign: 'middle' },
  tdRight:  { padding: '10px 8px', verticalAlign: 'middle', textAlign: 'right' },
  coinInfo: { display: 'flex', alignItems: 'center', gap: '10px' },
  icon:     { width: '28px', height: '28px', borderRadius: '50%' },
  coinName: { fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: '13px', color: 'var(--text-0)' },
  coinSymbol: { color: 'var(--text-2)', fontSize: '11px', letterSpacing: '0.04em' },
  starBtn:  { background: 'none', border: 'none', cursor: 'pointer', fontSize: '14px', padding: '2px', lineHeight: 1 },
};