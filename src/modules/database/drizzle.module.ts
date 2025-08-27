// drizzle.module.ts
import { Module, DynamicModule, Global } from '@nestjs/common';
import { createDrizzle } from './db.service';
import { Pool } from 'pg';

export interface DrizzleModuleOptions {
  connectionString?: string;
  existingPool?: Pool;
  global?: boolean; // optional override, defaults to true in forRoot
}

@Global()
@Module({})
export class DrizzleModule {
  static forRoot(options: DrizzleModuleOptions = {}): DynamicModule {
    const drizzleProvider = {
      provide: 'DRIZZLE',
      useFactory: () =>
        createDrizzle(options.connectionString, options.existingPool),
    };

    return {
      global: options.global ?? true,
      module: DrizzleModule,
      providers: [drizzleProvider],
      exports: [drizzleProvider],
    };
  }
}
