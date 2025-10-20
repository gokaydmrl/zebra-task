import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  out: './drizzle',
  schema: './drizzle/schema.ts',
  dialect: 'postgresql',
  dbCredentials: {
    host: 'db',
    port: 5432,
    user: 'myuser',
    password: 'mypassword',
    database: 'mydatabase',
    ssl: false,
  },
});
