import { Module } from '@nestjs/common';
import { FeatureController } from './features.controller';
import { FeatureService } from './features.service';
import { DrizzleModule } from '../database/drizzle.module';
import { AuthModule } from '../auth/auth.module';
import { AuditModule } from '../audit/audit.module';
import { RedisModule } from '../redis/redis.module';

@Module({
  imports: [AuthModule, AuditModule, RedisModule, DrizzleModule],
  controllers: [FeatureController],
  providers: [FeatureService],
})
export class FeatureModule {}
