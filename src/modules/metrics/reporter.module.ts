import { Global, Module } from '@nestjs/common';
import { ReporterService } from './reporter.service';
import { MetricsService } from '../metrics/metrics.service';
import { MetricsModule } from '../prometheus/prometheus.module';

@Global()
@Module({
  imports: [MetricsModule],
  providers: [ReporterService, MetricsService],
  exports: [ReporterService],
})
export class ReporterModule {}
