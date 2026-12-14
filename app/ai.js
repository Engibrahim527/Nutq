// Nutq Studio — optional AI with the user's own API key (stored only on this phone).
// Works with OpenAI, Google Gemini, Anthropic Claude, DeepSeek, Groq, OpenRouter, xAI or any OpenAI-compatible server.
// Everything in the app keeps working without it; AI only adds extras.
const KEY = 'nutq.ai';
export const PROVIDERS = {
  auto: 'تلقائي حسب شكل المفتاح',
  openai: 'OpenAI (ChatGPT)',
  gemini: 'Google Gemini',
  anthropic: 'Anthropic Claude',
  deepseek: 'DeepSeek',
  groq: 'Groq',
  openrouter: 'OpenRouter',
  xai: 'xAI Grok',
  custom: 'خادم آخر متوافق مع OpenAI',
};
const BASE = { openai: 'https://api.openai.com/v1', deepseek: 'https://api.deepseek.com/v1', groq: 'https://api.groq.com/openai/v1', openrouter: 'https://openrouter.ai/api/v1', xai: 'https://api.x.ai/v1' };
// preferred models, best first; the first one the key can use is kept
const PREFER = {
  openai: [/^gpt-5(\.\d+)?-mini$/, /^gpt-4\.1-mini$/, /^gpt-4o-mini$/, /^gpt-5(\.\d+)?$/, /^gpt-4o$/, /^gpt/],
  gemini: [/^gemini-[\d.]+-flash$/, /^gemini-flash-latest$/, /^gemini-[\d.]+-flash(?!.*(lite|image|tts|live|audio))/, /^gemini.*flash/, /^gemini/],
  anthropic: [/haiku/, /sonnet/, /claude/],
  groq: [/gpt-oss-120b/, /llama-3\.3-70b/, /llama.*70b/, /qwen/, /llama/],
  xai: [/grok.*mini/, /grok/],
  deepseek: [/^deepseek-chat$/, /deepseek/],
};
const FALLBACK = { openai: 'gpt-4o-mini', gemini: 'gemini-flash-latest', anthropic: 'claude-haiku-4-5', deepseek: 'deepseek-chat', groq: 'llama-3.3-70b-versatile', openrouter: 'openrouter/auto', xai: 'grok-3-mini', custom: '' };

export function cfg() { try { return Object.assign({ key: '', provider: 'auto', model: '', base: '', live: true }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return { key: '', provider: 'auto', model: '', base: '', live: true }; } }
export function save(c) { localStorage.setItem(KEY, JSON.stringify(c)); }
export const on = () => !!cfg().key;
export function providerOf(c = cfg()) {
  if (c.provider && c.provider !== 'auto') return c.provider;
  const k = c.key.trim();
  if (k.startsWith('sk-ant-')) return 'anthropic';
  if (k.startsWith('AIza')) return 'gemini';
  if (k.startsWith('gsk_')) return 'groq';
  if (k.startsWith('sk-or-')) return 'openrouter';
  if (k.startsWith('xai-')) return 'xai';
  return 'openai';
}
const baseOf = (p, c) => (p === 'custom' ? (c.base || '').replace(/\/+$/, '') : BASE[p]);

async function req(url, opt, ms = 30000) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(url, { ...opt, signal: ac.signal });
    const txt = await r.text(); let j = null; try { j = JSON.parse(txt); } catch (e) { }
    if (!r.ok) { const m = j?.error?.message || j?.message || txt.slice(0, 200); throw { code: r.status === 401 || r.status === 403 ? 'auth' : r.status === 429 ? 'rate_limited' : r.status === 404 ? 'model' : 'http', status: r.status, message: m }; }
    return j;
  } catch (e) { if (e?.name === 'AbortError') throw { code: 'timeout' }; if (e?.code) throw e; throw { code: 'network', message: String(e?.message || e) }; }
  finally { clearTimeout(t); }
}
function hdrs(p, c) {
  if (p === 'anthropic') return { 'content-type': 'application/json', 'x-api-key': c.key.trim(), 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' };
  if (p === 'gemini') return { 'content-type': 'application/json', 'x-goog-api-key': c.key.trim() };
  return { 'content-type': 'application/json', authorization: 'Bearer ' + c.key.trim() };
}
// the models this key can use
async function listModels(p, c) {
  if (p === 'gemini') { const j = await req('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: hdrs(p, c) }); return (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name.replace(/^models\//, '')); }
  if (p === 'anthropic') { const j = await req('https://api.anthropic.com/v1/models?limit=100', { headers: hdrs(p, c) }); return (j.data || []).map(m => m.id); }
  const j = await req(baseOf(p, c) + '/models', { headers: hdrs(p, c) }); return (j.data || []).map(m => m.id);
}
async function modelFor(p, c, force = false) {
  if (c.model && !force) return c.model;
  if (p === 'openrouter') return FALLBACK.openrouter;
  let ids = [];
  try { ids = await listModels(p, c); } catch (e) { if (e.code === 'auth') throw e; }
  let m = '';
  for (const re of PREFER[p] || []) { const hit = ids.filter(id => re.test(id)).sort().reverse()[0]; if (hit) { m = hit; break; } }
  m = m || ids[0] || FALLBACK[p];
  if (!m) throw { code: 'model', message: 'اكتب اسم الموديل' };
  const c2 = cfg(); c2.model = m; save(c2); return m;
}
async function call(p, c, model, system, user, maxTokens) {
  if (p === 'anthropic') {
    const j = await req('https://api.anthropic.com/v1/messages', { method: 'POST', headers: hdrs(p, c), body: JSON.stringify({ model, max_tokens: maxTokens, system, messages: [{ role: 'user', content: user }] }) });
    return (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
  }
  if (p === 'gemini') {
    const j = await req(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, { method: 'POST', headers: hdrs(p, c), body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: user }] }] }) });
    return (j.candidates?.[0]?.content?.parts || []).map(x => x.text || '').join('');
  }
  const j = await req(baseOf(p, c) + '/chat/completions', { method: 'POST', headers: hdrs(p, c), body: JSON.stringify({ model, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] }) });
  return j.choices?.[0]?.message?.content || '';
}
const SYS = 'You help an Arabic–English vocabulary page for Arabic speakers (mainly Iraqi). Be accurate, short and friendly. Never mention any book, author or source.';
// ask(prompt) → text. Throws {code} on failure.
export async function ask(user, { system = SYS, maxTokens = 1500 } = {}) {
  const c = cfg(); if (!c.key) throw { code: 'no_key' };
  const p = providerOf(c);
  let model = await modelFor(p, c);
  try { return (await call(p, c, model, system, user, maxTokens)).trim(); }
  catch (e) {
    if (e.code !== 'model') throw e;
    model = await modelFor(p, { ...c, model: '' }, true);
    return (await call(p, c, model, system, user, maxTokens)).trim();
  }
}
export function parseJSON(text) {
  const t = String(text || '').replace(/```(json)?/g, '');
  const a = t.indexOf('['), o = t.indexOf('{');
  const s = a >= 0 && (o < 0 || a < o) ? t.slice(a, t.lastIndexOf(']') + 1) : t.slice(o, t.lastIndexOf('}') + 1);
  try { return JSON.parse(s); } catch (e) { throw { code: 'invalid_json' }; }
}
// the same shape as the artifact sampler the studio already uses: sample(prompt, {onText}) and sample.json(prompt)
export function sampler() {
  const f = async (prompt, o = {}) => { const t = await ask(prompt); o.onText?.({ text: t }); return t; };
  f.json = async prompt => parseJSON(await ask(prompt));
  return f;
}
export async function test() {
  const t = await ask('Reply with exactly: OK', { maxTokens: 50 });
  return { model: cfg().model, provider: providerOf(), text: t };
}
export function errText(e) {
  const c = e?.code;
  if (c === 'no_key') return 'لم تضف مفتاح ذكاء اصطناعي بعد.';
  if (c === 'auth') return 'المفتاح غير صحيح أو لا يملك صلاحية.';
  if (c === 'rate_limited') return 'تجاوزت حد الطلبات أو الرصيد انتهى، حاول لاحقًا.';
  if (c === 'model') return 'اسم الموديل غير متاح لهذا المفتاح.';
  if (c === 'timeout') return 'الخادم تأخر بالرد.';
  if (c === 'network') return 'تعذّر الاتصال (تحقق من الإنترنت).';
  if (c === 'invalid_json') return 'جاء الرد بصيغة غير مفهومة، حاول مرة أخرى.';
  return 'خطأ من خدمة الذكاء: ' + (e?.message || c || '').toString().slice(0, 120);
}
// a small settings panel; the same one is used in the studio and in the LIVE page
export function mountSettings(el, onChange) {
  const c = cfg();
  el.innerHTML = `
    <div class="ai-g"><select id="aiProv">${Object.entries(PROVIDERS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
    <input id="aiKey" type="password" dir="ltr" placeholder="الصق مفتاح API هنا" autocomplete="off"></div>
    <div class="ai-g"><input id="aiModel" dir="ltr" placeholder="الموديل (اتركه فارغًا ليُختار تلقائيًا)"><input id="aiBase" dir="ltr" placeholder="رابط الخادم https://…/v1" hidden></div>
    <div class="ai-g"><button type="button" class="btn sm main" id="aiTest">احفظ وجرّب</button><button type="button" class="btn sm" id="aiDel">احذف المفتاح</button><span id="aiStat" class="ai-stat"></span></div>`;
  const q = s => el.querySelector(s);
  q('#aiProv').value = c.provider; q('#aiKey').value = c.key; q('#aiModel').value = c.model; q('#aiBase').value = c.base;
  const showBase = () => q('#aiBase').hidden = q('#aiProv').value !== 'custom'; showBase();
  const stat = (t, ok) => { q('#aiStat').textContent = t; q('#aiStat').style.color = ok == null ? '' : ok ? '#2E9E4F' : '#D64545'; };
  stat(c.key ? `مفعّل · ${PROVIDERS[providerOf(c)]}${c.model ? ' · ' + c.model : ''}` : 'غير مفعّل (التطبيق يعمل بدونه)');
  const store = () => { const old = cfg(), n = { ...old, provider: q('#aiProv').value, key: q('#aiKey').value.trim(), model: q('#aiModel').value.trim(), base: q('#aiBase').value.trim() }; if (n.key !== old.key || n.provider !== old.provider) { if (q('#aiModel').value.trim() === old.model) n.model = ''; } save(n); return n; };
  q('#aiProv').onchange = showBase;
  q('#aiTest').onclick = async () => {
    const n = store(); if (!n.key) return stat('الصق المفتاح أولًا', false);
    stat('جارٍ التجربة…'); q('#aiTest').disabled = true;
    try { const r = await test(); q('#aiModel').value = r.model || ''; stat(`يعمل ✓ · ${PROVIDERS[r.provider]} · ${r.model}`, true); onChange?.(true); }
    catch (e) { stat(errText(e), false); onChange?.(false); }
    q('#aiTest').disabled = false;
  };
  q('#aiDel').onclick = () => { save({ ...cfg(), key: '', model: '' }); q('#aiKey').value = ''; q('#aiModel').value = ''; stat('حُذف المفتاح', null); onChange?.(false); };
}
