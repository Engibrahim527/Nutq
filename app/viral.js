// «🔥 الرائج» — topic-first formats modelled on Arabic English-learning Reels that broke out:
// hook text on the very first frame, everyday save-worthy content, 10–17 s, and a seamless loop
// (the last 0.35 s fade back into frame 0, so the replay is invisible).
import { W, H, FPS, MUSIC, renderMix, encodeVideo, recordVideo, exportSupport, loadFonts, F, clamp, prog, eOut, eBack, eInOut, font, fitSize, wrap, rr, arText, enText } from './render.js';
import { SAY, MIST, LISTS, LEVEL } from './packs.js';

export const FORMATS = {
  list: { name: 'كلمات موضوع واحد — كم وحدة تعرف؟', badge: 'هذه الصيغة وصلت 2.8 مليون مشاهدة', desc: '8 كلمات يومية من موضوع واحد (المطبخ، المطار، المستشفى…) تنزل واحدة واحدة بصوت واضح. الناس تحفظ الفيديو وترجعله.' },
  say: { name: 'كيف تقولها بالإنجليزي؟', badge: 'وصلت 946 ألف مشاهدة', desc: '3 عبارات نحچيها كل يوم، ثانيتين تفكير، ثم الجواب بالإنجليزي بصوت.' },
  level: { name: 'إذا فهمت هذا النص فمستواك…', badge: 'وصلت 968 ألف مشاهدة', desc: 'نص قصير بمستوى A1 أو A2 أو B1 مع موسيقى فقط. يعيدونه أكثر من مرة = انتشار.' },
  quiz: { name: 'ترجمها قبل ما يخلص الوقت ⏱️', badge: 'وصلت 1.1 مليون مشاهدة', desc: '5 كلمات بالعربي مع عدّ تنازلي، ثم الجواب. الناس تكتب نتيجتها بالتعليقات.' },
  mist: { name: 'لا تقولها ❌ قول ✅', badge: 'تعليقات ومشاركة عالية', desc: 'أخطاء يقع بيها أغلب العرب (Open the light…) والتصحيح بصوت.' },
};
const ORDER = ['list', 'say', 'level', 'quiz', 'mist'];

const PAL = [
  { b1: '#1B1F3B', b2: '#40206A', ink: '#FFFFFF', sub: 'rgba(255,255,255,.78)', acc: '#FFD23F', card: 'rgba(255,255,255,.11)', hl: '#FFD23F', hlInk: '#15151C', blob: ['#7B5CFF', '#FF4D8D', '#2EC4B6'] },
  { b1: '#FF8A1F', b2: '#B0062F', ink: '#FFFFFF', sub: 'rgba(255,255,255,.85)', acc: '#FFF3B0', card: 'rgba(0,0,0,.20)', hl: '#FFF3B0', hlInk: '#5A0016', blob: ['#FFD166', '#FF3D57', '#FF7A00'] },
  { b1: '#EFFFF7', b2: '#BDEFD8', ink: '#10322A', sub: '#2F5F52', acc: '#0E9F6E', card: '#FFFFFF', hl: '#0E9F6E', hlInk: '#FFFFFF', blob: ['#7EE0B5', '#A0E7FF', '#FFE08A'] },
  { b1: '#0F4C81', b2: '#081B33', ink: '#FFFFFF', sub: 'rgba(255,255,255,.8)', acc: '#5FD3FF', card: 'rgba(255,255,255,.10)', hl: '#5FD3FF', hlInk: '#06263F', blob: ['#1FA2FF', '#12D8FA', '#6A5CFF'] },
  { b1: '#FFF6E5', b2: '#FFD9A8', ink: '#2B1A0E', sub: '#6B4B33', acc: '#E4572E', card: '#FFFFFF', hl: '#E4572E', hlInk: '#FFFFFF', blob: ['#FFB26B', '#FF7F6B', '#FFE29A'] },
  { b1: '#FF5F9E', b2: '#6A2BE0', ink: '#FFFFFF', sub: 'rgba(255,255,255,.85)', acc: '#FFE66D', card: 'rgba(255,255,255,.15)', hl: '#FFE66D', hlInk: '#3A0E52', blob: ['#FF9A8B', '#A770EF', '#FDEB71'] },
];
const GOOD = '#22C55E', BAD = '#FF4D5E';
const EMO = '"Noto Color Emoji","Apple Color Emoji","Segoe UI Emoji",sans-serif';

// ---------- content → item ----------
// an item is what one video shows: {fmt, id, title, rows:[...], lv?, x?}
function packOf(fmt) { return fmt === 'say' ? SAY : fmt === 'mist' ? MIST : fmt === 'level' ? LEVEL : LISTS; }
function pickN(arr, n, seed) { const a = arr.map((x, i) => [x, Math.sin((i + 1) * 99.1 + seed * 7.3) * 1e4 % 1]); a.sort((p, q) => p[1] - q[1]); return a.slice(0, n).map(p => p[0]); }
export function itemFrom(fmt, src, seed = 0) {
  if (fmt === 'level') return { fmt, id: src.id, title: src.lv, x: src.x };
  if (fmt === 'list') return { fmt, id: src.id, title: src.t, emoji: src.e, rows: src.items.map(([en, ar, em]) => ({ en, ar, em })) };
  if (fmt === 'quiz') return { fmt, id: src.id, title: src.t, emoji: src.e, rows: pickN(src.items, 5, seed).map(([en, ar, em]) => ({ en, ar, em })) };
  if (fmt === 'mist') return { fmt, id: src.id, title: src.t, rows: src.items.map(([ar, no, en]) => ({ ar, no, en })) };
  return { fmt, id: src.id, title: src.t, rows: src.items.map(([ar, en]) => ({ ar, en })) };
}
// the edit box: one line per row, fields split by "="
export function toText(it) {
  if (it.fmt === 'level') return it.x;
  if (it.fmt === 'mist') return it.rows.map(r => `${r.ar} = ${r.no} = ${r.en}`).join('\n');
  if (it.fmt === 'say') return it.rows.map(r => `${r.ar} = ${r.en}`).join('\n');
  return it.rows.map(r => `${r.en} = ${r.ar} = ${r.em || ''}`).join('\n');
}
export function fromText(it, txt) {
  if (it.fmt === 'level') return { ...it, x: txt.trim().replace(/\s+/g, ' ') };
  const lines = txt.split('\n').map(l => l.split('=').map(s => s.trim())).filter(p => p[0] && p[1]);
  let rows;
  if (it.fmt === 'mist') rows = lines.filter(p => p[2]).map(([ar, no, en]) => ({ ar, no, en }));
  else if (it.fmt === 'say') rows = lines.map(([ar, en]) => ({ ar, en }));
  else rows = lines.map(([en, ar, em]) => ({ en, ar, em: em || '' }));
  const max = it.fmt === 'list' ? 8 : it.fmt === 'quiz' ? 6 : 4;
  return { ...it, rows: rows.slice(0, max) };
}
const spoken = it => it.fmt === 'level' ? [] : it.rows.map(r => r.en);

// ---------- plans ----------
// clips: {v0: AudioBuffer, …}. Returns {total, voice, sfx, …timings}
export function planViral(it, clips, o = {}) {
  const d = k => clips[k]?.duration || 0, voice = [], sfx = [];
  if (it.fmt === 'list') {
    const at = [], gap = []; let t = .9;
    it.rows.forEach((r, i) => { at.push(t); const g = Math.max(1.15, d('v' + i) + .4); gap.push(g); voice.push({ k: 'v' + i, at: t + .12 }); sfx.push({ k: 'pop', at: t }); t += g; });
    const tEnd = t + .5; sfx.push({ k: 'shimmer', at: tEnd });
    return { total: tEnd + 2.6, at, gap, tEnd, voice, sfx };
  }
  if (it.fmt === 'level') {
    const words = it.x.split(/\s+/), t0 = 1.1;
    let read = words.length / 2.7;
    if (o.read && clips.v0) { voice.push({ k: 'v0', at: t0 }); read = d('v0'); }
    const tEnd = t0 + read + .3; sfx.push({ k: 'ding', at: tEnd });
    return { total: Math.max(9, tEnd + 2.8), t0, read, tEnd, words, voice, sfx };
  }
  // say / mist / quiz: think (with a countdown) → reveal with voice
  const s = [], r = [], think = it.fmt === 'quiz' ? 1.9 : 2.3; let t = 0;
  it.rows.forEach((row, i) => {
    const th = i === 0 ? think + .5 : think; s.push(t);
    if (i) sfx.push({ k: 'whoosh', at: t });
    for (let k = 0; k < Math.floor(th); k++) sfx.push({ k: 'tick', at: t + th - 1 - k - .05 });
    const rv = t + th; r.push(rv); sfx.push({ k: 'ding', at: rv }); voice.push({ k: 'v' + i, at: rv + .1 });
    t = rv + (it.fmt === 'quiz' ? Math.max(1.25, d('v' + i) + .55) : Math.max(1.9, d('v' + i) + .85));
  });
  sfx.push({ k: 'shimmer', at: t });
  return { total: t + 2.2, s, r, tEnd: t, voice, sfx };
}

// ---------- drawing ----------
function bg(ctx, P, t) {
  const g = ctx.createLinearGradient(0, 0, W * .3, H); g.addColorStop(0, P.b1); g.addColorStop(1, P.b2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // slow floating colour blobs: the whole frame keeps moving (no static areas at the edges)
  ctx.save(); ctx.globalAlpha = .35;
  P.blob.forEach((c, i) => {
    const x = W * (.2 + .6 * ((i * .37 + .5 + .18 * Math.sin(t * .5 + i * 2.1)) % 1)), y = H * (.15 + .7 * ((i * .29 + .1 + .12 * Math.cos(t * .4 + i)) % 1)), rad = 420 + 60 * Math.sin(t * .7 + i);
    const rg = ctx.createRadialGradient(x, y, 0, x, y, rad); rg.addColorStop(0, c); rg.addColorStop(1, c + '00');
    ctx.fillStyle = rg; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  });
  ctx.restore();
}
function pill(ctx, text, cx, cy, size, fill, ink, padX = 34, h) {
  ctx.save(); ctx.direction = 'rtl'; font(ctx, 800, size, F.ar); const w = ctx.measureText(text).width + padX * 2, hh = h || size * 1.9;
  ctx.fillStyle = fill; rr(ctx, cx - w / 2, cy - hh / 2, w, hh, hh / 2); ctx.fill(); ctx.restore();
  arText(ctx, text, cx, cy + 2, 800, size, F.ar, ink, W - 120); return w;
}
function emoji(ctx, e, x, y, size) { if (!e) return; ctx.save(); ctx.font = `${size}px ${EMO}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(e, x, y); ctx.restore(); }
function brandPill(ctx, P, page) { ctx.save(); ctx.globalAlpha = .92; pill(ctx, page, W / 2, 150, 34, P.card, P.ink, 30, 66); ctx.restore(); }
function enFit(ctx, text, maxW, max, min, w = 800) { return fitSize(ctx, text, w, F.en, max, min, maxW); }
function arFit(ctx, text, maxW, max, min, w = 800) { ctx.direction = 'rtl'; return fitSize(ctx, text, w, F.ar, max, min, maxW); }
function dots(ctx, P, n, cur, y) {
  const gap = 46, x0 = W / 2 + (n - 1) * gap / 2;
  for (let i = 0; i < n; i++) { ctx.fillStyle = i <= cur ? P.acc : P.card; ctx.beginPath(); ctx.arc(x0 - i * gap, y, i === cur ? 13 : 10, 0, 7); ctx.fill(); }
}
function ring(ctx, P, x, y, f, label) {
  ctx.save(); ctx.lineWidth = 14; ctx.strokeStyle = P.card; ctx.beginPath(); ctx.arc(x, y, 62, 0, 7); ctx.stroke();
  ctx.strokeStyle = f > .66 ? BAD : P.acc; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y, 62, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - f)); ctx.stroke(); ctx.restore();
  enText(ctx, label, x, y + 4, 800, 60, F.en, P.ink);
}

function drawList(ctx, t, it, p, P) {
  arText(ctx, `${it.emoji || ''} كلمات ${it.title}`, W / 2, 285, 900, arFit(ctx, `${it.emoji || ''} كلمات ${it.title}`, 900, 92, 56, 900), F.ar, P.ink, 920);
  const endA = eOut(prog(t, p.tEnd, .4));
  ctx.save(); ctx.globalAlpha = 1 - endA; arText(ctx, 'بالإنجليزي — كم وحدة تعرف؟ 🤔', W / 2, 385, 800, 50, F.ar, P.acc, 920); ctx.restore();
  if (endA > 0) { ctx.save(); ctx.globalAlpha = endA; ctx.translate(W / 2, 385); const s = 1 + .04 * Math.sin(t * 6); ctx.scale(s, s); pill(ctx, '📌 احفظ الفيديو — راح تحتاجه!', 0, 0, 44, P.hl, P.hlInk); ctx.restore(); }
  const n = it.rows.length, top = 470, step = Math.min(136, 1090 / n), rh = step - 14;
  it.rows.forEach((r, i) => {
    const y = top + i * step, a = eBack(prog(t, p.at[i], .38)), on = t >= p.at[i] && t < p.at[i] + p.gap[i];
    ctx.save(); ctx.fillStyle = P.card; rr(ctx, 90, y, 900, rh, 30); ctx.fill();
    if (a <= 0) { ctx.globalAlpha = .5; enText(ctx, String(i + 1), W / 2, y + rh / 2 + 3, 800, 48, F.en, P.sub); ctx.restore(); return; }
    if (on) { ctx.strokeStyle = P.acc; ctx.lineWidth = 6; rr(ctx, 90, y, 900, rh, 30); ctx.stroke(); }
    ctx.globalAlpha = clamp(a); ctx.translate((1 - a) * -120, 0);
    emoji(ctx, r.em, 925, y + rh / 2 + 4, Math.min(70, rh * .58));
    const as = arFit(ctx, r.ar, 340, 52, 30); arText(ctx, r.ar, 860, y + rh / 2 + 2, 800, as, F.ar, P.ink, 360, 'right');
    const es = enFit(ctx, r.en, 400, 60, 30); enText(ctx, r.en, 130, y + rh / 2 + 3, 800, es, F.en, P.acc, 'left');
    ctx.restore();
  });
}
function drawLevel(ctx, t, it, p, P) {
  arText(ctx, 'إذا فهمت هذا النص…', W / 2, 320, 900, 76, F.ar, P.ink, 940);
  ctx.save(); ctx.translate(W / 2, 435); const s = 1 + .03 * Math.sin(t * 3); ctx.scale(s, s); pill(ctx, `فمستواك ${it.title} ✅`, 0, 0, 58, P.hl, P.hlInk); ctx.restore();
  // passage card
  const size = it.x.length > 190 ? 52 : it.x.length > 140 ? 56 : 62, maxW = 800, lh = size * 1.55;
  ctx.save(); ctx.direction = 'ltr'; font(ctx, 600, size, F.en);
  const space = ctx.measureText(' ').width, lines = []; let cur = [], cw = 0;
  p.words.forEach((w, i) => { const ww = ctx.measureText(w).width; if (cur.length && cw + space + ww > maxW) { lines.push(cur); cur = []; cw = 0; } cw += (cur.length ? space : 0) + ww; cur.push({ w, ww, i }); });
  if (cur.length) lines.push(cur);
  const ch = lines.length * lh + 90, cy = Math.max(540, 1060 - ch / 2);
  ctx.fillStyle = P.card; rr(ctx, 80, cy, 920, ch, 40); ctx.fill();
  const k = Math.floor(clamp((t - p.t0) / p.read, 0, .9999) * p.words.length), reading = t >= p.t0 && t < p.t0 + p.read;
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  lines.forEach((ln, li) => {
    let x = 140; const y = cy + 45 + lh * (li + .5);
    ln.forEach(({ w, ww, i }) => {
      if (reading && i === k) { ctx.fillStyle = P.hl; rr(ctx, x - 8, y - size * .62, ww + 16, size * 1.24, 12); ctx.fill(); ctx.fillStyle = P.hlInk; }
      else ctx.fillStyle = P.ink;
      ctx.fillText(w, x, y); x += ww + space;
    });
  });
  ctx.restore();
  const a = eOut(prog(t, p.tEnd, .45));
  if (a > 0) { ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - a) * 60); pill(ctx, 'فهمته كله؟ اكتب ✅ أو ❌ بالتعليقات 👇', W / 2, Math.min(1500, cy + ch + 90), 42, P.ink, P.b2); ctx.restore(); }
}
function drawQA(ctx, t, it, p, P) {
  const quiz = it.fmt === 'quiz', mist = it.fmt === 'mist', n = it.rows.length;
  let i = 0; while (i < n - 1 && t >= p.s[i + 1]) i++;
  const r = it.rows[i], s0 = p.s[i], rv = p.r[i];
  // hook (always on screen from frame 0)
  const hook = quiz ? 'ترجمها قبل ما يخلص الوقت ⏱️' : mist ? 'غلط يقع بيه أغلب العرب ❌' : 'كيف تقولها بالإنجليزي؟ 🤔';
  arText(ctx, hook, W / 2, 330, 900, arFit(ctx, hook, 940, 80, 50, 900), F.ar, P.ink, 960);
  dots(ctx, P, n, i, 440);
  const sl = i ? eOut(prog(t, s0, .4)) : 1;
  ctx.save(); ctx.globalAlpha = sl; ctx.translate((1 - sl) * 160, 0);
  if (quiz) {
    emoji(ctx, r.em, W / 2, 690, 220);
    arText(ctx, r.ar, W / 2, 940, 900, arFit(ctx, r.ar, 860, 140, 60, 900), F.ar, P.ink, 900);
  } else {
    ctx.fillStyle = P.card; rr(ctx, 90, 540, 900, mist ? 440 : 420, 44); ctx.fill();
    if (mist) {
      arText(ctx, `بالعربي: ${r.ar}`, W / 2, 625, 700, 44, F.ar, P.sub, 820);
      const es = enFit(ctx, r.no, 760, 92, 44); enText(ctx, r.no, W / 2 + 40, 800, 800, es, F.en, P.ink);
      font(ctx, 800, es, F.en); const tw = ctx.measureText(r.no).width; emoji(ctx, '❌', W / 2 - tw / 2 - 40, 802, 64);
      const st = eInOut(prog(t, rv - .05, .35)); if (st > 0) { ctx.strokeStyle = BAD; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(W / 2 + 40 - tw / 2 - 10, 802); ctx.lineTo(W / 2 + 40 - tw / 2 - 10 + (tw + 20) * st, 802); ctx.stroke(); }
      arText(ctx, 'شنو الصح؟', W / 2, 915, 700, 42, F.ar, P.acc, 820);
    } else {
      arText(ctx, r.ar, W / 2, 755, 900, arFit(ctx, r.ar, 820, 150, 60, 900), F.ar, P.ink, 840);
    }
  }
  // countdown
  const th = rv - s0, f = clamp((t - s0) / th);
  if (t < rv + .25) { ctx.save(); ctx.globalAlpha = 1 - eOut(prog(t, rv, .25)); if (quiz) { ctx.fillStyle = P.card; rr(ctx, 190, 1075, 700, 26, 13); ctx.fill(); ctx.fillStyle = f > .66 ? BAD : P.acc; rr(ctx, 190 + 700 * f, 1075, 700 * (1 - f), 26, 13); ctx.fill(); enText(ctx, String(Math.max(1, Math.ceil(th - (t - s0)))), W / 2, 1180, 800, 70, F.en, P.ink); } else ring(ctx, P, W / 2, mist ? 1110 : 1090, f, String(Math.max(1, Math.ceil(th - (t - s0))))); ctx.restore(); }
  // reveal
  const a = eBack(prog(t, rv, .45));
  if (a > 0) {
    const y = quiz ? 1140 : mist ? 1150 : 1110, es = enFit(ctx, r.en, mist ? 700 : 760, quiz ? 112 : 92, 44);
    font(ctx, 800, es, F.en); const ew = ctx.measureText(r.en).width, ic = mist ? es * .9 + 20 : 0, tw = Math.min(980, ew + ic + 110), hh = es * 1.7;
    ctx.save(); ctx.translate(W / 2, y + hh / 2); ctx.scale(.7 + .3 * a, .7 + .3 * a); ctx.globalAlpha = clamp(a);
    ctx.fillStyle = mist ? GOOD : P.hl; rr(ctx, -tw / 2, -hh / 2, tw, hh, hh / 2); ctx.fill();
    enText(ctx, r.en, ic / 2, 4, 800, es, F.en, mist ? '#FFFFFF' : P.hlInk);
    if (mist) emoji(ctx, '✅', ic / 2 - ew / 2 - es * .45 - 10, 6, es * .8);
    ctx.restore();
  }
  ctx.restore();
  // ending
  const e = eOut(prog(t, p.tEnd, .4));
  if (e > 0) {
    ctx.save(); ctx.globalAlpha = e; ctx.translate(0, (1 - e) * 60);
    pill(ctx, quiz ? `كم وحدة عرفت من ${n}؟ اكتبها بالتعليقات 👇` : '📌 احفظ الفيديو حتى ترجعله', W / 2, 1480, 46, P.ink, P.b2);
    ctx.restore();
  }
}
export function drawViral(ctx, t, it, p, o) {
  const P = PAL[(o.look ?? 0) % PAL.length];
  const frame = tt => {
    bg(ctx, P, tt); brandPill(ctx, P, o.page || '');
    if (it.fmt === 'list') drawList(ctx, tt, it, p, P);
    else if (it.fmt === 'level') drawLevel(ctx, tt, it, p, P);
    else drawQA(ctx, tt, it, p, P);
  };
  frame(t);
  // seamless loop: the last 0.35 s dissolve into frame 0
  const lf = prog(t, p.total - .35, .35);
  if (lf > 0) { ctx.save(); ctx.globalAlpha = eInOut(lf); frame(0); ctx.restore(); }
  // thin progress line at the very top
  ctx.fillStyle = P.acc; ctx.globalAlpha = .9; ctx.fillRect(0, 0, W * clamp(t / p.total), 8); ctx.globalAlpha = 1;
}

// ---------- post text ----------
const TAGS = ['#تعلم_الانجليزية', '#انگليزي', '#LearnEnglish', '#EnglishVocabulary', '#نطق', '#fyp'];
export function makePostV(it, page, v = 0) {
  const sh = (arr, k = 0) => arr[(v + k) % arr.length], follow = `✅ تابعوا ${page} حتى توصلكم كلمات جديدة كل يوم`;
  const tag = '#' + (it.title || '').replace(/\s+/g, '_');
  if (it.fmt === 'list') return [sh([`${it.emoji} كلمات ${it.title} بالإنگليزي — كم وحدة كنت تعرف؟ 🤔`, `📌 احفظ هذا الفيديو: كلمات ${it.title} ${it.emoji}`, `${it.emoji} أهم كلمات ${it.title} اللي تحتاجها بالإنگليزي`]), '',
    ...it.rows.map(r => `${r.em || '🔹'} ${r.en} = ${r.ar}`), '', sh(['💬 اكتب بالتعليقات كم وحدة كنت تعرف من 8', '💬 شنو الموضوع اللي تريدونه بالفيديو الجاي؟ اكتبوه بالتعليقات 👇', '💬 اكتب رقمك من 8 بالتعليقات 👇']), '📌 احفظ المنشور حتى ترجعله', follow, '', [...TAGS, tag].join(' ')].join('\n');
  if (it.fmt === 'say') return [sh(['🤔 كيف تقولها بالإنگليزي؟', '🗣️ عبارات نحچيها كل يوم… هاي ترجمتها الطبيعية', '😎 احچي مثل أهل اللغة: 3 عبارات يومية']), '',
    ...it.rows.map(r => `🔸 ${r.ar} = ${r.en}`), '', sh(['💬 شنو العبارة اللي تريدون نترجمها بالفيديو الجاي؟ اكتبوها بالتعليقات 👇', '💬 جرّبوا تستعملون وحدة منها بجملة بالتعليقات 👇']), '📌 احفظ الفيديو حتى ترجعله', follow, '', [...TAGS, '#عبارات_انجليزية'].join(' ')].join('\n');
  if (it.fmt === 'mist') return [sh(['❌ غلط يقع بيه أغلب العرب بالإنگليزي!', '🚫 بطّل تقولها هيچ… والصح هو 👇', '⚠️ أخطاء شائعة لازم تصححها']), '',
    ...it.rows.map(r => `❌ ${r.no}\n✅ ${r.en}`), '', '💬 منو كان يقولها غلط؟ اعترفوا بالتعليقات 😂', '🤝 شاركوها ويه صديق يحتاجها', follow, '', [...TAGS, '#أخطاء_شائعة'].join(' ')].join('\n');
  if (it.fmt === 'quiz') return [sh([`⏱️ تحدّي: ترجم ${it.rows.length} كلمات قبل ما يخلص الوقت!`, `🧠 كم وحدة تعرف؟ ${it.rows.length} كلمات عن ${it.title}`, '🔥 اختبر نفسك بسرعة — وكتب نتيجتك']), '', `💬 اكتب نتيجتك من ${it.rows.length} بالتعليقات 👇`, '🤝 تحدّى صديقك وشوف منو أشطر', follow, '', [...TAGS, '#تحدي', tag].join(' ')].join('\n');
  return [sh([`🧠 إذا فهمت هذا النص فمستواك ${it.title} ✅`, `📖 اختبر مستواك: هذا نص بمستوى ${it.title}`, `🎯 فهمته كله؟ إذن مستواك ${it.title}`]), '', '💬 اكتب بالتعليقات: فهمته كله ✅ لو لا ❌', '🔁 عيده مرة ثانية إذا ما لحقت', '🤝 أرسله لصديق واختبر مستواه', follow, '', [...TAGS, '#اختبر_مستواك', `#${it.title}`].join(' ')].join('\n');
}

// ---------- UI ----------
// deps: {toast, page(), dialect(txt), voice(text) → Promise<AudioBuffer|null>, saveFile(name, blob, share, text), canAI, work(f,label)}
export function mountViral(root, deps) {
  const $ = s => root.querySelector(s);
  const st = (() => { try { return JSON.parse(localStorage.getItem('nutq.viral') || '{}'); } catch (e) { return {}; } })();
  const S = Object.assign({ fmt: 'list', music: 'upbeat', vol: .55, look: 0, read: false, used: [] }, st);
  const save = () => { try { localStorage.setItem('nutq.viral', JSON.stringify(S)); } catch (e) { } };
  const used = new Set(S.used);
  root.innerHTML = `
  <h2>🔥 الرائج — صيغ مجرّبة وصلت ملايين المشاهدات</h2>
  <p class="hint">حلّلنا أكثر الريلز العربية انتشارًا بتعليم الإنجليزي: الناجحة تعلّم كلمات يومية سهلة، تبدأ بجملة جذب من أول ثانية، قصيرة (10–17 ثانية) وتتكرر بلا قطع. اختر صيغة، والمحتوى جاهز — تقدر تعدّله.</p>
  <div class="styles" id="vFmts"></div>
  <div class="vwrap">
    <div class="vside">
      <h3>المحتوى</h3>
      <div class="row"><select id="vItem" aria-label="المحتوى" style="flex:1;min-height:44px;border-radius:12px;padding:6px 10px"></select><button class="btn sm" id="vNext">🎲 غيره</button></div>
      <label class="f" style="margin-top:10px"><span id="vEditL">عدّل (كل سطر: إنجليزي = عربي = إيموجي)</span><textarea id="vEdit" dir="auto" style="width:100%;min-height:170px;border-radius:12px;border:1px solid var(--line);padding:10px;font-size:15px;line-height:1.7;background:var(--bg)"></textarea></label>
      <div class="row" style="margin-top:8px">
        <label class="f" style="flex:1"><span>الموسيقى</span><select id="vMusic" style="width:100%;min-height:44px;border-radius:12px;padding:6px 10px"></select></label>
        <button class="btn sm" id="vLook">🎨 شكل آخر</button>
      </div>
      <label class="row note" id="vReadL" style="margin-top:6px"><input type="checkbox" id="vRead"> اقرأ النص بصوت (الأفضل: موسيقى فقط)</label>
      <p class="note" id="vVoiceNote"></p>
    </div>
    <div class="vstage">
      <div class="phone"><canvas id="vCv" width="1080" height="1920"></canvas></div>
      <div class="row" style="justify-content:center"><button class="btn sm main" id="vPlay">▶ تشغيل المعاينة</button><button class="btn sm dark" id="vMake">أنتج الفيديو</button><button class="btn sm" id="vStop" hidden>إيقاف</button></div>
      <div class="status" id="vSt" hidden><span id="vStT"></span><div class="meter"><i id="vBar"></i></div></div>
    </div>
  </div>
  <h3>فيديوهات الرائج الجاهزة</h3>
  <div class="results" id="vRes"><div class="empty">ستظهر هنا الفيديوهات مع منشوراتها.</div></div>`;
  const cv = $('#vCv'), ctx = cv.getContext('2d');
  let it = null, seed = 0, playing = null, abort = null;
  const clipCache = new Map();
  const key = (fmt, id) => fmt + ':' + id;
  function renderFmts() {
    $('#vFmts').innerHTML = ORDER.map(k => `<button class="st" data-f="${k}" aria-pressed="${S.fmt === k}"><strong>${FORMATS[k].name}</strong><span class="badge">${FORMATS[k].badge}</span><small>${FORMATS[k].desc}</small></button>`).join('');
  }
  function renderItems(pickId) {
    const fmt = S.fmt, pack = packOf(fmt);
    const label = x => fmt === 'level' ? `${x.lv} — ${x.x.slice(0, 38)}…` : fmt === 'list' || fmt === 'quiz' ? `${x.e} ${x.t}` : `${x.t}: ${x.items[0][0]}…`;
    $('#vItem').innerHTML = pack.map(x => `<option value="${x.id}">${used.has(key(fmt, x.id)) ? '✓ ' : ''}${label(x)}</option>`).join('');
    const id = pickId || (pack.find(x => !used.has(key(fmt, x.id))) || pack[0]).id;
    $('#vItem').value = id; load(id);
  }
  function load(id) {
    const src = packOf(S.fmt).find(x => x.id === id) || packOf(S.fmt)[0];
    it = itemFrom(S.fmt, src, seed); $('#vEdit').value = toText(it);
    $('#vEditL').textContent = S.fmt === 'level' ? 'عدّل النص الإنجليزي' : S.fmt === 'say' ? 'عدّل (كل سطر: عربي = English)' : S.fmt === 'mist' ? 'عدّل (كل سطر: عربي = الغلط = الصح)' : 'عدّل (كل سطر: إنجليزي = عربي = إيموجي)';
    $('#vReadL').hidden = S.fmt !== 'level';
    still();
  }
  const opts = () => ({ page: deps.page(), look: S.look, read: S.read });
  async function clipsFor(x, msg) {
    const out = {}, lines = x.fmt === 'level' ? (S.read ? [x.x] : []) : spoken(x);
    for (let i = 0; i < lines.length; i++) {
      msg?.(`تجهيز الصوت ${i + 1}/${lines.length}…`);
      const k = lines[i]; if (!clipCache.has(k)) clipCache.set(k, await deps.voice(k).catch(() => null));
      const b = clipCache.get(k); if (b) out['v' + i] = b;
    }
    return out;
  }
  function still() {
    if (!it) return; const p = planViral(it, {}, opts());
    const t = it.fmt === 'list' ? p.at[Math.min(4, p.at.length - 1)] + .6 : it.fmt === 'level' ? p.t0 + p.read * .4 : p.r[0] + .7;
    drawViral(ctx, t, it, p, opts());
  }
  async function prepare(msg) {
    await loadFonts(); const clips = await clipsFor(it, msg), p = planViral(it, clips, opts());
    msg?.('مزج الموسيقى…'); const mix = await renderMix(p, clips, S.music, S.vol); return { p, mix };
  }
  function stop() { if (!playing) return; try { playing.src?.stop(); playing.ac.close(); } catch (e) { } playing = null; $('#vPlay').textContent = '▶ تشغيل المعاينة'; still(); }
  root.addEventListener('click', async ev => {
    const f = ev.target.closest('[data-f]')?.dataset.f;
    if (f) { stop(); S.fmt = f; save(); renderFmts(); renderItems(); return; }
  });
  $('#vItem').addEventListener('change', () => { stop(); load($('#vItem').value); });
  $('#vNext').addEventListener('click', () => { stop(); const pack = packOf(S.fmt), i = pack.findIndex(x => x.id === it.id); seed++; const fresh = pack.filter(x => !used.has(key(S.fmt, x.id)) && x.id !== it.id); const nx = fresh.length ? fresh[Math.floor(Math.random() * fresh.length)] : pack[(i + 1) % pack.length]; $('#vItem').value = nx.id; load(nx.id); });
  $('#vLook').addEventListener('click', () => { S.look = (S.look + 1) % PAL.length; save(); still(); });
  $('#vEdit').addEventListener('input', () => { it = fromText(it, $('#vEdit').value); still(); });
  $('#vMusic').innerHTML = Object.entries(MUSIC).map(([k, m]) => `<option value="${k}">${m.name}</option>`).join(''); $('#vMusic').value = S.music;
  $('#vMusic').addEventListener('change', () => { S.music = $('#vMusic').value; save(); });
  $('#vRead').checked = S.read; $('#vRead').addEventListener('change', () => { S.read = $('#vRead').checked; save(); });
  $('#vPlay').addEventListener('click', async () => {
    if (playing) return stop();
    if (!valid()) return;
    const ac = new AudioContext(); playing = { ac }; $('#vPlay').textContent = '■ إيقاف';
    try {
      const r = await prepare(m => $('#vPlay').textContent = m); if (!playing || playing.ac !== ac) return;
      $('#vPlay').textContent = '■ إيقاف';
      const src = ac.createBufferSource(); src.buffer = r.mix; src.connect(ac.destination); const t0 = ac.currentTime + .05; src.start(t0); playing.src = src;
      const loop = () => { if (!playing || playing.ac !== ac) return; const t = ac.currentTime - t0; drawViral(ctx, Math.max(0, t), it, r.p, opts()); if (t < r.p.total) requestAnimationFrame(loop); else stop(); };
      loop();
    } catch (err) { console.error(err); stop(); deps.toast('تعذّرت المعاينة'); }
  });
  function valid() {
    if (it.fmt === 'level' ? it.x.split(/\s+/).length < 8 : !it.rows.length) { deps.toast('المحتوى ناقص — راجع مربع التعديل'); return false; }
    return true;
  }
  $('#vStop').addEventListener('click', () => abort?.abort());
  $('#vMake').addEventListener('click', async () => {
    if (!valid()) return; stop();
    const x = it, look = S.look, sEl = $('#vSt'), txt = $('#vStT'), bar = $('#vBar');
    sEl.hidden = false; bar.style.width = '0%'; $('#vMake').disabled = true; $('#vStop').hidden = false; abort = new AbortController();
    const msg = m => txt.textContent = m;
    try {
      const r = await prepare(msg); msg('رسم وترميز الفيديو…');
      const o = { page: deps.page(), look, read: S.read }, draw = (c, t) => drawViral(c, t, x, r.p, o);
      const onP = f => { bar.style.width = (f * 100).toFixed(1) + '%'; deps.work?.(f); };
      let out;
      if (exportSupport()) { try { out = await encodeVideo(cv, draw, r.mix, r.p.total, onP, abort.signal); } catch (err) { if (err?.message === 'cancelled') throw err; console.warn(err); msg('طريقة بديلة (وقت حقيقي)…'); out = await recordVideo(cv, draw, r.mix, r.p.total, onP); } }
      else { msg('تسجيل الفيديو (وقت حقيقي)…'); out = await recordVideo(cv, draw, r.mix, r.p.total, onP); }
      used.add(key(x.fmt, x.id)); S.used = [...used]; save();
      addResult(x, out, r.p.total); msg(`جاهز ✓ (${(out.blob.size / 1048576).toFixed(1)} ميجابايت)`);
      S.look = (S.look + 1) % PAL.length; save(); // next video gets a different look
      const cur = $('#vItem').value; renderItems(cur);
    } catch (err) { if (err?.message === 'cancelled') msg('أُوقف'); else { console.error(err); msg('تعذّر الإنتاج. جرّب مرة ثانية.'); } }
    finally { $('#vMake').disabled = false; $('#vStop').hidden = true; abort = null; deps.work?.(null); still(); }
  });
  function addResult(x, out, dur) {
    const box = $('#vRes'); box.querySelector('.empty')?.remove();
    const url = URL.createObjectURL(out.blob), name = `nutq-${x.fmt}-${x.id}-${Date.now() % 100000}.${out.ext}`;
    const el = document.createElement('div'); el.className = 'res';
    el.innerHTML = `<video controls playsinline preload="metadata"></video><div style="display:grid;gap:8px"><h4 style="font-family:Cairo;direction:rtl;text-align:start"></h4><div class="note"></div>
    <div class="row"><button class="btn main sm" data-a="dl">تنزيل الفيديو</button>${deps.native ? '<button class="btn sm" data-a="share">مشاركة</button>' : ''}<button class="btn dark sm" data-a="copy">نسخ المنشور</button><button class="btn sm" data-a="again">صياغة أخرى</button></div><textarea aria-label="نص المنشور"></textarea></div>`;
    el.querySelector('video').src = url;
    el.querySelector('h4').textContent = `${FORMATS[x.fmt].name} — ${x.title}`;
    el.querySelector('.note').textContent = `${dur.toFixed(1)} ثانية · ${out.ext.toUpperCase()} ${out.size} · انشره بأول ساعة من نشاط متابعينك، وثبّت أول تعليق`;
    const ta = el.querySelector('textarea'); let v = 0; ta.value = deps.dialect(makePostV(x, deps.page(), v));
    el.addEventListener('click', async ev => {
      const a = ev.target.closest('[data-a]')?.dataset.a; if (!a) return;
      if (a === 'dl') deps.saveFile(name, out.blob, false, '', url);
      else if (a === 'share') deps.saveFile(name, out.blob, true, ta.value, url);
      else if (a === 'copy') { try { await navigator.clipboard.writeText(ta.value); deps.toast('نُسخ المنشور'); } catch (e) { ta.select(); deps.toast('حدّد النص وانسخه يدويًا'); } }
      else if (a === 'again') { v++; ta.value = deps.dialect(makePostV(x, deps.page(), v)); }
    });
    box.prepend(el);
  }
  const vn = () => { $('#vVoiceNote').textContent = deps.voiceReady() ? '🔊 الصوت الإنجليزي: محرك الصوت الطبيعي جاهز.' : '🔊 للصوت الإنجليزي الأوضح حمّل «محرك الصوت» من تبويب النمط (مرة وحدة). بدونه يُستخدم صوت الهاتف.'; };
  renderFmts(); renderItems(); vn();
  loadFonts().then(still);
  return { refresh() { vn(); still(); }, stop };
}
