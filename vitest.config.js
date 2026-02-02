import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['**/*.test.js', '**/*.spec.js'],
    exclude: [
      'node_modules',
      'dist',
      '.idea',
      '.git',
      '.cache',
      'scripts/test'
    ],
    setupFiles: ['./tests/setup/vitest.setup.js'],
    globals: true,
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      include: [
        'src/**/*.js'
      ],
      exclude: [
        'node_modules/',
        'src/**/*.test.js',
        'src/**/*.spec.js',
        'tests/**/*.test.js',
        'tests/**/*.spec.js',
        'scripts/',
        'coverage/',
        'config.json',
        'vitest.config.js'
      ],
      thresholds: {
        lines: 85,
        functions: 90,
        branches: 80,
        statements: 85
      },
      reportsDirectory: './coverage'
    },
    reporters: ['verbose', 'html'],
    testTimeout: 10000,
    hookTimeout: 10000,
    pool: 'forks',
    poolOptions: {
      forks: {
        singleFork: true
      }
    }
  }
});
