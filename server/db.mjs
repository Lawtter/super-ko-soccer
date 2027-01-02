import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function getDbConfig() {
  return {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'super_ko_soccer',
    waitForConnections: true,
    connectionLimit: 10,
    multipleStatements: true,
    allowPublicKeyRetrieval: true,
  };
}

let pool = null;
let dbReady = false;
let lastDbError = '';

export async function initDatabase() {
  const cfg = getDbConfig();
  try {
    const bootstrap = await mysql.createConnection({
      host: cfg.host,
      port: cfg.port,
      user: cfg.user,
      password: cfg.password,
      multipleStatements: true,
      allowPublicKeyRetrieval: true,
    });
    const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await bootstrap.query(schemaSql);
    await bootstrap.end();

    pool = mysql.createPool(cfg);
    await pool.query('SELECT 1');
    dbReady = true;
    lastDbError = '';
    console.log(`[MySQL] Conectado OK a ${cfg.host}:${cfg.port}/${cfg.database}`);
    return true;
  } catch (err) {
    dbReady = false;
    lastDbError = err instanceof Error ? err.message : String(err);
    console.warn(`[MySQL] No se pudo conectar aún (${lastDbError}). Configura DB_USER/DB_PASSWORD en .env`);
    return false;
  }
}

export function getDb() {
  return dbReady ? pool : null;
}

export function getDbStatus() {
  const cfg = getDbConfig();
  return {
    connected: dbReady,
    database: cfg.database,
    host: cfg.host,
    error: lastDbError || null,
  };
}
