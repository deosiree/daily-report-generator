import { vi } from 'vitest';

export const mockGit = {
  checkIsRepo: vi.fn().mockResolvedValue(true),
  log: vi.fn().mockResolvedValue({
    all: [
      {
        hash: 'abc123def456',
        message: 'Initial commit',
        author_name: 'Test User',
        author_email: 'test@example.com',
        date: '2026-01-19 12:00:00 +0000'
      }
    ],
    latest: null,
    total: 1
  }),
  show: vi.fn().mockResolvedValue(
    'M  src/index.js\nA  src/newfile.js'
  )
};

export const mockGitEmpty = {
  checkIsRepo: vi.fn().mockResolvedValue(true),
  log: vi.fn().mockResolvedValue({ all: [], latest: null, total: 0 }),
  show: vi.fn().mockResolvedValue('')
};

export const mockGitNonRepo = {
  checkIsRepo: vi.fn().mockResolvedValue(false),
  log: vi.fn().mockResolvedValue({ all: [], latest: null, total: 0 }),
  show: vi.fn().mockResolvedValue('')
};
