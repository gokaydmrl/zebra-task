import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import type { Request, Response } from 'express';
import { PrometheusService } from './prometheus.service';

@Injectable()
export class MetricsInterceptor implements NestInterceptor {
  constructor(private readonly prometheusService: PrometheusService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();

    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const method = request.method;

    const route: string =
      typeof request.route?.path === 'string'
        ? request.route.path
        : request.originalUrl || request.url || 'unknown_route';
    const start = process.hrtime(); // high-precision timer

    return next.handle().pipe(
      tap({
        next: () => {
          const diff = process.hrtime(start);
          const durationSeconds = diff[0] + diff[1] / 1e9;

          const statusCode = response.statusCode;
          console.log('logging data', method, route, statusCode);
          this.prometheusService.incrementHttpRequestCount(
            method,
            route,
            statusCode,
          );
          this.prometheusService.observeRequestDuration(
            method,
            route,
            statusCode,
            durationSeconds,
          );
        },
        error: (err) => {
          console.log('err', err);

          // When an exception occurs, Nest will handle the response itself.
          // Try to get status code from error or default to 500.
          const statusCode: number =
            typeof err?.getStatus === 'function' ? err.getStatus() : 500;

          this.prometheusService.incrementHttpRequestCount(
            method,
            route,
            statusCode,
          );
        },
      }),
    );
  }
}
