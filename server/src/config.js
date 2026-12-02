const localOrigins = 'http://localhost:5173,http://127.0.0.1:5173';

export function loadDatabaseUrl(env = process.env) {
  const value = env.DATABASE_URL?.trim();
  const url = value && URL.parse(value);
  if (!url || !['postgres:', 'postgresql:'].includes(url.protocol)) {
    throw new Error('DATABASE_URL must be a PostgreSQL connection URL.');
  }
  return value;
}

function readOrigins(value, production) {
  if (!value) throw new Error('APP_ORIGINS must include at least one frontend origin.');
  return [...new Set(value.split(',').map((entry) => {
    const url = URL.parse(entry.trim());
    if (!url || !['https:', 'http:'].includes(url.protocol)
      || (production && url.protocol !== 'https:')
      || url.username || url.password || url.search || url.hash || url.pathname !== '/') {
      throw new Error('APP_ORIGINS must be a comma-separated list of origins without paths or credentials. Use HTTPS in production.');
    }
    return url.origin;
  }))];
}

export function loadConfig(env = process.env) {
  const production = env.NODE_ENV === 'production';
  const port = Number(env.PORT ?? '3001');
  if (!Number.isInteger(port) || port < 1 || port > 65_535) {
    throw new Error('PORT must be an integer from 1 to 65535.');
  }
  if (env.TRUST_PROXY !== undefined && !['0', '1'].includes(env.TRUST_PROXY)) {
    throw new Error('TRUST_PROXY must be 0 (direct traffic) or 1 (one trusted proxy hop).');
  }

  return {
    databaseUrl: loadDatabaseUrl(env),
    allowedOrigins: readOrigins(env.APP_ORIGINS ?? (production ? undefined : localOrigins), production),
    cookieSecure: production,
    host: env.HOST ?? (production ? '0.0.0.0' : '127.0.0.1'),
    port,
    trustProxy: env.TRUST_PROXY === '1' ? 1 : false,
  };
}
