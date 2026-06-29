import { AsyncLocalStorage } from 'async_hooks';
import { InvestorMetadata } from './types';

const storage = new AsyncLocalStorage<InvestorMetadata>();

export const InvestorContext = {
  run<T>(metadata: InvestorMetadata, fn: () => T): T {
    return storage.run(metadata, fn);
  },

  get(): InvestorMetadata | undefined {
    return storage.getStore();
  },

  getInvestorId(): string {
    const ctx = storage.getStore();
    if (!ctx?.investorId) {
      throw new Error('InvestorContext not set — missing TCP metadata');
    }
    return ctx.investorId;
  },

  getSagaId(): string {
    const ctx = storage.getStore();
    if (!ctx?.sagaId) throw new Error('InvestorContext sagaId not set');
    return ctx.sagaId;
  },
};
