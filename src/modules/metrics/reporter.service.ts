import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { MetricsService } from '../metrics/metrics.service';

@Injectable()
export class ReporterService implements OnApplicationBootstrap {
  private static metricsService: MetricsService;

  constructor(private readonly metrics: MetricsService) {}

  onApplicationBootstrap() {
    ReporterService.metricsService = this.metrics;
  }

  static counter(key: string, labels?: Record<string, string | number>): void {
    ReporterService.metricsService.incCounter(key, labels);
  }

  static gauge(
    key: string,
    value: number,
    labels?: Record<string, string | number>,
  ): void {
    ReporterService.metricsService.setGauge(key, value, labels);
  }
}
