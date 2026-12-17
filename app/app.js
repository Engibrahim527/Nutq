import * as AI from './ai.js';
import { W, H, FPS, THEMES, BOARDS, MUSIC, POS_AR, loadFonts, makePlan, drawFrame, renderMix, voiceEnvelope, encodeVideo, recordVideo, exportSupport, quizOptions } from './render.js';
import * as tts from './tts.js';
import { STYLE10, NEED_S, tfClaim } from './styles10.js';
import { STYLE2, NEED2, DUO_MAX, meaning1 } from './styles2.js';
import { CAST, CAST_IDS, loadCast } from './chars.js';
import { openBgDecoder } from './bgdec.js';
import * as PV from './provoice.js';
import { STYLE3, NEED3, SET_N, pickSet } from './styles3.js';
import { mountViral } from './viral.js';
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const store = {
  get(k, d) { try { const v = localStorage.getItem('nutq.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('nutq.' + k, JSON.stringify(v)); } catch (e) { } },
};
const LEVELS = [['all', 'كل المستويات'], ['B2', 'B2 فوق المتوسط'], ['C1', 'C1 متقدم'], ['C2', 'C2 متمكّن']];
const TOPICS = { all: 'كل المواضيع', daily: 'الحياة اليومية', emotions: 'المشاعر', personality: 'الشخصية والصفات', work: 'العمل', money: 'المال', travel: 'السفر', food: 'الطعام', health: 'الصحة', nature: 'الطبيعة والطقس', tech: 'التكنولوجيا', study: 'الدراسة', relations: 'العلاقات' };
const STYLES = {
  dict: { name: 'القاموس — خمّن المعنى', badge: 'الأقوى: 17 ألف – 123 ألف مشاهدة', desc: 'صفحة قاموس قديمة، الكلمة مظللة بالأصفر وعلامة استفهام حمراء ثلاثية الأبعاد. بلا معنى مكتوب: الصوت ينطق الكلمة فقط، والمتابعون يخمّنون.' },
  teacher: { name: 'المعلّم', badge: 'قوي: 14 ألف – 24 ألف', desc: 'معلّم بقميص أزرق أمام السبورة، المعنى العربي كبير بالأصفر والبرتقالي وتحته الكلمة الإنجليزية مع علامة استفهام.' },
  ...STYLE3,
  ...STYLE2,
  ...STYLE10,
  quiz: { name: 'اختبر نفسك', badge: 'تجريبي', desc: 'سؤال بثلاثة خيارات وعدّ تنازلي ثم الحل.' },
};
const GROUPS = [['ترند — مصمّمة لخوارزميات تيك توك وريلز', Object.keys(STYLE3)], ['جديد — حوار كرتوني وسريع', ['c_duo', 'f_fast']], ['الأقوى على صفحتك', ['dict', 'teacher']], ['سينمائي — أساليب برنامجك كفيديو جاهز', Object.keys(STYLE10).filter(k => STYLE10[k].kind === 'cine')], ['تفاعلي — يرفع التعليقات والمشاركات', [...Object.keys(STYLE10).filter(k => STYLE10[k].kind === 'int'), 'quiz']]];
const kindOf = st => STYLE10[st]?.kind || STYLE2[st]?.kind || STYLE3[st]?.kind || st;
const needOf = st => NEED_S[st] ?? NEED2[st] ?? NEED3[st];
// Android app bridge (the Kotlin shell): native text-to-speech and saving to the gallery
const NATIVE = window.NutqAndroid || null;
const S = Object.assign({ level: 'C1', topic: 'all', style: 'dict', theme: 'paper', board: 'chalk', teacher: 'm', shot2: true, guess: false, voice: 'af_heart', music: 'lofi', vol: .5, dialect: 'iq', example: true, page: 'نُطق | Nutq', duoA: 'sherlock', duoB: 'alice' }, store.get('settings', {}));
if (!S.cast2) { S.duoA = 'sherlock'; S.duoB = 'alice'; S.cast2 = 1; }
if (S.teacher === 'auto') S.teacher = 'm';
if (!LEVELS.some(([v]) => v === S.level)) S.level = 'C1';
if (!STYLES[S.style]) S.style = 'dict';
if (!TOPICS[S.topic]) S.topic = 'all';
const save = () => store.set('settings', S);
let used = new Set(store.get('used', []));
let bank = [], sugg = [], sel = store.get('sel', []), cur = 0, bankBin = [];
const clipCache = new Map();
let viral = null, sample = null, downloads = null, exclude = new Set(), bgImg = null, bgVid = null, bgFile = null;

// ---------- helpers ----------
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 3200); }
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const keyOf = e => e.w.toLowerCase().trim();
function status(el, msg) { el.hidden = !msg; el.textContent = msg || ''; }
const saveSel = () => store.set('sel', sel.map(({ userW, userS, ...e }) => e));

// ---------- tabs ----------
function route() {
  let tab = (location.hash || '#viral').slice(1); if (!['viral', 'words', 'style', 'studio'].includes(tab)) tab = 'viral';
  document.body.dataset.tab = tab;
  ['viral', 'words', 'style', 'studio'].forEach(t => $('#tab-' + t).hidden = t !== tab);
  if (tab !== 'viral') viral?.stop(); else viral?.refresh();
  $$('nav a').forEach(a => { if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (tab === 'studio') renderEditor();
  drawStatic();
}
addEventListener('hashchange', route);

// ---------- words tab ----------
function renderLevels() {
  $('#levels').innerHTML = LEVELS.map(([v, n]) => `<button class="chip" data-lv="${v}" aria-pressed="${S.level === v}">${n}</button>`).join('');
}
$('#levels').addEventListener('click', e => { const b = e.target.closest('[data-lv]'); if (!b) return; S.level = b.dataset.lv; save(); renderLevels(); });
$('#topic').innerHTML = Object.entries(TOPICS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
$('#topic').value = S.topic;
$('#topic').addEventListener('change', e => { S.topic = e.target.value; save(); });

function levelOk(lv) { return S.level === 'all' || lv === S.level; }
function isSel(e) { return sel.some(x => keyOf(x) === keyOf(e)); }
function renderWords() {
  const box = $('#words');
  if (!sugg.length) { box.innerHTML = `<div class="empty">اضغط «اقترح من البنك» لترى كلمات مناسبة.</div>`; return; }
  box.innerHTML = sugg.map((e, i) => `<button class="w" data-i="${i}" aria-pressed="${isSel(e)}">
    <span class="tick">${isSel(e) ? '✓' : ''}</span>
    <span class="en"><mark>${esc(e.w)}</mark></span>
    <span class="ar">${esc(e.ar)}</span>
    <span class="meta"><span class="tag">${esc(e.lv)}</span><span class="tag">${esc(POS_AR[e.pos] || e.pos)}</span><span>${esc(e.pr)}</span>${used.has(keyOf(e)) ? '<span class="used">نُشرت سابقًا</span>' : ''}${e.src === 'ai' ? '<span class="tag">ذكاء اصطناعي</span>' : ''}</span>
  </button>`).join('');
}
// the chosen words as chips: × removes one, «امسح الكل» clears the list
function renderCount() {
  const el = $('#selCount');
  if (!sel.length) { el.textContent = 'لم تختر أي كلمة بعد'; return; }
  el.innerHTML = `<span>اخترت ${sel.length} ${sel.length === 1 ? 'كلمة' : sel.length === 2 ? 'كلمتين' : 'كلمات'}:</span> ` + sel.map((x, i) => `<button type="button" class="selchip" data-rm="${i}" aria-label="احذف ${esc(x.w)}"><span dir="ltr">${esc(x.w)}</span> ✕</button>`).join('') + ` <button type="button" class="selchip clr" data-rm="all">امسح الكل</button>`;
}
$('#selCount').addEventListener('click', e => {
  const b = e.target.closest('[data-rm]'); if (!b) return;
  if (b.dataset.rm === 'all') { if (!confirm('مسح كل الكلمات المختارة؟')) return; sel = []; }
  else sel.splice(+b.dataset.rm, 1);
  cur = Math.min(cur, Math.max(0, sel.length - 1)); saveSel(); renderWords(); renderCount(); drawStatic();
});
$('#words').addEventListener('click', e => {
  const b = e.target.closest('.w'); if (!b) return;
  const it = sugg[+b.dataset.i];
  if (isSel(it)) sel = sel.filter(x => keyOf(x) !== keyOf(it)); else sel.push({ ...it });
  cur = Math.min(cur, Math.max(0, sel.length - 1)); saveSel(); renderWords(); renderCount(); drawStatic();
});
$('#sugBank').addEventListener('click', () => {
  const show = $('#showUsed').checked;
  let pool = bank.filter(e => levelOk(e.lv) && (S.topic === 'all' || e.tp === S.topic) && (show || !used.has(keyOf(e))));
  if (!pool.length) pool = bank.filter(e => (S.topic === 'all' || e.tp === S.topic) && (show || !used.has(keyOf(e))));
  sugg = shuffle(pool).slice(0, 12);
  status($('#sugStatus'), pool.length ? '' : 'لا توجد كلمات جديدة لهذا الاختيار في البنك — جرّب الذكاء الاصطناعي.');
  renderWords();
});

const SCHEMA = `Each item: {"w": English word or phrasal verb (lowercase), "pos": one of noun|verb|adj|adv|phrasal, "ipa": American IPA between slashes, "pr": the pronunciation written in Arabic letters with harakat and sukun, using پ for p, ف for v, غ for hard g, تش for ch, ج for j, ث for th (e.g. "أَبَانْدِن", "پْرِدِكَمِنْت", "إِكْسْتَنْت"), "ar": short Arabic meaning, 1–4 words, two near-synonyms separated by " / " (e.g. "يتخلى عن / يهجر"), "lv": CEFR level, "tp": one of ${Object.keys(TOPICS).filter(k => k !== 'all').join('|')}, "ex": a short natural example sentence (max 10 words) that contains the word, "exar": Arabic translation of the example}.`;
function cleanAI(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.filter(x => x && typeof x.w === 'string' && typeof x.ar === 'string').map(x => ({
    w: String(x.w).trim(), pos: ['noun', 'verb', 'adj', 'adv', 'phrasal'].includes(x.pos) ? x.pos : 'noun', ipa: String(x.ipa || ''), pr: String(x.pr || ''), ar: String(x.ar), lv: String(x.lv || (S.level === 'all' ? 'C1' : S.level)).slice(0, 2), tp: String(x.tp || S.topic), ex: String(x.ex || ''), exar: String(x.exar || ''), src: 'ai',
  }));
}
// without the artifact's built-in Claude, the user's own key (if any) powers the same buttons
function useOwnAI() { const has = AI.on(); sample = has ? AI.sampler() : null; $('#sugAI').hidden = !has; $('#addAI').hidden = !has; }
function aiError(e) {
  const c = e?.code;
  if (['no_key', 'auth', 'model', 'timeout', 'network', 'http'].includes(c)) return AI.errText(e);
  if (c === 'not_granted' || c === 'sampling_disabled') return 'لم يُسمح باستخدام Claude داخل الصفحة.';
  if (c === 'rate_limited') return 'طلبات كثيرة الآن، حاول بعد قليل.';
  if (c === 'invalid_json') return 'جاء الرد بصيغة غير مفهومة، اضغط مرة أخرى.';
  return 'تعذّر الاتصال بالذكاء الاصطناعي الآن.';
}
$('#sugAI').addEventListener('click', async () => {
  if (!sample) return toast('الذكاء الاصطناعي غير متاح في هذا العرض. استخدم البنك.');
  const lvl = S.level === 'all' ? 'B2–C2' : S.level, topic = S.topic === 'all' ? 'any everyday topic' : S.topic;
  const avoid = [...new Set([...used, ...sel.map(keyOf)])].slice(-300).join(', ');
  const st = $('#sugStatus'); status(st, 'الذكاء الاصطناعي يفكر في كلمات مناسبة… (قد يستغرق دقيقة)');
  $('#sugAI').disabled = true;
  try {
    const arr = await sample.json(`You help an Arabic–English vocabulary Facebook page make short vertical "dictionary" Reels for Arabic speakers.
Suggest 10 useful English words or phrasal verbs for CEFR level ${lvl}, topic: ${topic}.
Pick advanced, useful words (B2–C2) people meet in articles, series and real life, that are interesting and fit a 10-second video. Mix parts of speech. Avoid very common textbook words like abandon, ambiguous or diligent.
Do not suggest any of these: ${avoid || '(none)'}.
Never mention any book, author or source.
${SCHEMA}
Reply with only a JSON array.`, { cache: false });
    const got = cleanAI(arr).filter(x => !used.has(keyOf(x)) && !exclude.has(keyOf(x)) && !bank.some(b => keyOf(b) === keyOf(x)));
    sugg = got; status(st, got.length ? '' : 'لم تصل اقتراحات، حاول مرة أخرى.'); renderWords();
  } catch (e) { status(st, aiError(e)); }
  $('#sugAI').disabled = false;
});
$('#addAI').addEventListener('click', async () => {
  const w = $('#customW').value.trim(); if (!w) return toast('اكتب كلمة أولًا');
  if (!sample) return toast('الذكاء الاصطناعي غير متاح هنا — استخدم «أضف وسأكتب التفاصيل».');
  const st = $('#sugStatus'); status(st, 'الذكاء الاصطناعي يكتب تفاصيل الكلمة…');
  try {
    const arr = await sample.json(`Give dictionary details for the English entry "${w}" for Arabic-speaking learners. Never mention any book, author or source.
${SCHEMA}
Reply with only a JSON array with one item.`, { modelTier: 'quick' });
    const got = cleanAI(arr); if (!got.length) throw { code: 'invalid_json' };
    got[0].src = 'custom'; sel.push(got[0]); saveSel(); sugg = [got[0], ...sugg.filter(x => keyOf(x) !== keyOf(got[0]))];
    status(st, ''); renderWords(); renderCount(); $('#customW').value = ''; toast('أُضيفت الكلمة إلى اختياراتك');
  } catch (e) { status(st, aiError(e)); }
});
$('#addManual').addEventListener('click', () => {
  const w = $('#customW').value.trim(); if (!w) return toast('اكتب كلمة أولًا');
  const e = { w, pos: 'noun', ipa: '', pr: '', ar: '', lv: S.level === 'all' ? 'C1' : S.level, tp: S.topic, ex: '', exar: '', src: 'custom' };
  const hit = bank.find(b => keyOf(b) === keyOf(e)); sel.push(hit ? { ...hit } : e); saveSel();
  cur = sel.length - 1; $('#customW').value = ''; renderCount(); location.hash = '#studio';
});

// ---------- style tab ----------
function renderStyle() {
  $('#styles').innerHTML = GROUPS.map(([g, ks]) => `<h4 class="grp">${g}</h4>` + ks.map(k => { const s = STYLES[k]; return `<button class="st" data-st="${k}" aria-pressed="${S.style === k}"><span class="badge">${s.badge}</span><strong>${s.name}</strong><small>${s.desc}</small></button>`; }).join('')).join('');
  const isT = S.style === 'teacher', isQ = S.style === 'quiz', isD = S.style === 'dict', kd = kindOf(S.style);
  $('#themeH').hidden = !isQ; $('#themes').hidden = !isQ; $('#teacherOpts').hidden = !isT;
  $('#bgClear').hidden = !bgImg && !bgVid;
  $('#exRow').hidden = isD || kd === 'int' || kd === 'new' || kd === 'trend'; $('#shot2Row').hidden = !isD; $('#guessRow').hidden = isQ || kd === 'int' || kd === 'trend' || S.style === 'c_duo'; $('#duoOpts').hidden = S.style !== 'c_duo';
  $('#guessLbl').textContent = S.style === 'f_fast' ? 'بطاقة في النهاية: «اكتب جملة وتابع»' : kd === 'cine' ? 'بطاقة في النهاية: «احفظ وتابع»' : isT ? 'بطاقة في النهاية: «تابع واكتب جملة»' : 'بطاقة في النهاية: «خمّن المعنى»';
  $('#themes').innerHTML = Object.entries(THEMES).map(([k, t]) => `<button class="sw" data-th="${k}" aria-pressed="${S.theme === k}" title="${t.name}" aria-label="${t.name}" style="background:${t.bg}"><i style="background:${t.hl}"></i></button>`).join('');
}
$('#styles').addEventListener('click', e => { const b = e.target.closest('[data-st]'); if (!b) return; S.style = b.dataset.st; if (S.style === 'quiz' && S.theme === 'paper') S.theme = 'night'; save(); renderStyle(); drawStatic(); });
$('#themes').addEventListener('click', e => { const b = e.target.closest('[data-th]'); if (!b) return; S.theme = b.dataset.th; save(); renderStyle(); drawStatic(); });
$('#board').innerHTML = Object.entries(BOARDS).map(([k, b]) => `<option value="${k}">${b.name}</option>`).join('');
$('#voice').innerHTML = Object.entries(tts.VOICES).map(([k, v]) => `<option value="${k}">${v.name}${k === 'af_heart' || k === 'am_michael' ? ' — جاهز فورًا لكلمات البنك' : ''}</option>`).join('');
$('#music').innerHTML = Object.entries(MUSIC).map(([k, m]) => `<option value="${k}">${m.name}</option>`).join('');
for (const id of ['board', 'teacher', 'voice', 'music', 'dialect']) { $('#' + id).value = S[id]; $('#' + id).addEventListener('change', e => { S[id] = e.target.value; save(); drawStatic(); loadCast([S[id]]).then(drawStatic).catch(() => { }); }); }
$('#vol').value = S.vol; $('#vol').addEventListener('input', e => { S.vol = +e.target.value; save(); });
for (const id of ['example', 'shot2', 'guess']) { $('#' + id).checked = S[id]; $('#' + id).addEventListener('change', e => { S[id] = e.target.checked; save(); drawStatic(); }); }
for (const id of ['duoA', 'duoB']) { $('#' + id).innerHTML = CAST_IDS.map(k => `<option value="${k}">${CAST[k].name}</option>`).join(''); $('#' + id).value = S[id]; $('#' + id).addEventListener('change', e => { S[id] = e.target.value; save(); drawStatic(); loadCast([S[id]]).then(drawStatic).catch(() => { }); }); }
$('#bgFile').addEventListener('change', async ev => {
  const f = ev.target.files[0]; if (!f) return; ev.target.value = '';
  if (f.type.startsWith('video/')) {
    const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = URL.createObjectURL(f);
    try { await new Promise((res, rej) => { v.onloadeddata = res; v.onerror = rej; setTimeout(rej, 15000); }); await seekVid(v, .5); if (bgVid) URL.revokeObjectURL(bgVid.src); bgVid = v; bgFile = f; bgImg = null; toast('سيُستخدم الفيديو خلفيةً للشخصيات'); }
    catch (err) { toast('تعذّر فتح الفيديو، جرّب فيديو MP4'); }
  } else {
    try { bgImg = await createImageBitmap(f); bgVid = null; toast('ستُستخدم صورتك خلفيةً للحوار'); } catch (err) { toast('تعذّر فتح الصورة'); }
  }
  renderStyle(); drawStatic();
});
$('#bgClear').addEventListener('click', () => { bgImg = null; bgVid = null; bgFile = null; renderStyle(); drawStatic(); });
$('#page').value = S.page; $('#page').addEventListener('input', e => { S.page = e.target.value.trim() || 'نُطق'; save(); drawStatic(); });

async function engineUI() {
  const m = $('#engineMeter'), btn = $('#loadEngine');
  if (NATIVE && !tts.ready()) { btn.hidden = true; m.hidden = true; $('#engineNote').textContent = 'داخل التطبيق: كلمات البنك (1016 كلمة) جاهزة بصوت بشري الجودة، والكلمات الجديدة تُنطق بصوت هاتفك بالإنجليزي والعربي.'; return; }
  if (tts.ready()) { btn.hidden = true; m.hidden = true; $('#engineNote').textContent = 'محرك الصوت جاهز: يمكن نطق أي كلمة بأي صوت، مجانًا وداخل جهازك.'; return; }
  if (await tts.cached()) btn.textContent = 'شغّل محرك الصوت (محفوظ في جهازك)';
}
async function loadEngine() {
  const m = $('#engineMeter'), btn = $('#loadEngine'); btn.disabled = true; m.hidden = false;
  try {
    await tts.load((p, phase) => { m.firstElementChild.style.width = (p * 100).toFixed(1) + '%'; btn.textContent = phase === 'init' ? 'جاري التشغيل…' : `جاري التحميل ${Math.round(p * 100)}%`; });
    toast('محرك الصوت جاهز'); engineUI(); viral?.refresh();
  } catch (e) { btn.disabled = false; btn.textContent = 'أعد المحاولة'; toast('تعذّر تحميل محرك الصوت. تأكد من الاتصال وأعد المحاولة.'); }
}
$('#loadEngine').addEventListener('click', loadEngine);

// ---------- audio clips ----------
const decCtx = () => new OfflineAudioContext(1, 1, 48000);
async function bankClip(e, kind) {
  const ref = e.a?.[`${S.voice}_${kind}`]; if (!ref) return null;
  return partClip(ref);
}
async function partClip(ref) {
  const si = ref[2] || 0;
  if (!bankBin[si]) bankBin[si] = fetch(typeof si === 'string' ? `data/${si}.mp3` : si ? `data/bank${si}.mp3` : 'data/bank.mp3').then(r => { if (!r.ok) throw new Error('bank'); return r.arrayBuffer(); }).catch(err => { bankBin[si] = null; throw err; });
  const buf = await bankBin[si];
  return decCtx().decodeAudioData(buf.slice(ref[0], ref[0] + ref[1]));
}
function f32ToBuffer({ data, sampleRate }) { const b = new AudioBuffer({ length: data.length, sampleRate, numberOfChannels: 1 }); b.copyToChannel(data, 0); return b; }
// native Android voice: returns an AudioBuffer or null
let nativeSeq = 0; const nativeWait = new Map();
window.__nutqTts = (id, b64) => { const f = nativeWait.get(id); if (f) { nativeWait.delete(id); f(b64); } };
async function nativeSynth(text, lang) {
  if (!NATIVE?.tts) return null;
  const id = 'n' + (++nativeSeq);
  const b64 = await new Promise(res => { nativeWait.set(id, res); NATIVE.tts(id, text, lang); setTimeout(() => window.__nutqTts(id, ''), 20000); });
  if (!b64) return null;
  const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  try { return await decCtx().decodeAudioData(bin.buffer); } catch (err) { return null; }
}
const bankOf = e => bank.find(b => keyOf(b) === keyOf(e));
let duoIdx = null;
async function duoLine(key, i) { if (!duoIdx) duoIdx = fetch('data/duo.json').then(r => r.json()).catch(() => ({})); const ix = await duoIdx; const ref = ix[key]?.[i]; return ref ? partClip(ref) : null; }
// g: 'm' → the male neural Arabic voice, otherwise the female one
const MALE = { am_michael: 1, bm_george: 1 };
// professional voice (ElevenLabs, optional): used first when it's on; any problem falls back to the built-in voice
let pvWarned = false, pvDead = '';
async function proAr(text, g) {
  if (!PV.on() || pvDead === PV.sig()) return null;
  try { return PV.trim(await decCtx().decodeAudioData(await PV.speak(text, g))); }
  catch (err) { console.warn('pro voice', err); if (['quota', 'key', 'perm', 'blocked'].includes(err?.code)) pvDead = PV.sig(); if (!pvWarned) { pvWarned = true; toast(PV.errText(err)); } return null; }
}
async function arClip(e, g = MALE[S.voice] ? 'm' : 'f') {
  if (e.userA) return decCtx().decodeAudioData(await e.userA.arrayBuffer());
  const pro = await proAr(meaning1(e.ar), g); if (pro) return pro;
  const b = bankOf(e); if (b?.a?.ar && meaning1(b.ar) === meaning1(e.ar)) return partClip(g === 'm' && b.a.arm ? b.a.arm : b.a.ar);
  return nativeSynth(meaning1(e.ar), 'ar');
}
async function enLine(text, ref) {
  if (ref) return partClip(ref);
  if (tts.ready()) return f32ToBuffer(await tts.synth(text, 'am_michael', .95));
  const n = await nativeSynth(text, 'en'); if (n) return n;
  throw { code: 'engine' };
}
// move the background video to time t (looping) and wait until that frame is ready
function seekVid(v, t) {
  const d = v.duration || 1, tt = t % d; if (Math.abs(v.currentTime - tt) < .004) return Promise.resolve();
  return new Promise(res => { let done = false; const fin = () => { if (done) return; done = true; v.removeEventListener('seeked', fin); res(); }; v.addEventListener('seeked', fin); v.currentTime = tt; setTimeout(fin, 2000); });
}
// play a clip faster/slower (pitch moves with it) to give each cartoon character its own voice
async function rateBuf(buf, r) {
  if (!buf || Math.abs(r - 1) < .01) return buf;
  const ac = new OfflineAudioContext(1, Math.ceil(buf.length / r), buf.sampleRate), src = ac.createBufferSource();
  src.buffer = buf; src.playbackRate.value = r; src.connect(ac.destination); src.start(); return ac.startRendering();
}
async function duoClips(e) {
  const list = e.list, out = {}, A = CAST[S.duoA] || CAST.omar, B = CAST[S.duoB] || CAST.bolbol;
  await loadCast([S.duoA, S.duoB]).catch(() => { });
  const k = [PV.sig(), 'duo', S.duoA, S.duoB, ...list.map(x => x.w + '=' + x.ar)].join('|'); if (clipCache.has(k)) return clipCache.get(k);
  // natural neural voices, no pitch tricks: the asker's Arabic voice matches its gender
  out.ma = await proAr('ما معنى كلمة', A.g === 'f' ? 'f' : 'm') || await duoLine(A.g === 'f' ? 'ma' : 'ma_m', 0) || await duoLine('ma', 0) || await nativeSynth('ما معنى كلمة', 'ar');
  const enRate = A.rate || 1;
  for (let i = 0; i < list.length; i++) {
    const x = list[i], b = bankOf(x), own = b && b.w === x.w ? b.a?.[`${A.en}_w`] : null;
    // British voices are made on the phone; without the voice engine, use the recorded American voice of the same gender
    const ref = own || (b && b.w === x.w && !tts.ready() ? b.a?.[A.g === 'f' ? 'af_heart_w' : 'am_michael_w'] : null);
    let w = x.userW ? await decCtx().decodeAudioData(await x.userW.arrayBuffer()) : ref ? await partClip(ref) : null;
    if (!w && tts.ready()) w = f32ToBuffer(await tts.synth(x.w + '.', A.en, .85));
    if (!w) w = await nativeSynth(x.w, 'en');
    if (!w) throw { code: 'engine' };
    out['q' + i] = await rateBuf(w, enRate);
    out['a' + i] = await arClip(x, B.g);
  }
  for (const key of Object.keys(out)) if (!out[key]) delete out[key];
  clipCache.set(k, out); return out;
}
// the multi-word trend styles: the English word and the Arabic meaning of every word in the set
async function setClips(e, set) {
  const k = [PV.sig(), 'set', S.style, S.voice, ...set.map(x => x.w + '=' + x.ar)].join('|'); if (clipCache.has(k)) return clipCache.get(k);
  const out = {};
  for (let i = 0; i < set.length; i++) {
    const x = set[i];
    let w = x.userW ? await decCtx().decodeAudioData(await x.userW.arrayBuffer()) : (bankOf(x)?.w === x.w ? await bankClip(bankOf(x), 'w') : null);
    if (!w && tts.ready()) w = f32ToBuffer(await tts.synth(x.w + '.', S.voice, .85));
    if (!w) w = await nativeSynth(x.w, 'en');
    if (!w) throw { code: 'engine' };
    out['w' + i] = w;
    const a = await arClip(x); if (a) out['a' + i] = a;
  }
  clipCache.set(k, out); return out;
}
async function getClips(e) {
  if (S.style === 'c_duo') return duoClips(e);
  if (SET_N[S.style]) return setClips(e, setOf(e));
  const ns = needOf(S.style), needS = !!e.ex && (ns === 'always' || (ns !== 'no' && S.example && S.style !== 'dict'));
  const k = [PV.sig(), S.voice, e.w, e.ex, e.ar, e.userW?.name, e.userS?.name, needS, S.style !== 'dict'].join('|');
  if (clipCache.has(k)) return clipCache.get(k);
  const out = {};
  out.w = e.userW ? await decCtx().decodeAudioData(await e.userW.arrayBuffer()) : await bankClip(e, 'w');
  if (needS) out.s = e.userS ? await decCtx().decodeAudioData(await e.userS.arrayBuffer()) : (e.ex === bank.find(b => keyOf(b) === keyOf(e))?.ex ? await bankClip(e, 's') : null);
  if (!out.w || (needS && !out.s)) {
    if (tts.ready()) {
      if (!out.w) out.w = f32ToBuffer(await tts.synth(e.w + '.', S.voice, .85));
      if (needS && !out.s) out.s = f32ToBuffer(await tts.synth(e.ex, S.voice, .92));
    } else if (NATIVE) {
      if (!out.w) out.w = await nativeSynth(e.w, 'en');
      if (needS && !out.s) out.s = await nativeSynth(e.ex, 'en');
    }
    if (!out.w || (needS && !out.s)) throw { code: 'engine' };
  }
  if (S.style !== 'dict') { const a = await arClip(e); if (a) out.a = a; }
  clipCache.set(k, out);
  return out;
}
const setOf = e => SET_N[S.style] ? pickSet(S.style, e, bank.length ? bank : sel, used) : null;
function optsFor(e) {
  const g = tts.VOICES[S.voice]?.g || 'f';
  return { set: setOf(e), bgImg, bgVid, duoA: S.duoA, duoB: S.duoB, theme: S.theme, board: S.board, teacher: S.teacher, page: S.page, example: S.example, shot2: S.shot2, guess: S.guess, quiz: quizOptions(e, bank.length ? bank : sel), tf: tfClaim(e, bank.length ? bank : sel), filler: filler(e) };
}
// neighbouring headwords for the dictionary page, in alphabetical order around the word
function filler(e) {
  const all = [...bank.filter(b => !b.w.includes(' ') && keyOf(b) !== keyOf(e))].sort((a, b) => a.w.localeCompare(b.w));
  let i = all.findIndex(b => b.w.localeCompare(e.w) > 0); if (i < 0) i = all.length;
  const out = []; for (let r = 0; r < 15; r++) { const j = r < 7 ? i - 7 + r : i + r - 8; out.push(r === 7 ? null : all[j] || null); }
  return out;
}
const ready = e => e && e.w && e.ar;

// ---------- preview ----------
const cv = $('#cv'), ctx = cv.getContext('2d');
let playing = null;
function curEntry() { return sel[cur]; }
// the dialogue style puts several words in one video
const duoGroups = () => { const g = []; for (let i = 0; i < sel.length; i += DUO_MAX) g.push(sel.slice(i, i + DUO_MAX)); return g; };
const duoEntry = list => ({ ...list[0], w: list.map(x => x.w).join(' · '), list, duo: true });
const durs = clips => Object.fromEntries(Object.entries(clips).map(([k, v]) => [k, v?.duration]));
function drawStatic() {
  if (playing) return;
  const e0 = curEntry() || bank.find(b => b.w === 'savvy') || { w: 'savvy', pos: 'adj', ipa: '/ˈsævi/', pr: 'سَافِي', ar: 'ذكي وعملي / عارف وخبير', ex: 'My grandma is surprisingly savvy with phones.', exar: 'جدتي خبيرة بالموبايلات بشكل مفاجئ.' };
  const e = S.style === 'c_duo' ? duoEntry(sel.length ? duoGroups()[Math.floor(cur / DUO_MAX)] : [e0]) : e0;
  const cached = [...clipCache.entries()].find(([k]) => k.startsWith(PV.sig() + '|' + S.voice + '|' + e.w + '|'));
  const d = cached ? { w: cached[1].w?.duration, s: cached[1].s?.duration } : { w: 1, s: 2.8 };
  const o = optsFor(e), p = makePlan(S.style, e, d, o);
  const kd = kindOf(S.style);
  const t = SET_N[S.style] ? p.items[0].rev + .7 : S.style === 't_stop' ? (p.tEx != null ? p.tEx + 1.2 : p.tMean + 1) : S.style === 'c_duo' ? p.caps[0].arAt + .4 : S.style === 'f_fast' ? 1.0 : kd === 'cine' ? p.tMean + .9 : S.style === 'i_use' ? (p.tEx != null ? p.tEx + 1 : p.tPron + 1) : kd === 'int' ? p.tReveal + (S.style === 'i_blank' ? 1.2 : 1.6) : S.style === 'quiz' ? (p.tEx != null ? p.tEx + 1 : p.tReveal + .8) : S.style === 'dict' ? p.tQ + 1.4 : (p.tEx != null ? p.tEx + 1.6 : p.tPron + .9);
  drawFrame(ctx, t, e, p, o, null);
  $('#curLabel').innerHTML = sel.length ? `الكلمة ${cur + 1} من ${sel.length}: <span>${esc(e.w)}</span>` : 'معاينة بكلمة مثال';
  $('#prev').disabled = cur <= 0; $('#next').disabled = cur >= sel.length - 1;
}
function overlay(msg) { const o = $('#ov'); o.hidden = !msg; o.textContent = msg || ''; }
async function prepare(e, onMsg) {
  onMsg?.('تجهيز الصوت…');
  const clips = await getClips(e);
  const o = optsFor(e), p = makePlan(S.style, e, durs(clips), o);
  onMsg?.('مزج الموسيقى…');
  const mix = await renderMix(p, clips, S.music, S.vol);
  const env = voiceEnvelope(p, clips);
  return { p, mix, env, o };
}
function engineNeeded() { toast('هذه الكلمة تحتاج محرك الصوت. حمّله من تبويب النمط، أو ارفع تسجيلك.'); }
$('#play').addEventListener('click', async () => {
  if (playing) return stopPlay();
  const e1 = curEntry(); if (!e1) return toast('اختر كلمة أولًا');
  if (!ready(e1)) return toast('أكمل المعنى بالعربية أولًا');
  const e = S.style === 'c_duo' ? duoEntry(duoGroups()[Math.floor(cur / DUO_MAX)]) : e1;
  const ac = new AudioContext(); $('#play').textContent = 'إيقاف';
  playing = { ac };
  try {
    await loadFonts();
    const r = await prepare(e, overlay); overlay('');
    if (!playing || playing.ac !== ac) return;
    const src = ac.createBufferSource(); src.buffer = r.mix; src.connect(ac.destination);
    const t0 = ac.currentTime + .05; src.start(t0); playing.src = src;
    const loop = () => {
      if (!playing || playing.ac !== ac) return;
      const t = ac.currentTime - t0; drawFrame(ctx, Math.max(0, t), e, r.p, r.o, r.env);
      if (t < r.p.total) requestAnimationFrame(loop); else stopPlay();
    };
    loop();
  } catch (err) { overlay(''); stopPlay(); if (err?.code === 'engine') engineNeeded(); else { console.error(err); toast('تعذّرت المعاينة'); } }
});
function stopPlay() { if (!playing) return; try { playing.src?.stop(); playing.ac.close(); } catch (e) { } playing = null; $('#play').textContent = 'تشغيل المعاينة'; drawStatic(); }
$('#prev').addEventListener('click', () => { stopPlay(); cur = Math.max(0, cur - 1); renderEditor(); drawStatic(); });
$('#next').addEventListener('click', () => { stopPlay(); cur = Math.min(sel.length - 1, cur + 1); renderEditor(); drawStatic(); });

// ---------- studio ----------
function renderEditor() {
  $('#noSel').hidden = !!sel.length; $('#editor').hidden = !sel.length;
  const e = curEntry(); if (!e) return;
  $$('#editor [data-k]').forEach(i => i.value = e[i.dataset.k] ?? '');
  $('#recW').value = ''; $('#recS').value = '';
}
$('#editor').addEventListener('input', ev => {
  const k = ev.target.dataset?.k, e = curEntry(); if (!k || !e) return;
  e[k] = ev.target.value; if (k === 'w' || k === 'ex') delete e.a; saveSel(); drawStatic();
});
$('#recW').addEventListener('change', ev => { const e = curEntry(); if (e && ev.target.files[0]) { e.userW = ev.target.files[0]; toast('سيُستخدم تسجيلك للكلمة'); } });
$('#recS').addEventListener('change', ev => { const e = curEntry(); if (e && ev.target.files[0]) { e.userS = ev.target.files[0]; toast('سيُستخدم تسجيلك للجملة'); } });
$('#recClear').addEventListener('click', () => { const e = curEntry(); if (e) { delete e.userW; delete e.userS; renderEditor(); toast('رجعنا للصوت الآلي'); } });

const POST_TAGS = { daily: '#الحياة_اليومية', emotions: '#المشاعر', personality: '#صفات', work: '#انجليزي_للعمل', money: '#المال', travel: '#السفر', food: '#الطعام', health: '#الصحة', nature: '#الطبيعة', tech: '#تكنولوجيا', study: '#دراسة', relations: '#علاقات', phrasal: '#phrasal_verbs' };
// Iraqi → simplified Standard Arabic for the post text (the user picks the dialect in the style tab)
// whole-word match (Arabic letters on either side mean it is part of another word)
const AW = (w, r) => [new RegExp(`(?<![\\u0621-\\u064A])${w}(?![\\u0621-\\u064A])`, 'g'), r];
const MSA = [
  [/ويه صديق يحب يتعلم إنگليزي/g, 'مع صديق يحب تعلّم الإنجليزية'], [/خلّوا الصوت شغّال/g, 'شغّلوا الصوت'], [/ قول "/g, ' قُل "'], [/بطّل تقول/g, 'توقّف عن قول'],
  [/الناس تقول/g, 'الناس يقولون'], [/والمحترفين يقولون/g, 'والمحترفون يقولون'], [/فإنت محترف/g, 'فأنت محترف'], [/عرفتوا/g, 'عرفتم'], [/كنتوا تعرفون/g, 'كنتم تعرفون'],
  [/حاولوا تحفظون/g, 'حاولوا أن تحفظوا'], [/حتى ترجعوله/g, 'لترجعوا إليه'], [/حتى توصلكم/g, 'لتصلكم'], [/حتى توصلك/g, 'لتصلك'], [/حتى يخمّن/g, 'ليخمّن'], [/حتى يجاوب/g, 'ليجيب'], [/حتى يتحدّاك/g, 'ليتحدّاك'],
  [/راح أثبّته/g, 'سأثبّته'], [/راح أثبّت/g, 'سأثبّت'], [/ينثبت/g, 'يُثبَّت'], [/لا يطلع/g, 'أن يظهر'], [/قبل ما /g, 'قبل أن '], [/وكتبوا/g, 'واكتبوا'],
  [/بالإنگليزي(?!ة)/g, 'بالإنجليزية'], [/إنگليزية/g, 'إنجليزية'], [/إنگليزيتك/g, 'إنجليزيتك'], [/انگليزي/g, 'انجليزي'], [/إنگليزي(?![ةت])/g, 'الإنجليزية'],
  [/ورا بعض/g, 'متتالية'], [/هالـ/g, 'هذه الـ'], [/هالكلمات/g, 'هذه الكلمات'], [/هالجملة/g, 'هذه الجملة'], [/هاي الكلمة/g, 'هذه الكلمة'], [/بالتعليقات/g, 'في التعليقات'], [/بآخر/g, 'في آخر'],
  AW('خلّوا', 'اجعلوا'), AW('شنو', 'ما'), AW('شكد', 'ما'), AW('شلون', 'كيف'), AW('ويه', 'مع'), AW('وياك', 'معك'), AW('وياه', 'معه'), AW('منو', 'من'), AW('هسه', 'الآن'),
  AW('تكدر', 'تستطيع'), AW('يكدر', 'يستطيع'), AW('راح', 'سوف'), AW('دزّوها', 'أرسلوها'), AW('تاگ', 'أشِر'), AW('هاي', 'هذه'), AW('هذي', 'هذه'), AW('بيها', 'بها'), AW('بيه', 'فيه'),
  AW('شوفوا', 'انظروا'), AW('وحدة', 'واحدة'), AW('تخلّي', 'تجعل'), AW('بس', 'فقط'), AW('إنت', 'أنت'), AW('إلك', 'لك'), AW('الجاية', 'القادمة'), AW('عيدوا', 'أعيدوا'), AW('ثواني', 'ثوانٍ'),
];
const dialect = txt => S.dialect === 'msa' ? MSA.reduce((x, [r, v]) => x.replace(r, v), txt) : txt;
function makePost(e, style, variant = 0) { return dialect(makePost0(e, style, variant)); }
function makePost0(e, style, variant = 0) {
  const n = (keyOf(e).length + variant) % 4, page = S.page;
  if (STYLE3[style]) return trendPost(e, style, n, page);
  const wt = '#' + e.w.replace(/[^A-Za-z]+/g, '_').replace(/^_|_$/g, '');
  const tags = ['#تعلم_الانجليزية', '#EnglishVocabulary', '#نطق', '#كلمة_اليوم', '#انگليزي', '#LearnEnglish', style === 'i_blank' ? '#أكمل_الفراغ' : wt].join(' ');
  if (style === 'dict' || style === 'quiz') {
    const hooks = [
      `خلّوا الصوت شغّال 🔊 واسمعوا الكلمة وخمّنوا معناها بالتعليقات 👇`,
      `🔊 شغّلوا الصوت… تعرفون شنو معنى ${e.w}؟ خمّنوا بالتعليقات 👇`,
      `تحدّي اليوم 🔥 اسمعوا الكلمة وكتبوا معناها بالتعليقات 👇`,
      `منو يعرف معنى ${e.w}؟ 🤔 خلّوا الصوت شغّال وخمّنوا 👇`,
    ];
    const pin = [`📌 أول جواب صحيح راح أثبّته`, `📌 أول واحد يجاوب صح راح أثبّت تعليقه`, `📌 الجواب الصحيح الأول ينثبت بالتعليقات`, `📌 راح أثبّت أول جواب صحيح`];
    const share = [`🤝 شاركوها ويه صديق يحب يتعلم إنگليزي`, `🤝 دزّوها لصديق وشوفوا منو يعرفها أول`, `🤝 تاگ لصديقك حتى يخمّن وياك`, `🤝 شاركوا المنشور ويه أصدقائكم`];
    return [hooks[n], '', `🔤 ${e.w}`, '', pin[(n + 1) % 4], share[(n + 2) % 4], `✅ تابعوا ${page} حتى توصلكم كلمة جديدة كل يوم`, '', tags].join('\n');
  }
  const sh = (arr, i = 0) => arr[(n + i) % arr.length];
  const follow = `✅ تابعوا ${page} حتى توصلكم كلمة جديدة كل يوم`;
  if (style === 'c_duo') {
    const list = e.list || [e];
    return [sh([`🎭 ${(CAST[S.duoB] || CAST.alice).name} تعرف معاني هالكلمات… وإنت تعرفها؟`.replace('تعرف معاني', (CAST[S.duoB] || CAST.alice).g === 'f' ? 'تعرف معاني' : 'يعرف معاني'), `😂 ${(CAST[S.duoA] || CAST.sherlock).name} ${(CAST[S.duoA] || CAST.sherlock).g === 'f' ? 'تسأل' : 'يسأل'} و${(CAST[S.duoB] || CAST.alice).name} ${(CAST[S.duoB] || CAST.alice).g === 'f' ? 'تجاوب' : 'يجاوب'}! كم كلمة كنت تعرفها؟`, `🎬 حوار سريع يعلّمك ${list.length} ${list.length > 2 ? 'كلمات' : 'كلمة'} جديدة`]), '', ...list.map(x => `🔹 ${x.w} = ${meaning1(x.ar)}`), '', `💬 اكتبوا بالتعليقات كم كلمة كنتوا تعرفون من ${list.length}`, `🤝 شاركوها ويه صديق يحب يتعلم إنگليزي`, follow, '', ['#تعلم_الانجليزية', '#EnglishVocabulary', '#انگليزي', '#LearnEnglish', '#حوار_انجليزي', '#كلمات_انجليزية'].join(' ')].join('\n');
  }
  if (style === 'f_fast') return [sh([`⚡ كلمة بـ10 ثواني: ${e.w}`, `🔊 شغّلوا الصوت: شلون تنطق "${e.w}"؟`, `✨ كلمة لازم تعرفها: ${e.w}`]), '', `🔹 الكلمة: ${e.w}`, `🔹 النطق: "${e.pr}"`, `🔹 المعنى: ${e.ar}`, '', `💬 اكتب جملة بالكلمة بالتعليقات`, `📌 احفظ المقطع للمراجعة`, follow, '', tags].join('\n');
  if (style === 'i_guess') return [sh([`🤔 قبل ما تكمل القراءة… جرّب تفهم معنى الجملة كاملة وخمّن بالتعليقات شنو تعني!`, `🧠 تحدّي الترجمة: شنو معنى هالجملة؟ اكتب ترجمتك قبل لا يطلع الجواب 👇`, `🎯 منو يترجم الجملة صح من أول مرة؟ جاوبوا بالتعليقات 👇`]), '', `🔤 ${e.ex}`, '', `📌 أحسن ترجمة راح أثبّتها`, `🤝 شاركوها ويه صديق يحب يتحدّى`, follow, '', tags].join('\n');
  if (style === 'i_blank') return [sh([`📝 جرّب تكمل الجملة بنفسك قبل ما تشوف الحل، واكتب إجابتك بالتعليقات!`, `✍️ شنو الكلمة الناقصة؟ اكتبها بالتعليقات قبل لا يطلع الجواب 👇`, `🔥 أكمل الفراغ إذا تكدر! الجواب بآخر الفيديو 👇`]), '', `🔤 تلميح: تبدأ بحرف ${e.w[0].toUpperCase()}`, '', `📌 أول جواب صحيح راح أثبّته`, `🤝 تاگ لصديقك حتى يجاوب وياك`, follow, '', tags].join('\n');
  if (style === 'i_tf') return [sh([`✅❌ صوّتوا بالتعليقات: المعنى صحيح ولا لأ؟`, `صح ولا خطأ؟ 🤔 اكتبوا «صح» أو «خطأ» قبل لا يطلع الجواب 👇`, `⚡ تحدّي سريع: هذا المعنى صحيح؟ جاوبوا بكلمة وحدة 👇`]), '', `🔤 ${e.w}`, '', `📊 كم واحد جاوب صح؟ علّقوا بالنتيجة`, `🤝 شاركوها ويه صديق وشوفوا منو يعرفها`, follow, '', tags].join('\n');
  if (style === 'i_use') return [sh([`🎯 التحدي اليوم: استخدم هذي الكلمة بجملة من عندك واكتبها بالتعليقات!`, `✍️ كلمة اليوم ${e.w} — اكتب بيها جملة وأنا أصححها 👇`, `💬 تعلمت ${e.w}؟ هسه دورك: جملة من عندك بالتعليقات 👇`]), '', `🔹 الكلمة: ${e.w}`, `🔹 المعنى: ${e.ar}`, `🔹 النطق: ${e.pr}`, '', `🔁 شارك المنشور مع صديق يحتاج يتعلمها`, follow, '', tags].join('\n');
  if (kindOf(style) === 'cine') return [sh([`كيف تنطق كلمة "${e.w}" بشكل صحيح؟ 🎙️✨`, `🔊 شغّلوا الصوت وتعلّموا نطق "${e.w}" صح`, `✨ كلمة اليوم: ${e.w} — اسمعها واحفظها`, `🎧 كلمة لازم تعرفها: ${e.w}`]), '', `🔹 الكلمة: ${e.w}`, `🔹 طريقة النطق: "${e.pr}"`, `🔹 المعنى بالعربية: ${e.ar}`, '', `📌 احفظ المقطع للمراجعة وشاركه مع مهتم بتعلم الإنجليزية 🚀`, `💬 اكتب جملة بالكلمة بالتعليقات`, follow, '', tags].join('\n');
  // teacher: the meaning is on screen, so ask for a sentence
  const hooks = [`كلمة اليوم: ${e.w} 👨‍🏫`, `تعرفون هاي الكلمة؟ ${e.w} ✨`, `${e.w} = ${e.ar} 📖`, `تعلّم كلمة جديدة بعشر ثواني ⏱️ ${e.w}`];
  return [hooks[n], '', `📖 المعنى: ${e.ar}`, `🗣️ النطق: ${e.pr}`, '', `💬 اكتبوا جملة بيها بالتعليقات وأنا أصححها`, `🤝 شاركوها ويه صديق يحب يتعلم إنگليزي`, `✅ تابعوا ${page} حتى توصلكم كلمة جديدة كل يوم`, '', tags].join('\n');
}

function trendPost(e, style, n, page) {
  const sh = (arr, i = 0) => arr[(n + i) % arr.length], follow = `✅ تابعوا ${page} حتى توصلكم كلمة جديدة كل يوم`;
  const tags = ['#تعلم_الانجليزية', '#EnglishVocabulary', '#LearnEnglish', '#انگليزي', '#كلمة_اليوم', '#englishtips', '#fyp'];
  if (style === 't_stop') return [sh([`🚫 بطّل تقول "${e.bs}" ✅ قول "${e.w}"`, `🚀 طوّر إنگليزيتك: بدل "${e.bs}" استعمل "${e.w}"`, `🔥 كلمة وحدة تخلّي كلامك أقوى: ${e.w}`, `😎 الناس تقول "${e.bs}"… والمحترفين يقولون "${e.w}"`]), '', `🔹 ${e.w} = ${e.ar}`, `🔹 النطق: ${e.pr}`, e.ex ? `🔹 مثال: ${e.ex}` : '', e.exar ? `   (${e.exar})` : '', '', `💬 اكتبوا جملة بيها بالتعليقات وأنا أصححها`, `📌 احفظوا الفيديو حتى ترجعوله`, follow, '', [...tags, '#طور_انجليزيتك'].join(' ')].filter((x, i, a) => x !== '' || a[i - 1] !== '').join('\n');
  const set = setOf(e) || [e];
  if (style === 't_level') return [sh([`🧠 اختبر مستواك: 3 كلمات من السهلة للصعبة… الثالثة للمحترفين بس 🔥`, `📊 شكد مستواك بالإنگليزي؟ جرّب هالـ3 كلمات`, `🎯 إذا عرفت الكلمة الثالثة فإنت محترف 😎`]), '', `💬 اكتبوا بالتعليقات: عرفتوا كم كلمة من 3؟`, `🤝 دزّوها لصديق وشوفوا منو مستواه أعلى`, follow, '', [...tags, '#اختبر_نفسك'].join(' ')].join('\n');
  return [sh([`⚡ ${set.length} كلمات بسرعة… كم وحدة تعرف؟`, `🔥 تحدّي السرعة: ${set.length} كلمات إنگليزية، عدّ كم وحدة تعرف!`, `⏱️ ${set.length} كلمات ورا بعض — اكتب نتيجتك 👇`]), '', `💬 اكتبوا رقمكم بالتعليقات (من ${set.length})`, `🔁 عيدوا الفيديو وحاولوا تحفظون الكل`, `🤝 تاگ لصديقك حتى يتحدّاك`, follow, '', [...tags, '#تحدي'].join(' ')].join('\n');
}

let abort = null;
async function produce(e) {
  if (e.duo ? !e.list.every(ready) : !ready(e)) throw { code: 'incomplete' };
  const st = $('#mkStatus'), txt = $('#mkText'), bar = $('#mkBar');
  st.hidden = false; bar.style.width = '0%';
  const msg = m => txt.textContent = `${e.w}: ${m}`;
  await loadFonts();
  const r = await prepare(e, msg);
  msg('رسم وترميز الفيديو…');
  const draw = (c, t) => drawFrame(c, t, e, r.p, r.o, r.env);
  const rec = async () => { const v = S.style === 'c_duo' ? bgVid : null; if (v) { v.loop = true; v.currentTime = 0; await v.play().catch(() => { }); } try { return await recordVideo(cv, draw, r.mix, r.p.total, onP); } finally { v?.pause(); } };
  // animated background: decode its frames in order (fast); if this phone can't, fall back to seeking the <video>
  let dec = null;
  if (bgVid && S.style === 'c_duo' && exportSupport()) { dec = await openBgDecoder(bgFile).catch(err => { console.warn('bg decoder', err); return null; }); }
  const drawSeek = bgVid && S.style === 'c_duo' ? async (c, t) => {
    if (dec) { try { const f = await dec.frameAt(t); r.o.bgFrame = f ? { img: f, rot: dec.rot } : null; draw(c, t); return; } catch (err) { console.warn('bg decoder', err); dec.close(); dec = null; r.o.bgFrame = null; } }
    await seekVid(bgVid, t); draw(c, t);
  } : draw;
  const onP = f => { bar.style.width = (f * 100).toFixed(1) + '%'; nativeWork(f, e.w); };
  let out;
  try {
    if (exportSupport()) {
      try { out = await encodeVideo(cv, drawSeek, r.mix, r.p.total, onP, abort?.signal); }
      catch (err) { if (err?.message === 'cancelled') throw err; if (err?.message !== 'no-codec') console.warn(err); dec?.close(); dec = null; r.o.bgFrame = null; msg('طريقة بديلة (وقت حقيقي)…'); out = await rec(); }
    } else { msg('تسجيل الفيديو (وقت حقيقي)…'); out = await rec(); }
  } finally { dec?.close(); r.o.bgFrame = null; }
  (e.duo ? e.list : [e]).forEach(x => used.add(keyOf(x))); store.set('used', [...used]);
  addResult(e, out, r.p.total);
  msg(`جاهز ✓ (${out.size}، ${(out.blob.size / 1048576).toFixed(1)} ميجابايت)`);
}
// tell the Android app a video is being made, so it keeps running (with a notification) when the user leaves
let workLast = -1, workN = '';
function nativeWork(f, w) {
  if (!NATIVE?.work) return; const pct = Math.round(f * 100); if (pct === workLast) return; workLast = pct;
  try { NATIVE.work(true, pct, `جارٍ إنتاج ${workN}«${w}»… ${pct}%`); } catch (e) { }
}
async function runMake(list) {
  if (!list.length) return;
  let made = 0; workLast = -1;
  try { NATIVE?.work?.(true, 0, 'جارٍ إنتاج الفيديو…'); } catch (e) { }
  abort = new AbortController(); $('#cancel').hidden = false; $('#make').disabled = $('#makeAll').disabled = true; stopPlay();
  try {
    for (const e of list) {
      if (abort.signal.aborted) break;
      workN = list.length > 1 ? `${made + 1}/${list.length} ` : '';
      try { if (!e.duo) { cur = sel.indexOf(e); renderEditor(); } await produce(e); made++; }
      catch (err) {
        if (err?.message === 'cancelled') break;
        if (err?.code === 'engine') { $('#mkText').textContent = `«${e.w}» تحتاج محرك الصوت: حمّله من تبويب النمط أو ارفع تسجيلك.`; break; }
        if (err?.code === 'incomplete') { $('#mkText').textContent = `أكمل المعنى بالعربية لكلمة «${e.w}».`; break; }
        console.error(err); $('#mkText').textContent = `تعذّر إنتاج «${e.w}». جرّب متصفح Chrome المحدّث.`; break;
      }
    }
  } finally {
    $('#cancel').hidden = true; $('#make').disabled = $('#makeAll').disabled = false; abort = null; drawStatic();
    try { NATIVE?.work?.(false, 100, made ? (made > 1 ? `جاهزة ${made} فيديوهات ✓ افتح التطبيق للحفظ والنشر` : 'الفيديو جاهز ✓ افتح التطبيق للحفظ والنشر') : ''); } catch (e) { }
  }
}
$('#make').addEventListener('click', () => runMake(S.style === 'c_duo' ? (sel.length ? [duoEntry(duoGroups()[Math.floor(cur / DUO_MAX)])] : []) : [curEntry()].filter(Boolean)));
$('#makeAll').addEventListener('click', () => runMake(S.style === 'c_duo' ? duoGroups().map(duoEntry) : sel.slice()));
$('#cancel').addEventListener('click', () => abort?.abort());

async function nativeSave(name, blob, share = false, text = '') {
  const buf = new Uint8Array(await blob.arrayBuffer()), id = NATIVE.begin(name, blob.type || 'video/mp4');
  for (let i = 0; i < buf.length; i += 393216) { let bin = ''; const ch = buf.subarray(i, i + 393216); for (let j = 0; j < ch.length; j += 32768) bin += String.fromCharCode.apply(null, ch.subarray(j, j + 32768)); NATIVE.chunk(id, btoa(bin)); }
  if (!NATIVE.end(id, share, text)) throw new Error('save');
}
function addResult(e, out, dur) {
  const box = $('#results'); box.querySelector('.empty')?.remove();
  const url = URL.createObjectURL(out.blob), file = `nutq-${(e.duo ? e.list.map(x => x.w).join('-') : e.w).replace(/[^A-Za-z]+/g, '-').toLowerCase().slice(0, 60)}-${S.style}.${out.ext}`;
  const el = document.createElement('div'); el.className = 'res';
  const shareBtn = NATIVE ? '<button class="btn sm" data-a="share">مشاركة</button>' : '';
  el.innerHTML = `<video controls playsinline preload="metadata"></video>
  <div style="display:grid;gap:8px">
    <h4></h4>
    <div class="note"></div>
    <div class="row"><button class="btn main sm" data-a="dl">تنزيل الفيديو</button>${shareBtn}<button class="btn dark sm" data-a="copy">نسخ المنشور</button><button class="btn sm" data-a="again">صياغة أخرى</button><button class="btn sm" data-a="ai">اكتب بالذكاء الاصطناعي</button></div>
    <textarea aria-label="نص المنشور"></textarea>
  </div>`;
  el.querySelector('video').src = url;
  el.querySelector('h4').textContent = e.w;
  el.querySelector('.note').textContent = `${STYLES[S.style].name} · ${dur.toFixed(1)} ثانية · ${out.ext.toUpperCase()} ${out.size}${out.ext !== 'mp4' ? ' — فيسبوك يقبل هذه الصيغة أيضًا' : ''}`;
  const ta = el.querySelector('textarea'); let variant = 0; const style = S.style;
  ta.value = makePost(e, style);
  el.addEventListener('click', async ev => {
    const a = ev.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a === 'dl') {
      if (NATIVE) { try { await nativeSave(file, out.blob); toast('حُفظ الفيديو في المعرض (Movies/Nutq)'); } catch (err) { toast('تعذّر الحفظ، حاول مرة أخرى.'); } return; }
      if (!downloads) { const a2 = document.createElement('a'); a2.href = url; a2.download = file; document.body.append(a2); a2.click(); a2.remove(); return; }
      try { await downloads.save({ filename: file, data: out.blob }); toast('تم حفظ الفيديو'); }
      catch (err) { toast(err?.code === 'declined' ? 'أُلغي التنزيل' : err?.code === 'host_unavailable' ? 'افتح الرابط في متصفح Chrome لتنزيل الفيديو.' : 'تعذّر التنزيل، حاول مرة أخرى.'); }
    } else if (a === 'share') {
      try { await nativeSave(file, out.blob, true, ta.value); } catch (err) { toast('تعذّرت المشاركة'); }
    } else if (a === 'copy') {
      try { await navigator.clipboard.writeText(ta.value); toast('نُسخ المنشور'); } catch (err) { ta.select(); toast('حدّد النص وانسخه يدويًا'); }
    } else if (a === 'again') { variant++; ta.value = makePost(e, style, variant); }
    else if (a === 'ai') {
      if (!sample) return toast('الذكاء الاصطناعي غير متاح هنا.');
      const btn = ev.target; btn.disabled = true; const old = ta.value; ta.value = 'الذكاء الاصطناعي يكتب…';
      try {
        await sample(`Write a Facebook post caption for a short vocabulary Reel on an Arabic–English page called "${S.page}". ${S.dialect === 'msa' ? 'Write it in simple Modern Standard Arabic that every Arab reader understands.' : 'Write it in Iraqi Arabic dialect (e.g. خلّوا، شنو، ويه، راح).'}
Word: ${e.w}.${style !== 'dict' && style !== 'quiz' ? ` The video shows the meaning (${e.ar}), so ask followers to write a sentence using the word.` : ` The video only pronounces the word; it is a guess-the-meaning challenge, so NEVER write or hint at the meaning (${e.ar}) anywhere in the post.`}
Structure: ${style === 'dict' || style === 'quiz' ? 'a first line telling people to keep the sound on and guess the meaning in the comments' : style === 'i_guess' ? 'a first line challenging people to translate the example sentence (' + e.ex + ') in the comments' : style === 'i_blank' ? 'a first line challenging people to guess the missing word of the sentence in the comments (do not write the word itself)' : style === 'i_tf' ? 'a first line asking people to vote true or false in the comments' : 'a strong hook line about the word'}, ${style === 'i_blank' ? 'a hint with its first letter' : 'the word itself'}, a line saying the first correct answer will be pinned, a line asking to share with a friend, a line asking to follow the page for a new word every day, then 6–8 hashtags including #تعلم_الانجليزية and #EnglishVocabulary.
Use a few emojis at line starts. Keep it under 70 words. Never mention any book, author or source. Reply with the post text only.`, { cache: false, onText: ({ text }) => ta.value = text });
      } catch (err) { ta.value = old; toast(aiError(err)); }
      btn.disabled = false;
    }
  });
  box.prepend(el);
}

// ---------- boot ----------
async function boot() {
  renderLevels(); renderStyle(); renderCount(); route();
  loadFonts().then(drawStatic);
  loadCast([S.duoA, S.duoB]).then(drawStatic).catch(() => { });
  try { bank = await (await fetch('data/bank.json')).json(); } catch (e) { bank = []; toast('تعذّر تحميل بنك الكلمات'); }
  fetch('data/exclude.json').then(r => r.json()).then(a => exclude = new Set(a)).catch(() => { });
  if (sel.length) sel = sel.map(e => { const b = bank.find(x => keyOf(x) === keyOf(e) && x.ex === e.ex); return b && !e.a ? { ...e, a: b.a } : e; });
  $('#sugBank').click(); drawStatic(); engineUI();
  const use = window.claude?.use;
  if (use) {
    use('sample').then(s => { sample = s; if (!s) { $('#sugAI').hidden = true; $('#addAI').hidden = true; } }).catch(() => { });
    use('downloads').then(d => downloads = d).catch(() => { });
  } else useOwnAI();
PV.mount($('#pvBox'), () => clipCache.clear());
  viral = mountViral($('#tab-viral'), {
    toast, native: !!NATIVE, page: () => S.page, dialect, voiceReady: () => tts.ready(),
    voice: async text => tts.ready() ? f32ToBuffer(await tts.synth(text, S.voice, .9)) : nativeSynth(text, 'en'),
    work: f => { try { if (f == null) NATIVE?.work?.(false, 100, 'الفيديو جاهز ✓ افتح التطبيق للحفظ والنشر'); else nativeWork(f, 'الرائج'); } catch (e) { } },
    saveFile: async (name, blob, share, text, url) => {
      if (NATIVE) { try { await nativeSave(name, blob, share, text); if (!share) toast('حُفظ الفيديو في المعرض (Movies/Nutq)'); } catch (err) { toast('تعذّر الحفظ، حاول مرة أخرى.'); } return; }
      if (!downloads) { const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); return; }
      try { await downloads.save({ filename: name, data: blob }); toast('تم حفظ الفيديو'); } catch (err) { toast('تعذّر التنزيل، حاول مرة أخرى.'); }
    },
  });
  route();
AI.mountSettings($('#aiBox'), ok => { if (!window.claude?.use) useOwnAI(); });
  if (NATIVE) document.body.classList.add('native');
  // the Android app downloads updates in the background and tells us here
  const updBar = (html, color = '#1D7A3A') => {
    let b = $('#updBar');
    if (!b) { b = document.createElement('div'); b.id = 'updBar'; document.body.appendChild(b); }
    b.style.cssText = `position:fixed;left:12px;right:12px;bottom:14px;z-index:99;background:${color};color:#fff;border-radius:16px;padding:12px 14px;display:flex;gap:10px;align-items:center;justify-content:space-between;box-shadow:0 6px 24px rgba(0,0,0,.3);font-weight:700`;
    b.innerHTML = html; return b;
  };
  let manualUpd = false;
  window.__nutqUpdProg = (i, n) => { if (n > 0 && i < n) updBar(`<span>⬇️ جارٍ تنزيل التحديث… ${i} من ${n} — خلّ التطبيق مفتوح</span>`, '#2F3B66'); };
  window.__nutqUpdated = () => {
    const b = updBar('<span>وصل تحديث جديد للتطبيق ✨</span><span style="display:flex;gap:8px"><button class="btn sm" id="updNow">حدّث الآن</button><button class="btn sm" id="updLater">لاحقًا</button></span>');
    $('#updNow').onclick = () => location.reload();
    $('#updLater').onclick = () => b.remove();
  };
  window.__nutqUpdFail = () => { const b = updBar('<span>تعذّر إكمال التحديث (الإنترنت ضعيف؟). الملفات التي نزلت محفوظة.</span><button class="btn sm" id="updRetry">أعد المحاولة</button>', '#8E2B2B'); $('#updRetry').onclick = () => { updBar('<span>⬇️ جارٍ التحقق…</span>', '#2F3B66'); NATIVE?.update?.(); }; };
  window.__nutqUpdNone = () => { if (manualUpd) { manualUpd = false; const b = updBar('<span>✓ عندك آخر نسخة</span>'); setTimeout(() => b.remove(), 2500); } };
  if (NATIVE?.update) { const btn = $('#checkUpd'); if (btn) { btn.hidden = false; btn.onclick = () => { manualUpd = true; updBar('<span>⬇️ جارٍ التحقق من التحديث…</span>', '#2F3B66'); NATIVE.update(); }; } }
}
boot();
}
