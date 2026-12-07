import * as mysql from 'mysql2/promise';

export type DbTarget = {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
};

type Options = {
  /** Total time to keep trying before giving up. */
  timeoutMs?: number;
  log?: (message: string) => void;
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Waits until the database accepts a connection, retrying with exponential
 * backoff (1s, 2s, 4s, 8s, then every 15s). On Render the app and the
 * MariaDB private service deploy independently, and the DB is down for a few
 * seconds on each of its own deploys, so the app must not crash if it boots
 * first. Throws once `timeoutMs` has passed.
 */
export async function waitForDatabase(db: DbTarget, options: Options = {}) {
  const { timeoutMs = 120_000, log = console.log } = options;

  // A placeholder host means the DB_* env vars were never set: retrying
  // can't help, so fail at once with a message that says what's missing
  if (!db.host || db.host === 'CHANGE_ME') {
    throw new Error(
      `Database host is "${db.host ?? ''}": set DB_HOST, DB_PORT, DB_NAME, DB_USER and DB_PASSWORD (see DEPLOY.md)`,
    );
  }
  const deadline = Date.now() + timeoutMs;
  let delay = 1000;

  for (let attempt = 1; ; attempt++) {
    try {
      const conn = await mysql.createConnection({
        host: db.host,
        port: db.port,
        user: db.username,
        password: db.password,
        database: db.database,
        connectTimeout: 5000,
      });
      await conn.ping();
      await conn.end();
      if (attempt > 1) log(`Database ${db.host}:${db.port} is up`);
      return;
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      if (Date.now() + delay > deadline) {
        throw new Error(
          `Database ${db.host}:${db.port} unreachable after ${attempt} attempts: ${reason}`,
        );
      }
      log(
        `Database ${db.host}:${db.port} not ready (attempt ${attempt}: ${reason}), retrying in ${delay / 1000}s`,
      );
      await sleep(delay);
      delay = Math.min(delay * 2, 15_000);
    }
  }
}
