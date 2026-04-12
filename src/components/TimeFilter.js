import React from 'react';

const FILTERS = ['1D', '1W', '1M', '3M', '1Y'];

export default function TimeFilter({ value, onChange }) {
  return (
    <div style={styles.wrap}>
      {FILTERS.map(f => (
        <button
          key={f}
          className={`btn ${value === f ? 'active' : ''}`}
          onClick={() => onChange(f)}
          style={{ padding: '4px 10px', fontSize: '11px' }}
        >
          {f}
        </button>
      ))}
    </div>
  );
}

const styles = {
  wrap: { display: 'flex', gap: '4px', alignItems: 'center' },
};
