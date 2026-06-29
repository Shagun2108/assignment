import { Controller, Post, Body } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AccountTier } from '../config/plan-config.schema';

@Controller('auth')
export class AuthController {
  constructor(private jwtService: JwtService) {}

  /**
   * Dev-only token endpoint for Postman/demo.
   * POST { "accountTier": "basic" | "professional" | "institutional" }
   */
  @Post('token')
  issueToken(@Body() body: { accountTier: AccountTier; userId?: string }) {
    const payload = {
      sub: body.userId ?? 'demo-user',
      accountTier: body.accountTier,
    };
    return {
      access_token: this.jwtService.sign(payload),
      accountTier: body.accountTier,
    };
  }
}
