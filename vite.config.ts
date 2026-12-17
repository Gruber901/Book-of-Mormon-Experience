/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Unit tests live next to the code; tests/ holds the Playwright smoke tests (npm run test:e2e).
  test: { include: ['src/**/*.test.ts', 'tools/**/*.test.ts'] },
});
