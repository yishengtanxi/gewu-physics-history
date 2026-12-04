import { readFile } from 'node:fs/promises';
import runtime from './rdfz-runtime/server.cjs';

const { startLessonApplication } = runtime;
const eras = JSON.parse(await readFile(new URL('./eras.json', import.meta.url), 'utf8'));

function json(status, data) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

async function readAnswer(request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error('invalid_json');
  const chunks = [];
  let length = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > 32768) {
        await reader.cancel();
        throw new Error('too_large');
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

async function review(request, runtimeServices) {
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
    return json(415, { error: '请提交 JSON。' });
  }
  let answer;
  try {
    answer = await readAnswer(request);
  } catch (error) {
    return json(error.message === 'too_large' ? 413 : 400, {
      error: error.message === 'too_large' ? '回答过长。' : '无法读取回答。',
    });
  }
  const { stage, kind, view, method } = answer || {};
  const validText = value => typeof value === 'string' && value.trim() && value.length <= 4000;
  if (!Number.isInteger(stage) || !eras[stage] || !validText(view) ||
      !['explanation', 'test'].includes(kind) || (kind === 'test' && !validText(method))) {
    return json(400, { error: '请检查关卡和回答。' });
  }
  const era = eras[stage];
  const instruction = kind === 'test'
    ? '说明检验如何用当时的材料和仪器操作，指出一个未预料到的困难。'
    : '引用解释里的核心词，提出一到两个当时能想到的追问或反例，不判定对错。';
  const messages = [
    { role: 'system', content: '你是' + era.role + '。' + era.context + instruction + '不使用未来知识，以同行口吻用中文回答，不超过90字。' },
    { role: 'user', content: '现象：' + era.phenomenon + '\n我的解释：' + view + (kind === 'test' ? '\n我的检验：' + method : '') },
  ];
  try {
    const result = await runtimeServices.chatCompletion({
      messages,
      maxTokens: 400,
      timeoutMs: 12000,
      signal: request.signal,
    });
    if (typeof result.content === 'string' && result.content.trim()) {
      return json(200, { feedback: result.content });
    }
  } catch {
    // The client retains era-specific local guidance on service failure.
  }
  return json(502, { error: '在线点评暂不可用。' });
}

startLessonApplication(async ({ request, context, pathSegments, runtimeServices }) => {
  const path = pathSegments.join('/');
  if (path === 'api/health' && request.method === 'GET') {
    return json(200, { status: 'ok' });
  }
  if (path === 'api/session' && request.method === 'GET') {
    return json(200, { student: context.student || null });
  }
  if (path === 'api/review' && request.method === 'POST') {
    if (!context.student) return json(401, { error: '请先确认身份，再次提交在线点评。' });
    if (!context.dataScope?.dataRoot) return json(403, { error: '当前身份缺少课件数据作用域。' });
    return review(request, runtimeServices);
  }
  return json(404, { error: '未找到。' });
});
