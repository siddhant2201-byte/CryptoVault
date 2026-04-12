import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
 
const AlertContext = createContext();
 
export function AlertProvider({ children }) {
  const [alerts, setAlerts] = useState(() => {
    try { return JSON.parse(localStorage.getItem('cryptovault-alerts') || '[]'); }
    catch { return []; }
  });
 
  const [notifications, setNotifications] = useState([]);
  const notifIdRef = useRef(0);
 
  // Persist alerts to localStorage on every change
  useEffect(() => {
    localStorage.setItem('cryptovault-alerts', JSON.stringify(alerts));
  }, [alerts]);
 
  // ── Dismiss a toast notification ──────────────────────────────────────────
  const dismissNotification = useCallback((id) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);
 
  // ── Push a toast notification (auto-dismisses after ms) ──────────────────
  const pushNotification = useCallback((icon, title, body, color = 'var(--accent)', ms = 5000) => {
    const id = ++notifIdRef.current;
    setNotifications(prev => [...prev, { id, icon, title, body, color }]);
    setTimeout(() => dismissNotification(id), ms);
  }, [dismissNotification]);
 
  // ── Add a new alert ───────────────────────────────────────────────────────
  const addAlert = useCallback((coin, targetPrice) => {
    const duplicate = alerts.some(
      a => a.coinId === coin.id && Math.abs(a.target - targetPrice) < 0.000001
    );
    if (duplicate) return { error: 'duplicate' };
 
    const alert = {
      id: Date.now(),
      coinId: coin.id,
      name:   coin.name,
      symbol: coin.symbol,
      image:  coin.image,
      target: targetPrice,
      triggered: false,
      currentPrice: coin.current_price,
      createdAt: Date.now(),
    };
    setAlerts(prev => [...prev, alert]);
    return { success: true, alert };
  }, [alerts]);
 
  // ── Remove one alert ──────────────────────────────────────────────────────
  const removeAlert = useCallback((id) => {
    setAlerts(prev => prev.filter(a => a.id !== id));
  }, []);
 
  // ── Remove all triggered alerts ───────────────────────────────────────────
  const clearTriggered = useCallback(() => {
    setAlerts(prev => prev.filter(a => !a.triggered));
  }, []);
 
  // ── Check all alerts against fresh coin prices (call after every refresh) ─
  const checkAlerts = useCallback((coins) => {
    setAlerts(prev => {
      let anyFired = false;
      const next = prev.map(alert => {
        const coin = coins.find(c => c.id === alert.coinId);
        if (!coin) return alert;
 
        const updated = { ...alert, currentPrice: coin.current_price };
 
        if (!alert.triggered && coin.current_price <= alert.target) {
          updated.triggered = true;
          anyFired = true;
          // Schedule toast — can't call setState for notifications here directly
          // so we use a microtask to stay outside this setState call
          Promise.resolve().then(() => {
            const id = ++notifIdRef.current;
            setNotifications(n => [...n, {
              id,
              icon:  '🎯',
              title: 'Price Alert Triggered!',
              body:  `${coin.name} is now $${coin.current_price.toLocaleString()} — at or below your target of $${alert.target.toLocaleString()}`,
              color: 'var(--green)',
            }]);
            setTimeout(() => dismissNotification(id), 7000);
          });
        }
 
        return updated;
      });
 
      return anyFired ? next : prev;
    });
  }, [dismissNotification]);
 
  return (
    <AlertContext.Provider value={{
      alerts,
      notifications,
      addAlert,
      removeAlert,
      clearTriggered,
      checkAlerts,
      dismissNotification,
      pushNotification,
    }}>
      {children}
    </AlertContext.Provider>
  );
}
 
export const useAlerts = () => useContext(AlertContext);