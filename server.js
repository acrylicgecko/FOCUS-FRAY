const http = require('http');
const fs = require('fs');
const path = require('path');

// Small .env loader: the project has no runtime npm dependencies.
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const i = trimmed.indexOf('=');
    if (i < 0) continue;
    const key = trimmed.slice(0, i).trim();
    let value = trimmed.slice(i + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    if (key && process.env[key] === undefined) process.env[key] = value;
  }
}

const PORT = Number(process.env.PORT || 3000);
const BASE_URL = (process.env.AI_BASE_URL || '').replace(/\/$/, '');
const API_KEY = process.env.AI_API_KEY || '';
const MODEL = process.env.AI_MODEL || '';
const hasAI = Boolean(BASE_URL && API_KEY && MODEL);
const PUBLIC_DIR = path.join(__dirname, 'public');

function send(res, status, data, type = 'application/json; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(type.startsWith('application/json') ? JSON.stringify(data) : data);
}
function cleanText(value, max = 90) {
  return String(value || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
}
function fallbackMission(goal, distraction) {
  const g = cleanText(goal || 'Finish one important task', 70) || 'Finish one important task';
  const d = cleanText(distraction || 'Messages and notifications', 60) || 'Messages and notifications';
  return {
    title: 'THE QUIET WINDOW',
    brief: `Protect one meaningful block of attention for: ${g}. The station will throw ${d.toLowerCase()} at you.`,
    tasks: [`Define: ${g}`.slice(0, 46), 'Deep-work sprint', 'Review and close the loop'],
    interruptions: [
      { message: `${d}: “Can you check this now?”`, priority: 'batch', why: 'It can be acknowledged later and handled in one batch.' },
      { message: 'A genuine deadline is approaching', priority: 'urgent', why: 'A time-sensitive commitment deserves action now.' },
      { message: 'A trending update just dropped', priority: 'noise', why: 'It has no clear connection to your chosen goal.' },
      { message: 'A small admin task needs a reply', priority: 'batch', why: 'Capture it, then handle similar admin together.' },
      { message: 'Another alert with no useful detail', priority: 'noise', why: 'An alert is not automatically important.' }
    ],
    source: 'offline'
  };
}
async function callModel(system, user) {
  if (!hasAI) throw new Error('AI is not configured. Add AI_BASE_URL, AI_API_KEY and AI_MODEL to .env.');
  const response = await fetch(`${BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.75,
      response_format: { type: 'json_object' },
      messages: [{ role: 'system', content: system }, { role: 'user', content: JSON.stringify(user) }]
    }),
    signal: AbortSignal.timeout(18000)
  });
  const raw = await response.text();
  if (!response.ok) throw new Error(`Model provider returned ${response.status}: ${raw.slice(0, 220)}`);
  let envelope;
  try { envelope = JSON.parse(raw); } catch { throw new Error('Model provider returned invalid JSON.'); }
  const content = envelope?.choices?.[0]?.message?.content;
  if (!content) throw new Error('No model content returned.');
  try { return JSON.parse(content); } catch {
    const match = content.match(/\{[\s\S]*\}/);
    if (!match) throw new Error('The model did not return a JSON object.');
    return JSON.parse(match[0]);
  }
}
function normaliseMission(data, goal, distraction) {
  const fallback = fallbackMission(goal, distraction);
  const tasks = Array.isArray(data?.tasks) ? data.tasks.slice(0, 3).map((item, i) => cleanText(typeof item === 'string' ? item : item?.label, 46) || fallback.tasks[i]) : fallback.tasks;
  while (tasks.length < 3) tasks.push(fallback.tasks[tasks.length]);
  const valid = new Set(['urgent', 'batch', 'noise']);
  const interruptions = Array.isArray(data?.interruptions) ? data.interruptions.slice(0, 5).map((item, i) => ({
    message: cleanText(item?.message, 88) || fallback.interruptions[i].message,
    priority: valid.has(item?.priority) ? item.priority : fallback.interruptions[i].priority,
    why: cleanText(item?.why, 140) || fallback.interruptions[i].why
  })) : fallback.interruptions;
  while (interruptions.length < 5) interruptions.push(fallback.interruptions[interruptions.length]);
  return { title: cleanText(data?.title, 30) || fallback.title, brief: cleanText(data?.brief, 190) || fallback.brief, tasks, interruptions, source: 'model' };
}
function localDebrief(m) {
  const switches = Number(m.switches || 0), captured = Number(m.captured || 0);
  const good = Number(m.goodSignals || 0), bad = Number(m.badSignals || 0), missed = Number(m.missedSignals || 0);
  const tasks = Number(m.tasksDone || 0);
  let insight = 'You kept returning to the objective. Protect that first action in your next real work block.';
  let nextMove = 'Write one tiny next step, silence non-essential alerts, and work on it for 10 minutes.';
  if (switches > captured) {
    insight = `You changed stations ${switches} times but captured context ${captured} times. Unfinished work can create mental “open loops”.`;
    nextMove = 'Before switching in real life, write a one-line restart note: what you did, what remains, and the very next action.';
  } else if (bad + missed > good) {
    insight = `You handled ${good} signals well and ${bad + missed} others pulled focus away. Not every notification needed an immediate response.`;
    nextMove = 'Use a three-way filter: act now if consequential and time-sensitive, queue if useful, mute if irrelevant.';
  } else if (tasks >= 2) {
    insight = `You stabilised ${tasks} task stations and made ${good} useful triage decisions. You protected a meaningful work block.`;
    nextMove = 'Repeat the same structure: choose one outcome, batch small requests, then take a deliberate break.';
  }
  return { headline: tasks >= 2 ? 'You held the line.' : 'A useful signal, not a score.', insight, nextMove };
}
async function readJson(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 24000) throw new Error('Request body too large.');
  }
  try { return body ? JSON.parse(body) : {}; } catch { throw new Error('Invalid JSON body.'); }
}
async function route(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (req.method === 'GET' && url.pathname === '/api/health') {
    return send(res, 200, { ok: true, aiConfigured: hasAI, model: hasAI ? MODEL : null });
  }
  if (req.method === 'POST' && url.pathname === '/api/mission') {
    let body;
    try { body = await readJson(req); } catch (e) { return send(res, 400, { error: e.message }); }
    const goal = cleanText(body.goal, 100) || 'Finish one important task';
    const distraction = cleanText(body.distraction, 100) || 'Messages and notifications';
    if (!hasAI) return send(res, 200, fallbackMission(goal, distraction));
    const system = `You design short, humane 2D attention-management game missions. Return ONLY a valid JSON object with keys: title (max 30 chars), brief (max 190 chars), tasks (array of exactly 3 short actionable labels, max 46 chars each), interruptions (array of exactly 5 objects with message, priority, why). priority MUST be urgent, batch, or noise. urgent means time-sensitive or consequential and should map to ACT NOW. batch means useful but not time-sensitive and should map to QUEUE. noise means low-value/unrelated and should map to MUTE. Generate a realistic mix: exactly 1 urgent, 2 batch, 2 noise. Make each interruption feel like a plausible notification for the user's stated context. The game is not a medical tool. Avoid shaming, diagnosis, or productivity clichés. Keep reasons short and concrete.`;
    try { return send(res, 200, normaliseMission(await callModel(system, { goal, distraction }), goal, distraction)); }
    catch (e) { console.error('[mission]', e.message); return send(res, 502, { error: 'AI mission generation failed', detail: e.message }); }
  }
  if (req.method === 'POST' && url.pathname === '/api/debrief') {
    let body;
    try { body = await readJson(req); } catch (e) { return send(res, 400, { error: e.message }); }
    const metrics = body.metrics || {};
    if (!hasAI) return send(res, 200, localDebrief(metrics));
    const system = `You are a thoughtful game debrief coach. Return ONLY JSON with keys headline (max 55 chars), insight (max 240 chars), nextMove (max 180 chars). Analyse only the supplied game telemetry. Be specific and non-judgmental. Connect an observed action to a small real-world strategy. Do not diagnose the user or claim that game performance measures a medical condition or actual productivity. If switches were high, suggest a capture-before-switch ritual. If signals were mishandled, suggest an urgency filter. If focus was low, suggest a brief planned recovery. Never invent metrics.`;
    try {
      const result = await callModel(system, { metrics });
      return send(res, 200, {
        headline: cleanText(result?.headline, 55) || 'Your run, decoded',
        insight: cleanText(result?.insight, 240) || 'Notice which interruptions pulled you away from your chosen task.',
        nextMove: cleanText(result?.nextMove, 180) || 'Before your next work block, write down the first action and park non-urgent requests.'
      });
    } catch (e) { console.error('[debrief]', e.message); return send(res, 502, { error: 'AI debrief failed', detail: e.message, fallback: localDebrief(metrics) }); }
  }
  if (req.method === 'GET' && (url.pathname === '/' || url.pathname.startsWith('/'))) {
    const requested = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    const filePath = path.resolve(PUBLIC_DIR, '.' + requested);
    if (!filePath.startsWith(PUBLIC_DIR + path.sep) && filePath !== path.join(PUBLIC_DIR, 'index.html')) return send(res, 403, 'Forbidden', 'text/plain; charset=utf-8');
    fs.readFile(filePath, (err, data) => {
      if (err) return send(res, 404, 'Not found', 'text/plain; charset=utf-8');
      const ext = path.extname(filePath).toLowerCase();
      const types = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.png':'image/png', '.jpg':'image/jpeg', '.svg':'image/svg+xml', '.ico':'image/x-icon' };
      return send(res, 200, data, types[ext] || 'application/octet-stream');
    });
    return;
  }
  return send(res, 404, { error: 'Not found' });
}

const server = http.createServer((req, res) => { route(req, res).catch(e => { console.error(e); if (!res.headersSent) send(res, 500, { error: 'Internal server error' }); }); });
server.listen(PORT, () => {
  console.log(`FOCUS//FRAY running at http://localhost:${PORT}`);
  console.log(`AI mode: ${hasAI ? MODEL : 'offline fallback (configure .env for live AI)'}`);
});
