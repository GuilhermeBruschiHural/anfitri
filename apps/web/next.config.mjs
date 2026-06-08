/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // O lint do web ainda não está configurado no monorepo (ver backlog BT-003);
  // o type-check roda via `tsc --noEmit` no Turbo.
  eslint: { ignoreDuringBuilds: true },
  // Transpila os pacotes internos consumidos como código TS.
  transpilePackages: ['@anfitri/shared'],
};

export default nextConfig;
