// Nutq LIVE studio — an interactive vocabulary game show for TikTok LIVE (phone screen-share).
// Viewers answer in the comments; comments, gifts, likes and follows arrive automatically through
// Euler Stream's TikTok LIVE WebSocket (free plan), and every action also has a manual host button.
import * as AI from './ai.js';
const $ = s => document.querySelector(s);
const NATIVE = window.NutqAndroid || null;
const store = { get(k, d) { try { const v = localStorage.getItem('nutq.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('nutq.' + k, JSON.stringify(v)); } catch (e) { } } };
const L = Object.assign({ uid: '', key: '', mode: 'mix', level: 'all', time: 20, goal: 500, voice: true, music: true, names: false, askQ: true, hot: true, aiTip: true, page: store.get('settings', {}).page || 'نُطق | Nutq' }, store.get('live', {}));
const saveL = () => store.set('live', L);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const meaning1 = ar => String(ar || '').split(/\s*\/\s*/)[0].trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- stage scaling: a fixed 1080×1920 canvas that fills the phone screen ----------
function fit() { const s = Math.min(innerWidth / 1080, innerHeight / 1920); $('#stage').style.transform = `translate(-50%,-50%) scale(${s})`; }
addEventListener('resize', fit); fit();

// ---------- log ----------
function log(m) { const el = $('#log'); el.textContent = (new Date().toTimeString().slice(0, 8) + ' ' + m + '\n' + el.textContent).slice(0, 4000); }

// ---------- audio ----------
let ac = null, musicGain = null;
function audio() { if (!ac) { ac = new AudioContext(); } if (ac.state === 'suspended') ac.resume(); return ac; }
function tone(f, at, dur, type = 'sine', vol = .2) { const a = audio(), o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, a.currentTime + at); g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + at + dur); o.connect(g).connect(a.destination); o.start(a.currentTime + at); o.stop(a.currentTime + at + dur + .05); }
const SFX = {
  tick: () => tone(1800, 0, .05, 'square', .06),
  pop: () => { const a = audio(), o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(900, a.currentTime); o.frequency.exponentialRampToValueAtTime(250, a.currentTime + .1); g.gain.setValueAtTime(.3, a.currentTime); g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + .15); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + .2); },
  ding: () => { tone(1318.5, 0, 1, 'sine', .25); tone(2637, 0, .6, 'sine', .06); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .09, .5, 'triangle', .18)),
  gift: () => [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, i * .07, .7, 'sine', .14)),
  gold: () => { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * .08, .9, 'triangle', .16)); },
  start: () => [440, 554, 659].forEach((f, i) => tone(f, i * .12, .4, 'sawtooth', .07)),
};
// soft background pad: four chords looping, very low under the voices
let musicOn = false;
function startMusic() {
  if (musicOn || !L.music) return; musicOn = true; const a = audio(); musicGain = a.createGain(); musicGain.gain.value = .045; musicGain.connect(a.destination);
  const chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], midi = n => 440 * 2 ** ((n - 69) / 12);
  let bar = 0;
  const step = () => {
    if (!musicOn) return; const t = a.currentTime + .05;
    chords[bar % 4].forEach(n => { const o = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; o.type = 'sawtooth'; o.frequency.value = midi(n); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.3, t + .6); g.gain.linearRampToValueAtTime(0, t + 3.9); o.connect(f).connect(g).connect(musicGain); o.start(t); o.stop(t + 4); });
    [0, 1, 2, 3].forEach(k => { const o = a.createOscillator(), g = a.createGain(), at = t + k * 1; o.frequency.value = midi(chords[bar % 4][k % 3] + 24); g.gain.setValueAtTime(.12, at); g.gain.exponentialRampToValueAtTime(.0001, at + .5); o.connect(g).connect(musicGain); o.start(at); o.stop(at + .55); });
    bar++; setTimeout(step, 4000);
  };
  step();
}
function stopMusic() { musicOn = false; try { musicGain?.disconnect(); } catch (e) { } }
function duck(on) { if (musicGain) musicGain.gain.setTargetAtTime(on ? .012 : .045, audio().currentTime, .1); }

// word & meaning clips from the bank audio files
const bin = {};
async function clip(ref) {
  if (!ref) return null; const si = ref[2] || 0;
  if (!bin[si]) bin[si] = fetch(typeof si === 'string' ? `data/${si}.mp3` : si ? `data/bank${si}.mp3` : 'data/bank.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(() => { bin[si] = null; return null; });
  const b = await bin[si]; if (!b) return null;
  try { return await audio().decodeAudioData(b.slice(ref[0], ref[0] + ref[1])); } catch (e) { return null; }
}
function play(buf) { if (!buf) return Promise.resolve(); const a = audio(), s = a.createBufferSource(), g = a.createGain(); g.gain.value = 1.3; s.buffer = buf; s.connect(g).connect(a.destination); duck(true); s.start(); return new Promise(r => s.onended = () => { duck(false); r(); }); }
async function sayWord(e) { if (!L.voice) return; await play(await clip(e.a?.af_heart_w || e.a?.am_michael_w)); }
async function sayMeaning(e) { if (!L.voice) return; await play(await clip(e.a?.ar)); }
// the phone's own voice for names (Android app only)
let nseq = 0; const nwait = new Map();
window.__nutqTts = (id, b64) => { const f = nwait.get(id); if (f) { nwait.delete(id); f(b64); } };
async function sayText(text, lang = 'ar') {
  if (!NATIVE?.tts) return; const id = 'L' + (++nseq);
  const b64 = await new Promise(r => { nwait.set(id, r); NATIVE.tts(id, text, lang); setTimeout(() => window.__nutqTts(id, ''), 8000); });
  if (!b64) return; try { await play(await audio().decodeAudioData(Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer)); } catch (e) { }
}

// ---------- confetti ----------
const fx = $('#fx'), fg = fx.getContext('2d'); let parts = [];
function confetti(n = 140, gold = false) {
  const cols = gold ? ['#FFD84D', '#FFB800', '#FFF1A8', '#FFFFFF'] : ['#FFD84D', '#FE2C55', '#7C4DFF', '#2ECC71', '#3CE0FF', '#FFFFFF'];
  for (let i = 0; i < n; i++) parts.push({ x: 540 + (Math.random() - .5) * 300, y: 700, vx: (Math.random() - .5) * 34, vy: -Math.random() * 40 - 12, r: Math.random() * 6.28, vr: (Math.random() - .5) * .4, s: 10 + Math.random() * 14, c: pick(cols), life: 1 });
  if (parts.length === n) requestAnimationFrame(fxLoop);
}
function fxLoop() {
  fg.clearRect(0, 0, 1080, 1920);
  parts = parts.filter(p => p.y < 2000 && p.life > 0);
  for (const p of parts) { p.vy += 1.1; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life -= .004; fg.save(); fg.translate(p.x, p.y); fg.rotate(p.r); fg.fillStyle = p.c; fg.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); fg.restore(); }
  if (parts.length) requestAnimationFrame(fxLoop); else fg.clearRect(0, 0, 1080, 1920);
}

// ---------- scores ----------
let scores = store.get('liveScores', {});
const saveScores = () => store.set('liveScores', scores);
function addPts(id, name, av, n, why) {
  const s = scores[id] || (scores[id] = { name, pts: 0, av: '', streak: 0 });
  s.name = name || s.name; if (av) s.av = av; s.pts += n; saveScores(); renderBoard();
  if (why) feed(`${name} +${n} ${why}`);
}
// who is most active: comments, likes, gifts, follows and shares (not only right answers)
const act = {};
function touch(u, w) { if (!u?.id) return; const a = act[u.id] || (act[u.id] = { name: u.name, av: '', n: 0, last: 0 }); a.name = u.name || a.name; if (u.av) a.av = u.av; a.n += w; a.last = Date.now(); }
const actRanked = () => Object.entries(act).sort((a, b) => b[1].n - a[1].n);
let boardView = 0;
function ranked() { return Object.entries(scores).sort((a, b) => b[1].pts - a[1].pts); }
const medal = i => ['🥇', '🥈', '🥉', '4', '5'][i];
const avImg = s => s.av ? `<img class="av" src="${esc(s.av)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : '';
function renderBoard() {
  if (boardView === 1 && actRanked().length >= 2) {
    $('#board h3').textContent = '🔥 الأكثر تفاعلًا';
    $('#bList').innerHTML = actRanked().slice(0, 5).map(([id, a], i) => `<div class="row"><span class="m">${medal(i)}</span>${avImg(a)}<span class="nm">${esc(a.name)}</span><span class="pt">${Math.round(a.n)} ⚡</span></div>`).join('');
    return;
  }
  $('#board h3').textContent = 'الأبطال';
  const r = ranked().slice(0, 5);
  $('#bList').innerHTML = r.length ? r.map(([id, s], i) => `<div class="row"><span class="m">${medal(i)}</span>${avImg(s)}<span class="nm">${esc(s.name)}${s.streak >= 3 ? ' 🔥' + s.streak : ''}</span><span class="pt">${s.pts}</span></div>`).join('') : `<div class="row" style="opacity:.7">أول جواب صحيح يتصدّر هنا!</div>`;
}

// ---------- feed & alerts ----------
function feed(text) { const f = $('#feed'), d = document.createElement('div'); d.className = 'fd'; d.textContent = text; f.prepend(d); setTimeout(() => d.remove(), 3500); while (f.children.length > 6) f.lastChild.remove(); }
const alertQ = []; let alertBusy = false;
function alertBox(cls, big, small, ms = 4000, sound) { alertQ.push({ cls, big, small, ms, sound }); if (!alertBusy) nextAlert(); }
async function nextAlert() {
  const a = alertQ.shift(); if (!a) { alertBusy = false; return; } alertBusy = true;
  const d = document.createElement('div'); d.className = 'alert ' + a.cls; d.style.setProperty('--d', (a.ms / 1000) + 's');
  d.innerHTML = `${esc(a.big)}${a.small ? `<small>${esc(a.small)}</small>` : ''}`; $('#alerts').appendChild(d); a.sound?.();
  setTimeout(() => d.remove(), a.ms + 600); await sleep(Math.min(a.ms, 2200)); nextAlert();
}

// ---------- questions ----------
let bank = [];
const MODES = { mcq: 'شنو معنى الكلمة؟', rev: 'شلون تقولها بالإنجليزي؟', tf: 'صح أو خطأ؟', spell: 'رتّب الحروف', listen: 'اسمع واكتب الكلمة' };
const recent = [];
function poolFor(mode) {
  let p = bank.filter(b => b.a && !b.w.includes(' ') && (L.level === 'all' || b.lv === L.level) && !recent.includes(b.w));
  if (mode === 'spell' || mode === 'listen') p = p.filter(b => b.w.length >= 4 && b.w.length <= 9);
  return p.length > 20 ? p : bank.filter(b => b.a);
}
function distract(e, n, fn) {
  const same = shuffle(bank.filter(b => b.pos === e.pos && b.w !== e.w && fn(b) !== fn(e))), out = [];
  for (const b of same) { if (!out.some(x => fn(x) === fn(b))) out.push(b); if (out.length >= n) break; }
  return out;
}
function makeQ(mode) {
  const e = pick(poolFor(mode)); recent.push(e.w); if (recent.length > 60) recent.shift();
  const q = { mode, e };
  if (mode === 'mcq' || mode === 'rev') {
    const fn = mode === 'mcq' ? b => meaning1(b.ar) : b => b.w;
    const all = shuffle([e, ...distract(e, 3, fn)]); q.opts = all.map(fn); q.ans = all.indexOf(e) + 1; q.optEn = mode === 'rev';
  } else if (mode === 'tf') {
    q.truth = Math.random() < .5; q.claim = q.truth ? meaning1(e.ar) : meaning1(distract(e, 1, b => meaning1(b.ar))[0]?.ar || 'لا شيء');
    q.opts = ['صح ✅', 'خطأ ❌']; q.ans = q.truth ? 1 : 2;
  } else {
    q.word = e.w.toLowerCase(); let sc; do sc = shuffle([...q.word]).join(''); while (sc === q.word && q.word.length > 1);
    q.scr = sc;
  }
  return q;
}

// ---------- the round loop ----------
let hot = null, aiTip = null;
let Q = null, phase = 'idle', paused = false, roundNo = 0, mult = 1, nextMult = 1, answers = new Map(), solvedBy = null, tEnd = 0, timerId = null, revealNow = null, modeIdx = 0;
const MIX = ['mcq', 'rev', 'mcq', 'tf', 'spell', 'mcq', 'rev', 'listen'];
function chooseMode() { if (L.mode !== 'mix') return L.mode; return MIX[modeIdx++ % MIX.length]; }
function setMode(t) { $('#modeT').textContent = t; const m = $('#mult'); m.hidden = mult === 1; m.textContent = '×' + mult; }
function showWinners(on) { $('#winners').classList.toggle('on', on); $('#board').classList.toggle('off', on); }

async function runLoop() {
  while (true) {
    while (paused) await sleep(300);
    await round();
    await sleep(800);
  }
}
async function round() {
  roundNo++; $('#round').textContent = 'الجولة ' + roundNo;
  mult = nextMult; nextMult = 1;
  const mode = chooseMode(); Q = makeQ(mode); answers = new Map(); solvedBy = null; phase = 'intro';
  // the hot seat: every 4th round one active viewer gets a personal challenge for a big bonus
  hot = null;
  if (L.hot && roundNo % 4 === 0) { const live = Object.entries(act).filter(([, a]) => Date.now() - a.last < 240000); if (live.length) { const [id, a] = pick(live); hot = { id, name: a.name }; } }
  aiTip = null; if (L.aiTip && AI.on()) { const e = Q.e; aiTip = AI.ask(`In ONE short sentence of simple Iraqi Arabic (at most 16 words), give a fun, memorable tip to remember the English word "${e.w}" (meaning: ${meaning1(e.ar)}). You may write the English word itself; no other English. No quotes, no emojis.`, { maxTokens: 400 }).then(t => t.split('\n')[0].replace(/^["«]|["»]$/g, '').slice(0, 120)).catch(err => { log('AI: ' + AI.errText(err)); return null; }); }
  showWinners(false); const card = $('#card'); card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop');
  $('#stage').classList.remove('reveal');
  setMode(MODES[mode]);
  $('#hot').hidden = !hot; if (hot) { $('#hot').textContent = `🔥 الكرسي الساخن: ${hot.name} — جاوب صح وخذ +25`; alertBox('gold', `🔥 الكرسي الساخن: ${hot.name}`, 'هذا السؤال إلك! جاوب صح وتاخذ +25 نقطة', 3500, SFX.gold); if (L.names) sayText('الكرسي الساخن إلى ' + hot.name); }
  if (mult > 1) alertBox('gold', `جولة ×${mult}`, 'النقاط مضاعفة بهذه الجولة!', 2500, SFX.gold);
  SFX.start();
  renderQ();
  // speak (not for reverse mode: there the word is the answer)
  if (mode === 'mcq' || mode === 'tf') sayWord(Q.e);
  if (mode === 'listen') { sayWord(Q.e).then(() => sleep(1200)).then(() => phase === 'open' && sayWord(Q.e)); }
  phase = 'open';
  const T = +L.time; tEnd = performance.now() + T * 1000;
  await new Promise(res => {
    revealNow = res; let last = -1;
    const tick = () => {
      if (paused) { tEnd += 250; }
      const left = Math.max(0, (tEnd - performance.now()) / 1000);
      $('#tbar').style.transform = `scaleX(${left / T})`; $('#tLeft').textContent = Math.ceil(left);
      if (Math.ceil(left) !== last) { last = Math.ceil(left); if (left <= 5 && left > 0) SFX.tick(); }
      if (left <= 0) return res();
      timerId = setTimeout(tick, 250);
    };
    tick();
  });
  clearTimeout(timerId); revealNow = null;
  await reveal();
}
function renderQ() {
  const q = Q, e = q.e, opts = $('#opts'), let_ = $('#letters');
  $('#qSub').textContent = ''; $('#tip').textContent = ''; opts.innerHTML = ''; let_.hidden = true; let_.classList.remove('solved');
  const main = $('#qMain'); main.className = 'en';
  if (q.mode === 'mcq') { $('#qLabel').textContent = 'اكتب رقم المعنى الصحيح 👇'; main.textContent = e.w; $('#qSub').textContent = e.pr || ''; }
  else if (q.mode === 'rev') { $('#qLabel').textContent = 'أي كلمة معناها:'; main.className = 'ar'; main.textContent = meaning1(e.ar); }
  else if (q.mode === 'tf') { $('#qLabel').textContent = 'اكتب 1 إذا صح · 2 إذا خطأ'; main.textContent = e.w; $('#qSub').innerHTML = `معناها: <b style="color:#FFD84D">${esc(q.claim)}</b> ؟`; }
  else if (q.mode === 'spell') { $('#qLabel').textContent = 'رتّب الحروف واكتب الكلمة بالتعليقات'; main.className = 'ar'; main.textContent = meaning1(e.ar); let_.hidden = false; let_.innerHTML = [...q.scr].map(c => `<span>${esc(c)}</span>`).join(''); $('#tip').innerHTML = `أول حرف: <span class="en">${esc(q.word[0].toUpperCase())}</span> · عدد الحروف: <span class="en">${q.word.length}</span>`; }
  else { $('#qLabel').textContent = 'اسمع الكلمة واكتبها بالتعليقات 🎧'; main.textContent = '🔊'; $('#qSub').textContent = 'معناها: ' + meaning1(e.ar); let_.hidden = false; let_.innerHTML = [...q.word].map((c, i) => `<span class="${i === 0 ? 'hint' : ''}">${i === 0 ? esc(c) : ''}</span>`).join(''); }
  const n = q.word?.length || 0, tw = Math.min(104, Math.floor((1000 - 14 * (n - 1)) / Math.max(1, n)));
  let_.style.setProperty('--tw', tw + 'px');
  if (q.opts) opts.innerHTML = q.opts.map((o, i) => `<div class="opt ${q.optEn ? 'en-o' : ''}" data-i="${i + 1}"><span class="n">${i + 1}</span><span>${esc(o)}</span><span class="c">0</span></div>`).join('');
  opts.style.gridTemplateColumns = q.opts?.length === 2 ? '1fr 1fr' : '1fr 1fr';
  $('#answered').textContent = 'جاوب 0';
}
async function reveal() {
  phase = 'reveal'; const q = Q, e = q.e;
  $('#stage').classList.add('reveal'); SFX.ding();
  let winners = [];
  if (q.opts) {
    const counts = [0, 0, 0, 0, 0]; for (const a of answers.values()) counts[a.v]++;
    document.querySelectorAll('.opt').forEach(o => { const i = +o.dataset.i; o.classList.add(i === q.ans ? 'ok' : 'no'); o.querySelector('.c').textContent = counts[i] + ' 👤'; });
    winners = [...answers.entries()].filter(([, a]) => a.v === q.ans).sort((x, y) => x[1].t - y[1].t);
    const pts = [10, 8, 6]; winners.forEach(([id, a], i) => addPts(id, a.name, a.av, (pts[i] || 4) * mult));
    // streaks
    for (const [id, s] of Object.entries(scores)) { const a = answers.get(id); if (!a) continue; if (a.v === q.ans) { s.streak = (s.streak || 0) + 1; if (s.streak >= 3) { s.pts += 2 * mult; } } else s.streak = 0; }
    saveScores(); renderBoard();
  } else {
    const let_ = $('#letters'); let_.innerHTML = [...q.word].map(c => `<span>${esc(c)}</span>`).join(''); let_.classList.add('solved');
    winners = [...answers.entries()].filter(([, a]) => a.ok).sort((x, y) => x[1].t - y[1].t);
    if (q.mode === 'listen') $('#qMain').textContent = e.w;
  }
  $('#qSub').innerHTML = `<span class="en">${esc(e.w)}</span> = <b style="color:#FFD84D">${esc(e.ar)}</b>`;
  $('#tip').innerHTML = e.ex ? `<span class="en" dir="ltr">${esc(e.ex)}</span>` : '';
  $('#wList').innerHTML = winners.length ? winners.slice(0, 3).map(([id, a], i) => `<div class="row"><span class="m">${medal(i)}</span>${avImg(a)}<span class="nm">${esc(a.name)}</span><span class="pt">+${(q.opts ? [10, 8, 6][i] : i ? 5 : 15) * mult}</span></div>`).join('') + (winners.length > 3 ? `<div class="row" style="opacity:.8;font-size:32px">و ${winners.length - 3} آخرين جاوبوا صح 👏</div>` : '') : `<div class="row" style="opacity:.85">ولا أحد جاوب صح… الجولة الجاية إلك! 💪</div>`;
  if (aiTip) { const t = await Promise.race([aiTip, sleep(1500).then(() => null)]); if (t && Q === q) $('#tip').innerHTML += `<div class="aitip">💡 ${esc(t)}</div>`; }
  showWinners(true);
  if (winners.length) { SFX.win(); confetti(110); }
  if (hot) { $('#hot').hidden = true; const a = answers.get(hot.id), ok = a && (q.opts ? a.v === q.ans : a.ok); if (ok) { addPts(hot.id, hot.name, a.av, 25 * mult); alertBox('gold', `🔥 ${hot.name} نجح بالكرسي الساخن!`, `+${25 * mult} نقطة 👏`, 4000, SFX.gold); confetti(200, true); } else feed(`🔥 ${hot.name}: حظ أوفر بالكرسي الساخن! الجاية إلك 💪`); }
  await sayWord(e); await sleep(250); await sayMeaning(e);
  if (L.names && winners.length) await sayText('مبروك ' + winners[0][1].name);
  await sleep(4200);
  showWinners(false); await sleep(2500);
}

// ---------- incoming events (from TikTok, the demo or the manual panel) ----------
const AR_DIG = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9', '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9' };
function onComment(u, text) {
  text = String(text || '').replace(/[٠-٩۰-۹]/g, c => AR_DIG[c]).trim(); if (!text) return;
  const { id, name, av } = u; touch(u, 1);
  const asked = askedWord(text); if (asked) return askMeaning(u, asked);
  if (/^(!?نقاطي|!?points|!?score)$/i.test(text)) { const r = ranked(), i = r.findIndex(([k]) => k === id); feed(i < 0 ? `${name}: ما عندك نقاط بعد — جاوب الجاية!` : `${name}: ${r[i][1].pts} نقطة · المركز ${i + 1}`); return; }
  if (phase !== 'open' || !Q) return;
  if (Q.opts) {
    if (answers.has(id)) return;
    let v = null; const m = text.match(/^\D{0,3}([1-4])\D{0,6}$/);
    if (m) v = +m[1];
    else if (Q.mode === 'tf') { if (/^(صح|صحيح|true|yes|نعم|اي|إي)/i.test(text)) v = 1; else if (/^(خطأ|خطا|غلط|false|no|لا)/i.test(text)) v = 2; }
    else if (Q.mode === 'rev') { const k = Q.opts.findIndex(o => o.toLowerCase() === text.toLowerCase()); if (k >= 0) v = k + 1; }
    if (!v || v > Q.opts.length) return;
    answers.set(id, { v, t: performance.now(), name, av });
    $('#answered').textContent = 'جاوب ' + answers.size;
  } else {
    const guess = text.toLowerCase().replace(/[^a-z]/g, '');
    if (!guess || answers.get(id)?.ok) return;
    const ok = guess === Q.word;
    answers.set(id, { ok, t: performance.now(), name, av });
    $('#answered').textContent = 'حاول ' + answers.size;
    if (ok) {
      const nth = [...answers.values()].filter(a => a.ok).length;
      addPts(id, name, av, (nth === 1 ? 15 : 5) * mult);
      if (nth === 1) { solvedBy = name; SFX.win(); confetti(90); alertBox('follow', `🎉 ${name} حلّها!`, 'باقي ثواني… أكو غيره يعرفها؟', 2500); tEnd = Math.min(tEnd, performance.now() + 5000); }
    }
  }
}
// a viewer asks «شنو معنى X؟» / «what does X mean»: answer from the word bank, else from the AI (if a key is set)
function askedWord(text) {
  const t = text.trim(); let m;
  if ((m = t.match(/^(?:شنو|شو|ما|ايش|إيش|وش|شنهو)?\s*(?:معنى|معني|معنا|ترجمة|ترجمه)\s+(?:كلمة|كلمه)?\s*([A-Za-z][A-Za-z' -]{1,30}?)\s*[؟?!.]*$/))) return m[1];
  if ((m = t.match(/^([A-Za-z][A-Za-z' -]{1,30}?)\s+(?:شنو|شو|ما)?\s*(?:معناها|معناه|يعني|معنى)\s*[؟?!.]*$/))) return m[1];
  if ((m = t.match(/^(?:what does|what's the meaning of|meaning of|translate)\s+([a-z' -]{2,30}?)(?:\s+mean)?\s*\??$/i))) return m[1];
  return null;
}
const askQ = [], askLast = new Map(); let askBusy = false;
async function askMeaning(u, raw) {
  if (!L.askQ) return;
  const w = raw.toLowerCase().trim().replace(/\s+/g, ' ');
  if (Q && phase !== 'reveal' && (w === Q.e.w.toLowerCase() || (Q.word && w === Q.word))) { feed(`${u.name}: ما نكشف الجواب هسّه 😉 انتظر الحل`); return; }
  if (Date.now() - (askLast.get(u.id) || 0) < 30000 || askQ.length >= 4) return;
  askLast.set(u.id, Date.now()); askQ.push({ u, w }); if (!askBusy) nextAsk();
}
async function nextAsk() {
  const it = askQ.shift(); if (!it) { askBusy = false; return; } askBusy = true;
  const { u, w } = it; let e = bank.find(b => b.w.toLowerCase() === w), viaAI = false;
  if (!e && AI.on()) {
    try {
      const j = AI.parseJSON(await AI.ask(`A viewer of an English-vocabulary live stream for Arabic speakers asked the meaning of "${w}". If it is a real English word or phrase, reply with JSON {"w": the word correctly spelled, "ar": its common Arabic meaning in 1–4 words, "pr": its pronunciation written in Arabic letters}. If it is not English or is offensive, reply {"w": ""}. Reply with JSON only.`, { maxTokens: 300 }));
      if (j?.w && j?.ar) { e = { w: String(j.w).slice(0, 30), ar: String(j.ar).slice(0, 40), pr: String(j.pr || '').slice(0, 30) }; viaAI = true; }
    } catch (err) { log('AI: ' + AI.errText(err)); }
  }
  if (!e) { feed(`${u.name}: «${w}» مو موجودة عندي هسّه — اكتبها وراح أسويلك عليها فيديو 😉`); await sleep(1500); return nextAsk(); }
  alertBox('info', `❓ ${u.name} سأل: ${e.w}`, `${e.w} = ${meaning1(e.ar)}${e.pr ? '  ·  تُنطق: ' + e.pr : ''}`, 5500, SFX.pop);
  if (L.voice && phase !== 'intro') { if (!viaAI && e.a) { await sayWord(e); await sleep(200); await sayMeaning(e); } else await sayText(meaning1(e.ar)); }
  await sleep(4500); nextAsk();
}
function onGift(u, gift, diamonds, count) {
  touch(u, 5);
  const total = Math.max(1, diamonds || 1) * Math.max(1, count || 1), gp = Math.min(200, Math.max(5, total * 2));
  addPts(u.id, u.name, u.av, gp);
  let note = `${gp} نقطة إضافية`;
  if (total >= 99) { nextMult = 3; note += ' · الجولة الجاية ذهبية ×3 ✨'; }
  else if (total >= 10 && nextMult < 2) { nextMult = 2; note += ' · الجولة الجاية مضاعفة ×2'; }
  alertBox(total >= 99 ? 'gold' : 'gift', `🎁 شكرًا ${u.name}`, `على ${gift || 'الهدية'}${count > 1 ? ' ×' + count : ''} · ${note}`, 4500, total >= 99 ? SFX.gold : SFX.gift);
  confetti(total >= 99 ? 260 : 120, total >= 99);
  if (L.names) sayText('شكرا ' + u.name);
}
let likes = 0, goalAt = +L.goal;
function onLikes(n, total, u) {
  if (u) touch(u, .05 * (n || 1));
  likes = total && total > likes ? total : likes + (n || 1);
  while (likes >= goalAt) { alertBox('follow', `🔥 وصلنا ${goalAt} لايك!`, 'الجولة الجاية مضاعفة ×2 — كمّلوا اللايكات', 4000, SFX.gold); nextMult = Math.max(nextMult, 2); goalAt += +L.goal; }
  renderGoal();
}
function renderGoal() { const base = goalAt - +L.goal; $('#gbar').style.width = Math.min(100, (likes - base) / +L.goal * 100) + '%'; $('#gtxt').textContent = `❤️ ${likes} / ${goalAt} لايك = جولة مضاعفة`; }
function onFollow(u) { touch(u, 3); addPts(u.id, u.name, u.av, 3); alertBox('follow', `❤️ ${u.name} تابعنا`, 'أهلاً بيك بالعائلة! +3 نقاط', 3000, SFX.pop); }
function onShare(u) { touch(u, 3); addPts(u.id, u.name, u.av, 3); alertBox('follow', `🔁 ${u.name} شارك البث`, 'شكرًا! +3 نقاط', 3000, SFX.pop); }
let lastJoin = 0; function onJoin(u) { const now = Date.now(); if (now - lastJoin < 2500) return; lastJoin = now; feed(`👋 أهلاً ${u.name}`); }

// ---------- TikTok LIVE through Euler Stream ----------
let ws = null, wantConn = false, retry = null;
function cstat(t, cls) { const s = $('#cstat'); s.textContent = t; s.className = cls || ''; }
const userOf = d => { const u = d.user || d.userInfo || d.sender || {}; const name = u.nickname || u.nickName || u.displayName || u.uniqueId || u.displayId || d.nickname || d.uniqueId || 'متابع'; const id = String(u.uniqueId || u.userId || u.id || u.displayId || d.uniqueId || name); const av = u.profilePicture?.urls?.[0] || u.profilePicture?.url?.[0] || u.avatarThumb?.urlList?.[0] || u.avatarThumb?.urls?.[0] || u.profilePictureUrl || ''; return { id, name: String(name).slice(0, 24), av }; };
function handle(m) {
  const type = String(m.type || m.event || m.method || ''), d = m.data || m.payload || m;
  if (/roomInfo/i.test(type)) { log('room: ' + (d.title || d.roomInfo?.title || 'متصل')); cstat('مربوط ✓ (البث شغّال)', 'on'); return; }
  if (/EmoteChat/i.test(type)) return;
  if (/Chat/i.test(type)) return onComment(userOf(d), d.comment ?? d.content ?? d.text);
  if (/Gift/i.test(type) && !/GiftPanel|GiftPrompt|GiftBroadcast|GiftDynamic|GiftGuide|GiftRecommendation|GiftGallery|GiftUnlock|GiftUpdate|GiftProgress|GiftCollection|GiftNotice/i.test(type)) {
    const g = d.giftDetails || d.gift || {}, gType = g.giftType ?? d.giftType;
    if (gType === 1 && d.repeatEnd === false) return; // streak still running; the last event carries the full count
    return onGift(userOf(d), g.giftName || g.name || d.giftName, g.diamondCount ?? d.diamondCount ?? 1, d.repeatCount || d.comboCount || 1);
  }
  if (/Like/i.test(type)) return onLikes(d.likeCount || d.count || 1, d.totalLikeCount || d.total || d.totalLikes, userOf(d));
  if (/Social/i.test(type)) { const s = JSON.stringify(d).toLowerCase(); if (s.includes('share')) return onShare(userOf(d)); if (s.includes('follow')) return onFollow(userOf(d)); return; }
  if (/Member/i.test(type)) return onJoin(userOf(d));
}
function connect() {
  L.uid = $('#uid').value.trim().replace(/^@/, '').replace(/^.*tiktok\.com\/@?/, '').replace(/\/.*$/, ''); L.key = $('#key').value.trim(); saveL();
  if (!L.uid) { cstat('اكتب اسم الحساب', 'err'); return; }
  if (!L.key) { cstat('الصق مفتاح Euler Stream', 'err'); return; }
  wantConn = true; clearTimeout(retry); try { ws?.close(); } catch (e) { }
  cstat('جارِ الربط…');
  ws = new WebSocket(`wss://ws.eulerstream.com?uniqueId=${encodeURIComponent(L.uid)}&apiKey=${encodeURIComponent(L.key)}`);
  ws.onopen = () => { cstat('مربوط ✓', 'on'); log('connected @' + L.uid); };
  ws.onmessage = ev => {
    let j; try { j = JSON.parse(ev.data); } catch (e) { return; }
    const list = Array.isArray(j) ? j : j.messages || j.events || [j];
    for (const m of list) { try { handle(m); } catch (e) { log('err ' + e.message); } }
  };
  ws.onclose = ev => {
    const why = { 4401: 'المفتاح غير صحيح', 4403: 'المفتاح لا يسمح بهذا', 4404: 'الحساب ليس في بث الآن', 4429: 'اتصالات كثيرة', 4005: 'انتهى البث', 4555: 'انتهت مدة الاتصال (8 ساعات)' }[ev.code] || ('انقطع (' + ev.code + ')');
    log('closed ' + ev.code + ' ' + (ev.reason || '')); cstat(why, 'err');
    if (wantConn && ev.code !== 4401 && ev.code !== 4403) { cstat(why + ' — إعادة المحاولة…', 'err'); retry = setTimeout(connect, ev.code === 4404 ? 15000 : 5000); }
  };
  ws.onerror = () => log('ws error');
}
function disconnect() { wantConn = false; clearTimeout(retry); try { ws?.close(); } catch (e) { } cstat('غير مربوط'); }

// ---------- demo viewers ----------
const FAKE = ['أحمد', 'زينب', 'علي', 'مريم', 'حسين', 'نور', 'يوسف', 'سارة', 'مصطفى', 'فاطمة', 'كرار', 'رقية', 'عمر', 'هبة', 'محمد'];
let demo = null;
function demoTick() {
  const u = pick(FAKE), usr = { id: 'demo_' + u, name: u, av: '' };
  if (phase === 'open' && Q && Math.random() < .55) {
    if (Q.opts) onComment(usr, String(Math.random() < .6 ? Q.ans : 1 + Math.floor(Math.random() * Q.opts.length)));
    else onComment(usr, Math.random() < .3 ? Q.word : Q.scr);
  }
  const r = Math.random();
  if (r < .025) onGift(usr, pick(['وردة', 'قلب', 'أسد', 'دونات', 'تيك توك']), pick([1, 1, 5, 10, 99]), pick([1, 1, 3]));
  else if (r < .05) onFollow(usr); else if (r < .06) onShare(usr); else if (r < .2) onLikes(1 + Math.floor(Math.random() * 15), 0, usr); else if (r < .25) onJoin(usr);
  else if (r < .262 && bank.length) onComment(usr, 'شنو معنى ' + pick(bank).w + '؟');
}
function toggleDemo(on = !demo) { clearInterval(demo); demo = on ? setInterval(demoTick, 700) : null; log('demo ' + (on ? 'on' : 'off')); }

// ---------- host panel ----------
function wireDrawer() {
  $('#gear').onclick = () => $('#drawer').classList.add('on');
  $('#close').onclick = () => $('#drawer').classList.remove('on');
  $('#bNext').onclick = () => revealNow ? revealNow() : null;
  $('#bReveal').onclick = () => revealNow ? revealNow() : null;
  $('#bPause').onclick = e => { paused = !paused; e.target.textContent = paused ? 'استمرار ▶' : 'إيقاف مؤقت ⏸'; };
  $('#bBoard').onclick = () => { showWinners(false); alertBox('info', '🏆 الأبطال', ranked().slice(0, 3).map(([, s], i) => `${medal(i)} ${s.name} ${s.pts}`).join('  ·  ') || 'لا أحد بعد', 5000, SFX.win); };
  $('#bGold').onclick = () => { nextMult = 3; alertBox('gold', 'الجولة الجاية ذهبية ×3 ✨', 'استعدّوا!', 3000, SFX.gold); };
  $('#bConn').onclick = connect; $('#bDisc').onclick = disconnect;
  const mu = () => { const n = $('#mName').value.trim() || 'متابع'; return { id: 'm_' + n, name: n, av: '' }; };
  $('#bAns').onclick = () => { onComment(mu(), $('#mAns').value); $('#mAns').value = ''; };
  $('#bPts').onclick = () => { const u = mu(); addPts(u.id, u.name, '', 10 * mult, '🏅'); SFX.win(); };
  $('#bGift').onclick = () => onGift(mu(), $('#mGift').value.trim() || 'الهدية', 1, 1);
  $('#bFollow').onclick = () => onFollow(mu());
  $('#bReset').onclick = () => { if (confirm('تصفير كل النقاط؟')) { scores = {}; saveScores(); renderBoard(); } };
  $('#bDemo').onclick = () => toggleDemo();
  const bind = (id, k, num) => { const el = $('#' + id); if (el.type === 'checkbox') el.checked = !!L[k]; else el.value = L[k]; el.onchange = () => { L[k] = el.type === 'checkbox' ? el.checked : num ? +el.value : el.value; saveL(); if (k === 'music') L.music ? startMusic() : stopMusic(); if (k === 'goal') { goalAt = Math.ceil((likes + 1) / L.goal) * L.goal; renderGoal(); } if (k === 'page') brand(); }; };
  bind('sAsk', 'askQ'); bind('sHot', 'hot'); bind('sAiTip', 'aiTip');
  AI.mountSettings($('#aiBox'), ok => log(ok ? 'AI جاهز' : 'AI غير مفعّل'));
  bind('sMode', 'mode'); bind('sLevel', 'level'); bind('sTime', 'time', 1); bind('sGoal', 'goal', 1); bind('sVoice', 'voice'); bind('sMusic', 'music'); bind('sNames', 'names'); bind('sPage', 'page');
  $('#uid').value = L.uid; $('#key').value = L.key;
}
function brand() { const p = L.page || 'نُطق'; $('#brand').innerHTML = `${esc(p.split('|')[0].trim())} <b>LIVE</b>`; }
const TIPS = ['اكتب <b>رقم الجواب</b> بالتعليقات 👇', 'تسأل عن كلمة؟ اكتب: <b>شنو معنى</b> <span class="en">word</span> ❓', 'كل جولة رابعة <b>كرسي ساخن</b> لأكثر واحد متفاعل 🔥', 'كل هدية = <b>نقاط</b> وجولة <b>مضاعفة</b> 🎁', 'اكتب <b>نقاطي</b> لتعرف ترتيبك', 'تابع الصفحة ❤️ وادخل المنافسة', 'كل <b>{g}</b> لايك = جولة مضاعفة 🔥', 'أسرع جواب صحيح ياخذ <b>أكثر نقاط</b> ⚡'];
let tipI = 0; function rotateTip() { $('#howto').innerHTML = TIPS[tipI++ % TIPS.length].replace('{g}', L.goal); }

// keep the screen awake (the Android app already does; this helps in a browser)
async function wake() { try { await navigator.wakeLock?.request('screen'); } catch (e) { } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wake(); });

async function boot(withDemo) {
  $('#start').remove(); audio(); wake(); startMusic(); brand(); renderBoard(); renderGoal(); rotateTip(); setInterval(rotateTip, 5000);
  setInterval(() => { boardView = 1 - boardView; renderBoard(); }, 9000);
  if (withDemo) toggleDemo(true);
  if (L.uid && L.key) connect();
  // warm the first audio file so the first word speaks on time
  clip(bank.find(b => b.a)?.a?.af_heart_w);
  runLoop();
}
(async () => {
  try { bank = await (await fetch('data/bank.json')).json(); } catch (e) { bank = []; }
  wireDrawer(); brand(); renderBoard(); renderGoal(); rotateTip();
  $('#go').onclick = () => boot(false);
  $('#goDemo').onclick = () => boot(true);
})();
