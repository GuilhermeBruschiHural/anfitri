import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Build de produção auto-contido (server.js + node_modules traçados) — usado no
  // Docker/host. `outputFileTracingRoot` aponta a raiz do monorepo para incluir as
  // dependências de workspace no trace.
  output: 'standalone',
  outputFileTracingRoot: join(__dirname, '../../'),
  // O lint do web ainda não está configurado no monorepo (ver backlog BT-003);
  // o type-check roda via `tsc --noEmit` no Turbo.
  eslint: { ignoreDuringBuilds: true },
  // Transpila os pacotes internos consumidos como código TS.
  transpilePackages: ['@imobia/shared'],
};

export default nextConfig;
