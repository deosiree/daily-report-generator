import { describe, test, expect, beforeEach, afterEach } from 'vitest';
const { formatDateTime, formatDate, isWorkingHours, isWorkDay, calculateWorkDuration, calculateWorkHours } = require('../../../src/utils/dateUtils');

let originalDate;

beforeEach(() => {
  originalDate = global.Date;
});

afterEach(() => {
  global.Date = originalDate;
});

describe('formatDateTime', () => {
  test('应该格式化当前日期时间（默认格式）', () => {
    const result = formatDateTime();
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  });

  test('应该使用自定义格式', () => {
    const date = new Date('2026-01-19T14:30:00');
    const result = formatDateTime(date, 'YYYY年MM月DD日');
    expect(result).toBe('2026年01月19日');
  });

  test('应该处理不同格式', () => {
    const date = new Date('2026-01-19T14:30:00');
    expect(formatDateTime(date, 'YYYY/MM/DD')).toBe('2026/01/19');
    expect(formatDateTime(date, 'DD-MM-YYYY')).toBe('19-01-2026');
  });

  test('应该处理边界日期（月末）', () => {
    const date = new Date('2026-01-31T23:59:59');
    const result = formatDateTime(date);
    expect(result).toMatch(/^2026-01-31 23:59:59$/);
  });

  test('应该处理闰年日期', () => {
    const date = new Date('2024-02-29T12:00:00');
    const result = formatDateTime(date);
    expect(result).toBe('2024-02-29 12:00:00');
  });

  test('应该处理跨年日期', () => {
    const date = new Date('2025-12-31T23:59:59');
    const result = formatDateTime(date);
    expect(result).toBe('2025-12-31 23:59:59');
  });
});

describe('formatDate', () => {
  test('应该格式化当前日期（默认格式）', () => {
    const result = formatDate();
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  test('应该使用自定义格式', () => {
    const date = new Date('2026-01-19');
    const result = formatDate(date, 'YYYY年MM月');
    expect(result).toBe('2026年01月');
  });

  test('应该处理不同日期格式', () => {
    const date = new Date('2026-01-19');
    expect(formatDate(date, 'YYYY/MM')).toBe('2026/01');
    expect(formatDate(date, 'MM-DD')).toBe('01-19');
  });

  test('应该处理月末日期', () => {
    const date = new Date('2026-12-31');
    const result = formatDate(date);
    expect(result).toBe('2026-12-31');
  });

  test('应该处理闰年2月29日', () => {
    const date = new Date('2024-02-29');
    const result = formatDate(date);
    expect(result).toBe('2024-02-29');
  });
});

describe('isWorkingHours', () => {
  const mockDate = (timeStr) => {
    const date = new Date(timeStr);
    global.Date = class extends Date {
      constructor(...args) {
        if (args.length === 0) return date;
        return new originalDate(...args);
      }
      static now() {
        return date.getTime();
      }
    };
  };

  test('下班时间点应该返回 true', () => {
    mockDate('2026-01-19T17:30:00');
    const config = { workEndTime: '17:30', fuzzyTime: 5 };
    expect(isWorkingHours(config)).toBe(true);
  });

  test('模糊时间边界应该返回 true', () => {
    mockDate('2026-01-19T17:25:00');
    const config = { workEndTime: '17:30', fuzzyTime: 5 };
    expect(isWorkingHours(config)).toBe(true);
  });

  test('模糊时间前一分钟应该返回 false', () => {
    mockDate('2026-01-19T17:24:00');
    const config = { workEndTime: '17:30', fuzzyTime: 5 };
    expect(isWorkingHours(config)).toBe(false);
  });

  test('模糊时间为 0 时应该精确匹配', () => {
    mockDate('2026-01-19T17:30:00');
    const config = { workEndTime: '17:30', fuzzyTime: 0 };
    expect(isWorkingHours(config)).toBe(true);
  });

  test('模糊时间为 0 且前一分钟应该返回 false', () => {
    mockDate('2026-01-19T17:29:00');
    const config = { workEndTime: '17:30', fuzzyTime: 0 };
    expect(isWorkingHours(config)).toBe(false);
  });

  test('未配置 fuzzyTime 时应该使用默认值', () => {
    mockDate('2026-01-19T17:25:00');
    const config = { workEndTime: '17:30' };
    expect(isWorkingHours(config)).toBe(true);
  });

  test('应该处理跨天的下班时间（凌晨）', () => {
    mockDate('2026-01-19T00:25:00');
    const config = { workEndTime: '00:30', fuzzyTime: 5 };
    expect(isWorkingHours(config)).toBe(true);
  });

  test('应该处理较大的模糊时间', () => {
    mockDate('2026-01-19T16:30:00');
    const config = { workEndTime: '17:30', fuzzyTime: 60 };
    expect(isWorkingHours(config)).toBe(true);
  });

  test('应该处理中午时间点', () => {
    mockDate('2026-01-19T11:55:00');
    const config = { workEndTime: '12:00', fuzzyTime: 5 };
    expect(isWorkingHours(config)).toBe(true);
  });

  test('应该处理下班时间前很久的时间', () => {
    mockDate('2026-01-19T10:00:00');
    const config = { workEndTime: '17:30', fuzzyTime: 5 };
    expect(isWorkingHours(config)).toBe(false);
  });

  test('应该处理凌晨时间点', () => {
    mockDate('2026-01-19T23:25:00');
    const config = { workEndTime: '23:30', fuzzyTime: 5 };
    expect(isWorkingHours(config)).toBe(true);
  });

  test('应该处理 18:26 下班时间和 5 分钟模糊时间', () => {
    mockDate('2026-01-19T18:21:00');
    const config = { workEndTime: '18:26', fuzzyTime: 5 };
    expect(isWorkingHours(config)).toBe(true);
  });

  test('应该处理 18:26 下班时间和模糊前一分钟', () => {
    mockDate('2026-01-19T18:20:00');
    const config = { workEndTime: '18:26', fuzzyTime: 5 };
    expect(isWorkingHours(config)).toBe(false);
  });
});

describe('isWorkDay', () => {
  test('应该正确识别工作日（周一到周五）', () => {
    const mockDateDay = (day) => {
      const date = new Date('2026-01-19');
      date.setDate(day);
      global.Date = class extends Date {
        constructor(...args) {
          if (args.length === 0) return date;
          return new originalDate(...args);
        }
        static now() {
          return date.getTime();
        }
      };
    };

    const config = { workDays: [1, 2, 3, 4, 5] };
    
    mockDateDay(19);
    expect(isWorkDay(config)).toBe(true);
    
    mockDateDay(20);
    expect(isWorkDay(config)).toBe(true);
    
    mockDateDay(21);
    expect(isWorkDay(config)).toBe(true);
    
    mockDateDay(22);
    expect(isWorkDay(config)).toBe(true);
    
    mockDateDay(23);
    expect(isWorkDay(config)).toBe(true);
  });

  test('应该正确识别非工作日（周六到周日）', () => {
    const mockDateDay = (day) => {
      const date = new Date('2026-01-19');
      date.setDate(day);
      global.Date = class extends Date {
        constructor(...args) {
          if (args.length === 0) return date;
          return new originalDate(...args);
        }
        static now() {
          return date.getTime();
        }
      };
    };

    const config = { workDays: [1, 2, 3, 4, 5] };
    
    mockDateDay(24);
    expect(isWorkDay(config)).toBe(false);
    
    mockDateDay(25);
    expect(isWorkDay(config)).toBe(false);
  });

  test('应该处理自定义工作日配置', () => {
    const mockDateDay = (day) => {
      const date = new Date('2026-01-19');
      date.setDate(day);
      global.Date = class extends Date {
        constructor(...args) {
          if (args.length === 0) return date;
          return new originalDate(...args);
        }
        static now() {
          return date.getTime();
        }
      };
    };

    const config = { workDays: [1, 3, 5] };
    
    mockDateDay(19);
    expect(isWorkDay(config)).toBe(true);
    
    mockDateDay(20);
    expect(isWorkDay(config)).toBe(false);
  });
});

describe('calculateWorkDuration', () => {
  test('应该计算完整工作日时长', () => {
    const endTime = new Date('2026-01-19T17:30:00');
    const result = calculateWorkDuration('08:30', endTime, '08:30');
    expect(result).toBe('9小时0分钟');
  });

  test('应该计算半天工作时长', () => {
    const endTime = new Date('2026-01-19T12:30:00');
    const result = calculateWorkDuration('08:30', endTime, '08:30');
    expect(result).toBe('4小时0分钟');
  });

  test('应该计算加班工作时长', () => {
    const endTime = new Date('2026-01-19T20:00:00');
    const result = calculateWorkDuration('08:30', endTime, '08:30');
    expect(result).toBe('11小时30分钟');
  });

  test('应该处理 null endTime', () => {
    const result = calculateWorkDuration('08:30', null, '08:30');
    expect(result).toBeDefined();
  });

  test('应该处理不同的开始时间', () => {
    const endTime = new Date('2026-01-19T17:30:00');
    const result = calculateWorkDuration('09:00', endTime, '09:00');
    expect(result).toBe('8小时30分钟');
  });

  test('应该处理跨天的工作时长', () => {
    const endTime = new Date('2026-01-20T01:00:00');
    const result = calculateWorkDuration('08:30', endTime, '08:30');
    expect(result).toBe('16小时30分钟');
  });

  test('应该处理分钟精度', () => {
    const endTime = new Date('2026-01-19T17:31:00');
    const result = calculateWorkDuration('08:30', endTime, '08:30');
    expect(result).toBe('9小时1分钟');
  });
});

describe('calculateWorkHours', () => {
  // 使用一个已知的工作日日期进行测试（2026-02-06 是周五）
  const workdayDate = new Date('2026-02-06');
  // 使用一个已知的周末日期进行测试（2026-02-07 是周六）
  const weekendDate = new Date('2026-02-07');

  describe('工作日场景', () => {
    test('应该计算正常的上午工作时间', () => {
      const result = calculateWorkHours('12:00', { date: workdayDate, applyFuzzyTime: false });
      expect(result.morningHours).toBe(3.5);
      expect(result.workStartTime).toBe('08:30');
    });

    test('应该计算正常的下午工作时间', () => {
      const result = calculateWorkHours('17:00', { date: workdayDate, applyFuzzyTime: false });
      expect(result.afternoonHours).toBe(3.5);
    });

    test('应该计算加班时间', () => {
      const result = calculateWorkHours('19:00', { date: workdayDate, applyFuzzyTime: false });
      expect(result.overtimeHours).toBe(0.5);
      expect(result.overtimeStartTime).toBe('18:30');
    });

    test('应该计算完整工作时间', () => {
      const result = calculateWorkHours('17:30', { date: workdayDate, applyFuzzyTime: false });
      expect(result.workHours).toBe(8);
      expect(result.overtimeHours).toBe(0);
      expect(result.workHoursAll).toBe(8);
    });

    test('应该处理上午早退的情况', () => {
      const result = calculateWorkHours('11:00', { date: workdayDate, applyFuzzyTime: false });
      expect(result.morningHours).toBe(2.5);
      expect(result.afternoonHours).toBe(0);
    });

    test('应该处理下午早退的情况', () => {
      const result = calculateWorkHours('16:00', { date: workdayDate, applyFuzzyTime: false });
      expect(result.afternoonHours).toBe(2.5);
    });

    test('应该处理跨午休的时间', () => {
      const result = calculateWorkHours('14:00', { date: workdayDate, applyFuzzyTime: false });
      expect(result.morningHours).toBe(4);
      expect(result.afternoonHours).toBe(0.5);
    });

    test('应该限制上午最长工作时间', () => {
      const result = calculateWorkHours('13:00', { date: workdayDate, applyFuzzyTime: false });
      expect(result.morningHours).toBe(4);
    });

    test('应该限制下午最长工作时间', () => {
      const result = calculateWorkHours('22:00', { date: workdayDate, applyFuzzyTime: false });
      expect(result.afternoonHours).toBe(4);
    });

    test('应该处理半天工作（仅上午）', () => {
      const result = calculateWorkHours('12:30', { date: workdayDate, applyFuzzyTime: false });
      expect(result.morningHours).toBe(4);
      expect(result.afternoonHours).toBe(0);
    });

    test('应该处理半天工作（仅下午）', () => {
      const result = calculateWorkHours('18:00', { 
        date: workdayDate, 
        mockStartTime: '14:00',
        applyFuzzyTime: false 
      });
      expect(result.morningHours).toBe(0);
      expect(result.afternoonHours).toBe(4);
    });

    test('应该正确计算总工作时间（包含加班）', () => {
      const result = calculateWorkHours('20:00', { date: workdayDate, applyFuzzyTime: false });
      expect(result.workHours).toBe(8);
      expect(result.overtimeHours).toBe(1.5);
      expect(result.workHoursAll).toBe(9.5);
    });

    test('应该处理时间精度（29分钟）', () => {
      const result = calculateWorkHours('17:29', { date: workdayDate, applyFuzzyTime: false });
      expect(result.afternoonHours).toBe(3.5);
    });

    test('应该处理时间精度（31分钟）', () => {
      const result = calculateWorkHours('17:31', { date: workdayDate, applyFuzzyTime: false });
      expect(result.afternoonHours).toBe(4);
    });

    test('应该支持 mockStartTime 参数', () => {
      const result = calculateWorkHours('17:30', { 
        date: workdayDate, 
        mockStartTime: '09:00',
        applyFuzzyTime: false 
      });
      expect(result.workStartTime).toBe('09:00');
      expect(result.morningHours).toBe(3.5); // min(12:30, 17:30) - 09:00 = 3.5
    });
  });

  describe('周末/节假日场景', () => {
    test('应该计算周末的加班时间', () => {
      const result = calculateWorkHours('18:00', { date: weekendDate, applyFuzzyTime: false });
      expect(result.workStartTime).toBe('11:00');
      expect(result.overtimeStartTime).toBe('11:00');
      expect(result.morningHours).toBe(0);
      expect(result.afternoonHours).toBe(0);
      expect(result.overtimeHours).toBe(7);
      expect(result.workHoursAll).toBe(7);
    });

    test('应该处理周末早于11:00下班', () => {
      const result = calculateWorkHours('10:00', { date: weekendDate, applyFuzzyTime: false });
      expect(result.overtimeHours).toBe(0);
      expect(result.workHoursAll).toBe(0);
    });

    test('应该处理周末整天加班', () => {
      const result = calculateWorkHours('22:00', { date: weekendDate, applyFuzzyTime: false });
      expect(result.overtimeHours).toBe(11);
      expect(result.workHoursAll).toBe(11);
    });
  });

  describe('模糊时间处理', () => {
    test('应该默认应用模糊时间', () => {
      const result = calculateWorkHours('19:15', { date: workdayDate });
      // 19:15 + 5分钟 = 19:20，向下取整到0.5h = 19:00，+1分钟 = 19:01
      expect(result.fuzzyTimeApplied).toBe(true);
      expect(result.processedEndTime).toMatch(/19:01:00/);
    });

    test('应该支持禁用模糊时间', () => {
      const result = calculateWorkHours('19:15', { 
        date: workdayDate, 
        applyFuzzyTime: false 
      });
      expect(result.fuzzyTimeApplied).toBe(false);
      expect(result.processedEndTime).toBe('19:15');
    });

    test('应该支持自定义模糊时间', () => {
      const result = calculateWorkHours('19:15', { 
        date: workdayDate,
        config: { fuzzyTime: 10 }
      });
      expect(result.fuzzyTimeMinutes).toBe(10);
    });
  });

  describe('返回值完整性', () => {
    test('应该返回完整的计算结果对象', () => {
      const result = calculateWorkHours('17:30', { date: workdayDate, applyFuzzyTime: false });
      expect(result).toHaveProperty('morningHours');
      expect(result).toHaveProperty('afternoonHours');
      expect(result).toHaveProperty('workHours');
      expect(result).toHaveProperty('overtimeHours');
      expect(result).toHaveProperty('workHoursAll');
      expect(result).toHaveProperty('workStartTime');
      expect(result).toHaveProperty('overtimeStartTime');
      expect(result).toHaveProperty('isWeekendOrHoliday');
      expect(result).toHaveProperty('dateType');
      expect(result).toHaveProperty('processedEndTime');
      expect(result).toHaveProperty('originalEndTime');
    });
  });
});
