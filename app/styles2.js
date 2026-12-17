// Nutq Studio — two more Reel styles:
//  f_fast : fast cuts through article snippets in a wide band, swirl shots, pronunciation & meaning subtitles, gradient end card
//  c_duo  : cartoon dialogue — Sami (asks in English) and Bolbol the parrot (answers in Arabic), several words per video
import { MIN_LEN, W, H, F, clamp, prog, eOut, eBack, eInOut, font, fitSize, wrap, rr, arText, enText, targetSpans, drawQ } from './render.js';
import { CAST } from './chars.js';
import { duoPose, duoCamera } from './motion.js';

export const STYLE2 = {
  f_fast: { name: 'السريع', badge: 'جديد', kind: 'new', desc: 'شريط عريض وسط الشاشة، قطعات سريعة جدًا بين أسطر مقالات والكلمة مظللة بالأصفر مع علامة استفهام حمراء، دوامات، والنطق والمعنى مكتوبان، ثم الكلمة بألوان متدرجة على الأسود.' },
  c_duo: { name: 'حوار الشخصيات', badge: 'جديد', kind: 'new', desc: 'شخصيتان كرتونيتان تختارهما: الأولى تسأل «ما معنى كلمة …؟» وتقول الكلمات بالإنجليزي، والثانية تفكّر ثم تجاوب بالعربي، على خلفية فيديو أو صورة من هاتفك، وفي النهاية مراجعة لكل الكلمات.' },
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
  // rounds of cuts (each ~2.5s, word spoken once per round) until the reel reaches ~15s
  const tail = .2 + w + .25 + (a ? a + .3 : 0) + (o.guess ? 2.0 : .9);
  let R = 3; while (2.5 * R - .8 + tail < 15 && R < 6) R++;
  p.cut = .42; p.swirls = []; for (let k = 0; k < R - 1; k++) p.swirls.push(2.35 + 2.5 * k); p.tEnd = 2.5 * R - .8;
  p.cuts = []; for (let c = p.cut; c < p.tEnd - .1; c += p.cut) { if (p.swirls.some(s => c > s - .05 && c < s + .5)) continue; p.cuts.push(c); p.sfx.push({ k: 'tick', at: c }); }
  p.swirls.forEach(s => p.sfx.push({ k: 'whoosh', at: s - .05 }, { k: 'whoosh', at: s + .45 }));
  p.sfx.push({ k: 'pop', at: .35 });
  p.voice.push({ k: 'w', at: .45 }); p.swirls.forEach(sw => p.voice.push({ k: 'w', at: sw + .6 }));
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
  // like the page's Q&A reels: A asks «ما معنى كلمة …؟» then says each English word, B thinks for a moment and answers in Arabic
  const list = (e.list || [e]).slice(0, DUO_MAX);
  const p = { style: 'c_duo', voice: [], sfx: [], segs: [], caps: [], thinks: [], n: list.length };
  p.sfx.push({ k: 'pop', at: .25 }, { k: 'rise', at: .3 });
  let t = 1.3;
  const say = (who, k, est) => { const dur = d[k] || est; if (d[k]) p.voice.push({ k, at: t }); p.segs.push({ who, at: t, end: t + dur, k }); t += dur; };
  list.forEach((x, i) => {
    const cap = { at: t, word: x.w, i, ask: i === 0 }; p.caps.push(cap); p.sfx.push({ k: 'whoosh', at: t - .1 });
    if (i === 0) { say('A', 'ma', 1.0); t += .1; }
    cap.wAt = t; say('A', 'q' + i, .9);
    p.thinks.push({ at: t + .1, end: t + 1.35 }); t += 1.45;
    cap.arAt = t; cap.ar = meaning1(x.ar); p.sfx.push({ k: 'pop', at: t });
    say('B', 'a' + i, 1.3); t += 1.15;
  });
  p.tEnd = t - .5; p.sfx.push({ k: 'rise', at: p.tEnd });
  p.total = Math.max(t + 2.8, MIN_LEN);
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
let FASTBG = null, FASTF = null;
function drawFast(ctx, t, e, p, o) {
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  if (t < p.tEnd) {
    const band = BAND || (BAND = can(W, BAND_H)), g = band.getContext('2d');
    const sw = p.swirls.find(s => t >= s && t < s + .5);
    if (sw != null) swirl(g, t, (t - sw) / .5);
    else {
      const ci = p.cuts.filter(c => t >= c).length, shot = ci + p.swirls.filter(s => t > s).length;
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
    // no black bars (Facebook reads them as a "border" / reposted clip): fill the whole frame with a soft, dark, moving copy of the shot
    // shrink hard, then grow in two smooth steps: a cheap, soft blur that phones can do every frame
    const sm = FASTBG || (FASTBG = [can(40, 24), can(320, 192)]), s1 = sm[0].getContext('2d'), s2 = sm[1].getContext('2d');
    s1.imageSmoothingQuality = s2.imageSmoothingQuality = 'high';
    s1.drawImage(band, 0, 0, 40, 24); s2.drawImage(sm[0], 0, 0, 320, 192);
    ctx.save(); ctx.imageSmoothingQuality = 'high'; const cs = 1.12 + .03 * Math.sin(t * .6); ctx.translate(W / 2, H / 2); ctx.scale(cs, cs);
    ctx.drawImage(sm[1], 6, 4, 308, 184, -H * 320 / 192 / 2, -H / 2, H * 320 / 192, H); ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, 0, W, H);
    // the sharp shot fades softly into it (no hard edge line)
    const fb = FASTF || (FASTF = can(W, BAND_H)), fg = fb.getContext('2d'); fg.globalCompositeOperation = 'copy'; fg.drawImage(band, 0, 0);
    fg.globalCompositeOperation = 'destination-in'; const mk = fg.createLinearGradient(0, 0, 0, BAND_H); mk.addColorStop(0, 'rgba(0,0,0,0)'); mk.addColorStop(.12, '#000'); mk.addColorStop(.88, '#000'); mk.addColorStop(1, 'rgba(0,0,0,0)'); fg.fillStyle = mk; fg.fillRect(0, 0, W, BAND_H); fg.globalCompositeOperation = 'source-over';
    ctx.save(); ctx.translate(W / 2, BAND_Y + BAND_H / 2); ctx.scale(ps, ps); ctx.drawImage(fb, -W / 2, -BAND_H / 2); ctx.restore();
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
  const fr = o.bgFrame;
  if (fr?.img) { // decoded frame from bgdec.js (exports): honour the phone's rotation flag
    const im = fr.img, iw = im.displayWidth, ih = im.displayHeight, q = fr.rot % 2, dw = q ? ih : iw, dh = q ? iw : ih, s = Math.max(W / dw, H / dh);
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(fr.rot * Math.PI / 2); ctx.drawImage(im, -iw * s / 2, -ih * s / 2, iw * s, ih * s); ctx.restore();
    const sh = ctx.createLinearGradient(0, 0, 0, 600); sh.addColorStop(0, 'rgba(0,0,0,.35)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sh; ctx.fillRect(0, 0, W, 600);
    return;
  }
  const vid = o.bgVid && o.bgVid.readyState >= 2 ? o.bgVid : null;
  if (vid || o.bgImg) {
    const im = vid || o.bgImg, iw = vid ? vid.videoWidth : im.width, ih = vid ? vid.videoHeight : im.height, s = Math.max(W / iw, H / ih) * (vid ? 1 : 1.05 + t * .004);
    ctx.drawImage(im, W / 2 - iw * s / 2, H / 2 - ih * s / 2, iw * s, ih * s);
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
function outlinedEn(ctx, text, x, y, size, fill, stroke, maxW = 980) {
  ctx.save(); ctx.direction = 'ltr'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; font(ctx, 800, size, F.en);
  ctx.lineJoin = 'round'; ctx.strokeStyle = stroke; ctx.lineWidth = size * .2; ctx.strokeText(text, x, y, maxW); ctx.fillStyle = fill; ctx.fillText(text, x, y, maxW); ctx.restore();
}
function bubble(ctx, x, y, t, a) {
  if (a <= 0) return;
  ctx.save(); ctx.translate(x, y); const sc = Math.max(.01, eBack(clamp(a))); ctx.scale(sc, sc);
  ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#2A2233'; ctx.lineWidth = 6;
  [[-70, 95, 14], [-45, 60, 22]].forEach(([bx, by, r]) => { ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fill(); ctx.stroke(); });
  const c = new Path2D(); [[-60, 0, 50], [0, -28, 62], [62, -4, 52], [30, 30, 46], [-30, 30, 44]].forEach(([cx, cy, r]) => { c.moveTo(cx + r, cy); c.arc(cx, cy, r, 0, Math.PI * 2); });
  ctx.stroke(c); ctx.fill(c);
  for (let i = 0; i < 3; i++) { const j = Math.max(0, Math.sin(t * 7 - i * .9)); ctx.fillStyle = '#2A2233'; ctx.beginPath(); ctx.arc(-38 + i * 38, 2 - j * 12, 12, 0, 7); ctx.fill(); }
  ctx.restore();
}
function banner(ctx, text, a) {
  ctx.save(); ctx.globalAlpha = clamp(a); const w = 760, h = 96, x = (W - w) / 2, y = 120;
  ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#FFE45C'); g.addColorStop(1, '#F7B500'); ctx.fillStyle = g; rr(ctx, x, y, w, h, 26); ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.lineWidth = 5; ctx.strokeStyle = '#6B4A00'; ctx.stroke();
  arText(ctx, text, W / 2, y + h / 2 + 4, 800, 50, F.ar, '#2B1D00', w - 60); ctx.restore();
}
function drawDuo(ctx, t, e, p, o, env) {
  const FY = 1715, AX = 290, BX = 790;
  const cam = duoCamera(t, p, AX, BX, W);
  ctx.save(); ctx.translate(cam.fx, 1250); ctx.scale(cam.z, cam.z); ctx.translate(-cam.fx, -1250);
  scene(ctx, t, o);
  const A = CAST[o.duoA] || CAST.omar, B = CAST[o.duoB] || CAST.bolbol;
  const lvlAt = tt => env ? env[Math.min(env.length - 1, Math.max(0, Math.floor(tt * 30)))] || 0 : 0;
  const seg = p.segs.find(s => t >= s.at && t < s.end + .05);
  let talkA = 0, talkB = 0;
  if (seg) { const lv = env ? Math.min(1, lvlAt(t) * 7) : .5 + .5 * Math.sin(t * 22); if (seg.who === 'A') talkA = lv; else talkB = lv; }
  const askNow = p.segs.find(s => s.who === 'A' && t >= s.at - .2 && t < s.end + .35);
  const gest = askNow ? clamp((t - askNow.at + .2) / .3) * clamp((askNow.end + .35 - t) / .3) : 0;
  const ansNow = p.segs.find(s => s.who === 'B' && t >= s.at - .1 && t < s.end + .3);
  const gestB = ansNow ? .55 * clamp((t - ansNow.at + .1) / .3) * clamp((ansNow.end + .3 - t) / .3) : 0;
  const th = p.thinks.find(k => t >= k.at - .1 && t < k.end + .25);
  const think = th ? clamp((t - th.at) / .25) * clamp((th.end + .2 - t) / .25) : 0;
  const blinkAt = (tt, seed) => { const c = (tt + seed) % 3.4; return c < .14 ? Math.sin(c / .14 * Math.PI) : 0; };
  const lookA = seg?.who === 'B' || think ? 1 : .45, lookB = seg?.who === 'A' ? -1 : think ? .6 : -.45;
  const mA = duoPose('A', t, p, env), mB = duoPose('B', t, p, env);
  // photo people apply the pose themselves (head moves separately); drawn cartoons get it as a whole-body transform
  const put = (C, x, m, st) => {
    if (C.photo) return C.draw(ctx, x, FY, 1.08 * C.h, { ...st, m });
    ctx.save(); ctx.translate(x + m.dx, FY + m.dy); ctx.rotate(m.rot); ctx.scale(m.sx, m.sy); C.draw(ctx, 0, 0, 1.08 * C.h, st); ctx.restore();
  };
  put(A, AX, mA, { t, talk: talkA, look: lookA, gest, blink: blinkAt(t, 0), side: 1, think: 0, seed: 0 });
  put(B, BX, mB, { t, talk: talkB, look: lookB, gest: gestB, blink: think > .5 ? 0 : blinkAt(t, 1.7), side: -1, think, seed: 2 });
  bubble(ctx, BX + 150 + mB.dx, FY - 760 * 1.08 * B.h - 10 + mB.dy, t, think);
  ctx.restore(); // camera
  // banner: title first, then the counter
  const cap = [...p.caps].reverse().find(c => t >= c.at - .05);
  if (t < p.tEnd + .2) banner(ctx, !cap ? 'سؤال وجواب' : p.n > 1 ? `كلمة ${cap.i + 1} من ${p.n}` : 'كلمة اليوم', eOut(prog(t, .15, .4)));
  if (cap && t < p.tEnd + .1) {
    const fade = 1 - prog(t, p.tEnd - .1, .3);
    if (cap.ask) { const q = eBack(prog(t, cap.at, .3)) * fade; if (q > 0) { ctx.save(); ctx.globalAlpha = clamp(q); outlinedAr(ctx, 'ما معنى كلمة', W / 2, 330, 62, '#FFE45C', '#1B1B1B'); ctx.restore(); } }
    const a = eBack(prog(t, cap.wAt, .3)) * fade;
    if (a > 0) { ctx.save(); ctx.translate(W / 2, 440); ctx.scale(.8 + .2 * clamp(a), .8 + .2 * clamp(a)); ctx.globalAlpha = clamp(a); const s = fitSize(ctx, cap.word, 800, F.en, 130, 60, 960); outlinedEn(ctx, cap.word + (cap.ask ? '?' : ''), 0, 0, s, '#3FE3F2', '#0B2F4A'); ctx.restore(); }
    if (t >= cap.arAt - .05) {
      const b = eBack(prog(t, cap.arAt, .3)) * fade;
      ctx.save(); ctx.translate(W / 2, 580); ctx.scale(.7 + .3 * clamp(b), .7 + .3 * clamp(b)); ctx.globalAlpha = clamp(b);
      const s = fitSize(ctx, cap.ar, 900, F.ar, 100, 44, 960); outlinedAr(ctx, cap.ar, 0, 0, s, '#FFFFFF', '#1B1B1B'); ctx.restore();
    }
  }
  // closing recap: every word with its meaning
  const ra = eOut(prog(t, p.tEnd, .5));
  if (ra > 0) {
    const n = p.caps.length, rowH = Math.min(92, 560 / n), ch = 170 + rowH * n, cy = 250;
    ctx.save(); ctx.globalAlpha = ra; ctx.translate(0, (1 - ra) * 60);
    ctx.fillStyle = 'rgba(16,22,40,.82)'; rr(ctx, 70, cy, W - 140, ch, 44); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = '#FFE45C'; ctx.stroke();
    arText(ctx, 'راجع الكلمات', W / 2, cy + 70, 800, 54, F.ar, '#FFE45C', 800);
    p.caps.forEach((c, i) => { const y = cy + 150 + i * rowH, ri = eOut(prog(t, p.tEnd + .3 + i * .15, .4)); ctx.save(); ctx.globalAlpha = ra * ri;
      const fs = Math.min(54, rowH * .62); enText(ctx, c.word, 300, y, 800, fs, F.en, '#3FE3F2'); arText(ctx, '=', W / 2, y, 800, fs, F.ar, '#FFFFFF', 60); arText(ctx, c.ar, 790, y, 800, fs, F.ar, '#FFFFFF', 400); ctx.restore(); });
    ctx.restore();
  }
  // follow call: a floating pill at the end only (a fixed bar along the edge reads as a "border" to Facebook)
  const fa = eOut(prog(t, p.tEnd + 1.2, .5));
  if (fa > 0) {
    ctx.save(); ctx.globalAlpha = fa; ctx.translate(0, (1 - fa) * 30);
    const txt = `تابع ${o.page || 'نُطق'} — كلمة إنجليزية جديدة كل يوم`; font(ctx, 800, 40, F.ar); ctx.direction = 'rtl'; const bw = Math.min(980, ctx.measureText(txt).width + 70);
    ctx.fillStyle = 'rgba(20,24,40,.72)'; rr(ctx, (W - bw) / 2, H - 205, bw, 84, 42); ctx.fill();
    arText(ctx, txt, W / 2, H - 162, 800, 40, F.ar, '#FFFFFF', bw - 40); ctx.restore();
  }
  // names for the first seconds
  const na = eOut(prog(t, .95, .3)) * (1 - eOut(prog(t, 3.4, .5)));
  if (na > 0) { ctx.save(); ctx.globalAlpha = na; [[AX, A.name], [BX, B.name]].forEach(([x, n]) => { font(ctx, 800, 40, F.ar); ctx.direction = 'rtl'; const bw = ctx.measureText(n).width + 50; ctx.fillStyle = 'rgba(0,0,0,.55)'; rr(ctx, x - bw / 2, FY + 2, bw, 64, 32); ctx.fill(); arText(ctx, n, x, FY + 35, 800, 40, F.ar, '#FFFFFF', 400); }); ctx.restore(); }
}

export function draw2(ctx, t, e, p, o, env) {
  ctx.save();
  if (p.style === 'c_duo') drawDuo(ctx, t, e, p, o, env); else drawFast(ctx, t, e, p, o);
  ctx.restore();
}
