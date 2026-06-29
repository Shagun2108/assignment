import { Injectable, OnModuleInit } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import {
  GraphqlConfig,
  formatZodFieldErrors,
  graphqlConfigSchema,
} from './graphql-config.schema';
import { UserRole } from '../common/schemas';

@Injectable()
export class GraphqlConfigService implements OnModuleInit {
  private config!: GraphqlConfig;

  onModuleInit(): void {
    const configPath =
      process.env.GRAPHQL_CONFIG_PATH ?? path.join(process.cwd(), 'graphql.config.json');
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    const result = graphqlConfigSchema.safeParse(raw);
    if (!result.success) {
      throw new Error(`Invalid graphql config: ${formatZodFieldErrors(result.error)}`);
    }
    this.config = result.data;
  }

  isFieldVisible(fieldPath: string, role: UserRole): boolean {
    const allowedRoles = this.config.fieldVisibility[fieldPath];
    if (!allowedRoles) return true;
    return allowedRoles.includes(role);
  }

  getRestrictedFields(): Record<string, string[]> {
    return this.config.fieldVisibility;
  }
}
