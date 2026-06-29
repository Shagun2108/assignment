'use client';

import { useEffect, useState } from 'react';

interface SagaState {
  sagaId: string;
  callId: string;
  investorId: string;
  fundName: string;
  amount: number;
  currentStep: number;
  status: string;
  failureReason?: string;
}

const STEPS = ['Validate', 'Reserve Cash', 'Notify Ops', 'Record'];

function StepTrack({ saga }: { saga: SagaState }) {
  const isFailed = saga.status === 'FAILED' || saga.status === 'COMPENSATED';
  const isCompensated = saga.status === 'COMPENSATED';

  return (
    <div
      style={{
        border: `1px solid ${isFailed ? '#e53e3e' : '#ddd'}`,
        borderRadius: 8,
        padding: 12,
        marginBottom: 8,
        background: isFailed ? '#fff5f5' : '#fff',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
        <strong>{saga.fundName}</strong>
        <span>
          ${saga.amount.toLocaleString()} — {saga.status}
          {isCompensated && (
            <span style={{ marginLeft: 8, background: '#fed7d7', padding: '2px 6px', borderRadius: 4 }}>
              rollback
            </span>
          )}
        </span>
      </div>
      <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
        {STEPS.map((step, i) => {
          const stepNum = i + 1;
          const complete = saga.currentStep >= stepNum;
          return (
            <span key={step} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <span
                style={{
                  padding: '4px 8px',
                  borderRadius: 4,
                  background: complete ? '#48bb78' : '#e2e8f0',
                  color: complete ? '#fff' : '#4a5568',
                  fontSize: 12,
                }}
              >
                {step}
              </span>
              {i < STEPS.length - 1 && <span>→</span>}
            </span>
          );
        })}
      </div>
      {saga.failureReason && (
        <p style={{ color: '#e53e3e', fontSize: 12, marginTop: 8 }}>{saga.failureReason}</p>
      )}
    </div>
  );
}

export function CapitalCallMonitor() {
  const [sagas, setSagas] = useState<SagaState[]>([]);
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

  useEffect(() => {
    const poll = async () => {
      try {
        const res = await fetch(`${apiUrl}/capital-calls?status=IN_PROGRESS`);
        if (res.ok) setSagas(await res.json());
      } catch {
        /* ignore poll errors */
      }
    };
    poll();
    const id = setInterval(poll, 4000);
    return () => clearInterval(id);
  }, [apiUrl]);

  return (
    <section style={{ border: '1px solid #ddd', borderRadius: 8, padding: 16 }}>
      <h2>Capital Call Monitor</h2>
      {sagas.length === 0 ? (
        <p style={{ color: '#718096' }}>No active capital calls</p>
      ) : (
        sagas.map((s) => <StepTrack key={s.sagaId} saga={s} />)
      )}
    </section>
  );
}
