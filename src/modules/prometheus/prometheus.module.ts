import { Module } from '@nestjs/common';
import { PrometheusController } from './metrics.controller';
import { PrometheusService } from './prometheus.service';

@Module({
  controllers: [PrometheusController],
  providers: [PrometheusService],
  exports: [PrometheusService],
})
export class MetricsModule {}
