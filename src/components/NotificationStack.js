import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAlerts } from '../context/AlertContext';
 
export default function NotificationStack() {
  const { notifications, dismissNotification } = useAlerts();
 
  return (
    <div style={styles.stack}>
      <AnimatePresence>
        {notifications.map(n => (
          <motion.div
            key={n.id}
            style={{ ...styles.notif, borderColor: n.color }}
            initial={{ opacity: 0, x: 40, scale: 0.94 }}
            animate={{ opacity: 1, x: 0,  scale: 1 }}
            exit={{   opacity: 0, x: 40,  scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 300, damping: 26 }}
            layout
          >
            <span style={styles.icon}>{n.icon}</span>
            <div style={{ flex: 1 }}>
              <div style={{ ...styles.title, color: n.color }}>{n.title}</div>
              <div style={styles.body}>{n.body}</div>
            </div>
            <button
              style={styles.close}
              onClick={() => dismissNotification(n.id)}
              aria-label="Dismiss notification"
            >
              ✕
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
 
const styles = {
  stack: {
    position: 'fixed',
    top: '70px',
    right: '20px',
    zIndex: 9999,
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    pointerEvents: 'none',
  },
  notif: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    padding: '12px 14px',
    background: 'var(--bg-1)',
    border: '1px solid',
    borderRadius: 'var(--radius-lg)',
    minWidth: '280px',
    maxWidth: '340px',
    boxShadow: '0 4px 24px rgba(0,0,0,0.5)',
    pointerEvents: 'all',
  },
  icon:  { fontSize: '16px', flexShrink: 0, marginTop: '1px' },
  title: {
    fontFamily: 'var(--font-display)',
    fontWeight: 700,
    fontSize: '12px',
    letterSpacing: '0.02em',
  },
  body: {
    color: 'var(--text-1)',
    fontSize: '11px',
    marginTop: '3px',
    lineHeight: 1.5,
  },
  close: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: 'var(--text-2)',
    fontSize: '14px',
    padding: '0 0 0 6px',
    transition: 'color var(--transition)',
    flexShrink: 0,
    lineHeight: 1,
  },
};