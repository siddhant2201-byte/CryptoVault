import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { WatchlistProvider } from './context/WatchlistContext';
import { ThemeProvider } from './context/ThemeContext';
import { AlertProvider } from './context/AlertContext';
import { CacheProvider } from './context/CacheContext';
import Navbar from './components/Navbar';
import NotificationStack from './components/NotificationStack';
import Dashboard from './pages/Dashboard';
import Charts from './pages/Charts';
import Compare from './pages/Compare';

export default function App() {
  return (
    <ThemeProvider>
      <CacheProvider>
        <AlertProvider>
          <WatchlistProvider>
            <BrowserRouter>
              <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', position: 'relative', zIndex: 1 }}>
                <Navbar />
                <NotificationStack />
                <main style={{ flex: 1 }}>
                  <Routes>
                    <Route path="/" element={<Navigate to="/dashboard" replace />} />
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/charts" element={<Charts />} />
                    <Route path="/charts/:coinId" element={<Charts />} />
                    <Route path="/compare" element={<Compare />} />
                  </Routes>
                </main>
              </div>
            </BrowserRouter>
          </WatchlistProvider>
        </AlertProvider>
      </CacheProvider>
    </ThemeProvider>
  );
}
