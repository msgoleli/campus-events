import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { getConfig } from './config.mts';
import * as schema from './postgresql/schema.mts';
import { getLogger } from '../logger/logger.mts';

const logger = getLogger('config/database');
const { dbUrl } = (await getConfig()).db;

export const pool = new Pool({ connectionString: dbUrl });
export const db = drizzle(pool, {
    schema,
    logger: logger.isLevelEnabled('debug')
        ? {
              logQuery(query, params) {
                  logger.debug({ query, params }, 'PostgreSQL query');
              },
          }
        : false,
});

export const connectDB = async () => {
    await pool.query('SELECT 1');
    logger.info('Verbindung mit der DB ist hergestellt.');
};

export const disconnectDB = async () => {
    await pool.end();
    logger.info('Verbindung mit der DB ist getrennt.');
};
