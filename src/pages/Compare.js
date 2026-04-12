import React, { useState, useEffect, useCallback } from 'react';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis,
  Tooltip, CartesianGrid, ComposedChart,
} from 'recharts';
import { searchCoins, getMarketChart, getCoinDetail, DAYS_MAP } from '../api/coingecko';
import { fmt } from '../utils/indicators';
import TimeFilter from '../components/TimeFilter';

const DEFAULTS = [
  { id: 'bitcoin', name: 'Bitcoin', symbol: 'BTC', color: '#f7931a' },
  { id: 'ethereum', name: 'Ethereum', symbol: 'ETH', color: '#627eea' },
];

const CompareTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'var(--bg-1)', border: '1px solid var(--border-bright)',
      borderRadius: 'var(--radius)', padding: '10px 14px',
      fontFamily: 'var(--font-mono)', fontSize: '12px',
    }}>
      <div style={{ color: 'var(--text-2)', marginBottom: '6px' }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.stroke, marginBottom: '2px' }}>
          {p.name}: {fmt.price(p.value)}
        </div>
      ))}
    </div>
  );
};

function CoinSelector({ value, onChange, color }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!query.trim()) { setResults([]); return; }
    const t = setTimeout(async () => {
      const { data } = await searchCoins(query);
      setResults(data.coins?.slice(0, 5) ?? []);
      setOpen(true);
    }, 400);
    return () => clearTimeout(t);
  }, [query]);

  return (
    <div style={{ position: 'relative', width: '100%', maxWidth: '240px' }}>
      <div style={{
        display: 'flex', alignItems: 'center', gap: '8px',
        padding: '8px 12px', background: 'var(--bg-2)',
        border: `1px solid ${color}44`, borderRadius: 'var(--radius)',
        cursor: 'pointer',
      }}>
        <span style={{ width: 8, height: 8, borderRadius: '50%', background: color, display: 'inline-block', flexShrink: 0 }} />
        <input
          value={query || value?.name || ''}
          onChange={e => setQuery(e.target.value)}
          onFocus={() => { setQuery(''); }}
          placeholder="Search coin..."
          style={{
            background: 'none', border: 'none', outline: 'none',
            color: 'var(--text-0)', fontFamily: 'var(--font-mono)', fontSize: '13px',
            flex: 1,
          }}
        />
      </div>
      {open && results.length > 0 && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 4px)', left: 0, right: 0, zIndex: 200,
          background: 'var(--bg-1)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius)', overflow: 'hidden',
          boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
        }}>
          {results.map(c => (
            <div key={c.id}
              style={{
                display: 'flex', alignItems: 'center', gap: '8px',
                padding: '8px 12px', cursor: 'pointer', transition: 'background var(--transition)',
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-3)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              onClick={() => {
                onChange({ id: c.id, name: c.name, symbol: c.symbol, color });
                setQuery('');
                setOpen(false);
              }}>
              {c.thumb && <img src={c.thumb} alt="" style={{ width: 20, height: 20, borderRadius: '50%' }} />}
              <span style={{ color: 'var(--text-0)', fontSize: '13px' }}>{c.name}</span>
              <span style={{ color: 'var(--text-2)', fontSize: '11px', marginLeft: 'auto' }}>{c.symbol?.toUpperCase()}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function MetricRow({ label, a, b, format = 'price', higherIsBetter = true }) {
  const va = a ?? 0;
  const vb = b ?? 0;
  const aWins = higherIsBetter ? va > vb : va < vb;
  const bWins = higherIsBetter ? vb > va : vb < va;

  const formatFn = format === 'price' ? fmt.price
    : format === 'large' ? fmt.large
    : format === 'pct' ? fmt.pct
    : (v) => v;

  return (
    <tr style={{ borderBottom: '1px solid var(--border)' }}>
      <td style={{ padding: '8px 12px', color: 'var(--text-2)', fontSize: '12px' }}>{label}</td>
      <td style={{
        padding: '8px 12px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: '12px',
        color: aWins ? 'var(--green)' : 'var(--text-0)',
      }}>
        {aWins && <span style={{ marginRight: '4px' }}>▲</span>}
        {formatFn(a)}
      </td>
      <td style={{
        padding: '8px 12px', textAlign: 'right', fontFamily: 'var(--font-mono)', fontSize: '12px',
        color: bWins ? 'var(--green)' : 'var(--text-0)',
      }}>
        {bWins && <span style={{ marginRight: '4px' }}>▲</span>}
        {formatFn(b)}
      </td>
    </tr>
  );
}

export default function Compare() {
  const [coins, setCoins] = useState(DEFAULTS);
  const [timeFilter, setTimeFilter] = useState('1M');
  const [chartData, setChartData] = useState([]);
  const [normalised, setNormalised] = useState(false);
  const [coinDetails, setCoinDetails] = useState([null, null]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const days = DAYS_MAP[timeFilter];
      const [r0, r1, d0, d1] = await Promise.allSettled([
        getMarketChart(coins[0].id, days),
        getMarketChart(coins[1].id, days),
        getCoinDetail(coins[0].id),
        getCoinDetail(coins[1].id),
      ]);

      if (d0.status === 'fulfilled') setCoinDetails(prev => [d0.value.data, prev[1]]);
      if (d1.status === 'fulfilled') setCoinDetails(prev => [prev[0], d1.value.data]);

      if (r0.status === 'fulfilled' && r1.status === 'fulfilled') {
        const p0 = r0.value.data.prices;
        const p1 = r1.value.data.prices;
        const len = Math.min(p0.length, p1.length);
        const base0 = p0[0]?.[1] ?? 1;
        const base1 = p1[0]?.[1] ?? 1;

        const merged = Array.from({ length: len }, (_, i) => ({
          time: days <= 1
            ? new Date(p0[i][0]).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : new Date(p0[i][0]).toLocaleDateString([], { month: 'short', day: 'numeric' }),
          [coins[0].symbol]: p0[i][1],
          [coins[1].symbol]: p1[i][1],
          [`${coins[0].symbol}_norm`]: ((p0[i][1] / base0) - 1) * 100,
          [`${coins[1].symbol}_norm`]: ((p1[i][1] / base1) - 1) * 100,
        }));

        const thin = merged.length > 300 ? merged.filter((_, i) => i % Math.ceil(merged.length / 300) === 0) : merged;
        setChartData(thin);
      }
    } finally { setLoading(false); }
  }, [coins, timeFilter]);

  useEffect(() => { load(); }, [load]);

  const [a, b] = coinDetails;

  return (
    <div style={styles.page}>
      <div style={styles.header}>
        <h1 style={styles.title}>Compare Assets</h1>
        <div style={styles.controls}>
          <CoinSelector value={coins[0]} onChange={c => setCoins([c, coins[1]])} color={coins[0].color} />
          <span style={{ color: 'var(--text-2)', fontSize: '14px' }}>vs</span>
          <CoinSelector value={coins[1]} onChange={c => setCoins([coins[0], c])} color={coins[1].color} />
          <TimeFilter value={timeFilter} onChange={setTimeFilter} />
          <button
            className={`btn ${normalised ? 'active' : ''}`}
            onClick={() => setNormalised(v => !v)}
            style={{ fontSize: '11px', padding: '4px 10px' }}
            title="Normalise both coins to 0% at start of period"
          >
            % Return
          </button>
        </div>
      </div>

      {/* Main chart */}
      <div className="card" style={styles.chartCard}>
        <div style={styles.chartLabel}>
          <span style={{ color: 'var(--text-2)', fontSize: '11px', letterSpacing: '0.06em' }}>
            {normalised ? 'RETURN % (NORMALISED)' : 'PRICE COMPARISON'}
          </span>
          <div style={{ display: 'flex', gap: '16px', fontSize: '12px' }}>
            <span style={{ color: coins[0].color }}>— {coins[0].symbol?.toUpperCase()}</span>
            <span style={{ color: coins[1].color }}>— {coins[1].symbol?.toUpperCase()}</span>
          </div>
        </div>

        {loading ? (
          <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ width: 20, height: 20, borderRadius: '50%', border: '2px solid var(--border)', borderTopColor: 'var(--accent)', animation: 'spin 0.8s linear infinite' }} />
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="var(--border)" strokeDasharray="4 2" vertical={false} />
              <XAxis dataKey="time" tick={{ fill: 'var(--text-2)', fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
              <YAxis
                yAxisId="left" orientation="left"
                tick={{ fill: `${coins[0].color}cc`, fontSize: 10 }} tickLine={false} axisLine={false}
                tickFormatter={v => normalised ? `${v.toFixed(1)}%` : fmt.price(v)} width={normalised ? 50 : 74}
              />
              {!normalised && (
                <YAxis yAxisId="right" orientation="right"
                  tick={{ fill: `${coins[1].color}cc`, fontSize: 10 }} tickLine={false} axisLine={false}
                  tickFormatter={v => fmt.price(v)} width={74}
                />
              )}
              <Tooltip content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                return (
                  <div style={{ background: 'var(--bg-1)', border: '1px solid var(--border-bright)', borderRadius: 'var(--radius)', padding: '10px 14px', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                    <div style={{ color: 'var(--text-2)', marginBottom: '6px' }}>{label}</div>
                    {payload.map((p, i) => (
                      <div key={i} style={{ color: p.stroke }}>
                        {p.dataKey?.split('_')[0]}: {normalised ? `${p.value?.toFixed(2)}%` : fmt.price(p.value)}
                      </div>
                    ))}
                  </div>
                );
              }} />
              {normalised ? (
                <>
                  <Line yAxisId="left" type="monotone" dataKey={`${coins[0].symbol}_norm`} stroke={coins[0].color} dot={false} strokeWidth={2} name={coins[0].symbol} />
                  <Line yAxisId="left" type="monotone" dataKey={`${coins[1].symbol}_norm`} stroke={coins[1].color} dot={false} strokeWidth={2} name={coins[1].symbol} />
                </>
              ) : (
                <>
                  <Line yAxisId="left" type="monotone" dataKey={coins[0].symbol} stroke={coins[0].color} dot={false} strokeWidth={2} />
                  <Line yAxisId="right" type="monotone" dataKey={coins[1].symbol} stroke={coins[1].color} dot={false} strokeWidth={2} />
                </>
              )}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Metrics comparison table */}
      {a && b && (
        <div className="card" style={{ marginTop: '16px', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-bright)' }}>
                <th style={{ padding: '10px 12px', textAlign: 'left', color: 'var(--text-2)', fontSize: '11px', letterSpacing: '0.06em', fontWeight: 400 }}>
                  METRIC
                </th>
                <th style={{ padding: '10px 12px', textAlign: 'right', fontFamily: 'var(--font-display)', fontSize: '14px', fontWeight: 700, color: coins[0].color }}>
                  {a.name}
                </th>
                <th style={{ padding: '10px 12px', textAlign: 'right', fontFamily: 'var(--font-display)', fontSize: '14px', fontWeight: 700, color: coins[1].color }}>
                  {b.name}
                </th>
              </tr>
            </thead>
            <tbody>
              <MetricRow label="Current Price" a={a.market_data?.current_price?.usd} b={b.market_data?.current_price?.usd} higherIsBetter={false} />
              <MetricRow label="Market Cap" a={a.market_data?.market_cap?.usd} b={b.market_data?.market_cap?.usd} format="large" />
              <MetricRow label="24H Volume" a={a.market_data?.total_volume?.usd} b={b.market_data?.total_volume?.usd} format="large" />
              <MetricRow label="24H Change" a={a.market_data?.price_change_percentage_24h} b={b.market_data?.price_change_percentage_24h} format="pct" />
              <MetricRow label="7D Change" a={a.market_data?.price_change_percentage_7d} b={b.market_data?.price_change_percentage_7d} format="pct" />
              <MetricRow label="30D Change" a={a.market_data?.price_change_percentage_30d} b={b.market_data?.price_change_percentage_30d} format="pct" />
              <MetricRow label="ATH" a={a.market_data?.ath?.usd} b={b.market_data?.ath?.usd} format="price" />
              <MetricRow label="Market Cap Rank" a={a.market_cap_rank} b={b.market_cap_rank} higherIsBetter={false} format={(v) => `#${v}`} />
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const styles = {
  page: { padding: '24px', maxWidth: '1400px', margin: '0 auto' },
  header: { marginBottom: '20px' },
  title: { fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 800, marginBottom: '16px' },
  controls: { display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' },
  chartCard: { padding: '14px' },
  chartLabel: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' },
};
