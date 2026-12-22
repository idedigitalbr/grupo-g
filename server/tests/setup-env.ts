/* Todo teste usa o banco descartável `gplus_test`, nunca o banco de desenvolvimento. */
import { dbConfig } from '../scripts/db';

const cfg = dbConfig();
process.env.DATABASE_URL = `postgresql://${encodeURIComponent(cfg.user)}:${encodeURIComponent(cfg.password)}@${cfg.host}:${cfg.port}/gplus_test`;
