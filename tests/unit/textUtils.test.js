import { describe, test, expect } from 'vitest';

const { sanitizeCommitMessage, stripBom } = require('../../src/utils/textUtils');

describe('textUtils', () => {
  test('应该移除提交信息中的 ANSI 转义序列', () => {
    const message = '降低CPU占用：\u001b[200~调大 time-between-eviction-runs-millis';
    expect(sanitizeCommitMessage(message)).toBe('降低CPU占用：调大 time-between-eviction-runs-millis');
  });

  test('应该去除 UTF-8 BOM', () => {
    expect(stripBom('\uFEFF# 标题')).toBe('# 标题');
    expect(stripBom('# 标题')).toBe('# 标题');
  });
});
