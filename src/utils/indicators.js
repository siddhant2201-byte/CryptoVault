// ============================================
// Technical Indicators — Calculated client-side
// Input: array of closing prices
// ============================================

// Simple Moving Average
export function calcSMA(prices, period) {
  const result = [];
  for (let i = 0; i < prices.length; i++) {
    if (i < period - 1) { result.push(null); continue; }
    const slice = prices.slice(i - period + 1, i + 1);
    result.push(slice.reduce((a, b) => a + b, 0) / period);
  }
  return result;
}

// Exponential Moving Average
export function calcEMA(prices, period) {
  const k = 2 / (period + 1);
  const result = [];
  let ema = null;
  for (let i = 0; i < prices.length; i++) {
    if (ema === null) {
      if (i < period - 1) { result.push(null); continue; }
      ema = prices.slice(0, period).reduce((a, b) => a + b, 0) / period;
    } else {
      ema = prices[i] * k + ema * (1 - k);
    }
    result.push(ema);
  }
  return result;
}

// RSI — Relative Strength Index (14-period default)
export function calcRSI(prices, period = 14) {
  const result = Array(prices.length).fill(null);
  if (prices.length < period + 1) return result;

  let gains = 0, losses = 0;
  for (let i = 1; i <= period; i++) {
    const change = prices[i] - prices[i - 1];
    if (change > 0) gains += change;
    else losses += Math.abs(change);
  }

  let avgGain = gains / period;
  let avgLoss = losses / period;

  for (let i = period; i < prices.length; i++) {
    if (i === period) {
      const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
      result[i] = 100 - 100 / (1 + rs);
      continue;
    }
    const change = prices[i] - prices[i - 1];
    const gain = change > 0 ? change : 0;
    const loss = change < 0 ? Math.abs(change) : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
    result[i] = 100 - 100 / (1 + rs);
  }
  return result;
}

// MACD — Moving Average Convergence Divergence
export function calcMACD(prices, fast = 12, slow = 26, signal = 9) {
  const emaFast = calcEMA(prices, fast);
  const emaSlow = calcEMA(prices, slow);

  const macdLine = prices.map((_, i) =>
    emaFast[i] !== null && emaSlow[i] !== null ? emaFast[i] - emaSlow[i] : null
  );

  const macdValues = macdLine.filter(v => v !== null);
  const signalRaw = calcEMA(macdValues, signal);

  const signalLine = Array(prices.length).fill(null);
  let sigIdx = 0;
  for (let i = 0; i < macdLine.length; i++) {
    if (macdLine[i] !== null) {
      signalLine[i] = signalRaw[sigIdx++] ?? null;
    }
  }

  const histogram = prices.map((_, i) =>
    macdLine[i] !== null && signalLine[i] !== null ? macdLine[i] - signalLine[i] : null
  );

  return { macdLine, signalLine, histogram };
}

// Bollinger Bands
export function calcBollingerBands(prices, period = 20, stdDev = 2) {
  const sma = calcSMA(prices, period);
  return prices.map((_, i) => {
    if (sma[i] === null) return { upper: null, middle: null, lower: null };
    const slice = prices.slice(Math.max(0, i - period + 1), i + 1);
    const mean = sma[i];
    const variance = slice.reduce((acc, p) => acc + Math.pow(p - mean, 2), 0) / slice.length;
    const sd = Math.sqrt(variance);
    return { upper: mean + stdDev * sd, middle: mean, lower: mean - stdDev * sd };
  });
}

// Format price data from CoinGecko market_chart for charts
export function formatChartData(prices, volumes) {
  return prices.map(([timestamp, price], i) => ({
    timestamp,
    time: new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    date: new Date(timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' }),
    price,
    volume: volumes?.[i]?.[1] ?? 0,
  }));
}

// Enrich chart data with all indicators
export function enrichWithIndicators(data) {
  const prices = data.map(d => d.price);
  const sma20 = calcSMA(prices, 20);
  const sma50 = calcSMA(prices, 50);
  const ema12 = calcEMA(prices, 12);
  const rsi = calcRSI(prices, 14);
  const { macdLine, signalLine, histogram } = calcMACD(prices);
  const bb = calcBollingerBands(prices, 20);

  return data.map((d, i) => ({
    ...d,
    sma20: sma20[i],
    sma50: sma50[i],
    ema12: ema12[i],
    rsi: rsi[i],
    macd: macdLine[i],
    macdSignal: signalLine[i],
    macdHistogram: histogram[i],
    bbUpper: bb[i].upper,
    bbMiddle: bb[i].middle,
    bbLower: bb[i].lower,
  }));
}

// Format large numbers
export const fmt = {
  price: (n) => {
    if (!n && n !== 0) return '—';
    if (n >= 1000) return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(n);
    if (n >= 1) return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 4 }).format(n);
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 8 }).format(n);
  },
  pct: (n) => {
    if (!n && n !== 0) return '—';
    return (n > 0 ? '+' : '') + n.toFixed(2) + '%';
  },
  large: (n) => {
    if (!n && n !== 0) return '—';
    if (n >= 1e12) return '$' + (n / 1e12).toFixed(2) + 'T';
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M';
    return '$' + n.toLocaleString();
  },
  num: (n) => {
    if (!n && n !== 0) return '—';
    if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
    if (n >= 1e3) return (n / 1e3).toFixed(2) + 'K';
    return n.toFixed(2);
  },
};
