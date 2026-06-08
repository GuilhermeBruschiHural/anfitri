import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// SWC transforma decorators + emitDecoratorMetadata (necessário para NestJS).
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    globals: false,
  },
  plugins: [swc.vite()],
});
