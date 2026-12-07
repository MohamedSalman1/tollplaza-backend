// `pnpm db:wait`: blocks until the database in config/<NODE_ENV>.yaml (plus
// the DB_* overrides) accepts connections. Runs before migrations on deploy.
import conf from './config';
import { waitForDatabase, type DbTarget } from './wait-for-db';

const db = conf[process.env.NODE_ENV as string] as unknown as DbTarget;

waitForDatabase(db).catch((error: Error) => {
  console.error(error.message);
  process.exit(1);
});
