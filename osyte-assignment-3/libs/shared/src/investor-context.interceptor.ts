import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { InvestorContext } from './investor-context';
import { InvestorMetadata, INVESTOR_METADATA_KEY } from './types';

@Injectable()
export class InvestorContextInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const rpc = context.switchToRpc();
    const data = rpc.getData() as Record<string, unknown>;
    const metadata = data?.[INVESTOR_METADATA_KEY] as InvestorMetadata | undefined;

    if (metadata?.investorId) {
      return new Observable((subscriber) => {
        InvestorContext.run(metadata, () => {
          next.handle().subscribe(subscriber);
        });
      });
    }

    return next.handle();
  }
}
