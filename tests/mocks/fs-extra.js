import { vi } from 'vitest';

export const mockFs = {
  ensureDir: vi.fn().mockResolvedValue(undefined),
  readFile: vi.fn().mockResolvedValue('test content'),
  writeFile: vi.fn().mockResolvedValue(undefined),
  readdir: vi.fn().mockResolvedValue([]),
  pathExists: vi.fn().mockResolvedValue(true),
  stat: vi.fn().mockResolvedValue({ isDirectory: () => true, isFile: () => false }),
  statSync: vi.fn().mockReturnValue({ mtime: new Date() }),
  remove: vi.fn().mockResolvedValue(undefined),
  writeJson: vi.fn().mockResolvedValue(undefined),
  readJson: vi.fn().mockResolvedValue({})
};

export const mockFsError = {
  ensureDir: vi.fn().mockRejectedValue(new Error('Error')),
  readFile: vi.fn().mockRejectedValue(new Error('Error')),
  writeFile: vi.fn().mockRejectedValue(new Error('Error'))
};
