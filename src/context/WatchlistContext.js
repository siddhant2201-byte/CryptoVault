import React, { createContext, useContext, useState, useEffect } from 'react';

const WatchlistContext = createContext();

export function WatchlistProvider({ children }) {
  const [watchlist, setWatchlist] = useState(() => {
    try {
      const stored = localStorage.getItem('cryptovault-watchlist');
      return stored ? JSON.parse(stored) : ['bitcoin', 'ethereum', 'solana'];
    } catch { return ['bitcoin', 'ethereum', 'solana']; }
  });

  useEffect(() => {
    localStorage.setItem('cryptovault-watchlist', JSON.stringify(watchlist));
  }, [watchlist]);

  const addToWatchlist = (coinId) => {
    if (!watchlist.includes(coinId)) setWatchlist(prev => [...prev, coinId]);
  };

  const removeFromWatchlist = (coinId) => {
    setWatchlist(prev => prev.filter(id => id !== coinId));
  };

  const isWatched = (coinId) => watchlist.includes(coinId);

  const toggleWatchlist = (coinId) => {
    if (isWatched(coinId)) removeFromWatchlist(coinId);
    else addToWatchlist(coinId);
  };

  return (
    <WatchlistContext.Provider value={{ watchlist, addToWatchlist, removeFromWatchlist, isWatched, toggleWatchlist }}>
      {children}
    </WatchlistContext.Provider>
  );
}

export const useWatchlist = () => useContext(WatchlistContext);
