const OpenAI = require('openai');

function loadEnv() {
  try {
    require('dotenv').config();
  } catch {
    // dotenv 缺失时保持无配置状态，调用方会降级
  }
}

function hasDeepSeekConfig() {
  loadEnv();
  return Boolean(process.env.DEEPSEEK_API_KEY && process.env.DEEPSEEK_MODEL);
}

function createOpenAIClient() {
  loadEnv();

  if (!hasDeepSeekConfig()) {
    return null;
  }

  return new OpenAI({
    apiKey: process.env.DEEPSEEK_API_KEY,
    baseURL: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com'
  });
}

function normalizeSummary(content) {
  return String(content || '').replace(/\s+/g, ' ').trim();
}

async function requestSummary({ systemPrompt, userPrompt }) {
  const client = createOpenAIClient();
  if (!client) {
    throw new Error('DeepSeek environment is not configured');
  }

  const response = await client.chat.completions.create({
    model: process.env.DEEPSEEK_MODEL,
    temperature: 0.2,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ]
  });

  return normalizeSummary(response.choices?.[0]?.message?.content || '');
}

function createLlmSummarizer() {
  return {
    summarizeDay: async ({ day }) => requestSummary({
      systemPrompt: '你是一个月报助手。请将输入整理为一句简洁中文总结，不要使用列表，不要编造不存在的信息。',
      userPrompt: [
        `日期：${day.date}`,
        `时间区间：${day.workStartTime}-${day.workEndTime}`,
        `总工时：${day.totalWorkHours}`,
        `文字记录：${(day.notes || []).map(note => `${note.time} ${note.content}`).join(' | ') || '无'}`,
        `截图记录：${(day.screenshots || []).map(item => `${item.time} ${item.filename}`).join(' | ') || '无'}`,
        `项目提交：${day.projects.map(project => `${project.name}: ${(project.commits || []).map(commit => commit.message).join('；')}`).join(' | ') || '无'}`
      ].join('\n')
    }),
    summarizeProject: async ({ day, project }) => requestSummary({
      systemPrompt: '你是一个月报助手。请将某项目当日工作归纳为一句简洁中文总结，不要使用列表，不要编造不存在的信息。',
      userPrompt: [
        `日期：${day.date}`,
        `项目：${project.name}`,
        `当日总述：${day.dailySummary || '无'}`,
        `提交列表：${(project.commits || []).map(commit => commit.message).join('；') || '无'}`
      ].join('\n')
    })
  };
}

module.exports = {
  createLlmSummarizer,
  hasDeepSeekConfig
};
