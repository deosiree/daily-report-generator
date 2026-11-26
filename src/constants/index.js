/**
 * 全局常量定义
 */

// ==================== 时间配置 ====================

// 默认工作时间
const DEFAULT_WORK_START_TIME = '09:00';
const DEFAULT_WORK_END_TIME = '17:30';

// 工作日和周末/节假日的上班时间
const WORK_START_WORKDAY = '08:30';      // 工作日上班时间
const WORK_START_WEEKEND = '11:00';      // 周末/节假日上班时间
const WORK_START_WORKDAY_MINUTES = 8 * 60 + 30;  // 510 分钟
const WORK_START_WEEKEND_MINUTES = 11 * 60;      // 660 分钟

// 固定时间点（分钟数，用于计算）- 可被 config 覆盖
const MORNING_END_MINUTES = 12 * 60 + 30;      // 12:30 - 上午结束
const AFTERNOON_START_MINUTES = 13 * 60 + 30;  // 13:30 - 下午开始
const AFTERNOON_MAX_MINUTES = 17 * 60 + 30;    // 17:30 - 下午最晚时间
const OVERTIME_START_MINUTES = 18 * 60 + 30;   // 18:30 - 工作日加班开始

// 时间计算常量
const MINUTES_PER_HOUR = 60;
const SECONDS_PER_MINUTE = 60;
const MILLIS_PER_SECOND = 1000;
const MILLIS_PER_MINUTE = MILLIS_PER_SECOND * SECONDS_PER_MINUTE;
const MILLIS_PER_HOUR = MILLIS_PER_MINUTE * MINUTES_PER_HOUR;
const HOURS_PER_DAY = 24;

// 时间精度配置
const TIME_PRECISION_MINUTES = 30;      // 时间计算精度（30分钟）
const TIME_PRECISION_HOURS = 0.5;       // 半小时的小数值

// 工作时段配置
const MORNING_MAX_HOURS = 4;            // 上午最多4小时
const AFTERNOON_MAX_HOURS = 4;          // 下午最多4小时

// ==================== 模糊时间配置 ====================

const FUZZY_TIME_DEFAULT = 5;           // 默认模糊时间（分钟）

// ==================== 工作日配置 ====================

const DEFAULT_WORK_DAYS = [1, 2, 3, 4, 5];  // 周一到周五
const WEEKDAY_MONDAY = 1;
const WEEKDAY_SUNDAY = 7;

// ==================== 文件扩展名 ====================

const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg'];
const TEXT_EXTENSIONS = ['.txt'];
const REPORT_EXTENSIONS = ['.md'];

// ==================== 目录 / 文件名称 ====================

const DIR_NOTES = 'notes';
const DIR_GIT = '.git';
const DIR_SCREENSHOTS = 'screenshots';
const DIR_REPORTS = 'reports';

// 报表相关子目录与文件名
const DIR_DAILY_REPORTS = '日报';
const DIR_OVERTIME_TEMPLATE = '初始申请表备份';  // 加班申请表模板所在子目录（位于 reports/ 下）
const INITIAL_MONTHLY_REPORT_FILE = '初始月报.md';
const WORK_REFERENCE_FILE = '工作内容参考.xlsx';
const FINAL_MONTHLY_REPORT_FILE = '月报.md';
const DAILY_SUM_MONTHLY_REPORT_FILE = 'DailySum月报.md';
const OVERTIME_FORM_FILE_SUFFIX = '月加班申请单.xlsx';

// 年/月后缀（用于目录命名）
const YEAR_SUFFIX = '年';
const MONTH_SUFFIX = '月';

// ==================== 文件编码 ====================

const FILE_ENCODING = 'utf-8';

// ==================== 加班申请表结构（可被 config.overtimeForm 覆盖） ====================

const OVERTIME_FORM_TABLE_DEFAULTS = {
  numberCol: 0,
  dateCol: 1,
  startColPredict: 4,
  endColPredict: 5,
  startColActual: 8,
  endColActual: 9,
  dataStartRow: 7,
  staticColumns: [2, 3, 7, 11, 12],
  dataColumns: [1, 4, 5, 8, 9]
};

// ==================== 其他 ====================

const FILE_PROTOCOL_PREFIX = 'file:///';  // 文件协议前缀

module.exports = {
  // 默认工作时间
  DEFAULT_WORK_START_TIME,
  DEFAULT_WORK_END_TIME,
  
  // 工作日和周末/节假日上班时间
  WORK_START_WORKDAY,
  WORK_START_WEEKEND,
  WORK_START_WORKDAY_MINUTES,
  WORK_START_WEEKEND_MINUTES,
  
  // 固定时间点
  MORNING_END_MINUTES,
  AFTERNOON_START_MINUTES,
  AFTERNOON_MAX_MINUTES,
  OVERTIME_START_MINUTES,
  
  // 时间计算常量
  MINUTES_PER_HOUR,
  SECONDS_PER_MINUTE,
  MILLIS_PER_SECOND,
  MILLIS_PER_MINUTE,
  MILLIS_PER_HOUR,
  HOURS_PER_DAY,
  
  // 时间精度配置
  TIME_PRECISION_MINUTES,
  TIME_PRECISION_HOURS,
  
  // 工作时段配置
  MORNING_MAX_HOURS,
  AFTERNOON_MAX_HOURS,
  
  // 模糊时间
  FUZZY_TIME_DEFAULT,
  
  // 工作日
  DEFAULT_WORK_DAYS,
  WEEKDAY_MONDAY,
  WEEKDAY_SUNDAY,
  
  // 文件扩展名
  IMAGE_EXTENSIONS,
  TEXT_EXTENSIONS,
  REPORT_EXTENSIONS,
  
  // 目录名称
  DIR_NOTES,
  DIR_GIT,
  DIR_SCREENSHOTS,
  DIR_REPORTS,
  DIR_DAILY_REPORTS,
  DIR_OVERTIME_TEMPLATE,

  // 报表文件名 / 目录后缀
  INITIAL_MONTHLY_REPORT_FILE,
  WORK_REFERENCE_FILE,
  FINAL_MONTHLY_REPORT_FILE,
  DAILY_SUM_MONTHLY_REPORT_FILE,
  OVERTIME_FORM_FILE_SUFFIX,
  YEAR_SUFFIX,
  MONTH_SUFFIX,
  
  // 文件编码
  FILE_ENCODING,
  
  // 加班申请表结构默认值
  OVERTIME_FORM_TABLE_DEFAULTS,
  
  // 其他
  FILE_PROTOCOL_PREFIX
};
