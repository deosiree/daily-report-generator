import { vi } from 'vitest';

export const mockScreenshot = vi.fn().mockResolvedValue(
  Buffer.from('fake screenshot data')
);

export const mockScreenshotError = vi.fn().mockRejectedValue(
  new Error('Screenshot failed')
);
