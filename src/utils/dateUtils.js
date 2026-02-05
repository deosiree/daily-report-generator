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
  MINUTES_PER_HOUR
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
 * 计算上班时间和加班时间
 * @param {string} startTime - 上班时间，格式 "HH:mm"
 * @param {string} endTime - 下班时间，格式 "HH:mm"
 * @param {Object} options - 可选 { config, date }
 *   - config: 含 overtimeStartWorkday, overtimeStartWeekend（默认 18:30, 11:00）
 *   - date: 用于判断是否周末/节假日
 * @returns {Object} { morningHours, afternoonHours, workHours, overtimeHours, workHoursAll, isWeekendOrHoliday }
 */
function calculateWorkAndOvertimeHours(startTime, endTime, options = {}) {
  const config = options.config || {};
  const date = options.date || new Date();

  const overtimeStartWorkday = config.overtimeStartWorkday || '18:30';
  const overtimeStartWeekend = config.overtimeStartWeekend || '11:00';

  const [owdH, owdM] = overtimeStartWorkday.split(':').map(Number);
  const [owkH, owkM] = overtimeStartWeekend.split(':').map(Number);
  const overtimeStartWorkdayMinutes = owdH * MINUTES_PER_HOUR + owdM;
  const overtimeStartWeekendMinutes = owkH * MINUTES_PER_HOUR + owkM;

  const isWeekendOrHolidayDay = isWeekendOrHoliday(date);
  const overtimeStartMinutes = isWeekendOrHolidayDay ? overtimeStartWeekendMinutes : overtimeStartWorkdayMinutes;

  // 解析时间字符串
  const [startHour, startMinute] = startTime.split(':').map(Number);
  const [endHour, endMinute] = endTime.split(':').map(Number);

  const startMinutes = startHour * MINUTES_PER_HOUR + startMinute;
  const endMinutes = endHour * MINUTES_PER_HOUR + endMinute;

  let morningHours = 0;
  let afternoonHours = 0;
  let overtimeHours = 0;

  if (isWeekendOrHolidayDay) {
    // 周末/法定节假日：整天都是加班时间
    const overtimeMinutesDiff = Math.max(0, endMinutes - overtimeStartMinutes);
    overtimeHours = Math.floor(overtimeMinutesDiff / TIME_PRECISION_MINUTES) * TIME_PRECISION_HOURS;
  } else {
    // 工作日：正常计算上午、下午、加班
    const actualMorningEndMinutes = Math.min(MORNING_END_MINUTES, endMinutes);
    const morningMinutesDiff = actualMorningEndMinutes - startMinutes;
    morningHours = Math.min(MORNING_MAX_HOURS, Math.max(0,
      Math.floor(morningMinutesDiff / TIME_PRECISION_MINUTES) * TIME_PRECISION_HOURS));

    const actualAfternoonStartMinutes = Math.max(AFTERNOON_START_MINUTES, startMinutes);
    const afternoonMinutesDiff = endMinutes - actualAfternoonStartMinutes;
    afternoonHours = Math.min(AFTERNOON_MAX_HOURS, Math.max(0,
      Math.floor(afternoonMinutesDiff / TIME_PRECISION_MINUTES) * TIME_PRECISION_HOURS));

    const overtimeMinutesDiff = Math.max(0, endMinutes - overtimeStartMinutes);
    overtimeHours = Math.floor(overtimeMinutesDiff / TIME_PRECISION_MINUTES) * TIME_PRECISION_HOURS;
  }

  const workHours = morningHours + afternoonHours;
  const workHoursAll = workHours + overtimeHours;

  return {
    morningHours,
    afternoonHours,
    workHours,
    overtimeHours,
    workHoursAll,
    isWeekendOrHoliday: isWeekendOrHolidayDay,
    overtimeStartMinutes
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
  calculateWorkAndOvertimeHours,
  dateToExcelSerial
};
