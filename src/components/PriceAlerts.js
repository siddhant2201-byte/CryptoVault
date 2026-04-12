import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAlerts } from '../context/AlertContext';
import { fmt } from '../utils/indicators';
 
export default function PriceAlerts({ coins }) {
  const { alerts, addAlert, removeAlert, clearTriggered, pushNotification } = useAlerts();
  const [coinInput,  setCoinInput]  = useState('');
  const [priceInput, setPriceInput] = useState('');
  const [error,      setError]      = useState('');
  const coinRef = useRef(null);
 
  const activeCount    = alerts.filter(a => !a.triggered).length;
  const triggeredCount = alerts.filter(a =>  a.triggered).length;
 
  function handleAdd() {
    setError('');
    const target = parseFloat(priceInput);
 
    if (!coinInput.trim() || isNaN(target) || target <= 0) {
      setError('Enter a valid coin and a positive price.');
      return;
    }
 
    const q = coinInput.trim().toLowerCase();
    const coin = coins.find(c =>
      c.id === q ||
      c.symbol.toLowerCase() === q ||
      c.name.toLowerCase() === q
    );
    if (!coin) { setError(`"${coinInput}" not found in current market data.`); return; }
 
    const result = addAlert(coin, target);
    if (result.error === 'duplicate') {
      setError('An alert for this coin + price already exists.');
      return;
    }
 
    setCoinInput('');
    setPriceInput('');
    pushNotification('🔔', 'Alert Set', `Watching ${coin.name} — notify when ≤ ${fmt.price(target)}`, 'var(--accent)');
    coinRef.current?.focus();
  }
 
  return (
    <motion.div
      className="card"
      style={{ marginTop: '16px', overflow: 'hidden' }}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3, duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
    >
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div style={styles.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ color: 'var(--amber)', fontSize: '11px', letterSpacing: '0.06em' }}>
            🔔 PRICE ALERTS
          </span>
          {activeCount > 0 && (
            <span className="tag tag-amber">{activeCount} watching</span>
          )}
          {triggeredCount > 0 && (
            <span className="tag tag-green">{triggeredCount} triggered</span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ color: 'var(--text-2)', fontSize: '11px' }}>
            Notify when price drops to or below target
          </span>
          {triggeredCount > 0 && (
            <button className="btn" onClick={clearTriggered} style={{ fontSize: '10px', padding: '3px 8px' }}>
              Clear Triggered
            </button>
          )}
        </div>
      </div>
 
      {/* ── Form ───────────────────────────────────────────────────────── */}
      <div style={styles.form}>
        <div style={styles.formGroup}>
          <label style={styles.label}>Coin</label>
          <input
            ref={coinRef}
            style={styles.input}
            list="alert-coin-list"
            value={coinInput}
            onChange={e => setCoinInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAdd()}
            placeholder="bitcoin, eth, solana…"
            autoComplete="off"
          />
          <datalist id="alert-coin-list">
            {coins.slice(0, 100).map(c => (
              <option key={c.id} value={c.id}>{c.name} ({c.symbol.toUpperCase()})</option>
            ))}
          </datalist>
        </div>
 
        <div style={styles.formGroup}>
          <label style={styles.label}>Target Price (USD)</label>
          <input
            style={styles.input}
            type="number"
            min="0"
            step="any"
            value={priceInput}
            onChange={e => setPriceInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAdd()}
            placeholder="e.g. 50000"
          />
        </div>
 
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', justifyContent: 'flex-end' }}>
          <label style={{ ...styles.label, opacity: 0 }}>_</label>
          <button style={styles.addBtn} onClick={handleAdd}>+ Add Alert</button>
        </div>
 
        <AnimatePresence>
          {error && (
            <motion.div
              style={styles.error}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1,  y: 0 }}
              exit={{   opacity: 0,  y: -4 }}
            >
              ⚠ {error}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
 
      {/* ── Alert list ─────────────────────────────────────────────────── */}
      <div>
        <AnimatePresence initial={false}>
          {alerts.length === 0 && (
            <motion.div
              style={styles.empty}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{   opacity: 0 }}
            >
              No alerts set. Add one above to get notified when a coin drops to your target.
            </motion.div>
          )}
 
          {alerts.map((alert, i) => {
            const above   = (alert.currentPrice ?? 0) > alert.target;
            const pctAway = alert.currentPrice
              ? (((alert.currentPrice - alert.target) / alert.target) * 100).toFixed(1)
              : null;
 
            return (
              <motion.div
                key={alert.id}
                style={{
                  ...styles.alertItem,
                  background: alert.triggered ? 'rgba(0,230,118,0.04)' : 'transparent',
                }}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1,  x: 0 }}
                exit={{   opacity: 0,  x: 12, height: 0, paddingTop: 0, paddingBottom: 0, marginTop: 0 }}
                transition={{ delay: i * 0.04, duration: 0.25 }}
                layout
              >
                {alert.image && (
                  <img
                    src={alert.image}
                    alt={alert.name}
                    style={{ width: 24, height: 24, borderRadius: '50%', flexShrink: 0 }}
                    onError={e => { e.target.style.display = 'none'; }}
                  />
                )}
 
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <span style={styles.coinName}>{alert.name}</span>
                    <span style={styles.coinSymbol}>{alert.symbol.toUpperCase()}</span>
                    {alert.triggered
                      ? <span className="tag tag-green"  style={{ fontSize: '10px' }}>✓ TRIGGERED</span>
                      : <span className="tag tag-amber" style={{ fontSize: '10px' }}>◉ WATCHING</span>
                    }
                  </div>
 
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '4px', flexWrap: 'wrap' }}>
                    <span style={{ color: 'var(--text-2)', fontSize: '11px' }}>
                      Target:{' '}
                      <span style={{ color: 'var(--amber)', fontFamily: 'var(--font-mono)' }}>
                        {fmt.price(alert.target)}
                      </span>
                    </span>
 
                    {alert.currentPrice != null && (
                      <span style={{ color: 'var(--text-2)', fontSize: '11px' }}>
                        Now:{' '}
                        <span style={{ color: above ? 'var(--green)' : 'var(--red)', fontFamily: 'var(--font-mono)' }}>
                          {fmt.price(alert.currentPrice)}
                        </span>
                      </span>
                    )}
 
                    {pctAway !== null && !alert.triggered && (
                      <span style={{ color: 'var(--text-2)', fontSize: '10px' }}>
                        {above
                          ? `${pctAway}% above target`
                          : `${Math.abs(pctAway)}% below target`}
                      </span>
                    )}
                  </div>
                </div>
 
                <motion.button
                  style={styles.deleteBtn}
                  onClick={() => removeAlert(alert.id)}
                  whileHover={{ color: 'var(--red)' }}
                  title="Remove alert"
                >
                  ✕
                </motion.button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
 
const styles = {
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 16px',
    borderBottom: '1px solid var(--border)',
    flexWrap: 'wrap',
    gap: '8px',
  },
  form: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr auto',
    gap: '10px',
    padding: '12px 16px',
    borderBottom: '1px solid var(--border)',
    alignItems: 'end',
  },
  formGroup: { display: 'flex', flexDirection: 'column', gap: '4px' },
  label: {
    fontSize: '10px',
    color: 'var(--text-2)',
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
  },
  input: {
    padding: '7px 10px',
    borderRadius: 'var(--radius)',
    border: '1px solid var(--border)',
    background: 'var(--bg-2)',
    color: 'var(--text-0)',
    fontFamily: 'var(--font-mono)',
    fontSize: '12px',
    outline: 'none',
    transition: 'border-color var(--transition)',
    width: '100%',
  },
  addBtn: {
    padding: '7px 14px',
    borderRadius: 'var(--radius)',
    border: '1px solid var(--accent)',
    background: 'var(--accent-dim)',
    color: 'var(--accent)',
    fontFamily: 'var(--font-mono)',
    fontSize: '11px',
    cursor: 'pointer',
    transition: 'background var(--transition)',
    whiteSpace: 'nowrap',
    letterSpacing: '0.03em',
  },
  error: {
    gridColumn: '1 / -1',
    color: 'var(--amber)',
    fontSize: '11px',
    padding: '0 2px',
  },
  alertItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '10px 16px',
    borderBottom: '1px solid var(--border)',
    transition: 'background var(--transition)',
  },
  coinName: {
    fontFamily: 'var(--font-display)',
    fontWeight: 600,
    fontSize: '12px',
    color: 'var(--text-0)',
  },
  coinSymbol: { fontSize: '11px', color: 'var(--text-2)' },
  deleteBtn: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: 'var(--text-3)',
    fontSize: '13px',
    padding: '2px 4px',
    flexShrink: 0,
    lineHeight: 1,
  },
  empty: {
    padding: '24px',
    textAlign: 'center',
    color: 'var(--text-2)',
    fontSize: '12px',
  },
};
