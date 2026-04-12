import React, { createContext, useContext, useState, useCallback } from 'react';
import { cache } from '../api/coingecko';
 
const CacheContext = createContext();
 
export function CacheProvider({ children }) {
  const [lastFetch, setLastFetch] = useState(null);
  const [fromCache, setFromCache] = useState(false);
  const [cacheAge, setCacheAge]   = useState(null);
 
  // Call this after every API response to update the navbar badge
  const reportFetch = useCallback((result) => {
    setFromCache(result.fromCache ?? false);
    setCacheAge(result.cacheAge ?? null);
    if (!result.fromCache) setLastFetch(new Date());
  }, []);
 
  const invalidate = useCallback((key) => cache.invalidate(key), []);
  const clearAll   = useCallback(() => cache.clear(), []);
 
  return (
    <CacheContext.Provider value={{ lastFetch, fromCache, cacheAge, reportFetch, invalidate, clearAll }}>
      {children}
    </CacheContext.Provider>
  );
}
 
export const useCache = () => useContext(CacheContext);