# CryptoVault — Live Market Tracker

A professional-grade cryptocurrency dashboard built with React.js.
No backend required — powered by the free CoinGecko API.

<img width="1919" height="1018" alt="1" src="https://github.com/user-attachments/assets/7230554a-c766-48a0-931e-ebc77b0d2993" />
<img width="1919" height="1022" alt="5" src="https://github.com/user-attachments/assets/55eb79ba-82a7-42fb-bc5b-88f7e8f59153" />
<img width="1919" height="1023" alt="4" src="https://github.com/user-attachments/assets/a7ac1b1a-1567-4196-a5b2-1232dc714c44" />
<img width="1917" height="1024" alt="3" src="https://github.com/user-attachments/assets/1a856c24-c4fd-4dae-8dd2-6349055d173b" />

## Features

### Dashboard
- Live market overview (top 100 coins)
- Global market cap, volume, BTC/ETH dominance stats
- Top Gainers sidebar
- Trending Coins sidebar
- Watchlist filter (persisted in localStorage)
- Gainers / Losers filter tabs
- 7-day sparkline charts per coin
- Click any coin to open its full chart

### Charts Page
- Line, Area, and Candlestick chart types
- Technical Indicators: SMA20, SMA50, EMA12, Bollinger Bands
- RSI (14-period) sub-chart with overbought/oversold lines
- MACD (12,26,9) sub-chart with histogram
- Volume sub-chart
- Time filters: 1D, 1W, 1M, 3M, 1Y
- Export chart as PNG (html2canvas)
- Add/remove from watchlist directly

### Compare Page
- Side-by-side comparison of any two coins
- Dual Y-axis price chart OR normalised % return mode
- Metrics table: price, market cap, volume, ATH, rank, % changes
- Search and select any coin for comparison

### User Features
- Watchlist saved in localStorage (persists across sessions)
- Dark / Light mode toggle
- Live UTC clock in navbar
- Global market ticker bar (market cap, volume, BTC dominance)

## Tech Stack

- React 18 + React Router v6
- Recharts (all charts and indicators)
- Axios (API calls)
- html2canvas (PNG export)
- CoinGecko Public API (free, no API key needed)
- Custom CSS with CSS variables (no Tailwind needed)
- JetBrains Mono + Syne fonts

## Setup & Run

```bash
# Install dependencies
npm install

# Start development server
npm start

# Build for production
npm run build
```

Opens at: http://localhost:3000

## Project Structure

```
src/
  api/
    coingecko.js        — All API calls (markets, chart, OHLC, trending, search)
  components/
    Navbar.js           — Sticky navbar with ticker bar, live clock, theme toggle
    SearchBar.js        — Debounced search with dropdown results
    CoinRow.js          — Table row with sparkline, watchlist star, price/change
    StatCard.js         — Market stat card component
    TimeFilter.js       — 1D/1W/1M/3M/1Y filter buttons
  context/
    WatchlistContext.js — Watchlist state + localStorage persistence
    ThemeContext.js     — Dark/light mode state
  pages/
    Dashboard.js        — Market overview with table + sidebars
    Charts.js           — Full charting page with all indicators
    Compare.js          — Side-by-side asset comparison
  utils/
    indicators.js       — RSI, MACD, SMA, EMA, Bollinger Bands + formatters
  App.js                — Router setup
  index.js              — Entry point
  index.css             — Global design system (CSS variables, animations)
```

## API Rate Limits

CoinGecko free tier allows ~10-30 requests/minute.
The app fetches on load and auto-refreshes the dashboard every 60 seconds.
If you hit rate limits, wait 60 seconds and refresh.

## Academic Notes (Advance Topics in Front End Engineering)

Key concepts demonstrated:
- **React Hooks**: useState, useEffect, useCallback, useRef, useContext
- **Context API**: Global state without Redux (watchlist, theme)
- **Custom Hooks pattern**: Reusable data-fetching logic
- **Client-side data processing**: Technical indicators computed in JS
- **Responsive design**: CSS Grid + Flexbox
- **Performance**: Data thinning for large datasets, debounced search
- **localStorage**: Persistent state without a database
- **REST API integration**: Async/await, Promise.allSettled, error handling
