import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';
import { useCache } from '../context/CacheContext';
import { getGlobal } from '../api/coingecko';
import { fmt } from '../utils/indicators';

const NAV_LINKS = [
  { path: '/dashboard', label: 'Dashboard' },
  { path: '/charts',    label: 'Charts' },
  { path: '/compare',   label: 'Compare' },
];

export default function Navbar() {
  const location = useLocation();
  const { isDark, toggleTheme } = useTheme();
  const { fromCache, cacheAge }  = useCache();
  const [globalData, setGlobalData] = useState(null);
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    getGlobal().then(r => setGlobalData(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <motion.header
      style={styles.header}
      initial={{ y: -60, opacity: 0 }}
      animate={{ y: 0,   opacity: 1 }}
      transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
    >
      {/* ── Ticker bar ───────────────────────────────────────────────────── */}
      <div style={styles.tickerBar}>
        <div style={styles.tickerContent}>
          <AnimatePresence mode="wait">
            {globalData && (
              <motion.span
                key="ticker"
                style={{ display: 'contents' }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.5 }}
              >
                <span style={styles.tickerItem}>
                  <span style={{ color: 'var(--text-2)' }}>MCAP</span>{' '}
                  <span style={{ color: 'var(--text-0)' }}>{fmt.large(globalData.total_market_cap?.usd)}</span>
                </span>
                <span style={styles.tickerDot}>·</span>
                <span style={styles.tickerItem}>
                  <span style={{ color: 'var(--text-2)' }}>24H VOL</span>{' '}
                  <span style={{ color: 'var(--text-0)' }}>{fmt.large(globalData.total_volume?.usd)}</span>
                </span>
                <span style={styles.tickerDot}>·</span>
                <span style={styles.tickerItem}>
                  <span style={{ color: 'var(--text-2)' }}>BTC DOM</span>{' '}
                  <span style={{ color: 'var(--amber)' }}>{globalData.market_cap_percentage?.btc?.toFixed(1)}%</span>
                </span>
                <span style={styles.tickerDot}>·</span>
                <span style={styles.tickerItem}>
                  <span style={{ color: 'var(--text-2)' }}>ACTIVE</span>{' '}
                  <span style={{ color: 'var(--text-0)' }}>{globalData.active_cryptocurrencies?.toLocaleString()}</span>
                </span>
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <div style={styles.tickerRight}>
          <AnimatePresence>
            {fromCache && cacheAge !== null && (
              <motion.span
                style={styles.cacheBadge}
                initial={{ opacity: 0, scale: 0.88 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{   opacity: 0, scale: 0.88 }}
                transition={{ duration: 0.2 }}
              >
                ⚡ cached {cacheAge}s ago
              </motion.span>
            )}
          </AnimatePresence>
          <span style={{ color: 'var(--text-2)', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>
            {time.toUTCString().slice(17, 25)} UTC
          </span>
        </div>
      </div>

      {/* ── Main nav ─────────────────────────────────────────────────────── */}
      <div style={styles.mainNav}>
        <Link to="/dashboard" style={styles.logo}>
          <motion.span
            style={styles.logoDot}
            animate={{ scale: [1, 0.68, 1], opacity: [1, 0.38, 1] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          />
          <span style={styles.logoText}>
            CRYPTO<span style={{ color: 'var(--accent)' }}>VAULT</span>
          </span>
        </Link>

        <nav style={styles.nav}>
          {NAV_LINKS.map(({ path, label }) => {
            const isActive = location.pathname.startsWith(path);
            return (
              <Link key={path} to={path} style={{ textDecoration: 'none' }}>
                <motion.div
                  style={{
                    ...styles.navLink,
                    ...(isActive ? styles.navLinkActive : {}),
                  }}
                  whileHover={{ color: isActive ? 'var(--accent)' : 'var(--text-0)' }}
                  whileTap={{ scale: 0.96 }}
                >
                  {label}
                  {isActive && (
                    <motion.div
                      style={styles.navUnderline}
                      layoutId="nav-underline"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                </motion.div>
              </Link>
            );
          })}
        </nav>

        <div style={styles.navRight}>
          <div style={styles.liveDot}>
            <motion.span
              style={styles.livePulse}
              animate={{ scale: [1, 0.65, 1], opacity: [1, 0.35, 1] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            />
            <span style={{ color: 'var(--green)', fontSize: '11px', letterSpacing: '0.06em' }}>LIVE</span>
          </div>
          <motion.button
            onClick={toggleTheme}
            style={styles.themeBtn}
            whileHover={{ borderColor: 'var(--border-bright)' }}
            whileTap={{ scale: 0.9 }}
            title="Toggle theme"
          >
            {isDark ? '◑' : '○'}
          </motion.button>
        </div>
      </div>
    </motion.header>
  );
}

const styles = {
  header:       { position: 'sticky', top: 0, zIndex: 100, background: 'var(--bg-0)', borderBottom: '1px solid var(--border)' },
  tickerBar:    { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 24px', background: 'var(--bg-1)', borderBottom: '1px solid var(--border)', fontSize: '11px', letterSpacing: '0.04em', overflow: 'hidden' },
  tickerContent:{ display: 'flex', gap: '4px', alignItems: 'center', flexWrap: 'wrap' },
  tickerItem:   { display: 'flex', gap: '6px', fontFamily: 'var(--font-mono)' },
  tickerDot:    { color: 'var(--border-bright)', margin: '0 4px' },
  tickerRight:  { flexShrink: 0, marginLeft: '16px', display: 'flex', alignItems: 'center', gap: '10px' },
  cacheBadge:   { display: 'inline-flex', alignItems: 'center', padding: '1px 7px', borderRadius: '3px', fontSize: '10px', background: 'var(--accent-dim)', color: 'var(--accent)', border: '1px solid rgba(0,212,255,.15)', fontFamily: 'var(--font-mono)' },
  mainNav:      { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', height: '52px' },
  logo:         { display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' },
  logoDot:      { width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent)', boxShadow: '0 0 8px var(--accent)', display: 'inline-block' },
  logoText:     { fontFamily: 'var(--font-display)', fontSize: '16px', fontWeight: 800, letterSpacing: '0.12em', color: 'var(--text-0)' },
  nav:          { display: 'flex', gap: '4px', position: 'relative' },
  navLink:      { position: 'relative', padding: '6px 14px', borderRadius: 'var(--radius)', color: 'var(--text-2)', fontFamily: 'var(--font-mono)', fontSize: '12px', letterSpacing: '0.04em', cursor: 'pointer', border: '1px solid transparent', transition: 'color var(--transition)' },
  navLinkActive:{ color: 'var(--accent)', background: 'var(--accent-dim)', border: '1px solid rgba(0,212,255,.2)' },
  navUnderline: { position: 'absolute', bottom: '-1px', left: '14px', right: '14px', height: '1px', background: 'var(--accent)' },
  navRight:     { display: 'flex', alignItems: 'center', gap: '16px' },
  liveDot:      { display: 'flex', alignItems: 'center', gap: '6px' },
  livePulse:    { width: '6px', height: '6px', borderRadius: '50%', background: 'var(--green)', boxShadow: '0 0 6px var(--green)', display: 'inline-block' },
  themeBtn:     { background: 'none', border: '1px solid var(--border)', color: 'var(--text-1)', cursor: 'pointer', padding: '4px 8px', borderRadius: 'var(--radius)', fontSize: '14px', lineHeight: 1 },
};