import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AccountTier } from '../config/plan-config.schema';

export interface JwtPayload {
  sub: string;
  accountTier: AccountTier;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor() {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET ?? 'osyte-dev-secret',
    });
  }

  validate(payload: JwtPayload) {
    if (!payload.accountTier) {
      throw new UnauthorizedException('Missing accountTier claim');
    }
    return {
      userId: payload.sub,
      accountTier: payload.accountTier,
    };
  }
}
