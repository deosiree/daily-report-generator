import { describe, test, expect } from 'vitest';

const {
  DEFAULT_ALLOWED_AUTHORS,
  filterCommitsByAllowedAuthors,
  filterCommitsByRepo,
  filterParsedDailyReportsByAllowedAuthors
} = require('../../src/utils/authorFilter');

describe('authorFilter', () => {
  test('filterCommitsByAllowedAuthors 应大小写不敏感并排除空作者', () => {
    const out = filterCommitsByAllowedAuthors(
      [
        { message: 'a', author: 'deosiree' },
        { message: 'b', author: 'Deosiree' },
        { message: 'c', author: '叶倩' },
        { message: 'd', author: '' }
      ],
      DEFAULT_ALLOWED_AUTHORS
    );
    expect(out.map(c => c.message)).toEqual(['a', 'b']);
  });

  test('filterCommitsByRepo 应移除已无提交的仓库', () => {
    const out = filterCommitsByRepo(
      [
        { repository: 'r1', path: '/p1', commits: [{ message: 'x', author: '叶倩' }] },
        { repository: 'r2', path: '/p2', commits: [{ message: 'y', author: '惠岩' }] }
      ],
      ['惠岩']
    );
    expect(out).toHaveLength(1);
    expect(out[0].repository).toBe('r2');
  });

  test('filterParsedDailyReportsByAllowedAuthors 应逐项目过滤并去掉空项目', () => {
    const out = filterParsedDailyReportsByAllowedAuthors(
      [
        {
          date: '2026-05-01',
          projects: [
            { name: 'a', commits: [{ message: 'm1', author: '惠岩' }] },
            { name: 'b', commits: [{ message: 'm2', author: '叶倩' }] }
          ]
        }
      ],
      ['惠岩']
    );
    expect(out[0].projects).toHaveLength(1);
    expect(out[0].projects[0].name).toBe('a');
  });
});
