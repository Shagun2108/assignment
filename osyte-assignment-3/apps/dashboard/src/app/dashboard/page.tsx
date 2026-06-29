import { CapitalCallMonitor } from '@/components/CapitalCallMonitor';
import { HierarchyExplorer } from '@/components/HierarchyExplorer';
import { LiquiditySnapshot } from '@/components/LiquiditySnapshot';

export default function DashboardPage() {
  return (
    <main style={{ maxWidth: 960, margin: '0 auto', padding: 24, fontFamily: 'system-ui' }}>
      <h1>Osyte Capital Call Dashboard</h1>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 24, marginTop: 24 }}>
        <CapitalCallMonitor />
        <HierarchyExplorer />
        <LiquiditySnapshot />
      </div>
    </main>
  );
}
