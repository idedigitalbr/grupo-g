import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NextConfig } from 'next';

const config: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  serverExternalPackages: ['embedded-postgres', 'pg'],
  /* a pasta server/ é um projeto à parte dentro do repositório do site (que também tem package-lock.json) */
  turbopack: { root: dirname(fileURLToPath(import.meta.url)) },
};

export default config;
