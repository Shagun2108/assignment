import { Injectable, OnModuleInit, Inject } from '@nestjs/common';
import {
  ClientProxy,
  ClientProxyFactory,
  Transport,
} from '@nestjs/microservices';
import { timeout, catchError, throwError, firstValueFrom } from 'rxjs';
import { ServicesConfigService } from '../config/services-config.service';
import { InvestorMetadata, INVESTOR_METADATA_KEY } from '@osyte/shared';

@Injectable()
export class ServiceRegistry implements OnModuleInit {
  private clients = new Map<string, ClientProxy>();

  constructor(private config: ServicesConfigService) {}

  onModuleInit() {
    for (const [name, cfg] of Object.entries(this.config.getAll())) {
      const client = ClientProxyFactory.create({
        transport: Transport.TCP,
        options: { host: cfg.host, port: cfg.port },
      });
      this.clients.set(name, client);
    }
  }

  getClient(name: string): ClientProxy {
    const client = this.clients.get(name);
    if (!client) throw new Error(`No client registered for ${name}`);
    return client;
  }

  async send<T>(
    serviceName: string,
    pattern: string,
    payload: unknown,
    metadata: InvestorMetadata,
  ): Promise<T> {
    const cfg = this.config.getService(serviceName);
    const client = this.getClient(serviceName);

    const message = {
      ...((payload as object) ?? {}),
      [INVESTOR_METADATA_KEY]: metadata,
    };

    return firstValueFrom(
      client.send<T>(pattern, message).pipe(
        timeout(cfg.timeout),
        catchError((err) =>
          throwError(
            () =>
              new Error(
                JSON.stringify({
                  error: `${serviceName.charAt(0).toUpperCase() + serviceName.slice(1)}Service unavailable`,
                  sagaId: metadata.sagaId,
                  detail: err?.message,
                }),
              ),
          ),
        ),
      ),
    );
  }
}
