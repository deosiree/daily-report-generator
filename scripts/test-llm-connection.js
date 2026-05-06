require('dotenv').config();

const https = require('https');
const OpenAI = require('openai');

function redactApiKey(value) {
  if (!value) return '(missing)';
  if (value.length <= 10) return '***';
  return `${value.slice(0, 6)}...${value.slice(-4)}`;
}

function logEnvSummary() {
  console.log('=== LLM 环境检查 ===');
  console.log(`DEEPSEEK_API_KEY: ${redactApiKey(process.env.DEEPSEEK_API_KEY)}`);
  console.log(`DEEPSEEK_BASE_URL: ${process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com'}`);
  console.log(`DEEPSEEK_MODEL: ${process.env.DEEPSEEK_MODEL || '(missing)'}`);
  console.log(`HTTP_PROXY: ${process.env.HTTP_PROXY || '(empty)'}`);
  console.log(`HTTPS_PROXY: ${process.env.HTTPS_PROXY || '(empty)'}`);
  console.log(`NODE_TLS_REJECT_UNAUTHORIZED: ${process.env.NODE_TLS_REJECT_UNAUTHORIZED || '(unset)'}`);
  console.log('');
}

function requestHomePage(baseUrl) {
  return new Promise((resolve, reject) => {
    const req = https.request(baseUrl, { method: 'GET' }, (res) => {
      res.resume();
      resolve({ statusCode: res.statusCode });
    });
    req.on('error', reject);
    req.end();
  });
}

async function requestChatCompletion(baseUrl) {
  const client = new OpenAI({
    apiKey: process.env.DEEPSEEK_API_KEY,
    baseURL: baseUrl
  });

  return client.chat.completions.create({
    model: process.env.DEEPSEEK_MODEL,
    temperature: 0,
    max_tokens: 8,
    messages: [{ role: 'user', content: 'reply with ok only' }]
  });
}

async function main() {
  const baseUrl = process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com';

  logEnvSummary();

  if (!process.env.DEEPSEEK_API_KEY || !process.env.DEEPSEEK_MODEL) {
    console.error('缺少 DeepSeek 配置，至少需要 DEEPSEEK_API_KEY 和 DEEPSEEK_MODEL。');
    process.exit(1);
  }

  console.log('=== HTTPS 基础连通性 ===');
  try {
    const result = await requestHomePage(baseUrl);
    console.log(`首页请求成功，status=${result.statusCode}`);
  } catch (error) {
    console.log('首页请求失败');
    console.log(`name=${error?.name || ''}`);
    console.log(`message=${error?.message || ''}`);
  }
  console.log('');

  console.log('=== OpenAI SDK 对 DeepSeek 的调用测试 ===');
  try {
    const result = await requestChatCompletion(baseUrl);
    const content = result.choices?.[0]?.message?.content || '';
    console.log('LLM 调用成功');
    console.log(`content=${JSON.stringify(content)}`);
    process.exit(0);
  } catch (error) {
    console.log('LLM 调用失败');
    console.log(`name=${error?.name || ''}`);
    console.log(`message=${error?.message || ''}`);
    console.log(`cause=${error?.cause?.message || ''}`);
    console.log(`status=${error?.status || ''}`);
    process.exit(2);
  }
}

main();
