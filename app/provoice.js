// Optional professional Arabic voice (ElevenLabs) with the user's own key.
// The app works without it; when it's on, every Arabic line (meanings, «ما معنى كلمة») is spoken by the chosen voice.
// Audio is cached on the phone, so a line is paid for only once.
export let fallback = false;
const K = 'nutq.provoice', API = 'https://api.elevenlabs.io/v1';
export const VOICES = {
  m: [
    ['KvjjUiySdVuOZkGn7UQF', 'أحمد — عراقي شبابي'],
    ['Pz6M9z9P28huRvLgGsPk', 'ريان — فصحى طبيعية'],
    ['p465ehWtOOchVbu0heUh', 'فصيح — فصحى واضحة'],
    ['WsemAwPo7mzbYPCWFp7C', 'تركي — خليجي دافئ'],
  ],
  f: [
    ['AHbaqQt1RVWdzjGu18Q4', 'لين — فصحى ناعمة'],
    ['2YA2Voh17n8BjKM2Lnw6', 'مسك — خليجي/فصحى'],
    ['2aVe3IK7dgUBaUTdfarw', 'هلا — خليجي واضح'],
    ['pIr3Tc5C4bCQV6n5Om2Q', 'ريم — حيوية للريلز'],
  ],
};
// ElevenLabs' public sample of each voice (free to play)
const PREVIEW = {
  KvjjUiySdVuOZkGn7UQF: 'https://api.us.elevenlabs.io/v1/voices/KvjjUiySdVuOZkGn7UQF/previews/audio?payload=eyJ2b2ljZV9zb3VyY2UiOiJjdXN0b20iLCJ3b3Jrc3BhY2VfaWQiOiI2ZGU0YWE2NzYwMTg0OTQ1OTk4NzA2NjE2MzQzZmYzOCIsImZpbGVuYW1lIjoiMTMyOGI1ZTQtNDNmNC00OTBmLWEwYTktOWFmYTVmZTk5ZjI3Lm1wMyIsInRpbWVzdGFtcCI6MTc5NzI2NzYwMDAwMDAwMH0%3D',
  Pz6M9z9P28huRvLgGsPk: 'https://storage.googleapis.com/eleven-public-prod/database/workspace/0428345330be41dcad83c7a5d5616c88/voices/Pz6M9z9P28huRvLgGsPk/19l5FfUIBLa7840pUDAj.mp3',
  p465ehWtOOchVbu0heUh: 'https://storage.googleapis.com/eleven-public-prod/database/workspace/7ea39ec89e3b43a1b0fb1afc707d6f83/voices/p465ehWtOOchVbu0heUh/mOyuI33vsyQxWtvgxjsa.mp3',
  WsemAwPo7mzbYPCWFp7C: 'https://storage.googleapis.com/eleven-public-prod/database/workspace/1da06ea679a54975ad96a2221fe6530d/voices/WsemAwPo7mzbYPCWFp7C/480ccbe5-3bb5-4e38-b209-c10e2e6710ff.mp3',
  AHbaqQt1RVWdzjGu18Q4: 'https://storage.googleapis.com/eleven-public-prod/database/workspace/d9cb93110aa44cc78c6b8cc8ad9436f6/voices/AHbaqQt1RVWdzjGu18Q4/JM11iiKaZfaCl3FJlTNo.mp3',
  '2YA2Voh17n8BjKM2Lnw6': 'https://storage.googleapis.com/eleven-public-prod/database/workspace/149d860001e440ada764489514b2a513/voices/2YA2Voh17n8BjKM2Lnw6/10fd2c99-5294-430d-8f39-b8373329bf6a.mp3',
  '2aVe3IK7dgUBaUTdfarw': 'https://storage.googleapis.com/eleven-public-prod/database/workspace/4282e78d129b48aa86c8a01d91d994e0/voices/2aVe3IK7dgUBaUTdfarw/e36b827c-d746-4157-9fdb-6897a56d94c8.mp3',
  pIr3Tc5C4bCQV6n5Om2Q: 'https://storage.googleapis.com/eleven-public-prod/database/workspace/1da06ea679a54975ad96a2221fe6530d/voices/pIr3Tc5C4bCQV6n5Om2Q/195c6d3b-71af-4a43-83e6-bb372c3f9a1a.mp3',
};
const MODELS = { eleven_multilingual_v2: 'متعدد اللغات v2 (ثابت)', eleven_v3: 'v3 (أكثر تعبيرًا)', eleven_flash_v2_5: 'Flash (أرخص وأسرع)' };
export const cfg = () => { try { return { on: false, key: '', m: VOICES.m[0][0], f: VOICES.f[0][0], model: 'eleven_multilingual_v2', ...JSON.parse(localStorage.getItem(K) || '{}') }; } catch (e) { return { on: false, key: '', m: VOICES.m[0][0], f: VOICES.f[0][0], model: 'eleven_multilingual_v2' }; } };
const save = c => localStorage.setItem(K, JSON.stringify(c));
export const on = () => { const c = cfg(); return !!(c.on && c.key); };
// changes whenever the voice setup changes (for the app's clip cache keys)
export const sig = () => { const c = cfg(); return on() ? `el:${c.model}:${c.m}:${c.f}` : 'builtin'; };

// ---------- cache (IndexedDB) ----------
let dbp = null;
const db = () => dbp || (dbp = new Promise((res, rej) => { const r = indexedDB.open('nutq-voice', 1); r.onupgradeneeded = () => r.result.createObjectStore('a'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
async function cget(k) { try { const d = await db(); return await new Promise(res => { const q = d.transaction('a').objectStore('a').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }); } catch (e) { return null; } }
async function cput(k, v) { try { const d = await db(); d.transaction('a', 'readwrite').objectStore('a').put(v, k); } catch (e) { } }

class ElErr extends Error { constructor(code, msg) { super(msg || code); this.code = code; } }
async function call(path, opt = {}, key = cfg().key) {
  let r;
  try { r = await fetch(API + path, { ...opt, headers: { 'xi-api-key': key, ...(opt.body ? { 'Content-Type': 'application/json' } : {}), ...(opt.headers || {}) } }); }
  catch (e) { throw new ElErr('net'); }
  if (r.ok) return r;
  let j = null; try { j = await r.json(); } catch (e) { }
  const st = String(j?.detail?.status || j?.detail?.code || ''), msg = String(j?.detail?.message || (typeof j?.detail === 'string' ? j.detail : '')), all = st + ' ' + msg;
  const E = c => { const x = new ElErr(c, msg); x.status = r.status; x.raw = st || msg.slice(0, 60); return x; };
  if (/missing_permission|permission/i.test(all)) throw E('perm');
  if (/unusual_activity|abuse|free tier usage disabled/i.test(all)) throw E('blocked');
  if (/paid_plan|subscription|library voice|upgrade/i.test(all)) throw E('plan');
  if (/quota|credit|insufficient|exceed/i.test(all) || r.status === 402) throw E('quota');
  if (/voice_not_found|voice.*not.*found/i.test(all) || r.status === 404) throw E('voice');
  if (r.status === 401) throw E('key');
  if (r.status === 429) throw E('busy');
  throw E('http');
}
export function errText(e) {
  const t = { net: 'تعذّر الاتصال بـ ElevenLabs (تأكد من الإنترنت)',
    key: 'ElevenLabs رفض المفتاح: انسخه كاملًا بزر Copy (يبدأ بـ sk_) بلا مسافات',
    perm: 'المفتاح بلا صلاحيات: في ElevenLabs عدّل المفتاح وفعّل Text to Speech و Voices (Read و Write)',
    blocked: 'ElevenLabs أوقف الاستخدام المجاني لهذا الحساب (يحدث مع VPN أو حسابات مجانية كثيرة) — أطفئ الـVPN أو اشترك بالخطة المدفوعة',
    plan: 'أصوات المكتبة العربية تحتاج خطة مدفوعة — سأستخدم صوتًا احتياطيًا',
    quota: 'انتهى رصيد ElevenLabs — سيُستخدم الصوت المدمج',
    voice: 'هذا الصوت غير متاح لحسابك', busy: 'ElevenLabs مشغول، جرّب بعد قليل' }[e?.code] || 'خطأ من ElevenLabs';
  return e?.status ? `${t} (${e.status}${e.raw ? ' · ' + e.raw : ''})` : t;
}
// library voices must be added to the account once before the API can speak with them
const added = new Set();
async function ensureVoice(id) {
  if (added.has(id)) return;
  const mine = await (await call('/voices')).json().catch(() => ({ voices: [] }));
  if (mine.voices?.some(v => v.voice_id === id)) { added.add(id); return; }
  const name = [...VOICES.m, ...VOICES.f].find(v => v[0] === id)?.[1].split(' — ')[0] || '';
  for (const q of [id, name]) {
    const sh = await (await call(`/shared-voices?page_size=50&language=ar&search=${encodeURIComponent(q)}`)).json().catch(() => ({ voices: [] }));
    const v = sh.voices?.find(x => x.voice_id === id);
    if (v?.public_owner_id) { await call(`/voices/add/${v.public_owner_id}/${id}`, { method: 'POST', body: JSON.stringify({ new_name: 'Nutq ' + (v.name || id).slice(0, 30) }) }); added.add(id); return; }
  }
  throw new ElErr('voice');
}
// returns mp3 bytes (ArrayBuffer)
export async function speak(text, g = 'f') {
  const c = cfg(), voice = g === 'm' ? c.m : c.f, t = String(text || '').trim(); if (!t) return null;
  const ck = `${c.model}|${voice}|${t}`; const hit = await cget(ck); if (hit) return hit.slice(0);
  const body = { text: /[.!؟?،]$/.test(t) ? t : t + '.', model_id: c.model, voice_settings: { stability: c.model === 'eleven_v3' ? .5 : .55, similarity_boost: .8, style: .15, use_speaker_boost: true } };
  if (c.model !== 'eleven_multilingual_v2') body.language_code = 'ar';
  const go = async () => (await call(`/text-to-speech/${voice}?output_format=mp3_44100_128`, { method: 'POST', body: JSON.stringify(body) })).arrayBuffer();
  let buf;
  try { buf = await go(); }
  catch (e) {
    if (e.code !== 'voice' && e.code !== 'plan') throw e;
    try { if (e.code === 'voice') { await ensureVoice(voice); buf = await go(); } else throw e; }
    catch (e2) { // library voice not usable on this account: ElevenLabs' own default voices (they speak Arabic with this model)
      if (!['voice', 'plan', 'perm'].includes(e2.code)) throw e2;
      const fb = g === 'm' ? 'pNInz6obpgDQGcFmaJgB' : 'EXAVITQu4vr4xnSDxMaL';
      buf = await (await call(`/text-to-speech/${fb}?output_format=mp3_44100_128`, { method: 'POST', body: JSON.stringify({ ...body, model_id: body.model_id === 'eleven_flash_v2_5' ? body.model_id : 'eleven_multilingual_v2' }) })).arrayBuffer();
      fallback = true;
    }
  }
  await cput(ck, buf.slice(0)); return buf;
}
// cut the silence ElevenLabs leaves before and after a line (the video timing uses the clip length)
export function trim(buf, ac) {
  const d = buf.getChannelData(0), sr = buf.sampleRate, thr = .012; let a = 0, b = d.length - 1;
  while (a < b && Math.abs(d[a]) < thr) a++; while (b > a && Math.abs(d[b]) < thr) b--;
  a = Math.max(0, a - Math.floor(sr * .03)); b = Math.min(d.length - 1, b + Math.floor(sr * .08));
  if (b - a < sr * .1) return buf;
  const out = new AudioBuffer({ length: b - a + 1, sampleRate: sr, numberOfChannels: buf.numberOfChannels });
  for (let ch = 0; ch < buf.numberOfChannels; ch++) out.copyToChannel(buf.getChannelData(ch).subarray(a, b + 1), ch);
  return out;
}

export function mount(el, onChange) {
  const c = cfg(), opts = (g, sel) => VOICES[g].map(([id, n]) => `<option value="${id}"${id === sel ? ' selected' : ''}>${n}</option>`).join('');
  el.innerHTML = `
    <div class="ai-g"><input id="elKey" type="password" dir="ltr" placeholder="الصق مفتاح ElevenLabs هنا" autocomplete="off"></div>
    <div class="ai-g"><label style="flex:1;min-width:150px">صوت الرجل<select id="elM">${opts('m', c.m)}</select></label><label style="flex:1;min-width:150px">صوت المرأة<select id="elF">${opts('f', c.f)}</select></label></div>
    <div class="ai-g"><button type="button" class="btn sm" id="elPm">🔊 اسمع صوت الرجل</button><button type="button" class="btn sm" id="elPf">🔊 اسمع صوت المرأة</button></div>
    <div class="ai-g"><label style="flex:1">الجودة<select id="elModel">${Object.entries(MODELS).map(([k, v]) => `<option value="${k}"${k === c.model ? ' selected' : ''}>${v}</option>`).join('')}</select></label></div>
    <div class="ai-g"><label style="display:flex;gap:8px;align-items:center;min-height:44px"><input type="checkbox" id="elOn"${c.on ? ' checked' : ''} style="width:22px;height:22px"> استخدم هذا الصوت لكل الكلام العربي</label></div>
    <div class="ai-g"><button type="button" class="btn sm main" id="elTest">احفظ واسمع تجربة</button><button type="button" class="btn sm" id="elDel">احذف المفتاح</button><span id="elStat" class="ai-stat"></span></div>`;
  const q = s => el.querySelector(s);
  q('#elKey').value = c.key;
  let au = null; const pre = id => { au?.pause(); au = new Audio(PREVIEW[id]); au.play().catch(() => stat('تعذّر تشغيل العيّنة', false)); };
  q('#elPm').onclick = () => pre(q('#elM').value); q('#elPf').onclick = () => pre(q('#elF').value);
  const stat = (t, ok) => { q('#elStat').textContent = t; q('#elStat').style.color = ok == null ? '' : ok ? '#2E9E4F' : '#D64545'; };
  stat(on() ? 'مفعّل ✓' : 'غير مفعّل (يُستخدم الصوت المدمج)');
  const store = () => { const n = { ...cfg(), key: q('#elKey').value.replace(/[\s"'`]/g, ''), m: q('#elM').value, f: q('#elF').value, model: q('#elModel').value, on: q('#elOn').checked }; save(n); onChange?.(); return n; };
  ['#elM', '#elF', '#elModel', '#elOn'].forEach(s => q(s).onchange = () => { store(); stat(on() ? 'مفعّل ✓' : 'غير مفعّل (يُستخدم الصوت المدمج)', on() || null); });
  q('#elTest').onclick = async () => {
    const n = store(); if (!n.key) return stat('الصق المفتاح أولًا', false);
    if (!n.on) { q('#elOn').checked = true; store(); }
    stat('جارٍ التجربة…'); q('#elTest').disabled = true;
    try {
      const buf = await speak('ما معنى كلمة… ذكيٌّ وعمليّ', 'm');
      const url = URL.createObjectURL(new Blob([buf], { type: 'audio/mpeg' })); const au = new Audio(url); au.play().catch(() => { });
      stat(fallback ? 'يعمل ✓ لكن بصوت احتياطي (الأصوات العربية تحتاج خطة مدفوعة)' : 'يعمل ✓ اسمع التجربة', true);
    } catch (e) { stat(errText(e), false); }
    q('#elTest').disabled = false;
  };
  q('#elDel').onclick = () => { save({ ...cfg(), key: '', on: false }); q('#elKey').value = ''; q('#elOn').checked = false; stat('حُذف المفتاح', null); onChange?.(); };
}
