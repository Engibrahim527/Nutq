// Nutq Studio — two more Reel styles:
//  f_fast : fast cuts through article snippets in a wide band, swirl shots, pronunciation & meaning subtitles, gradient end card
//  c_duo  : cartoon dialogue — Sami (asks in English) and Bolbol the parrot (answers in Arabic), several words per video
import { W, H, F, clamp, prog, eOut, eBack, eInOut, font, fitSize, wrap, rr, arText, enText, targetSpans, drawQ } from './render.js';

export const STYLE2 = {
  f_fast: { name: 'السريع', badge: 'جديد', kind: 'new', desc: 'شريط عريض وسط الشاشة، قطعات سريعة جدًا بين أسطر مقالات والكلمة مظللة بالأصفر مع علامة استفهام حمراء، دوامات، والنطق والمعنى مكتوبان، ثم الكلمة بألوان متدرجة على الأسود.' },
  c_duo: { name: 'حوار كرتوني', badge: 'جديد', kind: 'new', desc: 'سامي يسأل بالإنجليزي «شنو معنى الكلمة؟» والببغاء بلبل يجاوب بالعربي، مع بداية ونهاية للحوار. فيديو واحد يجمع كلماتك المختارة (حتى 8 كلمات).' },
};
export const NEED2 = { f_fast: 'no', c_duo: 'no' };
// the fixed dialogue lines; the audio for them is pre-rendered (same order)
export const DUO_INTRO = [["Hey Bolbol, ready for a quick quiz?", 'أكيد، يلا اسألني!'], ['Bolbol, I have some new words for you.', 'جاهز، هات الكلمات!'], ["Let's see how smart you are today!", 'أنا جاهز دائماً!']];
export const DUO_OUTRO = [['Wow, you got them all!', 'تابعونا لتتعلموا كلمة جديدة كل يوم!'], ['Not bad, Bolbol!', 'اكتبوا جملة بكلمة منها في التعليقات!'], ["That's all for today!", 'تابعوا الصفحة للمزيد!']];
export const DUO_MAX = 8;
export const meaning1 = ar => String(ar || '').split(/\s*\/\s*/)[0].trim();
export const duoVariant = list => list.reduce((a, e) => a + e.w.length, 0) % 3;

const rnd = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
const can = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const memo = new Map();
function cached(key, fn) { if (!memo.has(key)) { if (memo.size > 30) memo.clear(); memo.set(key, fn()); } return memo.get(key); }

// ================= plans =================
export function makePlan2(style, e, d, o) {
  return style === 'c_duo' ? planDuo(e, d, o) : planFast(e, d, o);
}
function planFast(e, d, o) {
  const w = d.w || 1, a = d.a, p = { style: 'f_fast', voice: [], sfx: [] };
  p.cut = .42; p.swirls = [2.35, 4.85]; p.tEnd = 6.7;
  p.cuts = []; for (let c = p.cut; c < p.tEnd - .1; c += p.cut) { if (p.swirls.some(s => c > s - .05 && c < s + .5)) continue; p.cuts.push(c); p.sfx.push({ k: 'tick', at: c }); }
  p.swirls.forEach(s => p.sfx.push({ k: 'whoosh', at: s - .05 }, { k: 'whoosh', at: s + .45 }));
  p.sfx.push({ k: 'pop', at: .35 });
  p.voice.push({ k: 'w', at: .45 }, { k: 'w', at: 2.95 }, { k: 'w', at: 5.35 });
  p.sfx.push({ k: 'boom', at: p.tEnd - .05 }, { k: 'shimmer', at: p.tEnd + .45 });
  p.voice.push({ k: 'w', at: p.tEnd + .2 });
  let t = p.tEnd + .2 + w + .25;
  p.tMean = t - .1;
  if (a) { p.voice.push({ k: 'a', at: t }); t += a + .3; }
  if (o.guess) { p.tCta = t; p.sfx.push({ k: 'rise', at: t - .1 }); t += 2.0; } else t += .9;
  p.total = t;
  return p;
}
function planDuo(e, d, o) {
  const list = (e.list || [e]).slice(0, DUO_MAX), v = duoVariant(list);
  const p = { style: 'c_duo', voice: [], sfx: [], segs: [], caps: [], v, n: list.length };
  let t = .35;
  const say = (who, k, est) => { const dur = d[k] || est; if (d[k]) p.voice.push({ k, at: t }); p.segs.push({ who, at: t, end: t + dur, k }); t += dur; };
  // intro
  let cap = { at: t, en: DUO_INTRO[v][0] }; p.caps.push(cap); p.sfx.push({ k: 'pop', at: t - .05 });
  say('A', 'iq', 2.0); t += .2; cap.arAt = t; cap.ar = DUO_INTRO[v][1]; say('B', 'ia', 1.5); t += .45;
  list.forEach((x, i) => {
    cap = { at: t, word: x.w, i }; p.caps.push(cap); p.sfx.push({ k: 'whoosh', at: t - .08 });
    say('A', 'q' + i, 1.6); t += .18;
    cap.arAt = t; cap.ar = meaning1(x.ar); p.sfx.push({ k: 'pop', at: t });
    say('B', 'a' + i, 1.4); t += .55;
  });
  cap = { at: t, en: DUO_OUTRO[v][0] }; p.caps.push(cap); p.sfx.push({ k: 'whoosh', at: t - .08 });
  say('A', 'oq', 1.4); t += .2; cap.arAt = t; cap.ar = DUO_OUTRO[v][1]; p.sfx.push({ k: 'rise', at: t }); say('B', 'oa', 2.0);
  p.total = t + 1.1;
  return p;
}

// ================= fast style =================
const BAND_H = 640, BAND_Y = (1920 - BAND_H) / 2 - 40; // literal: render.js constants are not initialised yet when this module loads
const HEADS = ['Perspectives on {w}', 'Understanding {w}: a closer look', 'Why {w} matters more than ever', '{W} in everyday life', 'The surprising story of {w}', 'How {w} shapes the way we live', 'Experts explain {w} in simple terms', 'Dynamics: {w} in the modern world', 'Rethinking {w}', 'A short guide to {w}'];
const BODY = 'The article explores the topic in depth and looks at real examples from daily life. It discusses the role of habits, culture and language in how people think and act. Researchers have studied the idea for years, and their findings are often surprising. The piece also examines common mistakes and offers simple ways to improve. Readers are encouraged to reflect on their own experience and share their views. '.repeat(3);
function fastPage(e, n) {
  const pw = 1500, ph = 900, c = can(pw, ph), g = c.getContext('2d');
  const tone = 236 + Math.floor(rnd(n + 4) * 14);
  g.fillStyle = `rgb(${tone},${tone},${tone - 2})`; g.fillRect(0, 0, pw, ph);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${rnd(i + n * 7) * .035})`; g.fillRect(rnd(i * 3 + n) * pw, rnd(i * 5 + n) * ph, 2 + rnd(i) * 3, 2); }
  for (let i = 0; i < 4; i++) { g.strokeStyle = `rgba(0,0,0,${.04 + rnd(i + n) * .05})`; g.lineWidth = 2; g.beginPath(); const y = rnd(i * 9 + n) * ph; g.moveTo(0, y); g.bezierCurveTo(pw * .3, y + 40, pw * .6, y - 40, pw, y + 10); g.stroke(); }
  const useEx = n % 3 === 2 && e.ex, serif = n % 2 === 0;
  const fam = serif ? F.serif : F.en, x0 = 60, x1 = pw - 60;
  // headline (faded, cut off at top)
  g.fillStyle = 'rgba(40,40,40,.55)'; g.font = `800 64px ${serif ? F.serif : F.en}`; g.textBaseline = 'alphabetic';
  const hd = HEADS[(n + 3) % HEADS.length].replace('{w}', e.w).replace('{W}', e.w[0].toUpperCase() + e.w.slice(1));
  g.fillText(hd, x0 - rnd(n) * 300, 70);
  // the line with the word
  const line = useEx ? e.ex : HEADS[n % HEADS.length].replace('{w}', e.w).replace('{W}', e.w[0].toUpperCase() + e.w.slice(1)) + ' ' + BODY.slice(0, 80);
  const size = 66, words = line.split(/\s+/), { hit } = targetSpans(line, e.w);
  g.font = `${useEx ? 500 : 700} ${size}px ${fam}`;
  const sp = g.measureText(' ').width, hi = [...hit];
  const pre = words.slice(0, hi[0] || 0).reduce((a, wd) => a + g.measureText(wd).width + sp, 0);
  const hw = hi.length ? words.slice(hi[0], hi[hi.length - 1] + 1).reduce((a, wd) => a + g.measureText(wd).width + sp, 0) - sp : 0;
  let x = pw / 2 - pre - hw / 2 + (rnd(n + 1) - .5) * 240, y = 420; const rects = [], sx = x;
  words.forEach((wd, i) => { const ww = g.measureText(wd).width; if (hit.has(i)) rects.push({ x, y: y - size * .85, w: ww, h: size * 1.12 }); x += ww + sp; });
  rects.forEach(r => { g.fillStyle = '#F7DC3A'; g.fillRect(r.x - 10, r.y, r.w + 20, r.h); });
  let xx = sx;
  words.forEach((wd, i) => { g.fillStyle = hit.has(i) ? '#121212' : 'rgba(30,30,30,.86)'; g.fillText(wd, xx, y); xx += g.measureText(wd).width + sp; });
  // body text above & below (softer)
  g.font = `400 46px ${fam}`; g.fillStyle = 'rgba(60,60,60,.5)';
  const bl = wrap(g, BODY.slice(n * 37 % 200), pw * 1.3);
  [-2, -1, 1, 2, 3, 4].forEach((k, j) => { if (bl[j]) g.fillText(bl[j], x0 - 200 - rnd(n + j) * 200, y + k * 74 + (k > 0 ? 20 : -30)); });
  const f = rects.length ? { x: rects[0].x + (rects[rects.length - 1].x + rects[rects.length - 1].w - rects[0].x) / 2, y: rects[0].y + rects[0].h / 2, qx: rects[rects.length - 1].x + rects[rects.length - 1].w + 14, qy: rects[0].y } : { x: pw / 2, y, qx: pw / 2, qy: y - 60 };
  return { c, f };
}
function swirl(g, t, k) {
  g.fillStyle = '#4A4740'; g.fillRect(0, 0, W, BAND_H);
  const cx = W / 2 + Math.sin(k * 6) * 30, cy = BAND_H / 2;
  for (let i = 14; i >= 0; i--) {
    const r = 40 + i * 60 * (1 + k * .5), a = t * (3 + i * .3) + i;
    const gr = g.createRadialGradient(cx, cy, r * .2, cx, cy, r);
    const l = 250 - i * 9; gr.addColorStop(0, `rgba(${l},${l - 4},${l - 22},.95)`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.save(); g.translate(cx, cy); g.rotate(a); g.scale(1.4, .9); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.restore();
  }
  for (let i = 0; i < 40; i++) { const a = rnd(i) * 7 + t * 4, r = (rnd(i + 3) * 500 + t * 900) % 620; g.strokeStyle = `rgba(255,255,240,${.18 * (1 - r / 620)})`; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, r, a, a + .5); g.stroke(); }
}
let BAND = null;
function drawFast(ctx, t, e, p, o) {
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  if (t < p.tEnd) {
    const band = BAND || (BAND = can(W, BAND_H)), g = band.getContext('2d');
    const sw = p.swirls.find(s => t >= s && t < s + .5);
    if (sw != null) swirl(g, t, (t - sw) / .5);
    else {
      const ci = p.cuts.filter(c => t >= c).length, shot = ci + (t > p.swirls[0] ? 1 : 0) + (t > p.swirls[1] ? 1 : 0);
      const pg = cached('fast|' + e.w + '|' + e.ex + '|' + (shot % 9), () => fastPage(e, shot % 9));
      const k = t - (ci ? p.cuts[ci - 1] : 0), s = 1.05 + rnd(shot) * .3 + k * .25, r = (rnd(shot + 2) - .5) * .06;
      g.fillStyle = '#ddd'; g.fillRect(0, 0, W, BAND_H);
      // keep the page covering the whole band
      let ox = W / 2 + (rnd(shot + 5) - .5) * 160, oy = BAND_H / 2 - 30;
      ox = Math.min(ox, pg.f.x * s - 40); ox = Math.max(ox, W + 40 - (pg.c.width - pg.f.x) * s);
      oy = Math.min(oy, pg.f.y * s - 40); oy = Math.max(oy, BAND_H + 40 - (pg.c.height - pg.f.y) * s);
      g.save(); g.translate(ox, oy); g.rotate(r); g.scale(s, s); g.translate(-pg.f.x, -pg.f.y); g.drawImage(pg.c, 0, 0); g.restore();
      const qa = eBack(clamp(k / .25));
      const qx = ox + (pg.f.qx - pg.f.x) * s, qy = oy + (pg.f.qy - pg.f.y) * s;
      drawQ(g, qx + 36, qy + 6, .26 * s * clamp(qa, 0, 1.2), t);
      if (k < .07) { g.fillStyle = `rgba(255,255,255,${.6 * (1 - k / .07)})`; g.fillRect(0, 0, W, BAND_H); }
      const vg = g.createRadialGradient(W / 2, BAND_H / 2, 200, W / 2, BAND_H / 2, 760); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = vg; g.fillRect(0, 0, W, BAND_H);
    }
    // punch-in at each cut
    const last = [0, ...p.cuts].filter(c => t >= c).pop(), pk = clamp((t - last) / .12), ps = 1 + .04 * (1 - eOut(pk));
    ctx.save(); ctx.translate(W / 2, BAND_Y + BAND_H / 2); ctx.scale(ps, ps); ctx.drawImage(band, -W / 2, -BAND_H / 2); ctx.restore();
    // subtitles: pronunciation and meaning, outlined
    const sa = eOut(prog(t, .3, .3));
    if (sa > 0) {
      ctx.save(); ctx.globalAlpha = sa;
      outlinedAr(ctx, `" ${e.pr || e.w} "`, W / 2, BAND_Y + BAND_H / 2 + 130, 56, '#FFFFFF', '#000');
      outlinedAr(ctx, `' ${meaning1(e.ar)} '`, W / 2, BAND_Y + BAND_H / 2 + 210, 50, '#FFFFFF', '#000');
      ctx.restore();
    }
  } else endFast(ctx, t, e, p, o);
  if (o.page) { ctx.save(); ctx.globalAlpha = .55; arText(ctx, o.page, W / 2, BAND_Y + BAND_H + 70, 700, 34, F.ar, '#FFFFFF', 700); ctx.restore(); }
  if (p.tCta != null) { const a = eOut(prog(t, p.tCta, .4)); if (a > 0) { ctx.save(); ctx.globalAlpha = a; arText(ctx, 'اكتبوا جملة بالكلمة بالتعليقات 👇', W / 2, 1420, 800, 50, F.ar, '#FFFFFF', 940); arText(ctx, 'وتابعوا ' + o.page + ' لكلمة جديدة كل يوم', W / 2, 1500, 600, 40, F.ar, 'rgba(255,255,255,.8)', 940); ctx.restore(); } }
}
function outlinedAr(ctx, text, x, y, size, fill, stroke) {
  ctx.save(); ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; font(ctx, 800, size, F.ar);
  ctx.lineJoin = 'round'; ctx.strokeStyle = stroke; ctx.lineWidth = size * .18; ctx.strokeText(text, x, y, 980); ctx.fillStyle = fill; ctx.fillText(text, x, y, 980); ctx.restore();
}
function endFast(ctx, t, e, p, o) {
  const k = t - p.tEnd, a = eBack(clamp(k / .35)), grad = eOut(prog(t, p.tEnd + .45, .4));
  const size = fitSize(ctx, e.w, 800, F.en, 170, 70, 940), tw = ctx.measureText(e.w).width;
  ctx.save(); ctx.translate(W / 2, 830); const sc = (.6 + .4 * clamp(a, 0, 1.1)) * (1 + k * .01); ctx.scale(sc, sc);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'ltr'; font(ctx, 800, size, F.en);
  if (grad > 0) {
    ctx.globalAlpha = grad; ctx.globalCompositeOperation = 'lighter';
    const j = 6 + 4 * Math.sin(t * 9); ctx.fillStyle = 'rgba(255,40,140,.8)'; ctx.fillText(e.w, -j, 0); ctx.fillStyle = 'rgba(40,220,255,.8)'; ctx.fillText(e.w, j, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
  ctx.lineJoin = 'round'; ctx.lineWidth = 14 * grad; if (grad > 0) { ctx.strokeStyle = '#FFFFFF'; ctx.strokeText(e.w, 0, 0); }
  let fill = '#FFFFFF';
  if (grad > 0) { const sh = (k * 160) % 500; const gr = ctx.createLinearGradient(-tw / 2 - sh, 0, tw / 2 + 500 - sh, 0); ['#FF4FA3', '#8A5CFF', '#2BD2FF', '#7CFFB2', '#FF4FA3'].forEach((c, i) => gr.addColorStop(i / 4, c)); fill = gr; }
  ctx.fillStyle = fill; ctx.fillText(e.w, 0, 0); ctx.restore();
  const ma = eBack(prog(t, p.tMean, .45));
  if (ma > 0) {
    const m = meaning1(e.ar);
    ctx.save(); ctx.globalAlpha = clamp(ma); ctx.translate(W / 2, 1000); ctx.scale(.8 + .2 * clamp(ma), .8 + .2 * clamp(ma));
    const ms = fitSize(ctx, m, 900, F.ar, 96, 48, 920); ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const gr = ctx.createLinearGradient(0, -ms / 2, 0, ms / 2); gr.addColorStop(0, '#7FD4FF'); gr.addColorStop(1, '#1E6BFF');
    ctx.lineJoin = 'round'; ctx.lineWidth = 10; ctx.strokeStyle = '#FFFFFF'; ctx.strokeText(m, 0, 0, 940); ctx.fillStyle = gr; ctx.fillText(m, 0, 0, 940); ctx.restore();
    if (e.pr) { const pa = eOut(prog(t, p.tMean + .3, .4)); ctx.save(); ctx.globalAlpha = pa; arText(ctx, e.pr, W / 2, 1110, 700, 44, F.ar, '#FF8FC8', 900); ctx.restore(); }
  }
}

// ================= cartoon dialogue =================
let SKY = null;
function scene(ctx, t, o) {
  if (o.bgImg) {
    const im = o.bgImg, s = Math.max(W / im.width, H / im.height) * (1.05 + t * .004);
    ctx.drawImage(im, W / 2 - im.width * s / 2, H / 2 - im.height * s / 2, im.width * s, im.height * s);
    const sh = ctx.createLinearGradient(0, 0, 0, 600); sh.addColorStop(0, 'rgba(0,0,0,.35)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sh; ctx.fillRect(0, 0, W, 600);
    return;
  }
  const HZ = 1090;
  if (!SKY) {
    SKY = can(W, H); const g = SKY.getContext('2d');
    const sk = g.createLinearGradient(0, 0, 0, HZ); sk.addColorStop(0, '#3F9BEA'); sk.addColorStop(.7, '#8FD0FF'); sk.addColorStop(1, '#CFEFFF'); g.fillStyle = sk; g.fillRect(0, 0, W, HZ);
    const sun = g.createRadialGradient(860, 260, 10, 860, 260, 320); sun.addColorStop(0, 'rgba(255,255,230,.95)'); sun.addColorStop(.25, 'rgba(255,250,210,.5)'); sun.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sun; g.fillRect(0, 0, W, 700);
    // distant city: low buildings, domes and a minaret
    for (let i = 0; i < 22; i++) { const x = i * 52 - 20, h = 60 + rnd(i) * 150; g.fillStyle = `rgba(${150 + rnd(i + 1) * 30},${175 + rnd(i + 2) * 20},${200},1)`; g.fillRect(x, HZ - h, 46 + rnd(i + 3) * 30, h); }
    g.fillStyle = '#9FB9CF'; g.beginPath(); g.arc(300, HZ - 150, 70, Math.PI, 0); g.fill(); g.fillRect(230, HZ - 150, 140, 150);
    g.fillRect(420, HZ - 330, 26, 330); g.beginPath(); g.arc(433, HZ - 330, 22, Math.PI, 0); g.fill();
    g.beginPath(); g.arc(760, HZ - 120, 55, Math.PI, 0); g.fill(); g.fillRect(705, HZ - 120, 110, 120);
    // road
    const rd = g.createLinearGradient(0, HZ, 0, H); rd.addColorStop(0, '#8C8F96'); rd.addColorStop(1, '#4A4D55'); g.fillStyle = rd;
    g.beginPath(); g.moveTo(W / 2 - 40, HZ); g.lineTo(W / 2 + 40, HZ); g.lineTo(W + 600, H); g.lineTo(-600, H); g.closePath(); g.fill();
    g.fillStyle = '#C9B48A'; g.beginPath(); g.moveTo(0, HZ); g.lineTo(W / 2 - 40, HZ); g.lineTo(-600, H); g.lineTo(0, H); g.fill();
    g.beginPath(); g.moveTo(W, HZ); g.lineTo(W / 2 + 40, HZ); g.lineTo(W + 600, H); g.lineTo(W, H); g.fill();
    g.fillStyle = '#7DBB4F'; g.beginPath(); g.moveTo(0, HZ); g.lineTo(W / 2 - 60, HZ); g.lineTo(-200, H * .78); g.lineTo(0, H * .78); g.fill();
    g.beginPath(); g.moveTo(W, HZ); g.lineTo(W / 2 + 60, HZ); g.lineTo(W + 200, H * .78); g.lineTo(W, H * .78); g.fill();
  }
  ctx.drawImage(SKY, 0, 0);
  // moving clouds
  for (let i = 0; i < 4; i++) { const x = ((rnd(i) * W + t * (12 + i * 6)) % (W + 400)) - 200, y = 140 + i * 110; ctx.fillStyle = 'rgba(255,255,255,.85)'; [[0, 0, 60], [55, -20, 70], [115, 0, 55], [60, 15, 60]].forEach(([dx, dy, r]) => { ctx.beginPath(); ctx.arc(x + dx, y + dy, r * .8, 0, 7); ctx.fill(); }); }
  // driving feel: centre dashes and palms moving towards the viewer
  const vx = W / 2, vy = HZ;
  for (let i = 0; i < 10; i++) {
    const z = ((i / 10 + t * .35) % 1), z2 = Math.min(1, z + .045), p1 = z * z, p2 = z2 * z2;
    const y1 = vy + (H - vy) * p1, y2 = vy + (H - vy) * p2, w1 = 4 + 40 * p1, w2 = 4 + 40 * p2;
    ctx.fillStyle = '#F5D547'; ctx.beginPath(); ctx.moveTo(vx - w1 / 2, y1); ctx.lineTo(vx + w1 / 2, y1); ctx.lineTo(vx + w2 / 2, y2); ctx.lineTo(vx - w2 / 2, y2); ctx.fill();
  }
  const palms = [];
  for (let i = 0; i < 8; i++) { const z = ((i / 8 + t * .12) % 1); palms.push({ z, side: i % 2 ? 1 : -1, i }); }
  palms.sort((a, b) => a.z - b.z).forEach(({ z, side, i }) => {
    const p = z * z, x = vx + side * (70 + 1500 * p), y = vy + (H - vy) * p * .55, s = .12 + 2.3 * p;
    palm(ctx, x, y, s, t + i);
  });
}
function palm(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = '#7A5A35'; ctx.lineWidth = 22; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(18, -260, 6, -520); ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 3; for (let k = 0; k < 14; k++) { ctx.beginPath(); ctx.moveTo(-10, -k * 36); ctx.lineTo(12, -k * 36 - 8); ctx.stroke(); }
  for (let k = 0; k < 8; k++) {
    const a = -Math.PI / 2 + (k - 3.5) * .42 + Math.sin(t * 1.5 + k) * .04, len = 190 + (k % 3) * 25;
    ctx.save(); ctx.translate(6, -520); ctx.rotate(a);
    ctx.fillStyle = k % 2 ? '#2E8B3A' : '#3AA548'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * .5, -42, len, 26); ctx.quadraticCurveTo(len * .5, 6, 0, 0); ctx.fill(); ctx.restore();
  }
  ctx.restore();
}
const INK = '#1E1E24';
function sami(ctx, x, y, t, talk, look, gest, blink) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 2.2) * 4);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 7;
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(0, 8, 150, 24, 0, 0, 7); ctx.fill();
  // legs & shoes
  ctx.fillStyle = '#2F3E68'; [-48, 48].forEach(dx => { rr(ctx, dx - 26, -270, 52, 262, 22); ctx.fill(); ctx.stroke(); });
  ctx.fillStyle = '#F4F4F4'; [-56, 56].forEach(dx => { ctx.beginPath(); ctx.ellipse(dx, -8, 46, 22, 0, 0, 7); ctx.fill(); ctx.stroke(); });
  // left arm (hanging)
  ctx.strokeStyle = INK; ctx.lineWidth = 46; ctx.beginPath(); ctx.moveTo(-118, -520); ctx.quadraticCurveTo(-160, -430, -150, -330); ctx.stroke();
  ctx.strokeStyle = '#F26B3A'; ctx.lineWidth = 32; ctx.stroke();
  // hoodie
  ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.fillStyle = '#F26B3A'; rr(ctx, -135, -575, 270, 330, 70); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#E0552A'; rr(ctx, -80, -385, 160, 80, 26); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 6; [-22, 22].forEach(dx => { ctx.beginPath(); ctx.moveTo(dx, -560); ctx.lineTo(dx + dx * .2, -470); ctx.stroke(); });
  // right arm: rests, or rises with an open palm while asking
  const g = eInOut(clamp(gest)), hx = 150 + 80 * g, hy = -330 - 250 * g + Math.sin(t * 6) * 8 * g;
  ctx.strokeStyle = INK; ctx.lineWidth = 46; ctx.beginPath(); ctx.moveTo(118, -520); ctx.quadraticCurveTo(170 + 40 * g, -440 - 60 * g, hx, hy); ctx.stroke();
  ctx.strokeStyle = '#F26B3A'; ctx.lineWidth = 32; ctx.stroke();
  ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.fillStyle = '#F5C59A';
  [[-150, -330], [hx, hy]].forEach(([px, py]) => { ctx.beginPath(); ctx.arc(px, py, 27, 0, 7); ctx.fill(); ctx.stroke(); });
  // head
  const tilt = Math.sin(t * 1.3) * .03 + (talk > .05 ? Math.sin(t * 9) * .025 : 0);
  ctx.save(); ctx.translate(0, -700); ctx.rotate(tilt);
  ctx.fillStyle = '#F5C59A'; [-138, 138].forEach(dx => { ctx.beginPath(); ctx.arc(dx, 10, 28, 0, 7); ctx.fill(); ctx.stroke(); });
  ctx.beginPath(); ctx.arc(0, 0, 140, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#3B2416'; ctx.beginPath(); ctx.moveTo(-136, -20); ctx.quadraticCurveTo(-140, -150, 0, -146); ctx.quadraticCurveTo(140, -150, 136, -20);
  ctx.quadraticCurveTo(90, -95, 40, -80); ctx.lineTo(20, -120); ctx.lineTo(0, -82); ctx.lineTo(-30, -118); ctx.lineTo(-50, -80); ctx.quadraticCurveTo(-100, -90, -136, -20); ctx.fill();
  const lx = look * 10, br = 8 + 14 * g;
  ctx.lineWidth = 8; ctx.strokeStyle = '#3B2416'; [-50, 50].forEach(dx => { ctx.beginPath(); ctx.moveTo(dx - 26, -58 - br + (dx < 0 ? 4 : 0)); ctx.lineTo(dx + 26, -62 - br); ctx.stroke(); });
  ctx.strokeStyle = INK; ctx.lineWidth = 5;
  [-50, 50].forEach(dx => {
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(dx, -8, 30, 36 * (1 - blink * .9), 0, 0, 7); ctx.fill(); ctx.stroke();
    if (blink < .6) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(dx + lx, -4, 14, 0, 7); ctx.fill(); ctx.fillStyle = '#FFF'; ctx.beginPath(); ctx.arc(dx + lx + 5, -10, 4, 0, 7); ctx.fill(); }
  });
  ctx.fillStyle = 'rgba(255,120,120,.35)'; [-88, 88].forEach(dx => { ctx.beginPath(); ctx.ellipse(dx, 48, 22, 13, 0, 0, 7); ctx.fill(); });
  const m = clamp(talk);
  if (m > .05) { ctx.fillStyle = '#7A1F2B'; ctx.beginPath(); ctx.ellipse(lx * .6, 74, 26 + 10 * m, 8 + 30 * m, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#E8656F'; ctx.beginPath(); ctx.ellipse(lx * .6, 74 + 18 * m, 16 + 6 * m, 6 + 8 * m, 0, 0, 7); ctx.fill(); }
  else { ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(lx * .6, 52, 34, .25 * Math.PI, .75 * Math.PI); ctx.stroke(); }
  ctx.restore(); ctx.restore();
}
function bolbol(ctx, x, y, t, talk, look, blink) {
  const hop = Math.abs(Math.sin(t * 2.6)) * 6;
  ctx.save(); ctx.translate(x, y - hop);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 7;
  ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(0, 8 + hop, 140, 22, 0, 0, 7); ctx.fill();
  // tail
  [['#1F6FD1', -.25], ['#2A9D44', 0], ['#E23A3A', .25]].forEach(([c, a]) => { ctx.save(); ctx.translate(20, -170); ctx.rotate(a + .35 + Math.sin(t * 2) * .04); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(40, 120, 34, 130, -.2, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); });
  // legs
  ctx.strokeStyle = '#E08A2E'; ctx.lineWidth = 14; [-40, 40].forEach(dx => { ctx.beginPath(); ctx.moveTo(dx, -140); ctx.lineTo(dx, -14); ctx.stroke(); [-24, 0, 24].forEach(tx => { ctx.beginPath(); ctx.moveTo(dx, -14); ctx.lineTo(dx + tx, 0); ctx.stroke(); }); });
  ctx.strokeStyle = INK; ctx.lineWidth = 7;
  // body & belly
  ctx.fillStyle = '#2DB84D'; ctx.beginPath(); ctx.ellipse(0, -340, 150, 215, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFD93B'; ctx.beginPath(); ctx.ellipse(0, -300, 96, 150, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(200,150,0,.5)'; ctx.lineWidth = 4; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(0, -380 + k * 50, 40, .2 * Math.PI, .8 * Math.PI); ctx.stroke(); }
  ctx.strokeStyle = INK; ctx.lineWidth = 7;
  // wings flap while talking
  const fl = clamp(talk) * Math.sin(t * 18) * .25 + Math.sin(t * 2) * .03;
  [-1, 1].forEach(sd => { ctx.save(); ctx.translate(sd * 135, -420); ctx.rotate(sd * (.25 + fl + (talk > .05 ? .15 : 0))); ctx.fillStyle = '#1F8E3A'; ctx.beginPath(); ctx.ellipse(sd * 10, 110, 58, 150, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#1F6FD1'; ctx.beginPath(); ctx.ellipse(sd * 12, 200, 40, 60, 0, 0, 7); ctx.fill(); ctx.restore(); });
  // head
  const tilt = Math.sin(t * 1.6) * .05 + (talk > .05 ? Math.sin(t * 11) * .03 : 0);
  ctx.save(); ctx.translate(0, -620); ctx.rotate(tilt);
  ['#E23A3A', '#FF8A1F', '#E23A3A'].forEach((c, k) => { ctx.save(); ctx.rotate((k - 1) * .35 + Math.sin(t * 3 + k) * .05); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, -150, 26, 64, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); });
  ctx.fillStyle = '#2DB84D'; ctx.beginPath(); ctx.arc(0, 0, 130, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#F2F7EC'; ctx.beginPath(); ctx.ellipse(-48, -6, 52, 60, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(48, -6, 52, 60, 0, 0, 7); ctx.fill();
  const lx = look * 10;
  ctx.lineWidth = 5;
  [-48, 48].forEach(dx => {
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(dx, -12, 32, 38 * (1 - blink * .9), 0, 0, 7); ctx.fill(); ctx.stroke();
    if (blink < .6) { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(dx + lx, -8, 16, 0, 7); ctx.fill(); ctx.fillStyle = '#FFF'; ctx.beginPath(); ctx.arc(dx + lx + 6, -15, 5, 0, 7); ctx.fill(); }
  });
  // beak: the lower jaw opens with the voice
  const m = clamp(talk); ctx.lineWidth = 6;
  ctx.save(); ctx.translate(lx * .5, 48); ctx.rotate(m * .55);
  ctx.fillStyle = '#5A2A10'; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.quadraticCurveTo(0, 60, 26, 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#E07A12'; ctx.beginPath(); ctx.moveTo(-30, 4); ctx.quadraticCurveTo(-4, 52, 28, 10); ctx.quadraticCurveTo(0, 24, -30, 4); ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.fillStyle = '#FF9A2E'; ctx.beginPath(); ctx.moveTo(-40 + lx * .5, 30); ctx.quadraticCurveTo(lx * .5, 12, 40 + lx * .5, 30); ctx.quadraticCurveTo(30 + lx * .5, 92, -4 + lx * .5, 104); ctx.quadraticCurveTo(-10 + lx * .5, 70, -40 + lx * .5, 30); ctx.fill(); ctx.stroke();
  ctx.restore(); ctx.restore();
}
function outlinedEn(ctx, text, x, y, size, fill, stroke, maxW = 980) {
  ctx.save(); ctx.direction = 'ltr'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; font(ctx, 800, size, F.en);
  ctx.lineJoin = 'round'; ctx.strokeStyle = stroke; ctx.lineWidth = size * .2; ctx.strokeText(text, x, y, maxW); ctx.fillStyle = fill; ctx.fillText(text, x, y, maxW); ctx.restore();
}
function drawDuo(ctx, t, e, p, o, env) {
  scene(ctx, t, o);
  const lvlAt = tt => env ? env[Math.min(env.length - 1, Math.max(0, Math.floor(tt * 30)))] || 0 : 0;
  const seg = p.segs.find(s => t >= s.at && t < s.end + .05);
  let talkA = 0, talkB = 0;
  if (seg) {
    // real loudness when there is audio; a gentle chatter otherwise (preview / no voice)
    const lv = env ? Math.min(1, lvlAt(t) * 7) : .5 + .5 * Math.sin(t * 22);
    if (seg.who === 'A') talkA = lv; else talkB = lv;
  }
  const askNow = p.segs.find(s => s.who === 'A' && t >= s.at - .2 && t < s.end + .35);
  const gest = askNow ? clamp((t - askNow.at + .2) / .3) * clamp((askNow.end + .35 - t) / .3) : 0;
  const blinkAt = (tt, seed) => { const c = (tt + seed) % 3.4; return c < .12 ? Math.sin(c / .12 * Math.PI) : 0; };
  const lookA = seg?.who === 'B' ? 1 : .35, lookB = seg?.who === 'A' ? -1 : -.35;
  sami(ctx, 320, 1560, t, talkA, lookA, gest, blinkAt(t, 0));
  bolbol(ctx, 770, 1560, t, talkB, lookB, blinkAt(t, 1.7));
  // captions (top): English line/word in cyan, Arabic answer in white
  const cap = [...p.caps].reverse().find(c => t >= c.at - .05);
  if (cap) {
    const a = eBack(prog(t, cap.at, .3));
    ctx.save(); ctx.translate(W / 2, 330); ctx.scale(.8 + .2 * clamp(a), .8 + .2 * clamp(a)); ctx.globalAlpha = clamp(a);
    if (cap.word) { const s = fitSize(ctx, cap.word, 800, F.en, 120, 60, 960); outlinedEn(ctx, cap.word, 0, 0, s, '#3FE3F2', '#0B2F4A'); }
    else { font(ctx, 800, 58, F.en); const lines = wrap(ctx, cap.en, 940); lines.forEach((l, i) => outlinedEn(ctx, l, 0, (i - (lines.length - 1) / 2) * 70, 58, '#3FE3F2', '#0B2F4A')); }
    ctx.restore();
    if (cap.ar && t >= cap.arAt - .05) {
      const b = eBack(prog(t, cap.arAt, .3));
      ctx.save(); ctx.translate(W / 2, cap.word ? 470 : 480); ctx.scale(.7 + .3 * clamp(b), .7 + .3 * clamp(b)); ctx.globalAlpha = clamp(b);
      const s = fitSize(ctx, cap.ar, 900, F.ar, cap.word ? 96 : 64, 44, 960); outlinedAr(ctx, cap.ar, 0, 0, s, '#FFFFFF', '#1B1B1B'); ctx.restore();
    }
    // word counter
    if (cap.word && p.n > 1) { ctx.save(); ctx.globalAlpha = .9; font(ctx, 800, 34, F.en); const s = `${cap.i + 1}/${p.n}`; const bw = ctx.measureText(s).width + 40; ctx.fillStyle = 'rgba(0,0,0,.45)'; rr(ctx, W - 60 - bw, 170, bw, 56, 28); ctx.fill(); enText(ctx, s, W - 60 - bw / 2, 199, 800, 34, F.en, '#FFFFFF'); ctx.restore(); }
  }
  if (o.page) { ctx.save(); ctx.globalAlpha = .75; arText(ctx, o.page, W / 2, 120, 700, 32, F.ar, '#FFFFFF', 700); ctx.restore(); }
  // names under the feet, for the first seconds
  const na = 1 - eOut(prog(t, 3.2, .5));
  if (na > 0) { ctx.save(); ctx.globalAlpha = na; [[320, 'سامي'], [770, 'بلبل']].forEach(([x, n]) => { font(ctx, 800, 40, F.ar); ctx.direction = 'rtl'; const bw = ctx.measureText(n).width + 50; ctx.fillStyle = 'rgba(0,0,0,.5)'; rr(ctx, x - bw / 2, 1610, bw, 66, 33); ctx.fill(); arText(ctx, n, x, 1644, 800, 40, F.ar, '#FFFFFF', 400); }); ctx.restore(); }
}

export function draw2(ctx, t, e, p, o, env) {
  ctx.save();
  if (p.style === 'c_duo') drawDuo(ctx, t, e, p, o, env); else drawFast(ctx, t, e, p, o);
  ctx.restore();
}
