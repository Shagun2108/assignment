import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PlanConfigService } from '../../config/plan-config.service';
import { REQUIRE_FEATURE_KEY } from '../decorators/require-feature.decorator';
import { AccountTier } from '../../config/plan-config.schema';

@Injectable()
export class PlanFeatureGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private planConfig: PlanConfigService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const feature = this.reflector.get<string>(
      REQUIRE_FEATURE_KEY,
      context.getHandler(),
    );

    if (!feature) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user as { accountTier?: AccountTier } | undefined;
    const accountTier: AccountTier = user?.accountTier ?? 'basic';

    if (this.planConfig.isFeatureEnabled(accountTier, feature)) {
      return true;
    }

    const minTier = this.planConfig.getMinimumTierForFeature(feature);
    const requiredPlan = minTier === 'professional' ? 'Professional' : 'Institutional';

    throw new ForbiddenException({
      error: `Feature '${feature}' requires ${requiredPlan} plan or above. Current plan: ${accountTier}.`,
    });
  }
}
