export interface InvestorMetadata {
  investorId: string;
  sagaId: string;
  correlationId: string;
  initiatedBy: string;
}

export const INVESTOR_METADATA_KEY = 'investorMetadata';

export type SagaStatus =
  | 'INITIATED'
  | 'STEP_1_COMPLETE'
  | 'STEP_2_COMPLETE'
  | 'STEP_3_COMPLETE'
  | 'CONFIRMED'
  | 'COMPENSATING'
  | 'COMPENSATED'
  | 'FAILED';

export interface SagaState {
  sagaId: string;
  callId: string;
  investorId: string;
  fundName: string;
  amount: number;
  currentStep: number;
  status: SagaStatus;
  failureReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CapitalCallRequest {
  callId: string;
  investorId: string;
  fundName: string;
  amount: number;
  initiatedBy: string;
}
