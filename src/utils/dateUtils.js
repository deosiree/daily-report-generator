const dayjs = require('dayjs');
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
 * 判断是否是工作日
 */
function isWorkDay(config) {
  const dayOfWeek = new Date().getDay();
  return config.workDays.includes(dayOfWeek);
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
 * 计算上班时间和加班时间
 * @param {string} startTime - 上班时间，格式 "HH:mm"
 * @param {string} endTime - 下班时间，格式 "HH:mm"
 * @returns {Object} { morningHours, afternoonHours, workHours, overtimeHours, workHoursAll }
 */
function calculateWorkAndOvertimeHours(startTime, endTime) {
  // 解析时间字符串
  const [startHour, startMinute] = startTime.split(':').map(Number);
  const [endHour, endMinute] = endTime.split(':').map(Number);

  // 转换为分钟数
  const startMinutes = startHour * MINUTES_PER_HOUR + startMinute;
  const endMinutes = endHour * MINUTES_PER_HOUR + endMinute;

  // 计算上午时间
  const actualMorningEndMinutes = Math.min(MORNING_END_MINUTES, endMinutes);
  const morningMinutesDiff = actualMorningEndMinutes - startMinutes;
  const morningHoursCalc = Math.floor(morningMinutesDiff / TIME_PRECISION_MINUTES) * TIME_PRECISION_HOURS;
  const morningHours = Math.min(MORNING_MAX_HOURS, Math.max(0, morningHoursCalc));

  // 计算下午时间
  const actualAfternoonStartMinutes = Math.max(AFTERNOON_START_MINUTES, startMinutes);
  const afternoonMinutesDiff = endMinutes - actualAfternoonStartMinutes;
  const afternoonHoursCalc = Math.floor(afternoonMinutesDiff / TIME_PRECISION_MINUTES) * TIME_PRECISION_HOURS;
  const afternoonHours = Math.min(AFTERNOON_MAX_HOURS, Math.max(0, afternoonHoursCalc));

  // 计算加班时间
  let overtimeMinutesDiff = endMinutes - OVERTIME_START_MINUTES;
  if (overtimeMinutesDiff < 0) {
    overtimeMinutesDiff = 0;
  }
  const overtimeHours = Math.max(0, Math.floor(overtimeMinutesDiff / TIME_PRECISION_MINUTES) * TIME_PRECISION_HOURS);

  // 正常工作时间 = 上午时间 + 下午时间
  const workHours = morningHours + afternoonHours;

  // 总工作时间 = 正常工作时间 + 加班时间
  const workHoursAll = workHours + overtimeHours;

  return {
    morningHours,
    afternoonHours,
    workHours,
    overtimeHours,
    workHoursAll
  };
}

module.exports = {
  formatDateTime,
  formatDate,
  isWorkingHours,
  isWorkDay,
  calculateWorkDuration,
  calculateWorkAndOvertimeHours
};
