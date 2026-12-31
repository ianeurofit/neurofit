import { defineConfig } from 'vitest/config'

// HU037: apart from `pnpm test`, because it needs a Supabase of its own and builds the app.
export default defineConfig({
  test: {
    include: ['test/e2e/**/*.test.ts'],
    environment: 'node',
    globalSetup: ['test/e2e/support/globalSetup.ts'],
    // One database: one file at a time.
    fileParallelism: false,
    testTimeout: 180_000,
    hookTimeout: 180_000,
  },
})
