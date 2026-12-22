/* Todo teste usa o banco descartável `gplus_test`, nunca o banco de desenvolvimento. */
import { dbConfig } from '../scripts/db';

const cfg = dbConfig(); // também carrega .env (ou .env.example)
process.env.DATABASE_URL = `postgresql://${encodeURIComponent(cfg.user)}:${encodeURIComponent(cfg.password)}@${cfg.host}:${cfg.port}/gplus_test`;
process.env.BETTER_AUTH_SECRET ??= 'segredo-de-teste-com-mais-de-trinta-e-dois-caracteres';
