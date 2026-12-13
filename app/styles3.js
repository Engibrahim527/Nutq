// Nutq Studio — trend styles built for short-video algorithms:
//  every one opens with a hook on the very first frame, keeps something changing every second,
//  ends on a comment question, and fades back into its first frame so the Reel loops seamlessly.
//  t_stop  : «بدل ما تقول … قل …» — a simple English phrase struck out, the advanced word replaces it
//  t_level : «اختبر مستواك» — three words from easy to hard, countdown, reveal; "how many did you know?"
//  t_rapid : five words fast, each with a think bar and a flip reveal; "write your score"
import { MIN_LEN, W, H, F, clamp, prog, eOut, eBack, eInOut, font, fitSize, wrap, rr, arText, enText, enSentence, POS_AR } from './render.js';

export const STYLE3 = {
  t_stop: { name: 'بدل ما تقول… قل', badge: 'ترند', kind: 'trend', desc: 'يبدأ بعبارة إنجليزية بسيطة يشطبها خط أحمر، ثم تظهر الكلمة الأقوى بالأخضر مع نطقها ومعناها ومثال. أسلوب «طوّر إنجليزيتك» الذي ينتشر على تيك توك وريلز، وينتهي بحلقة متكررة.' },
  t_level: { name: 'اختبر مستواك', badge: 'ترند', kind: 'trend', desc: 'ثلاث كلمات: سهلة ثم متوسطة ثم صعبة «للمحترفين فقط»، عدّ تنازلي لكل كلمة ثم المعنى، وفي النهاية «عرفت كم كلمة؟ اكتب رقمك» — يرفع التعليقات جدًا.' },
  t_rapid: { name: '5 كلمات بسرعة', badge: 'ترند', kind: 'trend', desc: 'خمس كلمات متتالية بإيقاع سريع: الكلمة بصوتها، شريط تفكير، ثم يقلب المعنى بالعربي. عدّاد 1/5 والنتيجة بالتعليقات، وينتهي بحلقة تعيد المشاهدة.' },
};
export const NEED3 = { t_stop: 'always', t_level: 'no', t_rapid: 'no' };
export const SET_N = { t_level: 3, t_rapid: 5 };
const LOOP = .45;

// ---------- picking the extra words (deterministic, so the preview stays still) ----------
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
function seeded(seed) { let s = seed || 1; return () => (s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x9e3779b9 >>> 0, (s >>> 8) / 16777216); }
export function pickSet(style, e, bank, used = new Set()) {
  const n = SET_N[style]; if (!n) return null;
  const key = x => x.w.toLowerCase(), r = seeded(hash(e.w + style));
  const pool = bank.filter(b => b.a && key(b) !== key(e) && !b.w.includes(' '));
  const fresh = pool.filter(b => !used.has(key(b)));
  const src = fresh.length > 40 ? fresh : pool;
  const pick = (f) => { const c = src.filter(f); return c.length ? c[Math.floor(r() * c.length)] : src[Math.floor(r() * src.length)]; };
  if (style === 't_level') {
    const lv = ['B2', 'C1', 'C2'], out = lv.map(() => null), mine = lv.indexOf(e.lv);
    out[mine < 0 ? 1 : mine] = e;
    lv.forEach((l, i) => { if (!out[i]) out[i] = pick(b => b.lv === l && (e.tp ? b.tp === e.tp : true) && !out.includes(b)) || pick(b => b.lv === l); });
    return out;
  }
  const out = [e];
  while (out.length < n) { const c = pick(b => b.tp === e.tp && !out.includes(b)); if (out.includes(c)) { const d = pick(b => !out.includes(b)); if (d) out.push(d); else break; } else out.push(c); }
  return out;
}
const first = ar => String(ar || '').split(/\s*\/\s*/)[0].trim();

// ================= plans =================
export function makePlan3(style, e, d, o) {
  if (style === 't_stop') return planStop(e, d, o);
  return planSet(style, e, d, o);
}
function planStop(e, d, o) {
  const w = d.w || 1, s = d.s || 2.8, p = { style: 't_stop', voice: [], sfx: [] };
  p.sfx.push({ k: 'pop', at: .05 }, { k: 'glitch', at: .55 }, { k: 'whoosh', at: 1.0 });
  p.tStrike = .55; p.tSay = 1.15;
  p.voice.push({ k: 'w', at: 1.35 }); p.sfx.push({ k: 'shimmer', at: 1.2 });
  p.tPron = 1.35 + w + .2; p.voice.push({ k: 'w', at: p.tPron + .15 });
  p.tMean = p.tPron + .15 + w + .35; p.sfx.push({ k: 'pop', at: p.tMean });
  let t = p.tMean + 1.0;
  if (e.ex) { p.tEx = t; p.sfx.push({ k: 'whoosh', at: t - .1 }); p.voice.push({ k: 's', at: t + .35 }); t += .35 + s + .6; }
  p.tCta = t; p.sfx.push({ k: 'rise', at: t - .1 }); t += 2.2;
  p.total = t;
  return p;
}
function planSet(style, e, d, o) {
  const list = o.set || [e], n = list.length, lvl = style === 't_level';
  const p = { style, voice: [], sfx: [], items: [], n };
  p.sfx.push({ k: 'pop', at: .05 }, { k: 'rise', at: .1 });
  let t = lvl ? .7 : .55;
  list.forEach((x, i) => {
    const it = { i, tIn: t }; p.items.push(it); p.sfx.push({ k: 'whoosh', at: t - .05 });
    const wd = d['w' + i] || .9, ad = d['a' + i] || 1.2;
    it.wAt = t + (lvl ? .35 : .15); if (d['w' + i]) p.voice.push({ k: 'w' + i, at: it.wAt });
    if (lvl) {
      it.tCount = it.wAt + wd + .15; for (let k = 0; k < 3; k++) p.sfx.push({ k: 'tick', at: it.tCount + k * .85 });
      it.rev = it.tCount + 2.55;
    } else { it.tThink = it.wAt + wd + .05; it.rev = it.tThink + .85; p.sfx.push({ k: 'tick', at: it.tThink + .3 }, { k: 'tick', at: it.tThink + .6 }); }
    p.sfx.push({ k: lvl ? 'ding' : 'pop', at: it.rev });
    it.aAt = it.rev + .1; if (d['a' + i]) p.voice.push({ k: 'a' + i, at: it.aAt });
    it.end = it.aAt + ad + (lvl ? .7 : .3); t = it.end;
  });
  p.tOut = t; p.sfx.push({ k: 'boom', at: t }, { k: 'shimmer', at: t + .2 });
  p.total = Math.max(t + 2.8, MIN_LEN);
  return p;
}

// ================= drawing =================
const can = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
let LOOPC = null;
export function draw3(ctx, t, e, p, o, lvl) {
  drawAt(ctx, t, e, p, o, lvl);
  // seamless loop: the last moment melts into the opening frame
  const k = prog(t, p.total - LOOP, LOOP);
  if (k > 0) {
    const c = LOOPC || (LOOPC = can(W, H)), g = c.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); drawAt(g, .02, e, p, o, 0);
    ctx.save(); ctx.globalAlpha = eInOut(k); ctx.drawImage(c, 0, 0); ctx.restore();
  }
}
function drawAt(ctx, t, e, p, o, lvl) {
  if (p.style === 't_stop') return drawStop(ctx, t, e, p, o, lvl);
  if (p.style === 't_level') return drawLevel(ctx, t, e, p, o, lvl);
  return drawRapid(ctx, t, e, p, o, lvl);
}

function bg(ctx, t, a, b, glow) {
  const g = ctx.createLinearGradient(0, 0, W * .3, H); g.addColorStop(0, a); g.addColorStop(1, b);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // drifting soft lights
  for (let i = 0; i < 3; i++) {
    const x = W * (.2 + .6 * ((Math.sin(t * .35 + i * 2.1) + 1) / 2)), y = H * (.2 + .3 * i + .05 * Math.sin(t * .5 + i)), r = 520;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, glow[i % glow.length]); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  }
  // fine dot grid
  ctx.fillStyle = 'rgba(255,255,255,.045)';
  for (let y = 40 + (t * 18) % 60; y < H; y += 60) for (let x = 30; x < W; x += 60) ctx.fillRect(x, y, 3, 3);
}
function pill(ctx, text, cx, cy, size, fill, ink, padX = 44) {
  ctx.save(); ctx.direction = 'rtl'; font(ctx, 800, size, F.ar);
  const w = ctx.measureText(text).width + padX * 2, h = size * 1.75;
  ctx.fillStyle = fill; rr(ctx, cx - w / 2, cy - h / 2, w, h, h / 2); ctx.fill(); ctx.restore();
  arText(ctx, text, cx, cy + 2, 800, size, F.ar, ink, W - 80);
  return w;
}
function pageTag(ctx, o, t) {
  ctx.save(); ctx.globalAlpha = .75; arText(ctx, o.page || 'نُطق', W / 2, 96, 700, 34, F.ar, '#FFFFFF', 700); ctx.restore();
}
function mark(ctx, x, y, r, ok, s = 1) {
  if (s <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = ok ? '#2ECC71' : '#E63946'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = r * .22; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
  if (ok) { ctx.moveTo(-r * .42, 0); ctx.lineTo(-r * .1, r * .32); ctx.lineTo(r * .45, -r * .35); }
  else { ctx.moveTo(-r * .35, -r * .35); ctx.lineTo(r * .35, r * .35); ctx.moveTo(r * .35, -r * .35); ctx.lineTo(-r * .35, r * .35); }
  ctx.stroke(); ctx.restore();
}
function gradWord(ctx, word, cx, cy, size, c1, c2, glow) {
  ctx.save(); ctx.direction = 'ltr'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; font(ctx, 800, size, F.en);
  const tw = ctx.measureText(word).width, g = ctx.createLinearGradient(cx - tw / 2, 0, cx + tw / 2, 0); g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.shadowColor = glow; ctx.shadowBlur = 40; ctx.fillStyle = g; ctx.fillText(word, cx, cy); ctx.shadowBlur = 0; ctx.fillText(word, cx, cy); ctx.restore();
}
function speakerIcon(ctx, x, y, level, color) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-22, -10); ctx.lineTo(-10, -10); ctx.lineTo(5, -24); ctx.lineTo(5, 24); ctx.lineTo(-10, 10); ctx.lineTo(-22, 10); ctx.closePath(); ctx.fill();
  for (let i = 1; i <= 2; i++) { ctx.globalAlpha = clamp(level * 3 - (i - 1) * .4, .25, 1); ctx.beginPath(); ctx.arc(7, 0, 12 + i * 11, -.9, .9); ctx.stroke(); }
  ctx.restore();
}
function sparkles(ctx, cx, cy, t, t0, color) {
  const k = prog(t, t0, 1.1); if (k <= 0 || k >= 1) return;
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2 + i, r = 120 + eOut(k) * (260 + (i % 4) * 60), s = (1 - k) * (8 + (i % 3) * 5);
    ctx.save(); ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r * .55); ctx.rotate(k * 4 + i); ctx.fillStyle = color;
    ctx.beginPath(); for (let j = 0; j < 4; j++) { ctx.lineTo(0, -s * 2.2); ctx.rotate(Math.PI / 4); ctx.lineTo(0, -s * .6); ctx.rotate(Math.PI / 4); } ctx.fill(); ctx.restore();
  }
}
function card(ctx, x, y, w, h, fill, stroke) { ctx.fillStyle = fill; rr(ctx, x, y, w, h, 44); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = stroke; ctx.stroke(); }
function ctaBox(ctx, t, at, l1, l2, color = '#FFD84D') {
  const a = eBack(prog(t, at, .5)); if (a <= 0) return;
  ctx.save(); ctx.translate(W / 2, 1625); ctx.scale(clamp(a, 0, 1.2), clamp(a, 0, 1.2));
  ctx.fillStyle = color; rr(ctx, -450, -95, 900, 190, 40); ctx.fill();
  arText(ctx, l1, 0, -30, 900, 48, F.ar, '#14141C', 840);
  arText(ctx, l2, 0, 42, 700, 36, F.ar, 'rgba(20,20,28,.8)', 840);
  ctx.restore();
}

// ---------- t_stop ----------
function drawStop(ctx, t, e, p, o, lvl) {
  bg(ctx, t, '#0C0F24', '#1B1145', ['rgba(120,70,255,.22)', 'rgba(0,200,255,.14)', 'rgba(255,60,120,.12)']);
  pageTag(ctx, o, t);
  ctx.save(); ctx.translate(0, 90);
  // hook label
  const hb = eBack(prog(t, 0, .35));
  ctx.save(); ctx.translate(W / 2, 205); ctx.scale(clamp(hb, .6, 1.1), clamp(hb, .6, 1.1)); pill(ctx, 'طوّر إنجليزيتك', 0, 0, 46, '#FFD84D', '#14141C'); ctx.restore();
  // card 1: the plain phrase, struck out
  const bs = e.bs || 'very good', dim = 1 - .45 * eOut(prog(t, p.tSay, .4)), up = eOut(prog(t, p.tSay, .5));
  ctx.save(); ctx.globalAlpha = dim; ctx.translate(0, -20 * up);
  card(ctx, 90, 300, 900, 270, 'rgba(230,57,70,.14)', 'rgba(230,57,70,.85)');
  arText(ctx, 'بدل ما تقول', W - 150, 360, 800, 42, F.ar, '#FF8A93', 600, 'right');
  const s1 = fitSize(ctx, bs, 700, F.en, 104, 50, 760);
  enText(ctx, bs, W / 2, 470, 700, s1, F.en, 'rgba(255,255,255,.92)');
  font(ctx, 700, s1, F.en); const bw = ctx.measureText(bs).width;
  const sk = eInOut(prog(t, p.tStrike, .3));
  if (sk > 0) { ctx.strokeStyle = '#E63946'; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(W / 2 - bw / 2 - 20, 475); ctx.lineTo(W / 2 - bw / 2 - 20 + (bw + 40) * sk, 465); ctx.stroke(); }
  mark(ctx, 160, 360, 40, false, eBack(prog(t, p.tStrike + .1, .35)));
  ctx.restore();
  // shake on strike
  // card 2: the advanced word
  const c2 = eBack(prog(t, p.tSay - .15, .5));
  if (c2 > 0) {
    const br = c2 >= 1 ? 1 + .012 * Math.sin(t * 3.2) : clamp(c2, 0, 1.15);
    ctx.save(); ctx.translate(W / 2, 790); ctx.scale(br, br); ctx.translate(-W / 2, -790);
    card(ctx, 90, 610, 900, 400, 'rgba(46,204,113,.14)', 'rgba(46,204,113,.9)');
    arText(ctx, 'قُل', W - 150, 670, 900, 46, F.ar, '#7CFFB2', 400, 'right');
    mark(ctx, 160, 670, 40, true, eBack(prog(t, p.tSay + .1, .35)));
    const sz = fitSize(ctx, e.w, 800, F.en, 150, 64, 800);
    gradWord(ctx, e.w, W / 2, 800, sz, '#7CFFB2', '#3CE0FF', 'rgba(60,224,255,.55)');
    const pa = eOut(prog(t, p.tPron - .2, .4));
    if (pa > 0) {
      ctx.globalAlpha = pa;
      const line = [e.ipa, e.pr ? 'تُنطق: ' + e.pr : ''].filter(Boolean);
      if (e.ipa) enText(ctx, e.ipa, W / 2, 905, 500, 40, F.ipa, 'rgba(255,255,255,.8)');
      if (e.pr) arText(ctx, line[line.length - 1], W / 2, 960, 700, 36, F.ar, '#FFD84D', 820);
    }
    ctx.restore();
    speakerIcon(ctx, 150, 955, lvl, '#7CFFB2');
    sparkles(ctx, W / 2, 800, t, p.tSay + .05, '#FFE66D');
  }
  // meaning
  const ma = eBack(prog(t, p.tMean, .45));
  if (ma > 0) {
    ctx.save(); ctx.translate(W / 2, 1110); ctx.scale(clamp(ma, 0, 1.1), clamp(ma, 0, 1.1));
    ctx.fillStyle = '#FFD84D'; rr(ctx, -450, -70, 900, 140, 36); ctx.fill();
    const m = e.ar, ms = (ctx.direction = 'rtl', fitSize(ctx, m, 900, F.ar, 62, 36, 820));
    arText(ctx, m, 0, 4, 900, ms, F.ar, '#14141C', 840); ctx.restore();
    if (e.pos) { ctx.save(); ctx.globalAlpha = clamp(ma); arText(ctx, POS_AR[e.pos] || e.pos, W / 2, 1200, 700, 30, F.ar, 'rgba(255,255,255,.6)', 400); ctx.restore(); }
  }
  // example
  if (p.tEx != null && e.ex) {
    const ea = eOut(prog(t, p.tEx, .45)); if (ea > 0) {
      ctx.save(); ctx.globalAlpha = ea; ctx.translate(0, (1 - ea) * 40);
      const hgt = enSentence(ctx, e.ex, e.w, W / 2, 1245, 44, '#FFFFFF', '#3CE0FF', '#0C0F24', 880, eInOut(prog(t, p.tEx + .35, .5)));
      if (e.exar) arText(ctx, e.exar, W / 2, 1245 + hgt + 34, 600, 34, F.ar, 'rgba(255,255,255,.7)', 900);
      ctx.restore();
    }
  }
  ctx.restore();
  if (p.tCta) ctaBox(ctx, t, p.tCta, 'احفظ الفيديو وجرّبها بجملة بالتعليقات', 'وتابع ' + (o.page || 'الصفحة') + ' لكلمة أقوى كل يوم');
  // flash on strike
  const fl = 1 - prog(t, p.tStrike, .12); if (t >= p.tStrike && fl > 0) { ctx.fillStyle = `rgba(230,57,70,${.25 * fl})`; ctx.fillRect(0, 0, W, H); }
}

// ---------- t_level ----------
const LV = [['سهلة', '#2ECC71'], ['متوسطة', '#FF9F1C'], ['صعبة', '#E63946']];
function drawLevel(ctx, t, e, p, o, lvl) {
  const list = o.set || [e];
  bg(ctx, t, '#120B2E', '#2A0E3D', ['rgba(255,80,160,.18)', 'rgba(110,90,255,.2)', 'rgba(255,200,60,.1)']);
  pageTag(ctx, o, t);
  ctx.save(); ctx.translate(0, 110);
  const ha = eBack(prog(t, 0, .4));
  ctx.save(); ctx.translate(W / 2, 205); ctx.scale(clamp(ha, .5, 1.1), clamp(ha, .5, 1.1));
  arText(ctx, 'اختبر مستواك بالإنجليزي', 0, 0, 900, 74, F.ar, '#FFFFFF', 980);
  arText(ctx, 'الكلمة الثالثة للمحترفين فقط', 0, 82, 800, 42, F.ar, '#FFD84D', 980);
  ctx.restore();
  const cur = p.items.filter(it => t >= it.tIn).length - 1;
  // steps
  for (let i = 0; i < 3; i++) {
    const x = W / 2 + (1 - i) * 300, y = 410, it = p.items[i], on = i === cur && t < p.tOut, done = it && t >= it.rev;
    ctx.save(); ctx.globalAlpha = on || done ? 1 : .45;
    ctx.fillStyle = on ? LV[i][1] : 'rgba(255,255,255,.1)'; rr(ctx, x - 140, y - 44, 280, 88, 44); ctx.fill();
    if (!on) { ctx.strokeStyle = LV[i][1]; ctx.lineWidth = 4; ctx.stroke(); }
    arText(ctx, `${i + 1}. ${LV[i][0]}`, x + (done ? 22 : 0), y + 2, 800, 36, F.ar, '#FFFFFF', 200);
    if (done) mark(ctx, x - 108, y, 20, true, 1);
    ctx.restore();
  }
  if (t < p.tOut && cur >= 0) {
    const it = p.items[cur], x = list[cur] || e, si = eOut(prog(t, it.tIn, .35)), so = cur < p.n - 1 ? eInOut(prog(t, it.end - .25, .25)) : 0;
    ctx.save(); ctx.translate((1 - si) * -W + so * W, 0);
    card(ctx, 90, 520, 900, 820, 'rgba(255,255,255,.07)', LV[cur][1]);
    pill(ctx, `${x.lv || ''}  ·  ${POS_AR[x.pos] || ''}`, W / 2, 600, 34, LV[cur][1], '#FFFFFF', 34);
    const sz = fitSize(ctx, x.w, 800, F.en, 140, 60, 800);
    gradWord(ctx, x.w, W / 2, 770, sz, '#FFFFFF', '#FFD0F0', 'rgba(255,120,200,.45)');
    if (x.pr) arText(ctx, x.pr, W / 2, 880, 700, 42, F.ar, 'rgba(255,255,255,.75)', 820);
    speakerIcon(ctx, W / 2, 960, lvl, '#FFD84D');
    if (t < it.rev) {
      if (t >= it.tCount) { ringT(ctx, W / 2, 1150, t, it.tCount, it.rev, LV[cur][1]); arText(ctx, 'تعرف معناها؟', W / 2, 1290, 800, 40, F.ar, '#FFFFFF', 800); }
    } else {
      const ra = eBack(prog(t, it.rev, .45));
      ctx.save(); ctx.translate(W / 2, 1150); ctx.scale(clamp(ra, 0, 1.1), clamp(ra, 0, 1.1));
      ctx.fillStyle = '#FFD84D'; rr(ctx, -400, -90, 800, 180, 40); ctx.fill();
      const m = first(x.ar); ctx.direction = 'rtl'; const ms = fitSize(ctx, m, 900, F.ar, 70, 38, 740);
      arText(ctx, m, 0, 4, 900, ms, F.ar, '#14141C', 760); ctx.restore();
      sparkles(ctx, W / 2, 1150, t, it.rev, '#FFE66D');
    }
    ctx.restore();
  }
  ctx.restore();
  if (t >= p.tOut - .1) scoreOutro(ctx, t, p.tOut, 'عرفت كم كلمة؟', ['1', '2', '3'], 'اكتب رقمك بالتعليقات', 'وشارك الفيديو مع صديق يتحداك');
}
function ringT(ctx, x, y, t, t0, t1, color) {
  const k = prog(t, t0, t1 - t0), left = Math.max(0, t1 - t), n = Math.ceil(left / ((t1 - t0) / 3));
  ctx.save(); ctx.translate(x, y);
  ctx.lineWidth = 16; ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.beginPath(); ctx.arc(0, 0, 90, 0, 7); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, 90, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - k)); ctx.stroke();
  enText(ctx, String(Math.max(1, n)), 0, 6, 800, 90, F.en, '#FFFFFF'); ctx.restore();
}
function scoreOutro(ctx, t, at, title, chips, l1, l2) {
  const a = eOut(prog(t, at - .1, .4)); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = 'rgba(8,6,20,.78)'; ctx.fillRect(0, 0, W, H); ctx.restore();
  const ta = eBack(prog(t, at, .5));
  ctx.save(); ctx.translate(W / 2, 640); ctx.scale(clamp(ta, 0, 1.1), clamp(ta, 0, 1.1)); arText(ctx, title, 0, 0, 900, 96, F.ar, '#FFFFFF', 980); ctx.restore();
  const gap = Math.min(170, 900 / chips.length), x0 = W / 2 - gap * (chips.length - 1) / 2;
  chips.forEach((c, i) => {
    const s = eBack(prog(t, at + .25 + i * .1, .4)); if (s <= 0) return;
    const bob = Math.sin(t * 4 + i) * 8;
    ctx.save(); ctx.translate(x0 + i * gap, 860 + bob); ctx.scale(s, s);
    ctx.fillStyle = ['#2ECC71', '#3CE0FF', '#FFD84D', '#FF9F1C', '#FF5DA2', '#E63946'][i % 6]; ctx.beginPath(); ctx.arc(0, 0, Math.min(70, gap * .42), 0, 7); ctx.fill();
    enText(ctx, c, 0, 6, 800, Math.min(76, gap * .45), F.en, '#14141C'); ctx.restore();
  });
  const la = eOut(prog(t, at + .6, .4));
  ctx.save(); ctx.globalAlpha = la;
  // comment bubble
  ctx.fillStyle = '#FFFFFF'; rr(ctx, W / 2 - 400, 1010, 800, 150, 40); ctx.fill();
  ctx.beginPath(); ctx.moveTo(W / 2 + 220, 1155); ctx.lineTo(W / 2 + 290, 1215); ctx.lineTo(W / 2 + 300, 1155); ctx.fill();
  arText(ctx, l1, W / 2, 1086, 900, 56, F.ar, '#14141C', 760);
  arText(ctx, l2, W / 2, 1290, 700, 40, F.ar, 'rgba(255,255,255,.85)', 900);
  ctx.restore();
}

// ---------- t_rapid ----------
function drawRapid(ctx, t, e, p, o, lvl) {
  const list = o.set || [e];
  bg(ctx, t, '#1A0B0B', '#3A0F1F', ['rgba(255,120,40,.22)', 'rgba(255,40,90,.18)', 'rgba(255,220,60,.1)']);
  pageTag(ctx, o, t);
  ctx.save(); ctx.translate(0, 120);
  const ha = eBack(prog(t, 0, .35));
  ctx.save(); ctx.translate(W / 2, 200); ctx.scale(clamp(ha, .5, 1.1), clamp(ha, .5, 1.1));
  arText(ctx, `${p.n} كلمات بسرعة`, 0, 0, 900, 84, F.ar, '#FFFFFF', 980);
  arText(ctx, 'كم وحدة تعرف؟ عدّها وياك', 0, 86, 800, 42, F.ar, '#FFD84D', 980);
  ctx.restore();
  const cur = p.items.filter(it => t >= it.tIn).length - 1;
  // progress dots
  for (let i = 0; i < p.n; i++) {
    const x = W / 2 + ((p.n - 1) / 2 - i) * 110, it = p.items[i], done = it && t >= it.rev, on = i === cur && t < p.tOut;
    ctx.fillStyle = done ? '#FFD84D' : on ? '#FFFFFF' : 'rgba(255,255,255,.2)';
    ctx.beginPath(); ctx.arc(x, 1430, on ? 22 : 16, 0, 7); ctx.fill();
  }
  if (t < p.tOut && cur >= 0) {
    const it = p.items[cur], x = list[cur] || e, si = eBack(prog(t, it.tIn, .3));
    // big counter
    ctx.save(); ctx.translate(W / 2, 420); ctx.scale(clamp(si, 0, 1.2), clamp(si, 0, 1.2));
    enText(ctx, `${cur + 1}/${p.n}`, 0, 0, 800, 76, F.en, '#FF8A3D'); ctx.restore();
    ctx.save(); ctx.translate(W / 2, 820); ctx.rotate((1 - clamp(si)) * -.12); ctx.scale(clamp(si, 0, 1.1), clamp(si, 0, 1.1)); ctx.translate(-W / 2, -820);
    card(ctx, 90, 520, 900, 600, 'rgba(255,255,255,.08)', 'rgba(255,138,61,.9)');
    const sz = fitSize(ctx, x.w, 800, F.en, 150, 60, 800);
    gradWord(ctx, x.w, W / 2, 680, sz, '#FFE66D', '#FF8A3D', 'rgba(255,138,61,.5)');
    if (x.pr) arText(ctx, x.pr, W / 2, 790, 700, 42, F.ar, 'rgba(255,255,255,.75)', 820);
    speakerIcon(ctx, W / 2, 860, lvl, '#FFE66D');
    if (t < it.rev) {
      if (t >= it.tThink) { const k = prog(t, it.tThink, it.rev - it.tThink); ctx.fillStyle = 'rgba(255,255,255,.15)'; rr(ctx, 190, 975, 700, 26, 13); ctx.fill(); ctx.fillStyle = '#FF8A3D'; rr(ctx, 190 + 700 * k, 975, 700 * (1 - k), 26, 13); ctx.fill(); }
    } else {
      // flip reveal
      const fk = clamp(prog(t, it.rev, .3)), sy = Math.abs(Math.cos((1 - fk) * Math.PI / 2));
      ctx.save(); ctx.translate(W / 2, 1000); ctx.scale(1, Math.max(.02, sy));
      ctx.fillStyle = '#FFD84D'; rr(ctx, -400, -80, 800, 160, 36); ctx.fill();
      const m = first(x.ar); ctx.direction = 'rtl'; const ms = fitSize(ctx, m, 900, F.ar, 66, 36, 740);
      arText(ctx, m, 0, 4, 900, ms, F.ar, '#14141C', 760); ctx.restore();
    }
    ctx.restore();
  }
  ctx.restore();
  if (t >= p.tOut - .1) scoreOutro(ctx, t, p.tOut, `عرفت كم من ${p.n}؟`, Array.from({ length: p.n + 1 }, (_, i) => String(i)), 'اكتب رقمك بالتعليقات', 'وتابع حتى توصلك كلمات جديدة كل يوم');
}
