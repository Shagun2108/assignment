import { Injectable, OnModuleInit } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { servicesConfigSchema, ServicesConfig } from './services-config.schema';

@Injectable()
export class ServicesConfigService implements OnModuleInit {
  private config!: ServicesConfig;

  onModuleInit() {
    const configPath =
      process.env.SERVICES_CONFIG_PATH ??
      path.join(process.cwd(), '../../services.config.json');
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    const result = servicesConfigSchema.safeParse(raw);
    if (!result.success) {
      throw new Error(`Invalid services.config.json: ${result.error.message}`);
    }
    this.config = result.data;
  }

  getService(name: string) {
    const svc = this.config.services[name];
    if (!svc) throw new Error(`Service '${name}' not in registry`);
    return svc;
  }

  getAll() {
    return this.config.services;
  }
}
