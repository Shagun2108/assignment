import { Injectable, OnModuleInit } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import {
  AccountTier,
  PlanConfig,
  formatZodFieldErrors,
  planConfigSchema,
} from './plan-config.schema';

@Injectable()
export class PlanConfigService implements OnModuleInit {
  private config!: PlanConfig;

  onModuleInit(): void {
    const configPath =
      process.env.PLAN_CONFIG_PATH ?? path.join(process.cwd(), 'plan.config.json');

    if (!fs.existsSync(configPath)) {
      throw new Error(`Plan config not found at ${configPath}`);
    }

    const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    const result = planConfigSchema.safeParse(raw);

    if (!result.success) {
      const message = formatZodFieldErrors(result.error);
      throw new Error(`Invalid plan config — startup aborted: ${message}`);
    }

    this.config = result.data;
  }

  getConfig(): PlanConfig {
    return this.config;
  }

  isFeatureEnabled(accountTier: AccountTier, feature: string): boolean {
    const tierConfig = this.config[accountTier];
    return tierConfig.features.includes(feature);
  }

  getPortfolioLimit(accountTier: AccountTier): number {
    return this.config[accountTier].maxPortfolios;
  }

  getRateLimit(accountTier: AccountTier): number {
    return this.config[accountTier].rateLimitPerMinute;
  }

  getMinimumTierForFeature(feature: string): AccountTier | null {
    const tiers: AccountTier[] = ['basic', 'professional', 'institutional'];
    for (const tier of tiers) {
      if (this.config[tier].features.includes(feature)) {
        return tier;
      }
    }
    return null;
  }
}
