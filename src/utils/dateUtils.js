const dayjs = require('dayjs');
const { isWorkday: isChineseWorkday } = require('chinese-workday');
const {
  DEFAULT_WORK_START_TIME,
  FUZZY_TIME_DEFAULT,
  MORNING_END_MINUTES,
  AFTERNOON_START_MINUTES,
  AFTERNOON_MAX_MINUTES,
  OVERTIME_START_MINUTES,
  TIME_PRECISION_MINUTES,
  TIME_PRECISION_HOURS,
  MORNING_MAX_HOURS,
  AFTERNOON_MAX_HOURS,
  MILLIS_PER_HOUR,
  MILLIS_PER_MINUTE,
  MINUTES_PER_HOUR,
  WORK_START_WORKDAY,
  WORK_START_WEEKEND,
  WORK_START_WORKDAY_MINUTES,
  WORK_START_WEEKEND_MINUTES
} = require('../constants');

/**
 * 格式化日期时间
 */
function formatDateTime(date = new Date(), format = 'YYYY-MM-DD HH:mm:ss') {
  return dayjs(date).format(format);
}

/**
 * 格式化日期
 */
function formatDate(date = new Date(), format = 'YYYY-MM-DD') {
  return dayjs(date).format(format);
}

/**
 * 判断是否在工作时间内（支持模糊时间）
 * @param {Object} config - 配置对象，包含 workEndTime 和可选的 fuzzyTime
 * @returns {boolean}
 */
function isWorkingHours(config) {
  const now = new Date();
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();
  const currentTime = currentHour * MINUTES_PER_HOUR + currentMinute;

  const [endHour, endMinute] = config.workEndTime.split(':').map(Number);
  const endTime = endHour * MINUTES_PER_HOUR + endMinute;
  
  // 获取模糊时间配置，优先使用用户配置，否则使用默认值
  const fuzzyTime = config.fuzzyTime ?? FUZZY_TIME_DEFAULT;
  
  // 应用模糊时间：当前时间 >= (下班时间 - 模糊值)
  return currentTime >= (endTime - fuzzyTime);
}

/**
 * 判断是否是工作日（仅根据周几）
 */
function isWorkDay(config) {
  const dayOfWeek = new Date().getDay();
  return config.workDays.includes(dayOfWeek);
}

/**
 * 判断是否是周末或法定节假日（使用中国日历，含调休）
 * @param {Date|string} date - 日期
 * @returns {boolean} true=周末或节假日
 */
function isWeekendOrHoliday(date = new Date()) {
  const dateStr = dayjs(date).format('YYYY-MM-DD');
  return !isChineseWorkday(dateStr);
}

/** 最小时间单位（分钟），用于加班止时间取整 */
const OVERTIME_SLOT_MINUTES = 30;

/**
 * 模糊时间 + 向下取整到 0.5h + 1 分钟（用于加班结束时间）
 * 规则：实际时间 + 模糊时间 → 向下取整到 0.5h 边界 → +1min
 * 如 19:15 未达 19:30 → 19:00 + 1min = 19:01；19:26 → 达 19:30 → 19:30 + 1min = 19:31
 * @param {string} timeStr - 时间 "HH:mm" 或 "HH:mm:ss"
 * @param {number} fuzzyMinutes - 模糊间隔（分钟）
 * @returns {string} "HH:mm:ss" 格式
 */
function applyFuzzyTimePlus1(timeStr, fuzzyMinutes = 5) {
  const parts = timeStr.split(':');
  const hours = parseInt(parts[0], 10) || 0;
  const minutes = parseInt(parts[1], 10) || 0;
  const totalMinutes = hours * MINUTES_PER_HOUR + minutes;
  const withFuzzy = totalMinutes + fuzzyMinutes;
  const roundedDown = Math.floor(withFuzzy / OVERTIME_SLOT_MINUTES) * OVERTIME_SLOT_MINUTES;
  const plus1 = roundedDown + 1;
  const h = Math.floor(plus1 / MINUTES_PER_HOUR) % 24;
  const m = plus1 % MINUTES_PER_HOUR;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
}

/**
 * 计算工作时长
 */
function calculateWorkDuration(startTime, endTime, workStartTime = DEFAULT_WORK_START_TIME) {
  const [startHour, startMinute] = workStartTime.split(':').map(Number);
  const start = new Date();
  start.setHours(startHour, startMinute, 0, 0);

  const end = endTime || new Date();
  const duration = end - start;

  const hours = Math.floor(duration / MILLIS_PER_HOUR);
  const minutes = Math.floor((duration % MILLIS_PER_HOUR) / MILLIS_PER_MINUTE);

  return `${hours}小时${minutes}分钟`;
}

/**
 * 日期转 Excel 序列号
 * 注意：必须使用向下取整，否则带有时间部分时，下午/晚上的时间会被四舍五入到"下一天"
 * @param {Date|string} date - 日期对象或日期字符串
 * @returns {number} Excel 日期序列号（从 1900-01-01 开始的天数）
 */
function dateToExcelSerial(date) {
  const d = dayjs(date).startOf('day'); // 去掉时间部分，避免跨天误差
  const excelEpoch = new Date(1899, 11, 30);
  return Math.floor((d.toDate() - excelEpoch) / 86400000);
}

/**
 * 解析时间字符串为分钟数
 * @param {string} timeStr - 时间字符串 "HH:mm" 或 "HH:mm:ss"
 * @returns {number} 总分钟数
 */
function parseTimeToMinutes(timeStr) {
  const parts = timeStr.split(':');
  const hours = parseInt(parts[0], 10) || 0;
  const minutes = parseInt(parts[1], 10) || 0;
  return hours * MINUTES_PER_HOUR + minutes;
}

/**
 * 获取时间配置（根据日期类型确定上班时间和加班开始时间）
 * @param {Date} date - 目标日期
 * @param {Object} options - 可选配置
 *   - mockStartTime: 模拟上班时间（覆盖默认值）
 *   - config: 配置对象，包含 overtimeStartWorkday, overtimeStartWeekend
 * @returns {Object} 时间配置对象
 */
function getTimeConfiguration(date, options = {}) {
  const config = options.config || {};
  const mockStartTime = options.mockStartTime;
  
  // 判断日期类型
  const isWeekendOrHolidayDay = isWeekendOrHoliday(date);
  const dateType = isWeekendOrHolidayDay ? 'weekend' : 'workday';
  
  // 确定上班时间
  let workStartTime;
  let workStartMinutes;
  
  if (mockStartTime) {
    // 使用模拟上班时间
    workStartTime = mockStartTime;
    workStartMinutes = parseTimeToMinutes(mockStartTime);
  } else {
    // 使用默认上班时间
    if (isWeekendOrHolidayDay) {
      workStartTime = WORK_START_WEEKEND;
      workStartMinutes = WORK_START_WEEKEND_MINUTES;
    } else {
      workStartTime = WORK_START_WORKDAY;
      workStartMinutes = WORK_START_WORKDAY_MINUTES;
    }
  }
  
  // 确定加班开始时间
  const overtimeStartWorkday = config.overtimeStartWorkday || '18:30';
  const overtimeStartWeekend = config.overtimeStartWeekend || '11:00';
  
  let overtimeStartTime;
  let overtimeStartMinutes;
  
  if (isWeekendOrHolidayDay) {
    overtimeStartTime = overtimeStartWeekend;
    overtimeStartMinutes = parseTimeToMinutes(overtimeStartWeekend);
  } else {
    overtimeStartTime = overtimeStartWorkday;
    overtimeStartMinutes = parseTimeToMinutes(overtimeStartWorkday);
  }
  
  return {
    dateType,
    workStartTime,
    workStartMinutes,
    overtimeStartTime,
    overtimeStartMinutes,
    isWeekendOrHoliday: isWeekendOrHolidayDay
  };
}

/**
 * 计算上午工时（仅工作日）
 * @param {number} workStartMinutes - 上班时间（分钟数）
 * @param {number} endMinutes - 下班时间（分钟数）
 * @param {boolean} isWorkday - 是否为工作日
 * @returns {number} 上午工时（小时），周末/节假日返回 0
 */
function calculateMorningHours(workStartMinutes, endMinutes, isWorkday) {
  if (!isWorkday) {
    return 0;
  }
  
  // 公式：min(下班时间, 12:30) - 上班时间
  const morningEndMinutes = Math.min(MORNING_END_MINUTES, endMinutes);
  const morningMinutes = Math.max(0, morningEndMinutes - workStartMinutes);
  
  // 向下取整到 0.5h 粒度
  const morningHours = Math.floor(morningMinutes / TIME_PRECISION_MINUTES) * TIME_PRECISION_HOURS;
  
  // 限制最多 4 小时
  return Math.min(MORNING_MAX_HOURS, morningHours);
}

/**
 * 计算下午工时（仅工作日）
 * @param {number} workStartMinutes - 上班时间（分钟数，用于边界检查）
 * @param {number} endMinutes - 下班时间（分钟数）
 * @param {boolean} isWorkday - 是否为工作日
 * @returns {number} 下午工时（小时），周末/节假日返回 0
 */
function calculateAfternoonHours(workStartMinutes, endMinutes, isWorkday) {
  if (!isWorkday) {
    return 0;
  }
  
  // 公式：min(下班时间, 17:30) - 13:30
  const afternoonEndMinutes = Math.min(AFTERNOON_MAX_MINUTES, endMinutes);
  const afternoonStartMinutes = AFTERNOON_START_MINUTES; // 13:30
  const afternoonMinutes = Math.max(0, afternoonEndMinutes - afternoonStartMinutes);
  
  // 向下取整到 0.5h 粒度
  const afternoonHours = Math.floor(afternoonMinutes / TIME_PRECISION_MINUTES) * TIME_PRECISION_HOURS;
  
  // 限制最多 4 小时
  return Math.min(AFTERNOON_MAX_HOURS, afternoonHours);
}

/**
 * 计算加班工时
 * @param {number} endMinutes - 下班时间（分钟数）
 * @param {number} overtimeStartMinutes - 加班开始时间（分钟数）
 * @returns {number} 加班工时（小时），最少 0
 */
function calculateOvertimeHours(endMinutes, overtimeStartMinutes) {
  // 公式：max(0, 下班时间 - 加班开始时间)
  const overtimeMinutes = Math.max(0, endMinutes - overtimeStartMinutes);
  
  // 向下取整到 0.5h 粒度
  return Math.floor(overtimeMinutes / TIME_PRECISION_MINUTES) * TIME_PRECISION_HOURS;
}

/**
 * 计算工时（核心函数）
 * @param {string} endTime - 下班时间，格式 "HH:mm" 或 "HH:mm:ss"
 * @param {Object} options - 可选配置
 *   - date: 目标日期，用于判断工作日/周末/节假日，默认今天
 *   - mockStartTime: 模拟上班时间，格式 "HH:mm"，用于测试或特殊场景
 *   - config: 配置对象，包含 fuzzyTime, overtimeStartWorkday, overtimeStartWeekend
 *   - applyFuzzyTime: 是否应用模糊时间处理，默认 true
 * @returns {Object} 完整的工时计算结果
 */
function calculateWorkHours(endTime, options = {}) {
  const config = options.config || {};
  const date = options.date || new Date();
  const fuzzyTime = config.fuzzyTime ?? FUZZY_TIME_DEFAULT;
  const applyFuzzyTime = options.applyFuzzyTime !== false; // 默认 true
  
  // 保存原始下班时间
  const originalEndTime = endTime;
  
  // 1. 应用模糊时间处理（如果需要）
  let processedEndTime;
  let fuzzyTimeApplied = false;
  
  if (applyFuzzyTime) {
    processedEndTime = applyFuzzyTimePlus1(endTime, fuzzyTime); // 返回 "HH:mm:ss" 格式
    fuzzyTimeApplied = true;
  } else {
    processedEndTime = endTime;
  }
  
  // 2. 转换为分钟数（去除秒数）
  const endMinutes = parseTimeToMinutes(processedEndTime);
  
  // 3. 获取时间配置
  const timeConfig = getTimeConfiguration(date, {
    mockStartTime: options.mockStartTime,
    config: config
  });
  
  // 4. 计算各部分工时
  const isWorkday = !timeConfig.isWeekendOrHoliday;
  const morningHours = calculateMorningHours(
    timeConfig.workStartMinutes,
    endMinutes,
    isWorkday
  );
  
  const afternoonHours = calculateAfternoonHours(
    timeConfig.workStartMinutes,
    endMinutes,
    isWorkday
  );
  
  const overtimeHours = calculateOvertimeHours(
    endMinutes,
    timeConfig.overtimeStartMinutes
  );
  
  // 5. 计算正常工作时间和总工时
  const workHours = morningHours + afternoonHours;
  
  // 工作日：总工时 = 正常工时 + 加班工时
  // 周末/节假日：总工时 = 加班工时（因为正常工时 = 0）
  const workHoursAll = timeConfig.isWeekendOrHoliday
    ? overtimeHours
    : workHours + overtimeHours;
  
  // 6. 返回完整结果
  return {
    // 必须字段
    morningHours,
    afternoonHours,
    workHours,
    overtimeHours,
    workHoursAll,
    
    // 扩展字段
    workStartTime: timeConfig.workStartTime,
    overtimeStartTime: timeConfig.overtimeStartTime,
    isWeekendOrHoliday: timeConfig.isWeekendOrHoliday,
    dateType: timeConfig.dateType,
    
    // 时间处理信息
    processedEndTime,
    originalEndTime,
    fuzzyTimeApplied,
    fuzzyTimeMinutes: fuzzyTimeApplied ? fuzzyTime : 0,
    
    // 内部计算字段（用于调试）
    workStartMinutes: timeConfig.workStartMinutes,
    overtimeStartMinutes: timeConfig.overtimeStartMinutes,
    endMinutes
  };
}

module.exports = {
  formatDateTime,
  formatDate,
  isWorkingHours,
  isWorkDay,
  isWeekendOrHoliday,
  applyFuzzyTimePlus1,
  calculateWorkDuration,
  dateToExcelSerial,
  // 新的工时计算函数
  calculateWorkHours,
  getTimeConfiguration,
  calculateMorningHours,
  calculateAfternoonHours,
  calculateOvertimeHours,
  parseTimeToMinutes
};
