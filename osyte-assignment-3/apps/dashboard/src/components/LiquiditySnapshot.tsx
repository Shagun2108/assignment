'use client';

import { useEffect, useState } from 'react';

interface LiquidityRow {
  investorId: string;
  reservedAmount: number;
  availableAmount: number;
  lastUpdated: string;
}

export function LiquiditySnapshot() {
  const [rows, setRows] = useState<LiquidityRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const liquidityUrl =
    process.env.NEXT_PUBLIC_LIQUIDITY_URL ?? 'http://localhost:3101/liquidity/summary';

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const res = await fetch(liquidityUrl);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        setRows(await res.json());
        setError(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [liquidityUrl]);

  return (
    <section style={{ border: '1px solid #ddd', borderRadius: 8, padding: 16 }}>
      <h2>Liquidity Snapshot</h2>
      {loading && (
        <div>
          {[1, 2].map((i) => (
            <div
              key={i}
              style={{ height: 32, background: '#e2e8f0', marginBottom: 8, borderRadius: 4 }}
            />
          ))}
        </div>
      )}
      {error && <p style={{ color: '#e53e3e' }}>Error: {error}</p>}
      {!loading && !error && rows.length === 0 && (
        <p style={{ color: '#718096' }}>No liquidity data</p>
      )}
      {!loading && !error && rows.length > 0 && (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left', padding: 8 }}>Investor</th>
              <th style={{ textAlign: 'right', padding: 8 }}>Reserved</th>
              <th style={{ textAlign: 'right', padding: 8 }}>Available</th>
              <th style={{ textAlign: 'left', padding: 8 }}>Last Updated</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.investorId} style={{ borderTop: '1px solid #eee' }}>
                <td style={{ padding: 8 }}>{r.investorId}</td>
                <td style={{ padding: 8, textAlign: 'right' }}>
                  ${r.reservedAmount.toLocaleString()}
                </td>
                <td style={{ padding: 8, textAlign: 'right' }}>
                  ${r.availableAmount.toLocaleString()}
                </td>
                <td style={{ padding: 8 }}>{new Date(r.lastUpdated).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
