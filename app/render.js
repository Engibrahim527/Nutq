// Nutq Studio — render engine: scenes (Canvas 2D), audio mix (WebAudio), encoder (WebCodecs → MP4)
export const W = 1080, H = 1920, FPS = 30, SR = 48000;

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const prog = (t, a, d) => clamp((t - a) / d);
const eOut = x => 1 - (1 - x) ** 3;
const eBack = x => { const c = 1.70158, c3 = c + 1; return 1 + c3 * (x - 1) ** 3 + c * (x - 1) ** 2; };
const eInOut = x => x < .5 ? 4 * x ** 3 : 1 - ((-2 * x + 2) ** 3) / 2;

import { STYLE10, makePlan10, draw10 } from './styles10.js';
import { STYLE2, makePlan2, draw2 } from './styles2.js';
import { STYLE3, makePlan3, draw3 } from './styles3.js';
export { clamp, prog, eOut, eBack, eInOut, font, fitSize, wrap, rr, arText, enText, arBlock, targetSpans, enSentence, enSentenceHand, drawQ, mix, shortMeaning };

export const POS_AR = { noun: 'اسم', verb: 'فعل', adj: 'صفة', adv: 'ظرف', phrasal: 'فعل مركّب' };
export const POS_EN = { noun: 'noun', verb: 'verb', adj: 'adjective', adv: 'adverb', phrasal: 'phrasal verb' };

export const THEMES = {
  paper: { name: 'ورق القاموس', bg: '#FFFFFF', ink: '#15151C', sub: '#5D6272', hl: '#FFE14D', acc: '#D7263D', card: '#F3F3F6', line: 'rgba(0,0,0,.05)' },
  night: { name: 'ليلي', bg: '#0F1124', ink: '#FFFFFF', sub: '#A8AEC6', hl: '#FFD93D', acc: '#FF5A76', card: '#1C1F3A', line: 'rgba(255,255,255,.04)' },
  red: { name: 'أحمر نُطق', bg: '#D7263D', ink: '#FFFFFF', sub: '#FFE0E4', hl: '#FFE14D', acc: '#FFFFFF', card: 'rgba(0,0,0,.16)', line: 'rgba(255,255,255,.06)' },
  ocean: { name: 'محيط', bg: '#0B4F6C', ink: '#FFFFFF', sub: '#C4E7F2', hl: '#FFE14D', acc: '#FF9B71', card: 'rgba(255,255,255,.10)', line: 'rgba(255,255,255,.05)' },
  mint: { name: 'نعناع', bg: '#E7FBF1', ink: '#0B3B2E', sub: '#4A786A', hl: '#FFE14D', acc: '#00936B', card: '#FFFFFF', line: 'rgba(0,0,0,.05)' },
};
export const BOARDS = {
  chalk: { name: 'سبورة طباشير', wall: '#EFE4D3', floor: '#C9B79C', board: '#1F3D33', frame: '#8A5A2E', ink: '#F4F1E8', ink2: '#FFE38A', ink3: '#9FE0C2', sub: '#BFD3C9' },
  white: { name: 'سبورة بيضاء', wall: '#DDE7F0', floor: '#9FB0C0', board: '#FBFCFD', frame: '#B9C2CC', ink: '#1C2B4A', ink2: '#D7263D', ink3: '#1E7F5C', sub: '#5B6B85' },
};

export const F = {
  en: '"Poppins", "Noto Sans", sans-serif',
  ipa: '"Noto Sans", "Poppins", sans-serif',
  ar: '"Cairo", "Noto Sans Arabic", sans-serif',
  hand: '"Patrick Hand", "Poppins", sans-serif',
  serif: '"Noto Serif", Georgia, serif',
};

export async function loadFonts() {
  const specs = [
    ['800 120px Poppins', 'Abc'], ['600 60px Poppins', 'Abc'], ['500 60px "Noto Sans"', 'əˈʌʃθðŋ'],
    ['900 80px Cairo', 'نُطق'], ['700 60px Cairo', 'نُطق'], ['600 50px Cairo', 'نُطق'], ['400 60px "Patrick Hand"', 'Abc'], ['700 60px "Noto Serif"', 'Abcə'], ['italic 400 40px "Noto Serif"', 'adjəˈ'],
  ];
  try { await Promise.all(specs.map(([f, s]) => document.fonts.load(f, s))); } catch (e) { }
}

// ---------- text helpers ----------
function font(ctx, w, size, fam) { ctx.font = `${w} ${size}px ${fam}`; }
function fitSize(ctx, text, w, fam, max, min, maxW) {
  let s = max; font(ctx, w, s, fam);
  while (s > min && ctx.measureText(text).width > maxW) { s -= 4; font(ctx, w, s, fam); }
  return s;
}
function wrap(ctx, text, maxW) {
  const words = String(text).split(/\s+/).filter(Boolean), lines = []; let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function arText(ctx, text, x, y, w, size, fam, color, maxW, align = 'center') {
  ctx.save(); ctx.direction = 'rtl'; ctx.textAlign = align; ctx.textBaseline = 'middle';
  font(ctx, w, size, fam); ctx.fillStyle = color; ctx.fillText(text, x, y, maxW); ctx.restore();
}
function enText(ctx, text, x, y, w, size, fam, color, align = 'center') {
  ctx.save(); ctx.direction = 'ltr'; ctx.textAlign = align; ctx.textBaseline = 'middle';
  font(ctx, w, size, fam); ctx.fillStyle = color; ctx.fillText(text, x, y); ctx.restore();
}
// wrapped Arabic block, returns height
function arBlock(ctx, text, cx, top, w, size, fam, color, maxW, lh = 1.45, alpha = 1) {
  ctx.save(); ctx.direction = 'rtl'; font(ctx, w, size, fam);
  const lines = wrap(ctx, text, maxW); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = color; ctx.globalAlpha *= alpha;
  lines.forEach((l, i) => ctx.fillText(l, cx, top + size * lh * (i + .5)));
  ctx.restore(); return lines.length * size * lh;
}
// stem matching for highlighting the target word inside the example
function targetSpans(sentence, word) {
  const toks = String(sentence).split(/(\s+)/), parts = word.toLowerCase().split(/\s+/);
  const clean = s => s.toLowerCase().replace(/[^a-z']/g, '');
  const stem = s => s.length > 4 ? s.slice(0, s.length - (s.endsWith('e') || s.endsWith('y') ? 1 : 2)) : s;
  const words = toks.filter(t => !/^\s+$/.test(t));
  const hit = new Set();
  for (let i = 0; i < words.length; i++) {
    const c = clean(words[i]);
    if (!c) continue;
    const p0 = parts[0], irregular = { give: 'gave', come: 'came', run: 'ran', find: 'found', take: 'took', break: 'broke', catch: 'caught', get: 'got', put: 'put', show: 'show', oversleep: 'overslept', overcome: 'overcame', forgive: 'forgave', lend: 'lent', hang: 'hung' };
    if (c.startsWith(stem(p0)) || (irregular[p0] && c.startsWith(irregular[p0]))) {
      hit.add(i);
      for (let k = 1; k < parts.length && i + k < words.length; k++) hit.add(i + k);
      if (parts.length === 1) continue;
      break;
    }
  }
  return { words, hit };
}
function enSentence(ctx, sentence, word, cx, top, size, color, hl, hlInk, maxW, reveal = 1) {
  ctx.save(); ctx.direction = 'ltr'; font(ctx, 600, size, F.en); ctx.textBaseline = 'middle';
  const { words, hit } = targetSpans(sentence, word);
  const space = ctx.measureText(' ').width, lines = []; let cur = [], cw = 0;
  words.forEach((w, i) => {
    const ww = ctx.measureText(w).width;
    if (cur.length && cw + space + ww > maxW) { lines.push({ cur, cw }); cur = []; cw = 0; }
    cw += (cur.length ? space : 0) + ww; cur.push({ w, ww, i });
  });
  if (cur.length) lines.push({ cur, cw });
  const lh = size * 1.5;
  lines.forEach((ln, li) => {
    let x = cx - ln.cw / 2; const y = top + lh * (li + .5);
    ln.cur.forEach(({ w, ww, i }) => {
      if (hit.has(i)) { ctx.fillStyle = hl; rr(ctx, x - 8, y - size * .62, (ww + 16) * reveal, size * 1.24, 10); ctx.fill(); ctx.fillStyle = hlInk; }
      else ctx.fillStyle = color;
      ctx.textAlign = 'left'; ctx.fillText(w, x, y); x += ww + space;
    });
  });
  ctx.restore(); return lines.length * lh;
}

// ---------- shared pieces ----------
function brand(ctx, th, page, t) {
  const a = eOut(prog(t, 0, .5));
  ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - a) * -30);
  font(ctx, 800, 40, F.ar); ctx.direction = 'rtl';
  const tw = ctx.measureText(page).width + 80;
  ctx.fillStyle = th.ink === '#FFFFFF' ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.06)'; rr(ctx, W / 2 - tw / 2, 120, tw, 76, 38); ctx.fill();
  arText(ctx, page, W / 2, 160, 800, 40, F.ar, th.ink, 900);
  ctx.restore();
}
function progressBar(ctx, color, t, total) {
  ctx.fillStyle = color; ctx.globalAlpha = .9; ctx.fillRect(0, 0, W * clamp(t / total), 10); ctx.globalAlpha = 1;
}
function ruled(ctx, th, t) {
  ctx.strokeStyle = th.line; ctx.lineWidth = 3; const off = (t * 12) % 90;
  for (let y = -90 + off; y < H; y += 90) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
}
function speaker(ctx, x, y, color, level) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-26, -12); ctx.lineTo(-12, -12); ctx.lineTo(6, -28); ctx.lineTo(6, 28); ctx.lineTo(-12, 12); ctx.lineTo(-26, 12); ctx.closePath(); ctx.fill();
  for (let i = 1; i <= 2; i++) { ctx.globalAlpha = clamp(level * 3 - (i - 1) * .4, .25, 1); ctx.beginPath(); ctx.arc(8, 0, 14 + i * 13, -0.9, 0.9); ctx.stroke(); }
  ctx.restore();
}
function cta(ctx, th, t, at, line1, line2, dark) {
  const a = eOut(prog(t, at, .5)); if (a <= 0) return;
  const y = 1500 + (1 - a) * 260;
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = dark ? '#15151C' : th.acc === '#FFFFFF' ? '#15151C' : th.acc; rr(ctx, 90, y, 900, 210, 40); ctx.fill();
  arText(ctx, line1, W / 2, y + 72, 900, 50, F.ar, '#FFFFFF', 820);
  arText(ctx, line2, W / 2, y + 146, 600, 38, F.ar, 'rgba(255,255,255,.85)', 820);
  ctx.restore();
}
function wordBox(ctx, th, word, cx, cy, t, at, qAt, qOutAt) {
  // highlighted word with marker sweep + popping question mark
  const sw = eInOut(prog(t, at, .45));
  const size = fitSize(ctx, word, 800, F.en, 150, 64, 780);
  const tw = ctx.measureText(word).width, bw = tw + 80, bh = size * 1.25;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.025);
  if (sw > 0) { ctx.fillStyle = th.hl; rr(ctx, -bw / 2, -bh / 2, bw * sw, bh, 24); ctx.fill(); }
  const ta = eBack(prog(t, at + .15, .45));
  if (ta > 0) { ctx.globalAlpha = clamp(ta); ctx.scale(.6 + .4 * ta, .6 + .4 * ta); enText(ctx, word, 0, 6, 800, size, F.en, '#15151C'); }
  ctx.restore();
  // question mark bubble
  const q = eBack(prog(t, qAt, .4)), qo = qOutAt ? eOut(prog(t, qOutAt, .35)) : 0;
  if (q > 0 && qo < 1) {
    const x = cx + bw / 2 - 10, y = cy - bh / 2 - 10, s = q * (1 - qo);
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 5) * .12); ctx.scale(s, s);
    ctx.fillStyle = th.acc === '#FFFFFF' ? '#15151C' : th.acc; ctx.beginPath(); ctx.arc(0, 0, 62, 0, 7); ctx.fill();
    enText(ctx, '?', 0, 6, 800, 84, F.en, '#FFFFFF'); ctx.restore();
  }
  return { bw, bh, size };
}

// ---------- plans ----------
// clips: {w: seconds, s: seconds}. Returns {total, voice:[{k,at}], sfx:[{k,at,d}], ...times}
export const MIN_LEN = 15, COUNT = 5;
// push every time in the plan that is after `at` later by d seconds (the scene holds in between)
export function stretch(p, at, d) {
  const sh = x => x > at ? x + d : x;
  for (const k in p) {
    if (k === 'cut' || k === 'style' || k === 'v' || k === 'n') continue;
    const v = p[k];
    if (typeof v === 'number') p[k] = sh(v);
    else if (Array.isArray(v)) v.forEach((x, i) => { if (typeof x === 'number') v[i] = sh(x); else if (x && typeof x === 'object') for (const kk of ['at', 'end', 'arAt']) if (typeof x[kk] === 'number') x[kk] = sh(x[kk]); });
  }
}
// when the Arabic meaning appears on screen, per style
const MEAN_AT = { quiz: 'tReveal', teacher: 'tMean', m_macro: 'tMean', m_cyber: 'tMean', m_slate: 'tMean', m_gold: 'tMean', m_desk: 'tMean', m_manu: 'tMean', i_guess: 'tCard', i_blank: 'tCard', i_tf: 'tReveal', i_use: 'tPron', t_stop: 'tMean' };
const voiceEnd = (p, clips, from) => { let at = from; for (const v of p.voice) { const d = clips[v.k] || 0; if (v.at <= at && v.at + d > at - .15) at = v.at + d + .2; } return at; };
export function makePlan(style, entry, clips, o) {
  const p = basePlan(style, entry, clips, o);
  if (style === 'c_duo' || style === 't_level' || style === 't_rapid') return p;
  // speak the Arabic meaning as it appears
  const mk = MEAN_AT[style];
  if (clips.a && mk && p[mk] != null) { const at = voiceEnd(p, clips, p[mk] + .3); stretch(p, at - .01, clips.a + .45); p.voice.push({ k: 'a', at }); p.tArEnd = at + clips.a + .2; }
  // never shorter than MIN_LEN: half the extra time lingers on the meaning, the rest on the closing card
  if (p.total < MIN_LEN) {
    const d = MIN_LEN - p.total, hold = p.tArEnd ?? (style === 'f_fast' ? p.tMean + 1 : null);
    if (hold != null && hold < p.total - .5) { stretch(p, hold, d / 2); stretch(p, p.total - .6, d - d / 2); }
    else spreadPad(p, clips, d);
    p.total = Math.max(p.total, MIN_LEN);
  }
  return p;
}
// no meaning on screen (the guessing styles): longer thinking pauses after each spoken line
function spreadPad(p, clips, d) {
  const ends = [...new Set(p.voice.map(v => +(v.at + (clips[v.k] || 1) + .05).toFixed(3)))].filter(x => x < p.total - .3).sort((a, b) => b - a);
  const pts = [p.total - .6, ...ends], each = d / pts.length;
  pts.forEach(x => stretch(p, x, each));
}
function basePlan(style, entry, clips, o) {
  if (STYLE10[style]) return makePlan10(style, entry, clips, o);
  if (STYLE2[style]) return makePlan2(style, entry, clips, o);
  if (STYLE3[style]) return makePlan3(style, entry, clips, o);
  const w = clips.w || 1, s = clips.s || 3, ex = o.example !== false && entry.ex && style !== 'dict';
  const p = { style, voice: [], sfx: [] };
  if (style === 'quiz') {
    p.tWord = .5; p.voice.push({ k: 'w', at: .9 }); p.sfx.push({ k: 'whoosh', at: .4 });
    p.tQ = 1.0 + w; p.tOpt = p.tQ + .3;
    [0, 1, 2].forEach(i => p.sfx.push({ k: 'pop', at: p.tOpt + i * .25 }));
    p.tCount = p.tOpt + 1.0;
    for (let i = 0; i < COUNT; i++) p.sfx.push({ k: 'tick', at: p.tCount + i });
    p.tReveal = p.tCount + COUNT; p.sfx.push({ k: 'ding', at: p.tReveal });
    p.voice.push({ k: 'w', at: p.tReveal + .25 });
    let t = p.tReveal + .25 + w + .5;
    if (ex) { p.tEx = t; p.sfx.push({ k: 'whoosh', at: t - .15 }); p.voice.push({ k: 's', at: t + .4 }); t += .4 + s + .6; }
    p.tCta = t; p.sfx.push({ k: 'rise', at: t - .1 }); p.total = t + 2.0;
  } else if (style === 'dict') {
    // guess-the-meaning: dictionary close-up, word highlighted, red 3D question mark; the meaning is never shown
    p.tWord = .3; p.sfx.push({ k: 'whoosh', at: .25 });
    p.tQ = .85; p.sfx.push({ k: 'pop', at: .95 });
    p.voice.push({ k: 'w', at: 1.1 });
    let t = 1.1 + w + .7; p.voice.push({ k: 'w', at: t });
    t += w + .6;
    if (o.shot2 !== false) { p.t2 = t; p.sfx.push({ k: 'whoosh', at: t - .1 }); p.voice.push({ k: 'w', at: t + .45 }); t += .45 + w + .8; }
    if (o.guess) { p.tCta = t; p.sfx.push({ k: 'rise', at: t - .1 }); t += 1.8; } else t += .3;
    p.total = t;
  } else {
    // teacher: Arabic meaning big on the board, the English word under it with a question mark
    p.tMean = .4; p.sfx.push({ k: 'pop', at: .45 });
    p.tWord = 1.0; p.sfx.push({ k: 'chalk', at: 1.0, d: .9 });
    p.tQ = 1.9; p.voice.push({ k: 'w', at: 1.3 });
    p.tPron = 1.3 + w + .4; p.voice.push({ k: 'w', at: p.tPron + .25 });
    let t = p.tPron + .25 + w + .7;
    if (ex) { p.tEx = t; p.sfx.push({ k: 'chalk', at: t - .1, d: .7 }); p.voice.push({ k: 's', at: t + .5 }); t += .5 + s + .7; }
    if (o.guess) { p.tCta = t; p.sfx.push({ k: 'rise', at: t - .1 }); t += 2.0; } else t += .4;
    p.total = t;
  }
  return p;
}

// ---------- scenes ----------
export function drawFrame(ctx, t, entry, p, o, env) {
  const lvl = env ? env[Math.min(env.length - 1, Math.max(0, Math.floor(t * FPS)))] || 0 : 0;
  if (STYLE10[p.style]) return draw10(ctx, t, entry, p, o, lvl);
  if (STYLE2[p.style]) return draw2(ctx, t, entry, p, o, env);
  if (STYLE3[p.style]) return draw3(ctx, t, entry, p, o, lvl);
  if (p.style === 'teacher') return drawTeacher(ctx, t, entry, p, o, lvl);
  if (p.style === 'quiz') return drawQuiz(ctx, t, entry, p, o, lvl);
  return drawDict(ctx, t, entry, p, o, lvl);
}

// glossy red 3D question mark, rendered once into a sprite
let qSprite = null;
function qMark() {
  if (qSprite) return qSprite;
  const c = document.createElement('canvas'); c.width = 520; c.height = 620; const g = c.getContext('2d');
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 520px ${F.en}`;
  for (let i = 22; i >= 1; i--) { g.fillStyle = i > 18 ? '#4A0008' : '#8E0A1C'; g.fillText('?', 250 + i * .9, 300 + i * 1.3); }
  const gr = g.createLinearGradient(0, 40, 0, 560); gr.addColorStop(0, '#FF6B78'); gr.addColorStop(.45, '#E3122E'); gr.addColorStop(1, '#A3061A');
  g.fillStyle = gr; g.fillText('?', 250, 300);
  g.globalCompositeOperation = 'source-atop';
  const hl = g.createLinearGradient(120, 60, 330, 330); hl.addColorStop(0, 'rgba(255,255,255,.75)'); hl.addColorStop(.35, 'rgba(255,255,255,.18)'); hl.addColorStop(.36, 'rgba(255,255,255,0)');
  g.fillStyle = hl; g.fillRect(0, 0, 520, 620);
  g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(190, 150, 34, 16, -.6, 0, 7); g.fill();
  return qSprite = c;
}
function drawQ(ctx, x, y, s, t) {
  const img = qMark();
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(0, 300 * s, 130 * s, 20 * s, 0, 0, 7); ctx.fill();
  ctx.rotate(Math.sin(t * 1.3) * .07); ctx.scale(s * (.86 + .14 * Math.cos(t * 1.7)), s);
  ctx.drawImage(img, -260, -310); ctx.restore();
}
function dictPage(ctx, t, e, p, o) {
  const z = 1.02 + .1 * eInOut(prog(t, 0, p.t2 ?? p.total));
  ctx.fillStyle = '#E6D5B3'; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.translate(W / 2, 1080); ctx.scale(z, z); ctx.rotate(-.045); ctx.translate(-W / 2, -1080);
  // paper grain
  ctx.fillStyle = 'rgba(120,80,30,.07)';
  for (let i = 0; i < 260; i++) { const x = (i * 733) % 1300 - 100, y = (i * 1291) % 2200 - 100; ctx.fillRect(x, y, 2 + i % 3, 2 + i % 2); }
  // column rule
  ctx.fillStyle = 'rgba(60,40,20,.25)'; ctx.fillRect(1010, -200, 3, 2400);
  const fill = o.filler || [], ti = 7, rowH = 150;
  for (let r = 0; r < 15; r++) {
    const y = 1080 + (r - ti) * rowH, isT = r === ti;
    const it = isT ? e : fill[r]; if (!it) continue;
    const far = Math.abs(r - ti), a = isT ? 1 : Math.max(.18, .75 - far * .1);
    ctx.save(); ctx.globalAlpha = a; ctx.textBaseline = 'alphabetic'; ctx.direction = 'ltr'; ctx.textAlign = 'left';
    const hs = isT ? 108 : 58; ctx.font = `700 ${hs}px ${F.serif}`;
    const hw = ctx.measureText(it.w).width, x0 = 90;
    if (isT) {
      const sw = eInOut(prog(t, p.tWord, .5));
      if (sw > 0) { ctx.fillStyle = 'rgba(255,226,40,.88)'; ctx.beginPath(); ctx.roundRect(x0 - 18, y - hs * .86, (hw + 36) * sw, hs * 1.12, 10); ctx.fill(); }
    }
    ctx.fillStyle = '#1E140C'; ctx.fillText(it.w, x0, y);
    ctx.font = `italic 400 ${isT ? 46 : 34}px ${F.serif}`; ctx.fillStyle = '#3A2A1C';
    const tail = `${({ noun: 'n.', verb: 'v.', adj: 'adj.', adv: 'adv.', phrasal: 'phr. v.' })[it.pos] || ''}  ${it.ipa || ''}`;
    if (x0 + hw + 30 < 980) ctx.fillText(tail, x0 + hw + 30, y);
    // definition lines: printed text out of focus (bars), never the real meaning
    ctx.fillStyle = 'rgba(40,28,18,.42)';
    const seed = (it.w.length * 37 + r * 11) % 7;
    for (let l = 0; l < 2; l++) { const ly = y + 26 + l * 40, lw = l ? 420 + seed * 60 : 880; for (let x = x0; x < x0 + lw; x += 70 + ((x + seed * 13) % 50)) { ctx.beginPath(); ctx.roundRect(x, ly, 46 + ((x * 7 + seed) % 40), 14, 7); ctx.fill(); } }
    ctx.restore();
  }
  ctx.restore();
  // vignette (depth)
  const v = ctx.createRadialGradient(W / 2, 1000, 300, W / 2, 1000, 1250); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(40,20,0,.55)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}
function drawDict(ctx, t, e, p, o, lvl) {
  const in2 = p.t2 != null && t >= p.t2;
  if (!in2) {
    dictPage(ctx, t, e, p, o);
    const q = eBack(prog(t, p.tQ, .55));
    if (q > 0) drawQ(ctx, W / 2 + 60, 600 - (1 - clamp(q)) * 400, 1.0 * clamp(q, 0, 1.2), t);
  } else {
    // shot 2: big colourful gradient letters on black
    const k = t - p.t2, a = eOut(clamp(k / .4));
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const size = fitSize(ctx, e.w, 800, F.en, 230, 80, 940), tw = ctx.measureText(e.w).width;
    const sh = (k * 160) % 600, g = ctx.createLinearGradient(W / 2 - tw / 2 - sh, 0, W / 2 + tw / 2 + 600 - sh, 0);
    ['#FF3CAC', '#FFB800', '#2BD2FF', '#7CFF6B', '#FF3CAC', '#FFB800'].forEach((c, i) => g.addColorStop(i / 5, c));
    ctx.save(); ctx.globalAlpha = a; ctx.translate(W / 2, 900); const sc = .8 + .2 * eBack(clamp(k / .5)) + k * .015; ctx.scale(sc, sc);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'ltr'; font(ctx, 800, size, F.en);
    ctx.shadowColor = 'rgba(255,80,180,.55)'; ctx.shadowBlur = 50; ctx.fillStyle = g; ctx.fillText(e.w, 0, 0);
    ctx.shadowBlur = 0; ctx.restore();
    const ia = eOut(prog(t, p.t2 + .5, .5));
    if (ia > 0 && e.ipa) { ctx.save(); ctx.globalAlpha = ia * .85; enText(ctx, e.ipa, W / 2, 1080, 500, 56, F.ipa, '#FFFFFF'); ctx.restore(); }
  }
  // small brand pill
  ctx.save(); font(ctx, 800, 34, F.ar); ctx.direction = 'rtl'; const bw = ctx.measureText(o.page).width + 56;
  ctx.fillStyle = in2 ? 'rgba(255,255,255,.14)' : 'rgba(30,20,12,.78)'; rr(ctx, W - 60 - bw, 110, bw, 62, 31); ctx.fill();
  arText(ctx, o.page, W - 60 - bw / 2, 142, 800, 34, F.ar, '#FFFFFF', 600); ctx.restore();
  if (p.tCta != null) cta(ctx, THEMES.paper, t, p.tCta, 'خمّن المعنى واكتبه بالتعليقات', 'تابع ' + o.page + ' لكلمة جديدة كل يوم', true);
}
function measureEn(ctx, s, size, maxW) { ctx.save(); font(ctx, 600, size, F.en); const n = wrap(ctx, s, maxW).length; ctx.restore(); return n * size * 1.5; }
function measureAr(ctx, s, size, maxW) { ctx.save(); ctx.direction = 'rtl'; font(ctx, 600, size, F.ar); const n = wrap(ctx, s, maxW).length; ctx.restore(); return n * size * 1.4; }
function fitSizeIpa(ctx, s) { return fitSize(ctx, s, 500, F.ipa, 64, 34, 640); }
function fitSizeAr(ctx, s, max, maxW) { ctx.direction = 'rtl'; return fitSize(ctx, s, 900, F.ar, max, 44, maxW); }

function shortMeaning(s) { return String(s).split(/[،,]/)[0].trim(); }
export function quizOptions(e, pool) {
  // deterministic distractors from the bank (same part of speech if possible)
  const seed = [...e.w].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const rnd = n => { let x = (seed * 9301 + 49297 + n * 7919) % 233280; return x / 233280; };
  const right = shortMeaning(e.ar);
  let cand = pool.filter(x => x.w !== e.w && shortMeaning(x.ar) !== right);
  const same = cand.filter(x => x.pos === e.pos); if (same.length >= 2) cand = same;
  const a = cand[Math.floor(rnd(1) * cand.length)], rest = cand.filter(x => x !== a && shortMeaning(x.ar) !== shortMeaning(a?.ar || ''));
  const b = rest[Math.floor(rnd(2) * rest.length)];
  const opts = [right, shortMeaning(a?.ar || 'سريع'), shortMeaning(b?.ar || 'جميل')];
  const order = [0, 1, 2].sort((i, j) => rnd(10 + i) - rnd(10 + j));
  return { opts: order.map(i => opts[i]), correct: order.indexOf(0) };
}

function drawQuiz(ctx, t, e, p, o, lvl) {
  const th = THEMES[o.theme] || THEMES.night;
  ctx.fillStyle = th.bg; ctx.fillRect(0, 0, W, H); ruled(ctx, th, t);
  brand(ctx, th, o.page, t);
  const ba = eBack(prog(t, .2, .5));
  if (ba > 0) {
    ctx.save(); ctx.translate(W / 2, 290); ctx.scale(ba, ba);
    ctx.fillStyle = th.acc === '#FFFFFF' ? '#15151C' : th.acc; rr(ctx, -190, -42, 380, 84, 42); ctx.fill();
    arText(ctx, 'اختبر نفسك', 0, 2, 800, 42, F.ar, '#FFFFFF', 360); ctx.restore();
  }
  wordBox(ctx, th, e.w, W / 2, 470, t, p.tWord, 99, 0);
  const ia = eOut(prog(t, p.tWord + .6, .4));
  if (ia > 0) { ctx.save(); ctx.globalAlpha = ia; enText(ctx, e.ipa, W / 2 - 160, 620, 500, 46, F.ipa, th.sub); arText(ctx, e.pr, W / 2 + 160, 620, 700, 44, F.ar, th.sub, 380); ctx.restore(); }
  const qa = eOut(prog(t, p.tQ, .4));
  if (qa > 0) { ctx.save(); ctx.globalAlpha = qa; arText(ctx, 'ما معنى هذه الكلمة؟', W / 2, 720, 900, 58, F.ar, th.ink, 900); ctx.restore(); }
  const { opts, correct } = o.quiz || { opts: [shortMeaning(e.ar), '…', '…'], correct: 0 };
  const letters = ['أ', 'ب', 'ج'], rv = prog(t, p.tReveal, .35);
  opts.forEach((txt, i) => {
    const a = eOut(prog(t, p.tOpt + i * .25, .4)); if (a <= 0) return;
    const y = 800 + i * 165, ok = i === correct;
    ctx.save(); ctx.globalAlpha = a * (rv > 0 && !ok ? 1 - .55 * rv : 1); ctx.translate((1 - a) * -200, 0);
    ctx.fillStyle = rv > 0 && ok ? mix('#FFFFFF', '#1DB954', rv) : th.card === '#FFFFFF' || th.card === '#F3F3F6' ? th.card : 'rgba(255,255,255,.12)';
    if (th.card === '#F3F3F6' || th.card === '#FFFFFF') ctx.fillStyle = rv > 0 && ok ? mix(th.card, '#1DB954', rv) : th.card;
    rr(ctx, 110, y, 860, 135, 30); ctx.fill();
    const lightCard = th.card === '#F3F3F6' || th.card === '#FFFFFF';
    ctx.fillStyle = rv > 0 && ok ? '#FFFFFF' : th.acc === '#FFFFFF' ? '#15151C' : th.acc; ctx.beginPath(); ctx.arc(895, y + 67, 42, 0, 7); ctx.fill();
    arText(ctx, rv > 0 && ok ? '✓' : letters[i], 895, y + 70, 800, 44, F.ar, rv > 0 && ok ? '#1DB954' : '#FFFFFF', 80);
    arText(ctx, txt, 820, y + 70, 700, 50, F.ar, rv > 0 && ok ? '#FFFFFF' : lightCard ? th.ink : th.ink, 640, 'right');
    ctx.restore();
  });
  // countdown
  const ca = prog(t, p.tCount - .2, .3), cg = 1 - prog(t, p.tReveal, .3);
  if (ca > 0 && cg > 0) {
    const cd = p.tReveal - p.tCount, left = clamp(p.tReveal - t, 0, cd), n = Math.ceil(left);
    ctx.save(); ctx.globalAlpha = ca * cg; ctx.translate(W / 2, 1400);
    ctx.strokeStyle = th.ink === '#FFFFFF' ? 'rgba(255,255,255,.18)' : 'rgba(0,0,0,.1)'; ctx.lineWidth = 18; ctx.beginPath(); ctx.arc(0, 0, 95, 0, 7); ctx.stroke();
    ctx.strokeStyle = th.hl; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, 95, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (left / cd)); ctx.stroke();
    const pulse = 1 + .15 * (1 - (left % 1 || 1));
    ctx.scale(pulse, pulse); enText(ctx, String(n || 1), 0, 6, 800, 100, F.en, th.ink); ctx.restore();
    ctx.save(); ctx.globalAlpha = ca * cg; arText(ctx, 'اكتب إجابتك في التعليقات قبل الحل', W / 2, 1560, 700, 42, F.ar, th.sub, 900); ctx.restore();
  }
  if (p.tEx != null) {
    const xa = eOut(prog(t, p.tEx, .5));
    if (xa > 0) {
      ctx.save(); ctx.globalAlpha = xa * (1 - .8 * eOut(prog(t, p.tCta, .4))); ctx.translate(0, (1 - xa) * 60);
      const h1 = enSentence(ctx, e.ex, e.w, W / 2, 1330, 44, th.ink, th.hl, '#15151C', 860, 1);
      arBlock(ctx, e.exar, W / 2, 1340 + h1, 600, 38, F.ar, th.sub, 860, 1.4);
      ctx.restore();
    }
  }
  cta(ctx, th, t, p.tCta, 'هل أجبت صح؟ تابع ' + o.page, 'كلمة جديدة واختبار جديد كل يوم');
  progressBar(ctx, th.hl, t, p.total);
}
function mix(a, b, k) {
  const pa = a.match(/\w\w/g).map(x => parseInt(x, 16)), pb = b.match(/\w\w/g).map(x => parseInt(x, 16));
  return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * k).toString(16).padStart(2, '0')).join('');
}

// ----- teacher -----
function drawTeacher(ctx, t, e, p, o, lvl) {
  const b = BOARDS[o.board] || BOARDS.chalk;
  ctx.fillStyle = b.wall; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = b.floor; ctx.fillRect(0, 1500, W, H - 1500);
  // board
  ctx.fillStyle = b.frame; rr(ctx, 40, 230, 1000, 1090, 26); ctx.fill();
  ctx.fillStyle = b.board; rr(ctx, 64, 254, 952, 1042, 14); ctx.fill();
  if (o.board !== 'white') { // chalk dust texture
    ctx.save(); ctx.globalAlpha = .05; ctx.fillStyle = '#fff';
    for (let i = 0; i < 160; i++) { const x = 80 + ((i * 397) % 920), y = 270 + ((i * 613) % 1010); ctx.fillRect(x, y, 3 + (i % 5) * 9, 2); }
    ctx.restore();
  }
  // brand plate on the frame
  // Arabic meaning, big bold yellow → orange
  const ma = eBack(prog(t, p.tMean, .5));
  if (ma > 0) {
    ctx.save(); ctx.translate(W / 2, 430); ctx.scale(.6 + .4 * ma, .6 + .4 * ma); ctx.globalAlpha = clamp(ma);
    ctx.direction = 'rtl'; const sz = fitSize(ctx, e.ar, 900, F.ar, 130, 56, 860);
    const g = ctx.createLinearGradient(0, -sz / 2, 0, sz / 2); g.addColorStop(0, '#FFE14D'); g.addColorStop(1, '#FF8A00');
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillText(e.ar, 4, 8, 880); ctx.fillStyle = g; ctx.fillText(e.ar, 0, 0, 880);
    ctx.restore();
  }
  // English word written left→right, with a white/blue question mark
  const wr = prog(t, p.tWord, .9);
  if (wr > 0) {
    const size = fitSize(ctx, e.w, 400, F.hand, 150, 64, 700), tw2 = ctx.measureText(e.w).width;
    ctx.save(); ctx.beginPath(); ctx.rect(90, 540, 900 * wr, 220); ctx.clip();
    enText(ctx, e.w, W / 2 - 60, 650, 400, size, F.hand, '#FFFFFF'); ctx.restore();
    const q = eBack(prog(t, p.tQ, .45));
    if (q > 0) {
      ctx.save(); ctx.translate(Math.min(940, W / 2 - 60 + tw2 / 2 + 80), 640); ctx.scale(q, q); ctx.rotate(Math.sin(t * 3) * .1);
      ctx.fillStyle = '#2F80ED'; ctx.beginPath(); ctx.arc(0, 0, 62, 0, 7); ctx.fill(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 7; ctx.stroke();
      enText(ctx, '?', 0, 6, 800, 86, F.en, '#FFFFFF'); ctx.restore();
    }
  }
  const pa = eOut(prog(t, p.tPron, .45));
  if (pa > 0) {
    ctx.save(); ctx.globalAlpha = pa;
    enText(ctx, e.ipa, W / 2, 790, 500, fitSize(ctx, e.ipa, 500, F.ipa, 52, 30, 860), F.ipa, b.ink3);
    ctx.restore();
  }
  if (p.tEx != null) {
    const xr = prog(t, p.tEx, .8);
    if (xr > 0) {
      ctx.save(); ctx.beginPath(); ctx.rect(80, 840, 920 * xr + 10, 440); ctx.clip();
      ctx.globalAlpha = 1;
      font(ctx, 400, 54, F.hand);
      const h1 = enSentenceHand(ctx, e.ex, e.w, W / 2, 870, 54, b.ink, b.ink2, 860);
      ctx.restore();
      const aa = eOut(prog(t, p.tEx + .7, .5));
      if (aa > 0) { ctx.save(); ctx.globalAlpha = aa; arBlock(ctx, e.exar, W / 2, 870 + h1, 600, 40, F.ar, b.sub, 860, 1.4); ctx.restore(); }
    }
  }
  // teacher (points at the board while the word is written)
  const female = o.teacher === 'f';
  const point = eOut(prog(t, p.tWord, .5)) * (1 - eOut(prog(t, p.tPron + .8, .5))) + (p.tEx != null ? eOut(prog(t, p.tEx, .4)) * (1 - eOut(prog(t, p.tEx + 2, .4))) : 0);
  teacherFig(ctx, 250, 1390, t, lvl, female, point);
  // logo in the bottom corner
  ctx.save(); font(ctx, 800, 36, F.ar); ctx.direction = 'rtl'; const lw = ctx.measureText(o.page).width + 60;
  ctx.fillStyle = '#15151C'; rr(ctx, W - 50 - lw, 1600, lw, 66, 33); ctx.fill(); arText(ctx, o.page, W - 50 - lw / 2, 1634, 800, 36, F.ar, '#FFFFFF', 600); ctx.restore();
  if (p.tCta != null) cta(ctx, THEMES.paper, t, p.tCta, 'تابع ' + o.page + ' لكلمة جديدة كل يوم', 'اكتب جملة بالكلمة في التعليقات', true);
}
function enSentenceHand(ctx, sentence, word, cx, top, size, color, hlc, maxW) {
  ctx.save(); ctx.direction = 'ltr'; font(ctx, 400, size, F.hand); ctx.textBaseline = 'middle';
  const { words, hit } = targetSpans(sentence, word);
  const space = ctx.measureText(' ').width, lines = []; let cur = [], cw = 0;
  words.forEach((w, i) => { const ww = ctx.measureText(w).width; if (cur.length && cw + space + ww > maxW) { lines.push({ cur, cw }); cur = []; cw = 0; } cw += (cur.length ? space : 0) + ww; cur.push({ w, ww, i }); });
  if (cur.length) lines.push({ cur, cw });
  const lh = size * 1.35;
  lines.forEach((ln, li) => {
    let x = cx - ln.cw / 2; const y = top + lh * (li + .5);
    ln.cur.forEach(({ w, ww, i }) => {
      ctx.fillStyle = hit.has(i) ? hlc : color; ctx.textAlign = 'left'; ctx.fillText(w, x, y);
      if (hit.has(i)) { ctx.strokeStyle = hlc; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y + size * .45); ctx.lineTo(x + ww, y + size * .45); ctx.stroke(); }
      x += ww + space;
    });
  });
  ctx.restore(); return lines.length * lh;
}
function teacherFig(ctx, x, y, t, lvl, female, point) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 2) * 4);
  const skin = '#E8B48F', shirt = female ? '#7B3F61' : '#2F6FDB', dark = '#2B2420';
  // body
  ctx.fillStyle = shirt; rr(ctx, -170, 170, 340, 420, 120); ctx.fill();
  // arm with pointer (raised toward the board)
  const ang = -0.35 - point * 1.05;
  ctx.save(); ctx.translate(120, 250); ctx.rotate(ang);
  ctx.fillStyle = shirt; rr(ctx, -28, -20, 56, 190, 28); ctx.fill();
  ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(0, 180, 30, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7A4A22'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 180); ctx.lineTo(0, 360); ctx.stroke();
  ctx.restore();
  // neck + head
  ctx.fillStyle = skin; rr(ctx, -34, 120, 68, 70, 20); ctx.fill();
  if (female) { ctx.fillStyle = '#2F6FDB'; ctx.beginPath(); ctx.ellipse(0, 20, 135, 150, 0, 0, 7); ctx.fill(); rr(ctx, -120, 60, 240, 160, 60); ctx.fill(); }
  ctx.fillStyle = skin; ctx.beginPath(); ctx.ellipse(0, 20, 100, 115, 0, 0, 7); ctx.fill();
  if (!female) { ctx.fillStyle = dark; ctx.beginPath(); ctx.ellipse(0, -60, 104, 55, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(-104, -62, 26, 50); ctx.fillRect(78, -62, 26, 50); }
  else { ctx.fillStyle = '#2F6FDB'; ctx.beginPath(); ctx.ellipse(0, -40, 108, 62, 0, Math.PI, 0); ctx.fill(); }
  // eyes (blink)
  const blink = (t % 3.7) < .12 ? .1 : 1;
  ctx.fillStyle = dark; [-38, 38].forEach(ex => { ctx.beginPath(); ctx.ellipse(ex, 5, 11, 13 * blink, 0, 0, 7); ctx.fill(); });
  // glasses
  ctx.strokeStyle = dark; ctx.lineWidth = 5; [-38, 38].forEach(ex => { ctx.beginPath(); ctx.arc(ex, 5, 28, 0, 7); ctx.stroke(); });
  ctx.beginPath(); ctx.moveTo(-10, 5); ctx.lineTo(10, 5); ctx.stroke();
  // brows + cheeks
  ctx.fillStyle = 'rgba(230,110,110,.35)'; [-62, 62].forEach(ex => { ctx.beginPath(); ctx.arc(ex, 50, 16, 0, 7); ctx.fill(); });
  // mouth synced to voice level
  const m = clamp(lvl * 4);
  ctx.fillStyle = '#8A2E2E'; ctx.beginPath(); ctx.ellipse(0, 70, 26 + m * 6, 6 + m * 22, 0, 0, 7); ctx.fill();
  if (m < .1) { ctx.strokeStyle = '#8A2E2E'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 56, 26, .25, Math.PI - .25); ctx.stroke(); }
  ctx.restore();
}

// ---------- audio ----------
function noiseBuf(ac) {
  const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b;
}
const midi = n => 440 * 2 ** ((n - 69) / 12);
export const MUSIC = {
  lofi: { name: 'لو-فاي هادئ', bpm: 78, chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]] },
  upbeat: { name: 'حماسي', bpm: 112, chords: [[48, 52, 55], [43, 47, 50], [45, 48, 52], [41, 45, 48]] },
  piano: { name: 'بيانو ناعم', bpm: 70, chords: [[48, 55, 60, 64], [45, 52, 57, 60], [41, 48, 53, 57], [43, 50, 55, 59]] },
  none: { name: 'بدون موسيقى' },
};
function scheduleMusic(ac, out, mood, dur, nb) {
  const M = MUSIC[mood]; if (!M || !M.bpm) return;
  const beat = 60 / M.bpm, bar = beat * 4;
  const env = (g, at, a, peak, rel) => { g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + a); g.gain.exponentialRampToValueAtTime(.0001, at + a + rel); };
  const kick = at => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(140, at); o.frequency.exponentialRampToValueAtTime(42, at + .14); env(g, at, .005, .9, .32); o.connect(g).connect(out); o.start(at); o.stop(at + .4); };
  const hat = (at, v = .12) => { const s = ac.createBufferSource(); s.buffer = nb; const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7500; const g = ac.createGain(); env(g, at, .002, v, .05); s.connect(f).connect(g).connect(out); s.start(at, Math.random()); s.stop(at + .08); };
  const clap = at => { const s = ac.createBufferSource(); s.buffer = nb; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1600; const g = ac.createGain(); env(g, at, .003, .45, .16); s.connect(f).connect(g).connect(out); s.start(at, Math.random()); s.stop(at + .25); };
  const tone = (n, at, len, type, v, cut) => {
    const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = type; o.frequency.value = midi(n); f.type = 'lowpass'; f.frequency.value = cut;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + Math.min(.25, len * .3)); g.gain.setValueAtTime(v, at + len * .7); g.gain.linearRampToValueAtTime(0, at + len);
    o.connect(f).connect(g).connect(out); o.start(at); o.stop(at + len + .05);
  };
  const pluck = (n, at, v, type = 'triangle', rel = 1.1) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = midi(n); env(g, at, .004, v, rel); o.connect(g).connect(out); o.start(at); o.stop(at + rel + .1); };
  let bi = 0;
  for (let b0 = 0; b0 < dur + bar; b0 += bar, bi++) {
    const ch = M.chords[bi % M.chords.length];
    if (mood === 'lofi') {
      ch.forEach(n => { tone(n, b0, bar, 'triangle', .045, 1400); tone(n + 12, b0, bar, 'sine', .02, 2000); });
      tone(ch[0] - 12, b0, bar * .95, 'sine', .14, 400);
      for (let i = 0; i < 4; i++) { const at = b0 + i * beat; if (i % 2 === 0) kick(at); else clap(at + .01); hat(at + beat / 2, .07); hat(at, .05); }
      [0, 2, 1, 3].forEach((k, i) => pluck(ch[k] + 12, b0 + i * beat + beat * .5, .05, 'sine', .9));
    } else if (mood === 'upbeat') {
      for (let i = 0; i < 8; i++) { const at = b0 + i * beat / 2; pluck(ch[i % ch.length] + 12, at, .06, 'square', .25); hat(at, .09); }
      for (let i = 0; i < 4; i++) { const at = b0 + i * beat; kick(at); if (i % 2) clap(at); pluck(ch[0] - 12, at, .2, 'sawtooth', .35); }
      ch.forEach(n => tone(n + 12, b0, bar, 'sine', .03, 2500));
    } else if (mood === 'piano') {
      for (let i = 0; i < 8; i++) { const n = ch[[0, 1, 2, 3, 2, 1, 2, 3][i] % ch.length] + 12; const at = b0 + i * beat / 2; pluck(n, at, .09, 'triangle', 1.6); pluck(n + 12, at, .02, 'sine', 1.2); }
      pluck(ch[0] - 12, b0, .16, 'sine', 2.6);
    }
  }
}
function scheduleSfx(ac, out, k, at, d, nb) {
  const g = ac.createGain(); g.connect(out);
  if (k === 'whoosh' || k === 'rise') {
    const s = ac.createBufferSource(); s.buffer = nb; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
    const len = k === 'rise' ? .6 : .4; f.frequency.setValueAtTime(k === 'rise' ? 400 : 2500, at); f.frequency.exponentialRampToValueAtTime(k === 'rise' ? 4000 : 350, at + len);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.35, at + len * .5); g.gain.linearRampToValueAtTime(0, at + len);
    s.connect(f).connect(g); s.start(at, Math.random()); s.stop(at + len + .05);
  } else if (k === 'pop') {
    const o = ac.createOscillator(); o.frequency.setValueAtTime(950, at); o.frequency.exponentialRampToValueAtTime(260, at + .09);
    g.gain.setValueAtTime(.45, at); g.gain.exponentialRampToValueAtTime(.0001, at + .14); o.connect(g); o.start(at); o.stop(at + .16);
  } else if (k === 'ding') {
    [[1318.5, .28], [2637, .09], [1975.5, .07]].forEach(([fq, v]) => { const o = ac.createOscillator(), gg = ac.createGain(); o.frequency.value = fq; gg.gain.setValueAtTime(v, at); gg.gain.exponentialRampToValueAtTime(.0001, at + 1.2); o.connect(gg).connect(out); o.start(at); o.stop(at + 1.25); });
  } else if (k === 'tick') {
    const o = ac.createOscillator(); o.type = 'square'; o.frequency.value = 1900; g.gain.setValueAtTime(.12, at); g.gain.exponentialRampToValueAtTime(.0001, at + .04); o.connect(g); o.start(at); o.stop(at + .05);
  } else if (k === 'glitch') {
    const s = ac.createBufferSource(); s.buffer = nb; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 3;
    for (let x = 0; x < .18; x += .03) g.gain.setValueAtTime(x / .03 % 2 ? .02 : .32, at + x);
    g.gain.setValueAtTime(0, at + .19); s.connect(f).connect(g); s.start(at, Math.random()); s.stop(at + .2);
    const o = ac.createOscillator(); o.type = 'square'; o.frequency.setValueAtTime(110, at); o.frequency.setValueAtTime(70, at + .08); const g2 = ac.createGain(); g2.gain.setValueAtTime(.08, at); g2.gain.setValueAtTime(0, at + .16); o.connect(g2).connect(out); o.start(at); o.stop(at + .17);
  } else if (k === 'shimmer') {
    [2093, 2637, 3136, 3951, 4186].forEach((fq, i) => { const o = ac.createOscillator(), gg = ac.createGain(); o.type = 'sine'; o.frequency.value = fq; const a2 = at + i * .06; gg.gain.setValueAtTime(0, a2); gg.gain.linearRampToValueAtTime(.07, a2 + .01); gg.gain.exponentialRampToValueAtTime(.0001, a2 + .9); o.connect(gg).connect(out); o.start(a2); o.stop(a2 + 1); });
  } else if (k === 'click') {
    const s = ac.createBufferSource(); s.buffer = nb; const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500;
    g.gain.setValueAtTime(.4, at); g.gain.exponentialRampToValueAtTime(.0001, at + .03); s.connect(f).connect(g); s.start(at, Math.random()); s.stop(at + .04);
  } else if (k === 'page') {
    const s = ac.createBufferSource(); s.buffer = nb; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(5000, at); f.frequency.linearRampToValueAtTime(1200, at + .35);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.22, at + .08); g.gain.linearRampToValueAtTime(0, at + .35); s.connect(f).connect(g); s.start(at, Math.random()); s.stop(at + .4);
  } else if (k === 'boom') {
    const o = ac.createOscillator(); o.frequency.setValueAtTime(90, at); o.frequency.exponentialRampToValueAtTime(35, at + .5);
    g.gain.setValueAtTime(.7, at); g.gain.exponentialRampToValueAtTime(.0001, at + .7); o.connect(g); o.start(at); o.stop(at + .75);
  } else if (k === 'chalk') {
    const s = ac.createBufferSource(); s.buffer = nb; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = .8;
    const len = d || .8; g.gain.setValueAtTime(0, at);
    for (let x = 0; x < len; x += .06) g.gain.setValueAtTime(.05 + .12 * Math.abs(Math.sin(x * 37)), at + x);
    g.gain.setValueAtTime(0, at + len); s.connect(f).connect(g); s.start(at, Math.random()); s.stop(at + len + .02);
  }
}
// Render the full soundtrack offline → AudioBuffer (48 kHz stereo)
export async function renderMix(p, clips, music, volMusic = .5) {
  const len = Math.ceil(p.total * SR), ac = new OfflineAudioContext(2, len, SR), nb = noiseBuf(ac);
  const master = ac.createDynamicsCompressor(); master.threshold.value = -14; master.ratio.value = 4; master.attack.value = .005; master.release.value = .2;
  const mg = ac.createGain(); mg.gain.value = 1.8;
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .08;
  master.connect(mg).connect(lim).connect(ac.destination);
  const mus = ac.createGain(), base = .55 * volMusic, duck = .16 * volMusic;
  mus.gain.setValueAtTime(0, 0); mus.gain.linearRampToValueAtTime(base, .6);
  for (const v of p.voice) { const c = clips[v.k]; if (!c) continue; mus.gain.setTargetAtTime(duck, Math.max(.6, v.at - .15), .06); mus.gain.setTargetAtTime(base, v.at + c.duration + .1, .25); }
  mus.gain.setTargetAtTime(0, p.total - 1.1, .3);
  mus.connect(master); scheduleMusic(ac, mus, music, p.total, nb);
  const sfx = ac.createGain(); sfx.gain.value = .8; sfx.connect(master);
  for (const s of p.sfx) scheduleSfx(ac, sfx, s.k, s.at, s.d, nb);
  const vg = ac.createGain(); vg.gain.value = 1.5; vg.connect(master);
  for (const v of p.voice) { const c = clips[v.k]; if (!c) continue; const s = ac.createBufferSource(); s.buffer = c; s.connect(vg); s.start(v.at); }
  return ac.startRendering();
}
// per-frame voice loudness for the teacher's mouth & the speaker icon
export function voiceEnvelope(p, clips) {
  const n = Math.ceil(p.total * FPS), env = new Float32Array(n);
  for (const v of p.voice) {
    const c = clips[v.k]; if (!c) continue; const d = c.getChannelData(0), sr = c.sampleRate, win = Math.floor(sr / FPS);
    for (let f = Math.floor(v.at * FPS); f < n; f++) {
      const s0 = Math.floor((f / FPS - v.at) * sr); if (s0 < 0) continue; if (s0 >= d.length) break;
      let sum = 0; for (let i = s0; i < Math.min(d.length, s0 + win); i++) sum += d[i] * d[i];
      env[f] = Math.max(env[f], Math.sqrt(sum / win));
    }
  }
  return env;
}

// ---------- encoder ----------
export function exportSupport() { return typeof VideoEncoder !== 'undefined' && typeof AudioEncoder !== 'undefined'; }
async function pickVideo(w, h) {
  for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.640032', 'avc1.42e032']) {
    for (const hw of ['prefer-hardware', 'no-preference']) {
      const cfg = { codec, width: w, height: h, bitrate: 6_000_000, framerate: FPS, hardwareAcceleration: hw, avc: { format: 'avc' } };
      try { const r = await VideoEncoder.isConfigSupported(cfg); if (r.supported) return { cfg, kind: 'avc' }; } catch (e) { }
    }
  }
  for (const codec of ['vp09.00.40.08', 'vp8']) {
    const cfg = { codec, width: w, height: h, bitrate: 6_000_000, framerate: FPS };
    try { const r = await VideoEncoder.isConfigSupported(cfg); if (r.supported) return { cfg, kind: codec.startsWith('vp09') ? 'vp9' : 'vp8' }; } catch (e) { }
  }
  return null;
}
async function pickAudio() {
  for (const [codec, kind] of [['mp4a.40.2', 'aac'], ['opus', 'opus']]) {
    const cfg = { codec, sampleRate: SR, numberOfChannels: 2, bitrate: 128000 };
    try { const r = await AudioEncoder.isConfigSupported(cfg); if (r.supported) return { cfg, kind }; } catch (e) { }
  }
  return null;
}
// draw(ctx, t) renders one frame. Returns {blob, ext, mime}
// yield to the browser without timers: setTimeout is slowed to ~1/s when the app is in the background,
// a MessageChannel message is not, so production keeps full speed when the user leaves the app
const yieldNow = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
export async function encodeVideo(canvas, draw, mixBuf, total, onProgress, signal) {
  let w = W, h = H, v = await pickVideo(w, h);
  if (!v) { w = 720; h = 1280; v = await pickVideo(w, h); }
  const a = await pickAudio();
  if (!v || !a) throw new Error('no-codec');
  const useMp4 = v.kind === 'avc';
  const M = useMp4 ? window.Mp4Muxer : window.WebMMuxer;
  const target = new M.ArrayBufferTarget();
  const muxer = useMp4
    ? new M.Muxer({ target, video: { codec: 'avc', width: w, height: h, frameRate: FPS }, audio: { codec: a.kind, numberOfChannels: 2, sampleRate: SR }, fastStart: 'in-memory', firstTimestampBehavior: 'offset' })
    : new M.Muxer({ target, video: { codec: v.kind === 'vp9' ? 'V_VP9' : 'V_VP8', width: w, height: h, frameRate: FPS }, audio: { codec: 'A_OPUS', numberOfChannels: 2, sampleRate: SR }, firstTimestampBehavior: 'offset' });
  let err = null;
  const ve = new VideoEncoder({ output: (c, m) => muxer.addVideoChunk(c, m), error: e => err = e });
  ve.configure(v.cfg);
  const ae = new AudioEncoder({ output: (c, m) => muxer.addAudioChunk(c, m), error: e => err = e });
  ae.configure(a.cfg);
  // audio first (fast)
  const L = mixBuf.getChannelData(0), R = mixBuf.getChannelData(1), N = mixBuf.length, step = 4800;
  for (let i = 0; i < N; i += step) {
    const n = Math.min(step, N - i), data = new Float32Array(n * 2); data.set(L.subarray(i, i + n), 0); data.set(R.subarray(i, i + n), n);
    const ad = new AudioData({ format: 'f32-planar', sampleRate: SR, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(i / SR * 1e6), data });
    ae.encode(ad); ad.close();
  }
  // video frames
  const ctx = canvas.getContext('2d'), frames = Math.ceil(total * FPS);
  let src = canvas, sctx = null;
  if (w !== W) { src = document.createElement('canvas'); src.width = w; src.height = h; sctx = src.getContext('2d'); }
  for (let f = 0; f < frames; f++) {
    if (signal?.aborted) throw new Error('cancelled');
    if (err) throw err;
    await draw(ctx, f / FPS);
    if (sctx) sctx.drawImage(canvas, 0, 0, w, h);
    const vf = new VideoFrame(src, { timestamp: Math.round(f * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
    ve.encode(vf, { keyFrame: f % (FPS * 2) === 0 }); vf.close();
    while (ve.encodeQueueSize > 6) await ('ondequeue' in ve ? Promise.race([new Promise(r => ve.addEventListener('dequeue', r, { once: true })), new Promise(r => setTimeout(r, 50))]) : yieldNow());
    if (f % 5 === 0) { onProgress?.(f / frames); await yieldNow(); }
  }
  await ve.flush(); await ae.flush(); if (err) throw err;
  muxer.finalize(); ve.close(); ae.close();
  onProgress?.(1);
  const mime = useMp4 ? 'video/mp4' : 'video/webm';
  return { blob: new Blob([target.buffer], { type: mime }), ext: useMp4 ? 'mp4' : 'webm', mime, size: `${w}×${h}`, audio: a.kind };
}
// realtime fallback (MediaRecorder) for browsers without WebCodecs
export async function recordVideo(canvas, draw, mixBuf, total, onProgress) {
  const ac = new AudioContext({ sampleRate: SR }), dest = ac.createMediaStreamDestination();
  const src = ac.createBufferSource(); src.buffer = mixBuf; src.connect(dest);
  const stream = new MediaStream([...canvas.captureStream(FPS).getVideoTracks(), ...dest.stream.getAudioTracks()]);
  const mime = ['video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(m => MediaRecorder.isTypeSupported(m));
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 }), parts = [];
  rec.ondataavailable = e => e.data.size && parts.push(e.data);
  const ctx = canvas.getContext('2d'); draw(ctx, 0);
  const done = new Promise(r => rec.onstop = r);
  rec.start(250); const t0 = ac.currentTime + .1; src.start(t0);
  await new Promise(res => { const loop = () => { const t = ac.currentTime - t0; draw(ctx, Math.max(0, t)); onProgress?.(t / total); if (t < total) requestAnimationFrame(loop); else res(); }; loop(); });
  rec.stop(); await done; ac.close();
  const isMp4 = mime.startsWith('video/mp4');
  return { blob: new Blob(parts, { type: mime }), ext: isMp4 ? 'mp4' : 'webm', mime, size: `${W}×${H}`, audio: 'live' };
}
