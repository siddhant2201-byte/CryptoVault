import React from 'react';
import { motion } from 'framer-motion';

export default function StatCard({ label, value, sub, color, icon, index = 0 }) {
  return (
    <motion.div
      className="card"
      style={styles.card}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
      whileHover={{ y: -2, borderColor: 'var(--border-bright)' }}
    >
      <div style={styles.top}>
        <span style={styles.label}>{label}</span>
        {icon && <span style={styles.icon}>{icon}</span>}
      </div>
      <motion.div
        key={value}
        style={{ ...styles.value, color: color || 'var(--text-0)' }}
        initial={{ opacity: 0.5 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
      >
        {value || '—'}
      </motion.div>
      {sub && <div style={styles.sub}>{sub}</div>}
    </motion.div>
  );
}

const styles = {
  card:  { padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: '4px' },
  top:   { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  label: { color: 'var(--text-2)', fontSize: '11px', letterSpacing: '0.08em', textTransform: 'uppercase' },
  icon:  { fontSize: '14px', opacity: 0.7 },
  value: { fontFamily: 'var(--font-mono)', fontSize: '18px', fontWeight: 500, letterSpacing: '-0.01em', marginTop: '4px' },
  sub:   { color: 'var(--text-2)', fontFamily: 'var(--font-mono)', fontSize: '11px' },
};