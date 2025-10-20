import { Injectable } from '@nestjs/common';
import {
  collectDefaultMetrics,
  Counter,
  Registry,
  Histogram,
} from 'prom-client';

@Injectable()
export class PrometheusService {
  private readonly registry = new Registry();
  private readonly httpRequestCounter: Counter<
    'method' | 'route' | 'status_code'
  >;
  private readonly httpRequestDuration: Histogram<
    'method' | 'route' | 'status_code'
  >;

  constructor() {
    // Collect default Node.js metrics (memory, CPU, etc.)
    collectDefaultMetrics({ register: this.registry });

    this.httpRequestDuration = new Histogram({
      name: 'http_request_duration_seconds',
      help: 'Duration of HTTP requests in seconds',
      labelNames: ['method', 'route', 'status_code'],
      // You can adjust these buckets to fit your latency profile
      buckets: [0.05, 0.1, 0.3, 0.5, 1, 2, 3, 5],
      registers: [this.registry],
    });

    // Custom counter for HTTP requests
    this.httpRequestCounter = new Counter({
      name: 'http_request_count',
      help: 'Number of HTTP requests received',
      labelNames: ['method', 'route', 'status_code'],
      registers: [this.registry],
    });
  }

  incrementHttpRequestCount(
    method: string,
    route: string,
    statusCode: number,
  ): void {
    this.httpRequestCounter.labels(method, route, statusCode.toString()).inc();
  }

  observeRequestDuration(
    method: string,
    route: string,
    statusCode: number,
    durationSeconds: number,
  ): void {
    this.httpRequestDuration
      .labels(method, route, statusCode.toString())
      .observe(durationSeconds);
  }

  async getMetrics(): Promise<string> {
    return this.registry.metrics();
  }
}
