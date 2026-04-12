import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { searchCoins } from '../api/coingecko';

export default function SearchBar() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const timerRef = useRef(null);
  const wrapRef = useRef(null);
  const navigate = useNavigate();

  const search = useCallback(async (q) => {
    if (!q.trim()) { setResults([]); setOpen(false); return; }
    setLoading(true);
    try {
      const { data } = await searchCoins(q);
      setResults(data.coins?.slice(0, 8) ?? []);
      setOpen(true);
    } catch { setResults([]); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => search(query), 400);
    return () => clearTimeout(timerRef.current);
  }, [query, search]);

  // Close on outside click
  useEffect(() => {
    const handler = (e) => { if (!wrapRef.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const select = (coin) => {
    navigate(`/charts/${coin.id}`);
    setQuery('');
    setOpen(false);
  };

  return (
    <div ref={wrapRef} style={styles.wrap}>
      <div style={styles.inputWrap}>
        <span style={styles.icon}>⌕</span>
        <input
          style={styles.input}
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search coin or token..."
          onFocus={() => results.length && setOpen(true)}
        />
        {loading && <span style={styles.loader} />}
      </div>

      {open && results.length > 0 && (
        <div style={styles.dropdown} className="card">
          {results.map(coin => (
            <div key={coin.id} style={styles.result} onClick={() => select(coin)}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-3)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
              {coin.thumb && (
                <img src={coin.thumb} alt={coin.name} style={styles.thumb}
                  onError={e => e.target.style.display = 'none'} />
              )}
              <div>
                <div style={{ color: 'var(--text-0)', fontSize: '13px', fontFamily: 'var(--font-display)', fontWeight: 600 }}>
                  {coin.name}
                </div>
                <div style={{ color: 'var(--text-2)', fontSize: '11px' }}>{coin.symbol?.toUpperCase()}</div>
              </div>
              {coin.market_cap_rank && (
                <div style={{ marginLeft: 'auto', color: 'var(--text-2)', fontSize: '11px' }}>
                  #{coin.market_cap_rank}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const styles = {
  wrap: { position: 'relative', width: '100%', maxWidth: '400px' },
  inputWrap: { position: 'relative', display: 'flex', alignItems: 'center' },
  icon: {
    position: 'absolute', left: '10px',
    color: 'var(--text-2)', fontSize: '16px', pointerEvents: 'none',
  },
  input: {
    width: '100%', padding: '8px 36px 8px 34px',
    background: 'var(--bg-2)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius)', color: 'var(--text-0)',
    fontFamily: 'var(--font-mono)', fontSize: '13px', outline: 'none',
    transition: 'border-color var(--transition)',
  },
  loader: {
    position: 'absolute', right: '10px',
    width: '12px', height: '12px', borderRadius: '50%',
    border: '2px solid var(--border)', borderTopColor: 'var(--accent)',
    animation: 'spin 0.8s linear infinite',
    display: 'inline-block',
  },
  dropdown: {
    position: 'absolute', top: 'calc(100% + 6px)',
    left: 0, right: 0, zIndex: 200,
    background: 'var(--bg-1)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)',
    overflow: 'hidden',
    boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
  },
  result: {
    display: 'flex', alignItems: 'center', gap: '10px',
    padding: '8px 12px', cursor: 'pointer',
    transition: 'background var(--transition)',
    background: 'transparent',
  },
  thumb: { width: '24px', height: '24px', borderRadius: '50%' },
};
