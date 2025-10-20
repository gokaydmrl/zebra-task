import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DrizzleModule } from './modules/database/drizzle.module';
import { FeatureModule } from './modules/features/features.module';
import { MetricsModule } from './modules/prometheus/prometheus.module';

@Module({
  imports: [FeatureModule, DrizzleModule.forRoot(), MetricsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
