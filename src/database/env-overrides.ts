import { DB_CONNECTION } from '../../libs/entities/src/constants/constants';

/**
 * Environment variables that take precedence over config/<NODE_ENV>.yaml.
 * The YAML keeps the local-development defaults; on Render the database and
 * Redis settings come from the environment (see render.yaml). An unset or
 * empty variable leaves the YAML value alone.
 *
 * Used by both the app (app.module.ts) and sequelize-cli (database/config.ts)
 * so migrations always hit the same database as the app.
 */
type Section = Record<string, unknown>;
type YamlConfig = {
  databases?: Record<string, Section>;
  redis?: Section;
  [key: string]: unknown;
};

const env = (key: string) => {
  const value = process.env[key];
  return value === undefined || value === '' ? undefined : value;
};

const defined = (obj: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined));

export function applyEnvOverrides(config: YamlConfig): YamlConfig {
  const port = env('DB_PORT');
  const db = {
    ...(config.databases?.[DB_CONNECTION] ?? {}),
    ...defined({
      host: env('DB_HOST'),
      port: port === undefined ? undefined : Number(port),
      username: env('DB_USER'),
      password: env('DB_PASSWORD'),
      database: env('DB_NAME'),
    }),
  };

  // REDIS_URL="" is meaningful (in-memory mode), so only `undefined` skips it
  const redisUrl = process.env.REDIS_URL;
  const redis = {
    ...(config.redis ?? {}),
    ...(redisUrl === undefined ? {} : { url: redisUrl }),
  };

  return {
    ...config,
    databases: { ...(config.databases ?? {}), [DB_CONNECTION]: db },
    redis,
  };
}
