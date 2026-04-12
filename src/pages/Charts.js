import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer, ComposedChart, LineChart,
  Line, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  ReferenceLine, Area, AreaChart,
} from 'recharts';
import html2canvas from 'html2canvas';
import { getMarketChart, getOHLC, getCoinDetail, DAYS_MAP } from '../api/coingecko';
import { enrichWithIndicators, fmt } from '../utils/indicators';
import { useWatchlist } from '../context/WatchlistContext';
import SearchBar from '../components/SearchBar';
import TimeFilter from '../components/TimeFilter';

const CHART_TYPES = ['Line', 'Area', 'Candle'];
const INDICATORS = ['SMA20', 'SMA50', 'EMA12', 'BB'];

const POPULAR = [
  { id: 'bitcoin', symbol: 'BTC' },
  { id: 'ethereum', symbol: 'ETH' },
  { id: 'solana', symbol: 'SOL' },
  { id: 'binancecoin', symbol: 'BNB' },
  { id: 'ripple', symbol: 'XRP' },
];

// Custom Candlestick bar
const CandleBar = ({ x, y, width, height, open, close, high, low, payload }) => {
  if (!payload) return null;
  const isGreen = payload.close >= payload.open;
  const color = isGreen ? 'var(--green)' : 'var(--red)';
  const barX = x + width * 0.25;
  const barW = width * 0.5;

  // Y scale is tricky — just render as ComposedChart bar
  return (
    <g>
      <rect x={barX} y={Math.min(y, y + height)} width={barW}
        height={Math.abs(height)} fill={color} stroke={color} strokeWidth={0.5} />
    </g>
  );
};

// Custom tooltip
const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload;
  if (!d) return null;
  return (
    <div style={{
      background: 'var(--bg-1)', border: '1px solid var(--border-bright)',
      borderRadius: 'var(--radius)', padding: '10px 14px',
      fontFamily: 'var(--font-mono)', fontSize: '12px',
    }}>
      <div style={{ color: 'var(--text-2)', marginBottom: '6px' }}>
        {d.date || d.time || label}
      </div>
      {d.price !== undefined && (
        <div style={{ color: 'var(--text-0)', marginBottom: '2px' }}>
          Price: <strong>{fmt.price(d.price)}</strong>
        </div>
      )}
      {d.close !== undefined && (
        <>
          <div style={{ color: 'var(--green)' }}>O: {fmt.price(d.open)}</div>
          <div>H: {fmt.price(d.high)}</div>
          <div style={{ color: 'var(--red)' }}>L: {fmt.price(d.low)}</div>
          <div style={{ color: 'var(--accent)' }}>C: {fmt.price(d.close)}</div>
        </>
      )}
      {d.volume !== undefined && (
        <div style={{ color: 'var(--text-2)', marginTop: '4px' }}>Vol: {fmt.large(d.volume)}</div>
      )}
      {d.rsi !== undefined && <div style={{ color: 'var(--amber)' }}>RSI: {d.rsi?.toFixed(2)}</div>}
    </div>
  );
};

export default function Charts() {
  const { coinId: paramId } = useParams();
  const navigate = useNavigate();
  const [coinId, setCoinId] = useState(paramId || 'bitcoin');
  const [timeFilter, setTimeFilter] = useState('1W');
  const [chartType, setChartType] = useState('Area');
  const [activeIndicators, setActiveIndicators] = useState(['SMA20']);
  const [showRSI, setShowRSI] = useState(true);
  const [showMACD, setShowMACD] = useState(false);
  const [showVolume, setShowVolume] = useState(true);
  const [data, setData] = useState([]);
  const [candleData, setCandleData] = useState([]);
  const [coinInfo, setCoinInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const chartRef = useRef(null);
  const { isWatched, toggleWatchlist } = useWatchlist();

  useEffect(() => {
    if (paramId && paramId !== coinId) setCoinId(paramId);
  }, [paramId]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const days = DAYS_MAP[timeFilter];
      const [chartRes, ohlcRes, infoRes] = await Promise.allSettled([
        getMarketChart(coinId, days),
        getOHLC(coinId, days),
        getCoinDetail(coinId),
      ]);

      if (chartRes.status === 'fulfilled') {
        const { prices, total_volumes } = chartRes.value.data;
        const raw = prices.map(([ts, price], i) => ({
          timestamp: ts,
          time: days <= 1
            ? new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric' }),
          date: new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric', year: days >= 365 ? '2-digit' : undefined }),
          price,
          volume: total_volumes?.[i]?.[1] ?? 0,
        }));
        setData(enrichWithIndicators(raw));
      } else {
        setError('Failed to load chart data. API rate limit may apply or Unauthorized (401).');
      }

      if (ohlcRes.status === 'fulfilled') {
        const ohlc = ohlcRes.value.data.map(([ts, o, h, l, c]) => ({
          time: days <= 1
            ? new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric' }),
          open: o, high: h, low: l, close: c,
          isGreen: c >= o,
        }));
        setCandleData(ohlc);
      }

      if (infoRes.status === 'fulfilled') {
        setCoinInfo(infoRes.value.data);
      }
    } catch (e) {
      setError('An unexpected error occurred while fetching chart data.');
    } finally { 
      setLoading(false); 
    }
  }, [coinId, timeFilter]);

  useEffect(() => { load(); }, [load]);

  const toggleIndicator = (ind) => {
    setActiveIndicators(prev =>
      prev.includes(ind) ? prev.filter(i => i !== ind) : [...prev, ind]
    );
  };

  const exportPNG = async () => {
    if (!chartRef.current) return;
    try {
      const canvas = await html2canvas(chartRef.current, { backgroundColor: '#080b0f', scale: 2 });
      const link = document.createElement('a');
      link.download = `${coinId}-${timeFilter}-chart.png`;
      link.href = canvas.toDataURL();
      link.click();
    } catch (e) { alert('Export failed. Try again.'); }
  };

  const price = coinInfo?.market_data?.current_price?.usd;
  const change24 = coinInfo?.market_data?.price_change_percentage_24h;
  const isPos = (change24 ?? 0) >= 0;

  const xKey = timeFilter === '1D' ? 'time' : 'date';
  const thinData = data.length > 200 ? data.filter((_, i) => i % Math.ceil(data.length / 200) === 0) : data;

  return (
    <div style={styles.page}>
      {/* Top bar */}
      <div style={styles.topBar}>
        <div style={styles.coinSelector}>
          {POPULAR.map(c => (
            <button key={c.id}
              className={`btn ${coinId === c.id ? 'active' : ''}`}
              onClick={() => { setCoinId(c.id); navigate(`/charts/${c.id}`); }}
              style={{ fontSize: '11px', padding: '4px 10px' }}
            >
              {c.symbol}
            </button>
          ))}
        </div>
        <SearchBar />
        <TimeFilter value={timeFilter} onChange={setTimeFilter} />
      </div>

      {/* Coin header */}
      {coinInfo && (
        <div style={styles.coinHeader}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            {coinInfo.image?.small && (
              <img src={coinInfo.image.small} alt={coinInfo.name} style={{ width: 36, height: 36, borderRadius: '50%' }} />
            )}
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 800 }}>
                {coinInfo.name}{' '}
                <span style={{ color: 'var(--text-2)', fontWeight: 400 }}>
                  {coinInfo.symbol?.toUpperCase()}
                </span>
              </h2>
              <div style={{ fontSize: '11px', color: 'var(--text-2)' }}>
                Rank #{coinInfo.market_cap_rank}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '26px', fontWeight: 500 }}>
              {fmt.price(price)}
            </span>
            <span style={{
              fontFamily: 'var(--font-mono)', fontSize: '14px',
              color: isPos ? 'var(--green)' : 'var(--red)',
            }}>
              {fmt.pct(change24)}
            </span>
          </div>

          <div style={styles.coinMeta}>
            <div style={styles.metaItem}>
              <span style={{ color: 'var(--text-2)' }}>MCap</span>
              <span>{fmt.large(coinInfo.market_data?.market_cap?.usd)}</span>
            </div>
            <div style={styles.metaItem}>
              <span style={{ color: 'var(--text-2)' }}>Vol 24H</span>
              <span>{fmt.large(coinInfo.market_data?.total_volume?.usd)}</span>
            </div>
            <div style={styles.metaItem}>
              <span style={{ color: 'var(--text-2)' }}>ATH</span>
              <span>{fmt.price(coinInfo.market_data?.ath?.usd)}</span>
            </div>
            <div style={styles.metaItem}>
              <span style={{ color: 'var(--text-2)' }}>Circ. Supply</span>
              <span>{fmt.num(coinInfo.market_data?.circulating_supply)}</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button
              className={`btn ${isWatched(coinId) ? 'btn-accent' : ''}`}
              onClick={() => toggleWatchlist(coinId)}
            >
              {isWatched(coinId) ? '★ Watching' : '☆ Watch'}
            </button>
            <button className="btn" onClick={exportPNG}>↓ PNG</button>
          </div>
        </div>
      )}

      {/* Chart controls */}
      <div style={styles.controls}>
        <div style={{ display: 'flex', gap: '4px' }}>
          {CHART_TYPES.map(ct => (
            <button key={ct} className={`btn ${chartType === ct ? 'active' : ''}`}
              onClick={() => setChartType(ct)}
              style={{ fontSize: '11px', padding: '4px 10px' }}>
              {ct}
            </button>
          ))}
        </div>
        <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
          {INDICATORS.map(ind => (
            <button key={ind} className={`btn ${activeIndicators.includes(ind) ? 'active' : ''}`}
              onClick={() => toggleIndicator(ind)}
              style={{ fontSize: '11px', padding: '4px 10px' }}>
              {ind}
            </button>
          ))}
          <button className={`btn ${showVolume ? 'active' : ''}`}
            onClick={() => setShowVolume(v => !v)}
            style={{ fontSize: '11px', padding: '4px 10px' }}>VOL</button>
          <button className={`btn ${showRSI ? 'active' : ''}`}
            onClick={() => setShowRSI(v => !v)}
            style={{ fontSize: '11px', padding: '4px 10px' }}>RSI</button>
          <button className={`btn ${showMACD ? 'active' : ''}`}
            onClick={() => setShowMACD(v => !v)}
            style={{ fontSize: '11px', padding: '4px 10px' }}>MACD</button>
        </div>
      </div>

      {/* Charts */}
      <div ref={chartRef} style={styles.chartArea}>
        {loading && (
          <div style={styles.loadingOverlay}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
              <div style={styles.spinner} />
              <span style={{ color: 'var(--text-2)', fontSize: '12px' }}>Loading chart data…</span>
            </div>
          </div>
        )}
        {error && (
          <div style={{ textAlign: 'center', padding: '60px', color: 'var(--red)', fontSize: '13px' }}>
            {error}
            <br /><button className="btn btn-accent" style={{ marginTop: '12px' }} onClick={load}>Retry</button>
          </div>
        )}

        {!loading && !error && (
          <>
            {/* Main price chart */}
            <div className="card" style={styles.mainChart}>
              <div style={styles.chartLabel}>
                <span style={{ color: 'var(--text-2)', fontSize: '11px', letterSpacing: '0.06em' }}>
                  PRICE ({timeFilter}) — {chartType.toUpperCase()}
                </span>
                <div style={{ display: 'flex', gap: '12px', fontSize: '11px' }}>
                  {activeIndicators.includes('SMA20') && <span style={{ color: '#ff9f43' }}>— SMA20</span>}
                  {activeIndicators.includes('SMA50') && <span style={{ color: '#a29bfe' }}>— SMA50</span>}
                  {activeIndicators.includes('EMA12') && <span style={{ color: '#fd79a8' }}>— EMA12</span>}
                  {activeIndicators.includes('BB') && <span style={{ color: 'rgba(0,212,255,0.5)' }}>⟵ BB</span>}
                </div>
              </div>

              <ResponsiveContainer width="100%" height={320}>
                {chartType === 'Candle' ? (
                  <ComposedChart data={candleData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                    <CartesianGrid stroke="var(--border)" strokeDasharray="4 2" vertical={false} />
                    <XAxis dataKey="time" tick={{ fill: 'var(--text-2)', fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                    <YAxis domain={['auto', 'auto']} tick={{ fill: 'var(--text-2)', fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={v => fmt.price(v)} width={70} />
                    <Tooltip content={<ChartTooltip />} />
                    {candleData.map((d, i) => (
                      <ReferenceLine key={i} />
                    ))}
                    <Bar dataKey="close"
                      shape={(props) => {
                        const { x, y, width, height, payload } = props;
                        const isG = payload.close >= payload.open;
                        const color = isG ? 'var(--green)' : 'var(--red)';
                        const barH = Math.abs(payload.close - payload.open);
                        return (
                          <g>
                            <line x1={x + width / 2} y1={y} x2={x + width / 2} y2={y + height}
                              stroke={color} strokeWidth={1} />
                            <rect x={x + 2} y={Math.min(props.y, y + height - Math.abs(height) / 2)}
                              width={width - 4} height={Math.max(Math.abs(height), 1)}
                              fill={color} stroke={color} strokeWidth={0.5} />
                          </g>
                        );
                      }}
                    />
                  </ComposedChart>
                ) : chartType === 'Area' ? (
                  <ComposedChart data={thinData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="priceGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={isPos ? 'var(--green)' : 'var(--red)'} stopOpacity={0.15} />
                        <stop offset="95%" stopColor={isPos ? 'var(--green)' : 'var(--red)'} stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="bbGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.06} />
                        <stop offset="95%" stopColor="var(--accent)" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="var(--border)" strokeDasharray="4 2" vertical={false} />
                    <XAxis dataKey={xKey} tick={{ fill: 'var(--text-2)', fontSize: 10, fontFamily: 'var(--font-mono)' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                    <YAxis domain={['auto', 'auto']} tick={{ fill: 'var(--text-2)', fontSize: 10, fontFamily: 'var(--font-mono)' }} tickLine={false} axisLine={false} tickFormatter={v => fmt.price(v)} width={74} />
                    <Tooltip content={<ChartTooltip />} />
                    {activeIndicators.includes('BB') && <>
                      <Area type="monotone" dataKey="bbUpper" stroke="rgba(0,212,255,0.3)" fill="url(#bbGrad)" dot={false} strokeWidth={1} strokeDasharray="3 2" />
                      <Area type="monotone" dataKey="bbLower" stroke="rgba(0,212,255,0.3)" fill="none" dot={false} strokeWidth={1} strokeDasharray="3 2" />
                    </>}
                    <Area type="monotone" dataKey="price" stroke={isPos ? 'var(--green)' : 'var(--red)'} fill="url(#priceGrad)" dot={false} strokeWidth={2} />
                    {activeIndicators.includes('SMA20') && <Line type="monotone" dataKey="sma20" stroke="#ff9f43" dot={false} strokeWidth={1.5} strokeDasharray="none" />}
                    {activeIndicators.includes('SMA50') && <Line type="monotone" dataKey="sma50" stroke="#a29bfe" dot={false} strokeWidth={1.5} />}
                    {activeIndicators.includes('EMA12') && <Line type="monotone" dataKey="ema12" stroke="#fd79a8" dot={false} strokeWidth={1.5} />}
                  </ComposedChart>
                ) : (
                  <ComposedChart data={thinData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                    <CartesianGrid stroke="var(--border)" strokeDasharray="4 2" vertical={false} />
                    <XAxis dataKey={xKey} tick={{ fill: 'var(--text-2)', fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                    <YAxis domain={['auto', 'auto']} tick={{ fill: 'var(--text-2)', fontSize: 10 }} tickLine={false} axisLine={false} tickFormatter={v => fmt.price(v)} width={74} />
                    <Tooltip content={<ChartTooltip />} />
                    <Line type="monotone" dataKey="price" stroke={isPos ? 'var(--green)' : 'var(--red)'} dot={false} strokeWidth={2} />
                    {activeIndicators.includes('SMA20') && <Line type="monotone" dataKey="sma20" stroke="#ff9f43" dot={false} strokeWidth={1.5} />}
                    {activeIndicators.includes('SMA50') && <Line type="monotone" dataKey="sma50" stroke="#a29bfe" dot={false} strokeWidth={1.5} />}
                    {activeIndicators.includes('EMA12') && <Line type="monotone" dataKey="ema12" stroke="#fd79a8" dot={false} strokeWidth={1.5} />}
                    {activeIndicators.includes('BB') && <>
                      <Line type="monotone" dataKey="bbUpper" stroke="rgba(0,212,255,0.4)" dot={false} strokeWidth={1} strokeDasharray="3 2" />
                      <Line type="monotone" dataKey="bbLower" stroke="rgba(0,212,255,0.4)" dot={false} strokeWidth={1} strokeDasharray="3 2" />
                    </>}
                  </ComposedChart>
                )}
              </ResponsiveContainer>
            </div>

            {/* Volume */}
            {showVolume && (
              <div className="card" style={styles.subChart}>
                <div style={styles.chartLabel}>
                  <span style={{ color: 'var(--text-2)', fontSize: '11px', letterSpacing: '0.06em' }}>VOLUME</span>
                </div>
                <ResponsiveContainer width="100%" height={80}>
                  <ComposedChart data={thinData} margin={{ top: 0, right: 4, left: 0, bottom: 0 }}>
                    <XAxis dataKey={xKey} hide />
                    <YAxis hide domain={['auto', 'auto']} />
                    <Tooltip content={<ChartTooltip />} />
                    <Bar dataKey="volume" fill="rgba(0,212,255,0.2)" stroke="rgba(0,212,255,0.4)" strokeWidth={0.5} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* RSI */}
            {showRSI && (
              <div className="card" style={styles.subChart}>
                <div style={styles.chartLabel}>
                  <span style={{ color: 'var(--text-2)', fontSize: '11px', letterSpacing: '0.06em' }}>RSI (14)</span>
                  <span style={{ color: 'var(--text-2)', fontSize: '11px' }}>70 = overbought · 30 = oversold</span>
                </div>
                <ResponsiveContainer width="100%" height={80}>
                  <ComposedChart data={thinData} margin={{ top: 0, right: 4, left: 0, bottom: 0 }}>
                    <CartesianGrid stroke="var(--border)" strokeDasharray="4 2" vertical={false} />
                    <XAxis dataKey={xKey} hide />
                    <YAxis domain={[0, 100]} tick={{ fill: 'var(--text-2)', fontSize: 10 }} tickLine={false} axisLine={false} ticks={[30, 50, 70]} width={28} />
                    <Tooltip content={<ChartTooltip />} />
                    <ReferenceLine y={70} stroke="var(--red)" strokeDasharray="3 2" strokeWidth={1} />
                    <ReferenceLine y={30} stroke="var(--green)" strokeDasharray="3 2" strokeWidth={1} />
                    <Line type="monotone" dataKey="rsi" stroke="var(--amber)" dot={false} strokeWidth={1.5} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}

            {/* MACD */}
            {showMACD && (
              <div className="card" style={styles.subChart}>
                <div style={styles.chartLabel}>
                  <span style={{ color: 'var(--text-2)', fontSize: '11px', letterSpacing: '0.06em' }}>MACD (12, 26, 9)</span>
                  <div style={{ display: 'flex', gap: '10px', fontSize: '11px' }}>
                    <span style={{ color: 'var(--accent)' }}>— MACD</span>
                    <span style={{ color: '#fd79a8' }}>— Signal</span>
                  </div>
                </div>
                <ResponsiveContainer width="100%" height={90}>
                  <ComposedChart data={thinData} margin={{ top: 0, right: 4, left: 0, bottom: 0 }}>
                    <CartesianGrid stroke="var(--border)" strokeDasharray="4 2" vertical={false} />
                    <XAxis dataKey={xKey} hide />
                    <YAxis tick={{ fill: 'var(--text-2)', fontSize: 10 }} tickLine={false} axisLine={false} width={46} tickFormatter={v => v?.toFixed(0)} />
                    <Tooltip content={<ChartTooltip />} />
                    <ReferenceLine y={0} stroke="var(--border-bright)" strokeWidth={1} />
                    <Bar dataKey="macdHistogram"
                      fill="transparent"
                      shape={(props) => {
                        const { x, y, width, height, payload } = props;
                        const isG = (payload?.macdHistogram ?? 0) >= 0;
                        return <rect x={x + 1} y={y} width={width - 2} height={height}
                          fill={isG ? 'rgba(0,230,118,0.3)' : 'rgba(255,61,87,0.3)'} />;
                      }} />
                    <Line type="monotone" dataKey="macd" stroke="var(--accent)" dot={false} strokeWidth={1.5} />
                    <Line type="monotone" dataKey="macdSignal" stroke="#fd79a8" dot={false} strokeWidth={1.5} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

const styles = {
  page: { padding: '24px', maxWidth: '1400px', margin: '0 auto' },
  topBar: {
    display: 'flex', alignItems: 'center', gap: '12px',
    marginBottom: '16px', flexWrap: 'wrap',
  },
  coinSelector: { display: 'flex', gap: '4px' },
  coinHeader: {
    display: 'flex', alignItems: 'center',
    gap: '20px', flexWrap: 'wrap',
    padding: '16px', marginBottom: '16px',
    background: 'var(--bg-1)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius-lg)',
  },
  coinMeta: { display: 'flex', gap: '20px', flexWrap: 'wrap' },
  metaItem: {
    display: 'flex', flexDirection: 'column', gap: '2px',
    fontFamily: 'var(--font-mono)', fontSize: '12px',
  },
  controls: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: '12px', gap: '8px', flexWrap: 'wrap',
  },
  chartArea: { position: 'relative', display: 'flex', flexDirection: 'column', gap: '8px' },
  mainChart: { padding: '14px' },
  subChart: { padding: '10px 14px' },
  chartLabel: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: '8px',
  },
  loadingOverlay: {
    display: 'flex', justifyContent: 'center', alignItems: 'center',
    height: '200px',
  },
  spinner: {
    width: '24px', height: '24px', borderRadius: '50%',
    border: '2px solid var(--border)',
    borderTopColor: 'var(--accent)',
    animation: 'spin 0.8s linear infinite',
  },
};
