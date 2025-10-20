import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from '../../../drizzle/schema';

import 'dotenv/config';

export function createDrizzle(connectionString?: string, existingPool?: Pool) {
  let pool: Pool;

  if (existingPool) {
    pool = existingPool;
  } else if (connectionString) {
    pool = new Pool({ connectionString });
  } else if (process.env.DATABASE_URL) {
    console.log(process.env.DATABASE_URL);

    pool = new Pool({ connectionString: process.env.DATABASE_URL });
  } else {
    throw new Error(
      'DATABASE_URL is not set and no connection options were provided',
    );
  }

  return drizzle(pool, { schema });
}
