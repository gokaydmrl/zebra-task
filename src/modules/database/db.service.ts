import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from '../../db/schema';

// Make sure to load environment variables
import 'dotenv/config';

// Create a connection pool to the database

/**
 * Create a Drizzle instance from either an existing Pool or a connection string.
 * If both are omitted, falls back to process.env.DATABASE_URL.
 */
export function createDrizzle(connectionString?: string, existingPool?: Pool) {
  let pool: Pool;

  if (existingPool) {
    pool = existingPool;
  } else if (connectionString) {
    pool = new Pool({ connectionString });
  } else if (process.env.DATABASE_URL) {
    pool = new Pool({ connectionString: process.env.DATABASE_URL });
  } else {
    throw new Error(
      'DATABASE_URL is not set and no connection options were provided',
    );
  }

  return drizzle(pool, { schema });
}
