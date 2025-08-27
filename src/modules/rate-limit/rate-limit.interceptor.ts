import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Observable, from, switchMap } from 'rxjs';
import { RateLimitService } from './rate-limit.service';
import type { Request, Response } from 'express';

@Injectable()
export class RateLimitInterceptor implements NestInterceptor {
  constructor(private readonly service: RateLimitService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    const res = context.switchToHttp().getResponse<Response>();

    const query = req.query as Record<string, unknown>;
    const body = req.body as Record<string, unknown>;
    const headerTenant =
      typeof req.headers['x-tenant'] === 'string'
        ? req.headers['x-tenant']
        : undefined;
    const tenantParam =
      typeof query?.tenant === 'string' ? query.tenant : undefined;
    const tenantBody =
      typeof body?.tenant === 'string' ? body.tenant : undefined;
    const tenant = tenantParam || tenantBody || headerTenant || 'anonymous';
    const tenantKey = tenant.toLowerCase();

    return from(this.service.take(tenantKey)).pipe(
      switchMap((result) => {
        res.setHeader('X-RateLimit-Limit', `${result.limit}`);
        res.setHeader('X-RateLimit-Remaining', `${result.remaining}`);
        res.setHeader('X-RateLimit-Reset', `${result.resetAt}`);
        if (!result.allowed) {
          res.setHeader('Retry-After', `${result.retryAfter}`);
          throw new HttpException(
            'Rate limit exceeded',
            HttpStatus.TOO_MANY_REQUESTS,
          );
        }
        return next.handle();
      }),
    );
  }
}
