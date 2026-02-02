import { vi } from 'vitest';

beforeAll(() => {
  console.log('测试环境初始化...');
});

afterAll(() => {
  console.log('测试环境清理完成');
});

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  vi.restoreAllMocks();
});
