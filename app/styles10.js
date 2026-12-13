// Nutq Studio — 10 extra Reel styles, rendered as real video (no prompts):
// 6 cinematic scenes (macro book, cyber glass, slate chalk, luxury gold, aesthetic desk, printed manuscript)
// 4 interactive reels (guess the sentence, fill the blank, true/false, use-it challenge)
import { COUNT, W, H, F, clamp, prog, eOut, eBack, eInOut, font, fitSize, wrap, rr, arText, enText, arBlock, targetSpans, enSentence, drawQ, mix, shortMeaning } from './render.js';

export const STYLE10 = {
  m_macro: { name: 'الكتاب المكبّر', badge: 'سينمائي', kind: 'cine', desc: 'لقطة مقرّبة جدًا لصفحة مطبوعة، قلم تظليل أصفر يمرّ على الكلمة، علامة استفهام حمراء ثلاثية الأبعاد، قطعات سريعة ثم دوامة إلى شاشة سوداء بالكلمة نيون والمعنى.' },
  m_cyber: { name: 'زجاج سايبربنك', badge: 'سينمائي', kind: 'cine', desc: 'زقاق ليلي ممطر بأضواء نيون، بطاقة زجاجية عائمة فيها الكلمة بأزرق متوهج، قطعات «غلتش» ثم فراغ أسود بشرارات.' },
  m_slate: { name: 'لوح الطباشير', badge: 'سينمائي', kind: 'cine', desc: 'لوح أسود مطفي، الكلمة تُكتب بالطباشير الأبيض ودائرة صفراء حولها، حركات كاميرا سريعة ثم توهّج أصفر.' },
  m_gold: { name: 'الذهب الفاخر', badge: 'سينمائي', kind: 'cine', desc: 'غلاف جلدي فاخر، الكلمة محفورة بالذهب مع لمعة تمرّ عليها وبريق، قلب صفحات ثم خاتمة ذهبية.' },
  m_desk: { name: 'مكتب أنيق', badge: 'سينمائي', kind: 'cine', desc: 'مكتب ليلي بشاشة وكيبورد مضيء، ورقة لاصقة فسفورية مكتوب عليها الكلمة بخط اليد، نبضات ألوان RGB.' },
  m_manu: { name: 'المخطوطة', badge: 'سينمائي', kind: 'cine', desc: 'ورق قديم بفقرات إنجليزية مطبوعة والكلمة مظللة بالأصفر، ثم بقعة حبر دوّامة إلى الأسود والكلمة نيون.' },
  i_guess: { name: 'خمّن معنى الجملة', badge: 'تفاعلي', kind: 'int', desc: 'جملة إنجليزية كاملة والكلمة مظللة، عدّ تنازلي للتخمين، ثم الترجمة الكاملة مع احتفال.' },
  i_blank: { name: 'أكمل الفراغ', badge: 'تفاعلي', kind: 'int', desc: 'جملة بخط اليد على دفتر وفيها فراغ، تلميح وعدّ تنازلي، ثم تُكتب الكلمة بالأحمر مع معناها.' },
  i_tf: { name: 'صح ولا خطأ؟', badge: 'تفاعلي', kind: 'int', desc: 'الكلمة ومعنى مقترح (أحيانًا خطأ)، المتابع يصوّت، ثم تنقلب الخلفية للأخضر أو الأحمر مع المعنى الصحيح.' },
  i_use: { name: 'تحدّي الاستخدام', badge: 'تفاعلي', kind: 'int', desc: 'يعلّم الكلمة ومعناها ومثالها، ثم شاشة تحدٍّ: اكتب جملتك بالتعليقات وشارك مع صديق.' },
};
// does the style need the example sentence clip?  'always' | 'opt' | 'no'
export const NEED_S = { m_macro: 'opt', m_cyber: 'opt', m_slate: 'opt', m_gold: 'opt', m_desk: 'opt', m_manu: 'opt', i_guess: 'always', i_blank: 'always', i_tf: 'no', i_use: 'always' };

const rnd = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
const can = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const memo = new Map();
function cached(key, fn) { if (!memo.has(key)) { if (memo.size > 40) memo.clear(); memo.set(key, fn()); } return memo.get(key); }
let LAYER = null, LAYER2 = null, TMP = null;
const layer = () => LAYER || (LAYER = can(W, H));
const layer2 = () => LAYER2 || (LAYER2 = can(W, H));
const tmp = () => TMP || (TMP = can(W, H));

// ================= plans =================
export function makePlan10(style, e, clips, o) {
  const w = clips.w || 1, s = clips.s || 3, p = { style, voice: [], sfx: [] };
  const kind = STYLE10[style].kind;
  if (kind === 'cine') {
    const cutSfx = { m_macro: 'tick', m_cyber: 'glitch', m_slate: 'whoosh', m_gold: 'page', m_desk: 'click', m_manu: 'tick' }[style];
    p.tWord = .25; p.sfx.push({ k: 'whoosh', at: .15 });
    p.tQ = .9; if (style === 'm_macro') p.sfx.push({ k: 'pop', at: .95 });
    if (style === 'm_gold') p.sfx.push({ k: 'shimmer', at: .5 });
    if (style === 'm_slate') p.sfx.push({ k: 'chalk', at: .25, d: .8 }, { k: 'chalk', at: .95, d: .5 });
    if (style === 'm_desk') p.sfx.push({ k: 'chalk', at: .3, d: .6 });
    p.voice.push({ k: 'w', at: .7 });
    p.tPron = .7 + w + .25; p.voice.push({ k: 'w', at: p.tPron + .15 });
    p.tTrans = p.tPron + .15 + w + .35; p.tEnd = p.tTrans + .55;
    p.cut = .62; p.cuts = [];
    for (let c = p.cut; c < p.tTrans - .2; c += p.cut) { p.cuts.push(c); p.sfx.push({ k: cutSfx, at: c }); }
    p.sfx.push({ k: style === 'm_cyber' ? 'glitch' : 'whoosh', at: p.tTrans }, { k: 'boom', at: p.tEnd - .05 });
    if (style === 'm_gold' || style === 'm_cyber') p.sfx.push({ k: 'shimmer', at: p.tEnd + .1 });
    p.voice.push({ k: 'w', at: p.tEnd + .25 });
    p.tMean = p.tEnd + .55; p.sfx.push({ k: 'pop', at: p.tMean });
    let t = p.tEnd + .25 + w + .6;
    if (o.example !== false && e.ex && s) { p.tEx = t; p.sfx.push({ k: 'whoosh', at: t - .1 }); p.voice.push({ k: 's', at: t + .35 }); t += .35 + s + .7; }
    if (o.guess) { p.tCta = t; p.sfx.push({ k: 'rise', at: t - .1 }); t += 2.0; } else t += .5;
    p.total = t;
  } else if (style === 'i_guess') {
    p.tHead = .15; p.sfx.push({ k: 'pop', at: .2 });
    p.tSent = .5; p.sfx.push({ k: 'whoosh', at: .45 });
    p.voice.push({ k: 's', at: .9 });
    p.tCount = .9 + s + .3; for (let i = 0; i < COUNT; i++) p.sfx.push({ k: 'tick', at: p.tCount + i });
    p.tReveal = p.tCount + COUNT; p.sfx.push({ k: 'ding', at: p.tReveal }, { k: 'boom', at: p.tReveal });
    p.tCard = p.tReveal + .6; p.voice.push({ k: 'w', at: p.tCard + .2 });
    p.tCta = p.tCard + .2 + w + .7; p.sfx.push({ k: 'rise', at: p.tCta - .1 });
    p.total = p.tCta + 2.4;
  } else if (style === 'i_blank') {
    p.tHead = .15; p.sfx.push({ k: 'pop', at: .2 });
    p.tSent = .45; p.sfx.push({ k: 'chalk', at: .45, d: 1.0 });
    p.tHint = 1.8; p.sfx.push({ k: 'pop', at: 1.85 });
    p.tCount = 2.3; for (let i = 0; i < COUNT; i++) p.sfx.push({ k: 'tick', at: p.tCount + i });
    p.tReveal = p.tCount + COUNT; p.sfx.push({ k: 'ding', at: p.tReveal }, { k: 'chalk', at: p.tReveal, d: .6 });
    p.voice.push({ k: 'w', at: p.tReveal + .3 });
    p.tCard = p.tReveal + .3 + w + .2; p.voice.push({ k: 's', at: p.tCard + .2 });
    p.tCta = p.tCard + .2 + s + .5; p.sfx.push({ k: 'rise', at: p.tCta - .1 });
    p.total = p.tCta + 2.3;
  } else if (style === 'i_tf') {
    p.tHead = .15; p.sfx.push({ k: 'pop', at: .2 });
    p.tWord = .35; p.sfx.push({ k: 'whoosh', at: .3 }); p.voice.push({ k: 'w', at: .6 });
    p.tBubble = .6 + w + .2; p.sfx.push({ k: 'pop', at: p.tBubble });
    p.tCount = p.tBubble + .9; for (let i = 0; i < COUNT; i++) p.sfx.push({ k: 'tick', at: p.tCount + i });
    p.tReveal = p.tCount + COUNT; p.sfx.push({ k: o.tf?.isTrue ? 'ding' : 'boom', at: p.tReveal });
    p.voice.push({ k: 'w', at: p.tReveal + .6 });
    p.tCta = p.tReveal + .6 + w + .8; p.sfx.push({ k: 'rise', at: p.tCta - .1 });
    p.total = p.tCta + 2.3;
  } else { // i_use
    p.tHead = .15; p.sfx.push({ k: 'pop', at: .2 });
    p.tWord = .3; p.sfx.push({ k: 'whoosh', at: .25 }); p.voice.push({ k: 'w', at: .6 });
    p.tPron = .6 + w + .2; p.sfx.push({ k: 'pop', at: p.tPron }); p.voice.push({ k: 'w', at: p.tPron + .2 });
    let t = p.tPron + .2 + w + .5;
    if (e.ex) { p.tEx = t; p.sfx.push({ k: 'whoosh', at: t - .1 }); p.voice.push({ k: 's', at: t + .4 }); t += .4 + s + .6; }
    p.tCh = t; p.sfx.push({ k: 'whoosh', at: t }, { k: 'rise', at: t + .3 });
    p.total = t + 3.4;
  }
  return p;
}

// ================= shared drawing =================
function watermark(ctx, o, t, dark) {
  ctx.save(); ctx.globalAlpha = .62 * eOut(prog(t, 0, .6));
  font(ctx, 800, 34, F.ar); ctx.direction = 'rtl'; const bw = ctx.measureText(o.page).width + 56;
  ctx.fillStyle = dark ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.16)'; rr(ctx, W / 2 - bw / 2, 1628, bw, 60, 30); ctx.fill();
  arText(ctx, o.page, W / 2, 1659, 800, 34, F.ar, '#FFFFFF', 700); ctx.restore();
}
function ctaBar(ctx, t, at, l1, l2, bg = '#15151C') {
  const a = eOut(prog(t, at, .5)); if (a <= 0) return;
  const y = 1380 + (1 - a) * 240;
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = bg; rr(ctx, 90, y, 900, 210, 40); ctx.fill();
  arText(ctx, l1, W / 2, y + 72, 900, 50, F.ar, '#FFFFFF', 820);
  arText(ctx, l2, W / 2, y + 146, 600, 38, F.ar, 'rgba(255,255,255,.85)', 820);
  ctx.restore();
}
function pronPill(ctx, e, t, at, out, accent, y = 1360) {
  const a = eBack(prog(t, at, .45)) * (out ? 1 - eOut(prog(t, out - .25, .25)) : 1); if (a <= 0 || !e.pr) return;
  ctx.save(); ctx.translate(W / 2, y); ctx.scale(.7 + .3 * clamp(a), .7 + .3 * clamp(a)); ctx.globalAlpha = clamp(a);
  font(ctx, 800, 64, F.ar); ctx.direction = 'rtl'; const pw = Math.min(900, Math.max(ctx.measureText(e.pr).width, 260) + 220);
  ctx.fillStyle = 'rgba(10,10,14,.74)'; rr(ctx, -pw / 2, -95, pw, 190, 48); ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 4; ctx.stroke();
  arText(ctx, 'النطق', 0, -52, 700, 32, F.ar, accent, 400);
  arText(ctx, e.pr, 0, 24, 800, 68, F.ar, '#FFFFFF', pw - 60);
  ctx.restore();
}
function ring(ctx, x, y, t, t0, t1, color, ink, track) {
  const ca = prog(t, t0 - .25, .3), cg = 1 - prog(t, t1, .3); if (ca <= 0 || cg <= 0) return;
  const left = clamp(t1 - t, 0, t1 - t0), n = Math.ceil(left) || 1;
  ctx.save(); ctx.globalAlpha = ca * cg; ctx.translate(x, y);
  ctx.strokeStyle = track; ctx.lineWidth = 16; ctx.beginPath(); ctx.arc(0, 0, 82, 0, 7); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 0, 82, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (left / (t1 - t0))); ctx.stroke();
  const pulse = 1 + .18 * (1 - (left % 1 || 1)); ctx.scale(pulse, pulse); enText(ctx, String(n), 0, 6, 800, 90, F.en, ink); ctx.restore();
}
function confetti(ctx, k) {
  if (k < 0 || k > 2.8) return;
  const cols = ['#FFE14D', '#FF3CAC', '#2BD2FF', '#1DB954', '#FF8A00', '#FFFFFF'];
  ctx.save(); ctx.globalAlpha = 1 - clamp((k - 2) / .8);
  for (let i = 0; i < 110; i++) {
    const a = -Math.PI / 2 + (rnd(i) - .5) * 2.4, v = 900 + rnd(i + 99) * 1300;
    const x = W / 2 + Math.cos(a) * v * k * .9, y = 760 + Math.sin(a) * v * k + 1500 * k * k;
    ctx.save(); ctx.translate(x, y); ctx.rotate(k * (4 + rnd(i + 7) * 8) + i); ctx.fillStyle = cols[i % cols.length];
    ctx.fillRect(-9, -5, 18 + rnd(i + 3) * 10, 10); ctx.restore();
  }
  ctx.restore();
}
function arLines(ctx, text, size, maxW, wgt = 700) { ctx.save(); ctx.direction = 'rtl'; font(ctx, wgt, size, F.ar); const n = wrap(ctx, text, maxW).length; ctx.restore(); return n; }

// ================= cinematic scenes =================
const PROSE = `Words shape the way we see the world around us. A single phrase can change a mood, open a door or close a conversation. People who read a little every day notice new words everywhere: in songs, in messages, on signs in the street and in the news. The best way to keep a new word is to hear it, say it out loud and use it in a sentence of your own. Language grows when we are curious, patient and brave enough to make mistakes. Every expression carries a small story, and every story is easier to remember than a list. Learners who practise for ten minutes a day often move faster than those who study for hours once a week. Listening first, then speaking, builds confidence that lasts. Write the word, picture it, and try it today.`;
// lays out prose + the example sentence on a page; returns highlight rects of the target word
function setPage(g, e, { x0, x1, top, size, lh, fam, ink, insertAt }) {
  g.font = `400 ${size}px ${fam}`; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.direction = 'ltr'; g.fillStyle = ink;
  const pw = x1 - x0, words = PROSE.split(' '), ex = (e.ex || `Use the word ${e.w} today.`).split(/\s+/);
  const { hit } = targetSpans(ex.join(' '), e.w);
  const toks = [...words.slice(0, insertAt).map(w => ({ w })), ...ex.map((w, i) => ({ w, hit: hit.has(i) })), ...words.slice(insertAt).map(w => ({ w })), ...words.map(w => ({ w }))];
  let x = x0, y = top + size; const sp = g.measureText(' ').width, rects = [];
  for (const tk of toks) {
    const ww = g.measureText(tk.w).width;
    if (x + ww > x1) { x = x0; y += lh; }
    if (y > top + 2600) break;
    g.fillText(tk.w, x, y);
    if (tk.hit) { const m = tk.w.match(/^[^A-Za-z']*([A-Za-z'-]+)/); const pre = m ? g.measureText(tk.w.slice(0, tk.w.indexOf(m[1]))).width : 0; rects.push({ x: x + pre, y: y - size * .82, w: g.measureText(m ? m[1] : tk.w).width, h: size * 1.08 }); }
    x += ww + sp;
  }
  return rects;
}
function dofPage(base, rects, blurPx) {
  const fy = rects.length ? rects[0].y + rects[0].h / 2 : H / 2;
  const B = can(W, H), b = B.getContext('2d'); b.filter = `blur(${blurPx}px)`; b.drawImage(base, 0, 0); b.filter = 'none';
  const T = can(W, H), tg = T.getContext('2d'); tg.drawImage(base, 0, 0); tg.globalCompositeOperation = 'destination-in';
  const gr = tg.createLinearGradient(0, fy - 380, 0, fy + 380);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.32, 'rgba(0,0,0,1)'); gr.addColorStop(.68, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  tg.fillStyle = gr; tg.fillRect(0, 0, W, H); b.drawImage(T, 0, 0);
  return B;
}
function highlighter(g, rects, k, color = 'rgba(255,226,0,.62)') {
  if (k <= 0) return;
  const tot = rects.reduce((a, r) => a + r.w + 24, 0); let left = tot * k;
  g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = color;
  for (const r of rects) {
    const ww = Math.min(r.w + 24, left); if (ww <= 0) break; left -= ww;
    g.beginPath(); g.moveTo(r.x - 12, r.y + 4); g.lineTo(r.x - 12 + ww, r.y - 2); g.lineTo(r.x - 12 + ww + 4, r.y + r.h + 2); g.lineTo(r.x - 14, r.y + r.h + 6); g.closePath(); g.fill();
  }
  g.restore();
}
const center = rs => rs.length ? { x: (rs[0].x + rs[rs.length - 1].x + rs[rs.length - 1].w) / 2, y: rs[0].y + rs[0].h / 2 } : { x: W / 2, y: H / 2 };

const WORLDS = {
  m_macro: {
    shots: [{ s: 2.5, dx: 0, dy: 0, r: -.05 }, { s: 1.6, dx: 60, dy: -60, r: .03 }, { s: 3.1, dx: -40, dy: 40, r: -.02 }, { s: 1.9, dx: -80, dy: 30, r: -.07 }, { s: 2.7, dx: 50, dy: -20, r: .04 }],
    cutFx: 'flash', trans: 'swirl',
    build(e) {
      const P = can(W, H), g = P.getContext('2d');
      g.fillStyle = '#F3F0E9'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(110,90,60,${.03 + rnd(i) * .05})`; g.fillRect(rnd(i + 1) * W, rnd(i + 2) * H, 1 + rnd(i + 3) * 2, 1 + rnd(i + 4) * 2); }
      g.fillStyle = '#121212'; g.font = `800 64px ${F.en}`; g.fillText('Small Words, Big Ideas', 90, 260);
      g.fillStyle = '#D7263D'; g.fillRect(90, 300, 160, 8);
      const rects = setPage(g, e, { x0: 90, x1: 990, top: 360, size: 38, lh: 62, fam: 'serif', ink: '#1C1B19', insertAt: 52 });
      return { img: dofPage(P, rects, 5), rects, f: center(rects) };
    },
    draw(g, t, e, p, B) {
      g.drawImage(B.img, 0, 0); highlighter(g, B.rects, eInOut(prog(t, p.tWord, .55)));
      const lx = (t * 160) % (W * 2) - W / 2, lg = g.createRadialGradient(lx, B.f.y, 20, lx, B.f.y, 700);
      lg.addColorStop(0, 'rgba(255,200,120,.16)'); lg.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = lg; g.fillRect(0, 0, W, H);
    },
    end: { bg: '#000', grad: ['#00E5FF', '#7B61FF', '#FF2E97'], glow: 'rgba(0,229,255,.55)', mean: '#3BA8FF', fam: 'en', sub: '#C9D6FF' },
  },
  m_manu: {
    shots: [{ s: 1.9, dx: 0, dy: 0, r: .03 }, { s: 1.35, dx: -50, dy: 40, r: -.04 }, { s: 2.4, dx: 40, dy: -30, r: .01 }, { s: 1.6, dx: 70, dy: 20, r: .06 }, { s: 2.1, dx: -30, dy: -50, r: -.02 }],
    cutFx: 'flash', trans: 'ink',
    build(e) {
      const P = can(W, H), g = P.getContext('2d');
      const bg = g.createRadialGradient(W / 2, H / 2, 200, W / 2, H / 2, 1200); bg.addColorStop(0, '#F1E2BC'); bg.addColorStop(.7, '#DEC48F'); bg.addColorStop(1, '#9C7440');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 26; i++) { const sx = rnd(i + 11) * W, sy = rnd(i + 31) * H, sr = 40 + rnd(i + 51) * 160; const st = g.createRadialGradient(sx, sy, 0, sx, sy, sr); st.addColorStop(0, 'rgba(120,80,30,.12)'); st.addColorStop(1, 'rgba(120,80,30,0)'); g.fillStyle = st; g.fillRect(sx - sr, sy - sr, sr * 2, sr * 2); }
      for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(90,60,20,${rnd(i + 5) * .07})`; g.fillRect(rnd(i + 6) * W, rnd(i + 7) * H, 2, 2); }
      g.fillStyle = '#3B2614'; g.font = `700 150px ${F.serif}`; g.fillText('W', 90, 470);
      g.font = `italic 400 40px ${F.serif}`; g.fillText('ords travel further than we think, and the', 250, 380);
      g.fillText('ones we keep become part of who we are.', 250, 440);
      g.fillStyle = 'rgba(59,38,20,.5)'; g.fillRect(90, 520, 900, 3);
      const rects = setPage(g, e, { x0: 90, x1: 990, top: 540, size: 42, lh: 66, fam: 'serif', ink: '#3B2614', insertAt: 34 });
      return { img: dofPage(P, rects, 3), rects, f: center(rects) };
    },
    draw(g, t, e, p, B) { g.drawImage(B.img, 0, 0); highlighter(g, B.rects, eInOut(prog(t, p.tWord, .6)), 'rgba(255,214,0,.66)'); },
    end: { bg: '#000', grad: ['#00F0FF', '#FF2E97'], glow: 'rgba(255,46,151,.5)', mean: '#3BA8FF', fam: 'en', sub: '#E6D2FF' },
  },
  m_cyber: {
    shots: [{ s: 1.15, dx: 0, dy: 0, r: 0 }, { s: 1.45, dx: 40, dy: 30, r: .04 }, { s: 1.0, dx: 0, dy: -40, r: -.02 }, { s: 1.7, dx: -40, dy: 20, r: -.05 }, { s: 1.25, dx: 30, dy: 60, r: .02 }],
    cutFx: 'glitch', trans: 'glitch',
    build() {
      const A = can(W, H), g = A.getContext('2d');
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#07021A'); sky.addColorStop(.55, '#1A0B3A'); sky.addColorStop(1, '#05030D'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
      const bld = (side) => { for (let i = 0; i < 4; i++) { const x0 = side ? W - 60 - i * 70 : 60 + i * 70; g.fillStyle = `rgb(${12 + i * 4},${8 + i * 3},${26 + i * 6})`; g.beginPath(); if (side) { g.moveTo(W, 0); g.lineTo(x0 - 200 + i * 40, 200 + i * 90); g.lineTo(x0 - 200 + i * 40, 1500); g.lineTo(W, 1700); } else { g.moveTo(0, 0); g.lineTo(x0 + 200 - i * 40, 200 + i * 90); g.lineTo(x0 + 200 - i * 40, 1500); g.lineTo(0, 1700); } g.fill(); } };
      bld(0); bld(1);
      for (let i = 0; i < 90; i++) { const sd = rnd(i) > .5, x = sd ? W - 40 - rnd(i + 1) * 230 : 40 + rnd(i + 1) * 230, y = 200 + rnd(i + 2) * 1250; g.fillStyle = `rgba(255,${180 + rnd(i + 3) * 60},120,${.15 + rnd(i + 4) * .4})`; g.fillRect(x, y, 10, 16); }
      const neon = (x, y, w, h, c, txt) => { g.save(); g.shadowColor = c; g.shadowBlur = 40; g.strokeStyle = c; g.lineWidth = 7; rr(g, x, y, w, h, 14); g.stroke(); g.shadowBlur = 25; g.fillStyle = c; g.font = `800 ${h * .5}px ${F.en}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x + w / 2, y + h / 2 + 3); g.restore(); };
      neon(40, 330, 220, 110, '#FF2BD6', 'OPEN'); neon(820, 260, 220, 120, '#00F0FF', 'BAR'); neon(60, 1000, 170, 300, '#FFE14D', '24'); neon(860, 900, 160, 260, '#FF2BD6', '☂'); neon(800, 1250, 240, 90, '#00F0FF', 'NIGHT');
      const gr = g.createLinearGradient(0, 1500, 0, H); gr.addColorStop(0, '#120A26'); gr.addColorStop(1, '#030208'); g.fillStyle = gr; g.fillRect(0, 1500, W, H - 1500);
      g.save(); g.globalAlpha = .28; g.translate(0, 3000); g.scale(1, -1); g.drawImage(A, 0, 0, W, 1500, 0, 0, W, 1500); g.restore();
      const AB = can(W, H), b = AB.getContext('2d'); b.filter = 'blur(16px)'; b.drawImage(A, 0, 0); b.filter = 'none';
      return { img: A, blur: AB, f: { x: W / 2, y: 880 } };
    },
    draw(g, t, e, p, B) {
      g.drawImage(B.img, 0, 0);
      g.strokeStyle = 'rgba(170,210,255,.38)'; g.lineWidth = 2.5; g.beginPath();
      for (let i = 0; i < 150; i++) { const x = rnd(i) * (W + 300) - 150, y = ((rnd(i + 9) * H + t * (1500 + rnd(i + 3) * 600)) % (H + 100)) - 50; g.moveTo(x, y); g.lineTo(x - 14, y + 60); }
      g.stroke();
      for (let i = 0; i < 8; i++) { const k = (t * .8 + rnd(i)) % 1, x = 150 + rnd(i + 20) * 780, y = 1560 + rnd(i + 40) * 300; g.strokeStyle = `rgba(0,240,255,${.35 * (1 - k)})`; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 20 + k * 90, 6 + k * 22, 0, 0, 7); g.stroke(); }
      const cy = 880 + Math.sin(t * 1.6) * 14, cw = 860, ch = 430, a = eOut(prog(t, p.tWord - .1, .5));
      g.save(); g.globalAlpha = a; g.translate(W / 2, cy); g.rotate(Math.sin(t * 1.1) * .02); g.scale(.85 + .15 * a, .85 + .15 * a);
      g.save(); rr(g, -cw / 2, -ch / 2, cw, ch, 44); g.clip(); g.drawImage(B.blur, -W / 2, -cy); g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(-cw / 2, -ch / 2, cw, ch);
      const sh = g.createLinearGradient(-cw / 2, -ch / 2, cw / 2, ch / 2); const sx = (t * .35) % 1.6 - .3; sh.addColorStop(clamp(sx - .1), 'rgba(255,255,255,0)'); sh.addColorStop(clamp(sx), 'rgba(255,255,255,.16)'); sh.addColorStop(clamp(sx + .1), 'rgba(255,255,255,0)'); g.fillStyle = sh; g.fillRect(-cw / 2, -ch / 2, cw, ch); g.restore();
      rr(g, -cw / 2, -ch / 2, cw, ch, 44); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.stroke();
      const size = fitSize(g, e.w, 800, F.en, 150, 60, cw - 120);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'ltr'; g.shadowColor = '#00B7FF'; g.shadowBlur = 45; g.fillStyle = '#8FDCFF'; g.fillText(e.w, 0, -20);
      g.shadowBlur = 12; g.fillStyle = '#E6F8FF'; g.fillText(e.w, 0, -20); g.shadowBlur = 0;
      if (e.ipa) { font(g, 500, 44, F.ipa); g.fillStyle = 'rgba(220,240,255,.75)'; g.fillText(e.ipa, 0, size * .55 + 30); }
      g.restore();
    },
    end: { bg: 'sparks', grad: ['#FF2BD6', '#9B5CFF', '#00F0FF'], glow: 'rgba(255,43,214,.55)', mean: '#9EEBFF', fam: 'en', sub: '#BFF6FF' },
  },
  m_slate: {
    shots: [{ s: 1.5, dx: 0, dy: 0, r: -.03 }, { s: 1.15, dx: -60, dy: 30, r: .02 }, { s: 1.9, dx: 40, dy: -20, r: .05 }, { s: 1.3, dx: 50, dy: 50, r: -.06 }, { s: 1.7, dx: -30, dy: -40, r: .0 }],
    cutFx: 'whip', trans: 'whip',
    build(e) {
      const S = can(W, H), g = S.getContext('2d');
      g.fillStyle = '#1A1C1E'; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(255,255,255,${rnd(i) * .035})`; g.fillRect(rnd(i + 1) * W, rnd(i + 2) * H, 2, 2); }
      for (let i = 0; i < 14; i++) { g.save(); g.globalAlpha = .035; g.fillStyle = '#fff'; g.translate(rnd(i + 70) * W, rnd(i + 80) * H); g.rotate(rnd(i + 90) * 3); g.beginPath(); g.ellipse(0, 0, 120 + rnd(i) * 200, 30 + rnd(i + 5) * 50, 0, 0, 7); g.fill(); g.restore(); }
      // chalk word sprite
      const C = can(W, 420), c = C.getContext('2d'); const size = fitSize(c, e.w, 400, F.hand, 210, 80, 860);
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#F4F4EE';
      for (let k = 0; k < 3; k++) { c.globalAlpha = k ? .35 : 1; c.fillText(e.w, W / 2 + (k ? (k - 1.5) * 3 : 0), 210 + (k ? k * 2 - 2 : 0)); }
      c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 9000; i++) { c.fillStyle = `rgba(0,0,0,${.25 + rnd(i + 3) * .6})`; c.fillRect(rnd(i + 4) * W, rnd(i + 5) * 420, 1 + rnd(i) * 3, 1 + rnd(i + 1) * 2); }
      const tw = (fitSize(c, e.w, 400, F.hand, 210, 80, 860), c.measureText(e.w).width);
      return { img: S, chalk: C, tw, size, f: { x: W / 2, y: 900 } };
    },
    draw(g, t, e, p, B) {
      g.drawImage(B.img, 0, 0);
      const wr = prog(t, p.tWord, .8);
      if (wr > 0) { g.save(); g.beginPath(); g.rect(W / 2 - B.tw / 2 - 20, 690, (B.tw + 40) * wr, 420); g.clip(); g.drawImage(B.chalk, 0, 690); g.restore(); }
      const cr = eInOut(prog(t, p.tQ, .6));
      if (cr > 0) {
        const rx = Math.min(500, B.tw / 2 + 90), ry = B.size * .75;
        g.save(); g.strokeStyle = '#FFD84D'; g.lineCap = 'round'; g.lineJoin = 'round';
        for (let pass = 0; pass < 2; pass++) {
          g.globalAlpha = pass ? .45 : .9; g.lineWidth = pass ? 4 : 10; g.beginPath();
          const N = 80, end = Math.floor(N * 1.12 * cr);
          for (let i = 0; i <= end; i++) { const a = -2.6 + (i / N) * Math.PI * 2, j = (rnd(i + pass * 50) - .5) * 8; const x = W / 2 + Math.cos(a) * (rx + j), y = 905 + Math.sin(a) * (ry + j) - i * .35; i ? g.lineTo(x, y) : g.moveTo(x, y); }
          g.stroke();
        }
        g.restore();
      }
      if (wr > 0 && wr < 1) { for (let i = 0; i < 12; i++) { const k = (t * 3 + rnd(i)) % 1; g.fillStyle = `rgba(255,255,255,${.4 * (1 - k)})`; g.fillRect(W / 2 - B.tw / 2 + (B.tw + 40) * wr + (rnd(i + 1) - .5) * 30, 960 + k * 120, 3, 3); } }
      if (e.ipa) { const ia = eOut(prog(t, p.tQ + .3, .4)); g.save(); g.globalAlpha = ia * .8; enText(g, e.ipa, W / 2, 1120, 400, 56, F.hand, '#CFE3DA'); g.restore(); }
    },
    end: { bg: '#000', solid: '#FAFAF2', glow: 'rgba(255,216,77,.85)', mean: '#FFD84D', fam: 'hand', sub: '#E8E8DD' },
  },
  m_gold: {
    shots: [{ s: 1.35, dx: 0, dy: 0, r: 0 }, { s: 1.8, dx: 30, dy: 20, r: -.03 }, { s: 1.1, dx: -20, dy: -40, r: .03 }, { s: 2.1, dx: -50, dy: 10, r: .04 }, { s: 1.5, dx: 40, dy: 40, r: -.02 }],
    cutFx: 'page', trans: 'page',
    build(e) {
      const L = can(W, H), g = L.getContext('2d');
      const bg = g.createRadialGradient(W / 2, 880, 100, W / 2, 880, 1250); bg.addColorStop(0, '#6A4226'); bg.addColorStop(.6, '#3D2414'); bg.addColorStop(1, '#1C0F07'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 7000; i++) { g.fillStyle = rnd(i) > .5 ? `rgba(0,0,0,${rnd(i + 1) * .18})` : `rgba(255,210,160,${rnd(i + 1) * .05})`; g.beginPath(); g.arc(rnd(i + 2) * W, rnd(i + 3) * H, 1 + rnd(i + 4) * 2.4, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(255,225,170,.35)'; g.setLineDash([16, 12]); g.lineWidth = 3; rr(g, 40, 40, W - 80, H - 80, 30); g.stroke(); g.setLineDash([]);
      const gold = g.createLinearGradient(0, 0, W, H); gold.addColorStop(0, '#8A6A1F'); gold.addColorStop(.3, '#F6E27A'); gold.addColorStop(.55, '#B8892B'); gold.addColorStop(.8, '#FFF1A8'); gold.addColorStop(1, '#8A6A1F');
      g.strokeStyle = gold; g.lineWidth = 6; rr(g, 90, 90, W - 180, H - 180, 18); g.stroke(); g.lineWidth = 2; rr(g, 110, 110, W - 220, H - 220, 12); g.stroke();
      [[110, 110], [W - 110, 110], [110, H - 110], [W - 110, H - 110]].forEach(([x, y]) => { g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillStyle = gold; g.fillRect(-16, -16, 32, 32); g.restore(); });
      g.fillStyle = gold; g.font = `700 44px ${F.serif}`; g.textAlign = 'center'; g.fillText('V O C A B U L A R Y', W / 2, 420); g.fillRect(W / 2 - 150, 450, 300, 3);
      g.fillRect(W / 2 - 150, 1330, 300, 3);
      // gold word sprite
      const T = can(W, 400), c = T.getContext('2d'); const size = fitSize(c, e.w, 700, F.serif, 170, 70, 820);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = 'rgba(20,8,0,.85)'; c.fillText(e.w, W / 2 + 4, 205); c.fillStyle = 'rgba(255,240,200,.35)'; c.fillText(e.w, W / 2 - 2, 197);
      const tg = c.createLinearGradient(0, 200 - size / 2, 0, 200 + size / 2); tg.addColorStop(0, '#FFF3B0'); tg.addColorStop(.35, '#E8C25A'); tg.addColorStop(.5, '#A97C22'); tg.addColorStop(.7, '#F2D777'); tg.addColorStop(1, '#8F6619');
      c.fillStyle = tg; c.fillText(e.w, W / 2, 200);
      return { img: L, word: T, size, tw: c.measureText(e.w).width, f: { x: W / 2, y: 880 } };
    },
    draw(g, t, e, p, B) {
      g.drawImage(B.img, 0, 0);
      const a = eOut(prog(t, p.tWord, .6));
      if (a > 0) {
        const T = tmp(), c = T.getContext('2d'); c.clearRect(0, 0, W, 400); c.drawImage(B.word, 0, 0);
        const gx = ((t - p.tWord) * .55 % 1.4) * (B.tw + 600) - 300 + W / 2 - B.tw / 2;
        c.globalCompositeOperation = 'source-atop'; const gl = c.createLinearGradient(gx - 90, 0, gx + 90, 400); gl.addColorStop(0, 'rgba(255,255,255,0)'); gl.addColorStop(.5, 'rgba(255,255,240,.95)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = gl; c.fillRect(0, 0, W, 400); c.globalCompositeOperation = 'source-over';
        g.save(); g.globalAlpha = a; g.translate(W / 2, 880); const sc = 1.08 - .08 * a; g.scale(sc, sc); g.drawImage(T, 0, 0, W, 400, -W / 2, -200, W, 400); g.restore();
      }
      for (let i = 0; i < 18; i++) {
        const tw = Math.max(0, Math.sin(t * (2 + rnd(i) * 2) + i * 2)); if (tw < .2) continue;
        const x = W / 2 + (rnd(i + 3) - .5) * (B.tw + 260), y = 880 + (rnd(i + 5) - .5) * 360, s = 8 + 22 * tw * rnd(i + 8);
        g.save(); g.translate(x, y); g.globalAlpha = tw * a; g.fillStyle = '#FFF4C2'; g.shadowColor = '#FFD76A'; g.shadowBlur = 20;
        g.beginPath(); g.moveTo(0, -s); g.quadraticCurveTo(0, 0, s, 0); g.quadraticCurveTo(0, 0, 0, s); g.quadraticCurveTo(0, 0, -s, 0); g.quadraticCurveTo(0, 0, 0, -s); g.fill(); g.restore();
      }
      if (e.ipa) { const ia = eOut(prog(t, p.tQ, .5)); g.save(); g.globalAlpha = ia; enText(g, e.ipa, W / 2, 1060, 400, 48, F.ipa, '#E9CF86'); g.restore(); }
    },
    end: { bg: 'gold', grad: ['#FFF3B0', '#E8C25A', '#A97C22', '#F2D777'], vertical: true, glow: 'rgba(255,200,80,.45)', mean: '#F3E6C4', fam: 'serif', sub: '#E9CF86' },
  },
  m_desk: {
    shots: [{ s: 1.25, dx: 0, dy: 0, r: 0 }, { s: 1.7, dx: 40, dy: 20, r: -.04 }, { s: .95, dx: 0, dy: 140, r: .0 }, { s: 2.0, dx: -40, dy: -10, r: .03 }, { s: 1.4, dx: 50, dy: 60, r: -.02 }],
    cutFx: 'pulse', trans: 'rgb',
    build(e) {
      const R = can(W, H), g = R.getContext('2d');
      const wall = g.createLinearGradient(0, 0, 0, 1350); wall.addColorStop(0, '#0B0D12'); wall.addColorStop(1, '#06070A'); g.fillStyle = wall; g.fillRect(0, 0, W, 1350);
      const desk = g.createLinearGradient(0, 1350, 0, H); desk.addColorStop(0, '#21180F'); desk.addColorStop(1, '#0B0806'); g.fillStyle = desk; g.fillRect(0, 1350, W, H - 1350);
      g.strokeStyle = 'rgba(255,200,140,.05)'; g.lineWidth = 2; for (let i = 0; i < 40; i++) { g.beginPath(); g.moveTo(0, 1360 + i * 15 + rnd(i) * 8); g.bezierCurveTo(300, 1360 + i * 15 - 6, 700, 1360 + i * 15 + 10, W, 1360 + i * 15); g.stroke(); }
      const M = can(W, H), m = M.getContext('2d');
      m.fillStyle = '#111215'; rr(m, 470, 1100, 140, 260, 10); m.fill(); m.fillStyle = '#16171B'; rr(m, 360, 1330, 360, 34, 14); m.fill();
      m.fillStyle = '#060607'; rr(m, 110, 420, 860, 700, 26); m.fill(); m.fillStyle = '#0E1524'; rr(m, 134, 444, 812, 640, 10); m.fill();
      const cols = ['#FF5C8A', '#7AE7FF', '#FFD166', '#A78BFA', '#6EE7B7', '#94A3B8'];
      for (let i = 0; i < 26; i++) { let x = 170 + (i % 5 === 0 ? 0 : 40) + (rnd(i) > .7 ? 40 : 0); const y = 480 + i * 23; for (let k = 0; k < 4; k++) { const w2 = 30 + rnd(i * 7 + k) * 140; m.fillStyle = cols[Math.floor(rnd(i * 3 + k) * cols.length)]; m.globalAlpha = .55; rr(m, x, y, w2, 10, 5); m.fill(); x += w2 + 16; if (x > 880) break; } }
      m.globalAlpha = 1;
      const K = can(W, 360), k = K.getContext('2d');
      k.fillStyle = '#121318'; rr(k, 120, 20, 840, 300, 26); k.fill();
      for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) { k.fillStyle = '#1F2128'; rr(k, 150 + c * 57 + r * 6, 48 + r * 52, 48, 42, 8); k.fill(); }
      // sticky note sprite
      const N = can(600, 600), n = N.getContext('2d'); n.fillStyle = '#E4FF3A'; n.fillRect(40, 40, 520, 520);
      const sg = n.createLinearGradient(0, 400, 0, 560); sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(60,80,0,.25)'); n.fillStyle = sg; n.fillRect(40, 400, 520, 160);
      n.fillStyle = 'rgba(255,255,255,.35)'; n.fillRect(40, 40, 520, 50);
      const size = fitSize(n, e.w, 400, F.hand, 150, 56, 440);
      return { img: R, mon: M, kb: K, note: N, size, f: { x: W / 2, y: 800 } };
    },
    draw(g, t, e, p, B) {
      g.drawImage(B.img, 0, 0);
      const hue = (t * 70) % 360, glow = g.createRadialGradient(W / 2, 760, 100, W / 2, 760, 760);
      glow.addColorStop(0, `hsla(${hue},100%,60%,.55)`); glow.addColorStop(.6, `hsla(${(hue + 60) % 360},100%,50%,.18)`); glow.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = glow; g.fillRect(0, 0, W, 1350);
      g.drawImage(B.mon, 0, 0);
      g.save(); g.beginPath(); g.rect(134, 444, 812, 640); g.clip(); g.fillStyle = 'rgba(122,231,255,.9)'; if ((t * 2 | 0) % 2) g.fillRect(170, 1040, 18, 30); g.restore();
      g.drawImage(B.kb, 0, 1420);
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let r = 0; r < 5; r++) for (let c = 0; c < 14; c++) { g.fillStyle = `hsla(${(hue + c * 18 + r * 10) % 360},100%,55%,.22)`; rr(g, 150 + c * 57 + r * 6, 1468 + r * 52, 48, 42, 8); g.fill(); }
      g.restore();
      const a = eBack(prog(t, p.tWord - .1, .45));
      g.save(); g.translate(W / 2, 800); g.rotate(-.05 + Math.sin(t * 1.3) * .01); g.scale(clamp(a, 0, 1.2), clamp(a, 0, 1.2));
      g.shadowColor = 'rgba(210,255,0,.7)'; g.shadowBlur = 60; g.drawImage(B.note, -300, -300); g.shadowBlur = 0;
      const wr = prog(t, p.tWord + .1, .7);
      g.save(); g.beginPath(); g.rect(-260, -200, 520 * wr, 400); g.clip(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'ltr'; font(g, 400, B.size, F.hand); g.fillStyle = '#16161A'; g.fillText(e.w, 0, -10); g.restore();
      if (e.ipa) { g.globalAlpha = eOut(prog(t, p.tQ + .2, .4)); font(g, 500, 38, F.ipa); g.fillStyle = '#4B5320'; g.textAlign = 'center'; g.fillText(e.ipa, 0, 160); }
      g.restore();
    },
    end: { bg: 'rgb', solid: '#FFFFFF', glow: 'rgba(255,255,255,.4)', mean: '#B8F5FF', fam: 'en', sub: '#D8E2FF' },
  },
};

function camera(g, t, p, W0, B) {
  const ci = p.cuts.filter(c => t >= c).length, shot = W0.shots[ci % W0.shots.length];
  const k = t - (ci ? p.cuts[ci - 1] : 0), s = shot.s * (1 + .05 * k), r = shot.r + k * .01;
  // world point that lands at the screen centre, kept inside the page so no empty border shows
  let cx = B.f.x - shot.dx / s, cy = B.f.y + (H / 2 - 860 - shot.dy) / s;
  const mx = W / (2 * s) + Math.abs(r) * H / (2 * s) + 6, my = H / (2 * s) + Math.abs(r) * W / (2 * s) + 6;
  cx = mx * 2 >= W ? W / 2 : clamp(cx, mx, W - mx); cy = my * 2 >= H ? H / 2 : clamp(cy, my, H - my);
  g.translate(W / 2, H / 2); g.rotate(r); g.scale(s, s); g.translate(-cx, -cy);
  return ci;
}
function cutFx(ctx, t, p, kind, src) {
  const last = p.cuts.filter(c => t >= c).pop(); if (last == null) return;
  const k = (t - last) / .2; if (k >= 1) return;
  if (kind === 'flash') { ctx.fillStyle = `rgba(255,255,255,${.55 * (1 - k)})`; ctx.fillRect(0, 0, W, H); }
  else if (kind === 'glitch') glitch(ctx, src, 1 - k, Math.floor(last * 100));
  else if (kind === 'whip') { ctx.save(); for (let i = 1; i <= 5; i++) { ctx.globalAlpha = .22 * (1 - k); ctx.drawImage(src, (1 - k) * i * 60, 0); ctx.drawImage(src, -(1 - k) * i * 60, 0); } ctx.restore(); }
  else if (kind === 'page') { const x = W * (1 - eOut(k)); ctx.save(); ctx.fillStyle = 'rgba(245,232,200,.9)'; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 140 * (1 - k), H / 2); ctx.lineTo(x, H); ctx.lineTo(W, H); ctx.lineTo(W, 0); ctx.fill(); const sg = ctx.createLinearGradient(x - 80, 0, x, 0); sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,.35)'); ctx.fillStyle = sg; ctx.fillRect(x - 80, 0, 80, H); ctx.restore(); }
  else if (kind === 'pulse') { ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = `hsla(${(last * 300) % 360},100%,55%,${.45 * (1 - k)})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
}
function glitch(ctx, src, amt, seed) {
  if (amt <= 0) return;
  ctx.save();
  for (let i = 0; i < 9; i++) { const y = rnd(seed + i) * H, h = 20 + rnd(seed + i + 50) * 160, dx = (rnd(seed + i + 90) - .5) * 160 * amt; ctx.drawImage(src, 0, y, W, h, dx, y, W, h); }
  ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = .5 * amt;
  ctx.fillStyle = '#FF0050'; ctx.fillRect(0, rnd(seed + 3) * H, W, 8 + 30 * amt); ctx.fillStyle = '#00F0FF'; ctx.fillRect(0, rnd(seed + 4) * H, W, 6 + 24 * amt);
  ctx.restore();
}
function endBg(g, t, look, k) {
  if (look.bg === 'sparks') {
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 70; i++) { const y = H - ((rnd(i) * H + t * (120 + rnd(i + 1) * 260)) % (H + 40)), x = rnd(i + 2) * W + Math.sin(t * 2 + i) * 20; g.fillStyle = i % 3 ? 'rgba(0,240,255,.8)' : 'rgba(255,43,214,.7)'; g.shadowColor = g.fillStyle; g.shadowBlur = 12; g.fillRect(x, y, 3, 3 + rnd(i + 3) * 8); }
    g.shadowBlur = 0;
  } else if (look.bg === 'gold') {
    const bg = g.createRadialGradient(W / 2, 820, 50, W / 2, 820, 1200); bg.addColorStop(0, '#3E2A1A'); bg.addColorStop(1, '#1A110A'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) { const y = H - ((rnd(i) * H + t * (40 + rnd(i + 1) * 90)) % H), x = rnd(i + 2) * W + Math.sin(t + i) * 30, s = 2 + rnd(i + 3) * 4; g.fillStyle = `rgba(255,215,110,${.3 + .5 * Math.abs(Math.sin(t * 2 + i))})`; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
  } else if (look.bg === 'rgb') {
    g.fillStyle = '#050508'; g.fillRect(0, 0, W, H);
    const hue = (t * 70) % 360, gl = g.createRadialGradient(W / 2, 760, 50, W / 2, 760, 700); gl.addColorStop(0, `hsla(${hue},100%,55%,.55)`); gl.addColorStop(.5, `hsla(${(hue + 120) % 360},100%,50%,.2)`); gl.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H);
  } else { g.fillStyle = look.bg; g.fillRect(0, 0, W, H); }
}
function endCard(g, t, e, p, o, look) {
  endBg(g, t, look);
  const k = t - p.tEnd, a = eBack(clamp(k / .5));
  const fam = F[look.fam], size = fitSize(g, e.w, look.fam === 'hand' ? 400 : 800, fam, 190, 70, 920), tw = g.measureText(e.w).width;
  g.save(); g.translate(W / 2, 730); const sc = .7 + .3 * clamp(a, 0, 1.15) + k * .012; g.scale(sc, sc);
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'ltr';
  let fill = look.solid;
  if (!fill) { const sh = look.vertical ? 0 : (k * 140) % 400; const gr = look.vertical ? g.createLinearGradient(0, -size / 2, 0, size / 2) : g.createLinearGradient(-tw / 2 - sh, 0, tw / 2 + 400 - sh, 0); look.grad.forEach((c, i) => gr.addColorStop(i / (look.grad.length - 1), c)); fill = gr; }
  g.shadowColor = look.glow; g.shadowBlur = 55; g.fillStyle = fill; g.fillText(e.w, 0, 0); g.shadowBlur = 0; g.fillText(e.w, 0, 0);
  g.restore();
  const ia = eOut(prog(t, p.tEnd + .25, .4));
  if (ia > 0) {
    g.save(); g.globalAlpha = ia;
    if (e.ipa) enText(g, e.ipa, W / 2, 880, 500, 50, F.ipa, look.sub);
    if (e.pr) { font(g, 800, 50, F.ar); g.direction = 'rtl'; const pw = g.measureText(e.pr).width + 120; g.fillStyle = 'rgba(255,255,255,.1)'; rr(g, W / 2 - pw / 2, 928, pw, 84, 42); g.fill(); arText(g, e.pr, W / 2, 972, 800, 50, F.ar, '#FFFFFF', 860); }
    g.restore();
  }
  const ma = eBack(prog(t, p.tMean, .5));
  let y = 1130;
  if (ma > 0) {
    g.save(); g.globalAlpha = clamp(ma); g.translate(W / 2, y); g.scale(.8 + .2 * clamp(ma), .8 + .2 * clamp(ma));
    const ms = fitSize(g, e.ar, 900, F.ar, 92, 50, 920); g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = look.mean; g.shadowBlur = 24; g.fillStyle = look.mean; g.fillText(e.ar, 0, 0, 940); g.shadowBlur = 0; g.restore();
  }
  if (p.tEx != null) {
    const xa = eOut(prog(t, p.tEx, .5));
    if (xa > 0) {
      g.save(); g.globalAlpha = xa * (p.tCta != null ? 1 - eOut(prog(t, p.tCta, .4)) : 1); g.translate(0, (1 - xa) * 50);
      const h1 = enSentence(g, e.ex, e.w, W / 2, 1240, 46, '#FFFFFF', look.mean, '#0A0A0A', 880, 1);
      arBlock(g, e.exar, W / 2, 1255 + h1, 600, 40, F.ar, 'rgba(255,255,255,.8)', 880, 1.4);
      g.restore();
    }
  }
}
function transition(ctx, t, p, W0, worldAt, e, o) {
  const k = clamp((t - p.tTrans) / (p.tEnd - p.tTrans)), src = layer(), dst = layer2(), d = dst.getContext('2d');
  worldAt(p.tTrans - .001); endCard(d, p.tEnd, e, p, o, W0.end);
  const kind = W0.trans;
  if (kind === 'swirl') {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    if (k < .5) { const q = k * 2; ctx.save(); ctx.translate(W / 2, 860); ctx.rotate(q * q * 4); ctx.scale(1 + q * 1.6, 1 + q * 1.6); ctx.globalAlpha = 1 - q; ctx.drawImage(src, -W / 2, -860); ctx.restore(); }
    else { const q = (k - .5) * 2; ctx.save(); ctx.translate(W / 2, 860); ctx.rotate(-(1 - q) * (1 - q) * 3); ctx.scale(.4 + .6 * q, .4 + .6 * q); ctx.globalAlpha = q; ctx.drawImage(dst, -W / 2, -860); ctx.restore(); }
  } else if (kind === 'glitch') {
    const flick = Math.floor(k * 9) % 2 === 0 && k < .8;
    ctx.drawImage(flick ? src : dst, 0, 0); glitch(ctx, flick ? src : dst, 1 - k * .7, Math.floor(t * 30));
  } else if (kind === 'whip') {
    const q = eInOut(k); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    ctx.save(); for (let i = 0; i < 6; i++) { ctx.globalAlpha = .3; ctx.drawImage(src, -q * W * 1.2 - i * 40 * Math.sin(k * Math.PI), 0); ctx.drawImage(dst, (1 - q) * W * 1.2 + i * 40 * Math.sin(k * Math.PI), 0); } ctx.restore();
  } else if (kind === 'page') {
    ctx.drawImage(dst, 0, 0); const q = eInOut(k), x = W * (1 - q);
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, x, H); ctx.clip(); ctx.drawImage(src, 0, 0); ctx.restore();
    ctx.save(); ctx.fillStyle = 'rgba(238,222,186,.95)'; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 220 * Math.sin(k * Math.PI), H / 2); ctx.lineTo(x, H); ctx.closePath(); ctx.fill();
    const sg = ctx.createLinearGradient(x, 0, x + 120, 0); sg.addColorStop(0, 'rgba(0,0,0,.4)'); sg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = sg; ctx.fillRect(x, 0, 120, H); ctx.restore();
  } else if (kind === 'rgb') {
    const q = Math.sin(k * Math.PI), img = k < .5 ? src : dst;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H); ctx.save(); ctx.globalCompositeOperation = 'lighter';
    [[-1, 'rgba(255,0,80,1)'], [0, 'rgba(0,255,120,1)'], [1, 'rgba(60,120,255,1)']].forEach(([dir]) => { ctx.globalAlpha = .45 + .2 * (1 - q); const s = 1 + q * .15; ctx.drawImage(img, W / 2 - W * s / 2 + dir * q * 50, H / 2 - H * s / 2, W * s, H * s); });
    ctx.restore(); ctx.fillStyle = `rgba(255,255,255,${.5 * q * q})`; ctx.fillRect(0, 0, W, H);
  } else if (kind === 'ink') {
    ctx.drawImage(src, 0, 0);
    ctx.save(); ctx.fillStyle = '#000';
    for (let i = 0; i < 7; i++) { const cx = rnd(i + 3) * W, cy = 300 + rnd(i + 8) * 1300, r = eOut(clamp(k * 1.6 - i * .06)) * (500 + rnd(i) * 500); ctx.beginPath(); for (let j = 0; j <= 24; j++) { const a = j / 24 * Math.PI * 2 + k * 2, rr2 = r * (1 + .18 * Math.sin(a * 5 + i)); j ? ctx.lineTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2) : ctx.moveTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2); } ctx.fill(); }
    ctx.restore();
    if (k > .55) { ctx.save(); ctx.globalAlpha = (k - .55) / .45; ctx.translate(W / 2, 860); ctx.rotate(-(1 - k) * 1.5); ctx.drawImage(dst, -W / 2, -860); ctx.restore(); }
  }
}
function drawCine(ctx, t, e, p, o, lvl) {
  const W0 = WORLDS[p.style], B = cached(p.style + '|' + e.w + '|' + e.ex + '|' + e.ipa, () => W0.build(e));
  const src = layer(), g = src.getContext('2d');
  const worldAt = tt => { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.save(); camera(g, tt, p, W0, B); W0.draw(g, tt, e, p, B); g.restore(); };
  if (t < p.tTrans) {
    worldAt(t); ctx.drawImage(src, 0, 0); cutFx(ctx, t, p, W0.cutFx, src);
    if (p.style === 'm_macro') { const q = eBack(prog(t, p.tQ, .55)); if (q > 0) drawQ(ctx, W / 2 + 270, 470 - (1 - clamp(q)) * 300, .62 * clamp(q, 0, 1.2), t); }
    const vg = ctx.createRadialGradient(W / 2, 860, 380, W / 2, 860, 1250); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.5)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    pronPill(ctx, e, t, p.tPron, p.tTrans, W0.end.mean);
  } else if (t < p.tEnd) transition(ctx, t, p, W0, worldAt, e, o);
  else endCard(ctx, t, e, p, o, W0.end);
  watermark(ctx, o, t, true);
  if (p.tCta != null) ctaBar(ctx, t, p.tCta, 'احفظ المقطع وجرّب الكلمة بجملة بالتعليقات', 'تابع ' + o.page + ' لكلمة جديدة كل يوم', 'rgba(20,20,28,.92)');
}

// ================= interactive reels =================
function headline(ctx, t, at, l1, l2, c1, c2, y = 300) {
  const a = eBack(prog(t, at, .5)); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = clamp(a); ctx.translate(W / 2, y); ctx.scale(.7 + .3 * clamp(a, 0, 1.1), .7 + .3 * clamp(a, 0, 1.1));
  arText(ctx, l1, 0, 0, 900, fitSizeAr(ctx, l1, 76, 940), F.ar, c1, 960);
  if (l2) arText(ctx, l2, 0, 88, 600, 40, F.ar, c2, 940);
  ctx.restore();
}
function fitSizeAr(ctx, s, max, maxW) { ctx.save(); ctx.direction = 'rtl'; const r = fitSize(ctx, s, 900, F.ar, max, 40, maxW); ctx.restore(); return r; }
function card(ctx, x, y, w, h, fill, r = 36) { ctx.fillStyle = fill; rr(ctx, x, y, w, h, r); ctx.fill(); }

function drawGuess(ctx, t, e, p, o) {
  ctx.fillStyle = '#07070A'; ctx.fillRect(0, 0, W, H);
  const v = ctx.createRadialGradient(W / 2, 820, 100, W / 2, 820, 1100); v.addColorStop(0, '#1B1B26'); v.addColorStop(1, '#030305'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  headline(ctx, t, p.tHead, 'شنو معنى هالجملة كاملة؟', 'خمّن بالتعليقات قبل ما يطلع الجواب', '#FFFFFF', '#A8AEC6', 290);
  const sa = eOut(prog(t, p.tSent, .6));
  if (sa > 0) {
    const up = eInOut(prog(t, p.tReveal, .6));
    ctx.save(); ctx.globalAlpha = sa; ctx.translate(0, (1 - sa) * 60 - up * 120);
    card(ctx, 70, 520, 940, 520, 'rgba(255,255,255,.05)', 44);
    ctx.strokeStyle = 'rgba(255,225,77,.35)'; ctx.lineWidth = 3; rr(ctx, 70, 520, 940, 520, 44); ctx.stroke();
    enText(ctx, '“', 140, 590, 800, 140, F.serif, 'rgba(255,225,77,.5)');
    const size = e.ex.length > 70 ? 54 : e.ex.length > 45 ? 62 : 70;
    const lines = Math.ceil(e.ex.length * size * .52 / 840) + .2;
    enSentence(ctx, e.ex, e.w, W / 2, 780 - lines * size * .75, size, '#FFFFFF', '#FFE14D', '#111', 840, eOut(prog(t, p.tSent + .4, .5)));
    ctx.restore();
  }
  ring(ctx, W / 2, 1260, t, p.tCount, p.tReveal, '#FFE14D', '#FFFFFF', 'rgba(255,255,255,.15)');
  const ca = prog(t, p.tCount - .25, .3) * (1 - prog(t, p.tReveal, .3));
  if (ca > 0) { ctx.save(); ctx.globalAlpha = ca; arText(ctx, 'اكتب ترجمتك بالتعليقات ⬇', W / 2, 1420, 700, 44, F.ar, '#A8AEC6', 900); ctx.restore(); }
  confetti(ctx, t - p.tReveal);
  const ra = eOut(prog(t, p.tReveal + .1, .5));
  if (ra > 0) {
    ctx.save(); ctx.globalAlpha = ra; ctx.translate(0, (1 - ra) * 60);
    arText(ctx, 'الترجمة', W / 2, 960, 700, 36, F.ar, '#1DB954', 400);
    arBlock(ctx, e.exar, W / 2, 1000, 800, e.exar.length > 45 ? 50 : 58, F.ar, '#FFFFFF', 900, 1.4);
    ctx.restore();
  }
  const ka = eBack(prog(t, p.tCard, .5));
  if (ka > 0) {
    ctx.save(); ctx.globalAlpha = clamp(ka); ctx.translate(W / 2, 1300); ctx.scale(.8 + .2 * clamp(ka), .8 + .2 * clamp(ka));
    card(ctx, -440, -110, 880, 220, '#FFE14D', 36);
    enText(ctx, e.w, 220, -40, 800, fitSize(ctx, e.w, 800, F.en, 64, 36, 380), F.en, '#111');
    arText(ctx, '=', 0, -40, 800, 56, F.ar, '#111', 60);
    arText(ctx, shortMeaning(e.ar.split('/')[0]), -220, -40, 800, fitSizeAr(ctx, shortMeaning(e.ar.split('/')[0]), 56, 380), F.ar, '#111', 380);
    arText(ctx, 'النطق: ' + e.pr, 0, 50, 700, 44, F.ar, '#3A3000', 820);
    ctx.restore();
  }
  const cta = eOut(prog(t, p.tCta, .5));
  if (cta > 0) { ctx.save(); ctx.globalAlpha = cta; ctx.translate(0, (1 - cta) * 40); card(ctx, 110, 1470, 860, 120, '#1DB954', 60); arText(ctx, 'فهمت الجملة صح؟ علّق «فهمتها»', W / 2, 1532, 800, 48, F.ar, '#FFFFFF', 800); ctx.restore(); }
  watermark(ctx, o, t, false);
}

function woodNotebook() {
  return cached('notebook', () => {
    const c = can(W, H), g = c.getContext('2d');
    const wd = g.createLinearGradient(0, 0, W, H); wd.addColorStop(0, '#8A5A33'); wd.addColorStop(1, '#5A3A20'); g.fillStyle = wd; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 80; i++) { g.strokeStyle = `rgba(40,20,5,${.05 + rnd(i) * .12})`; g.lineWidth = 1 + rnd(i + 1) * 3; g.beginPath(); const y = rnd(i + 2) * H; g.moveTo(0, y); g.bezierCurveTo(W * .3, y + (rnd(i + 3) - .5) * 60, W * .7, y + (rnd(i + 4) - .5) * 60, W, y + (rnd(i + 5) - .5) * 40); g.stroke(); }
    g.save(); g.translate(W / 2, 960); g.rotate(-.025);
    g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 50; g.shadowOffsetY = 20; g.fillStyle = '#FBFAF4'; g.fillRect(-470, -760, 940, 1500); g.shadowColor = 'transparent';
    g.strokeStyle = 'rgba(70,120,200,.28)'; g.lineWidth = 3; for (let y = -600; y < 740; y += 86) { g.beginPath(); g.moveTo(-470, y); g.lineTo(470, y); g.stroke(); }
    g.strokeStyle = 'rgba(220,60,60,.5)'; g.beginPath(); g.moveTo(-360, -760); g.lineTo(-360, 740); g.stroke();
    for (let i = 0; i < 9; i++) { g.fillStyle = '#5A3A20'; g.beginPath(); g.arc(-430, -660 + i * 160, 16, 0, 7); g.fill(); }
    g.restore();
    const lg = g.createLinearGradient(0, 0, W, 0); lg.addColorStop(0, 'rgba(255,230,180,.0)'); lg.addColorStop(.7, 'rgba(255,230,180,.12)'); lg.addColorStop(1, 'rgba(255,230,180,0)'); g.fillStyle = lg; g.fillRect(0, 0, W, H);
    return c;
  });
}
function drawBlank(ctx, t, e, p, o) {
  ctx.drawImage(woodNotebook(), 0, 0);
  ctx.save(); ctx.translate(W / 2, 960); ctx.rotate(-.025); ctx.translate(-W / 2, -960);
  headline(ctx, t, p.tHead, 'أكمل الفراغ!', 'شنو الكلمة الناقصة؟ اكتبها بالتعليقات', '#D7263D', '#3A3A44', 330);
  // sentence with a blank
  const sz = e.ex.length > 60 ? 62 : 72, { words, hit } = targetSpans(e.ex, e.w);
  ctx.direction = 'ltr'; font(ctx, 400, sz, F.hand);
  const sp = ctx.measureText(' ').width, toks = []; let blankText = '';
  words.forEach((w, i) => { if (hit.has(i)) { const m = w.match(/^([A-Za-z'-]+)(.*)$/) || [w, w, '']; if (toks.length && toks[toks.length - 1].blank) { toks[toks.length - 1].ans += ' ' + m[1]; toks[toks.length - 1].tail = m[2]; } else toks.push({ blank: true, ans: m[1], tail: m[2] }); } else toks.push({ w }); });
  toks.forEach(k => { if (k.blank) { blankText = k.ans; k.ww = Math.max(ctx.measureText(k.ans).width + 30, 230) + (k.tail ? ctx.measureText(k.tail).width : 0); } else k.ww = ctx.measureText(k.w).width; });
  const lines = []; let cur = [], cw = 0;
  toks.forEach(k => { if (cur.length && cw + sp + k.ww > 820) { lines.push({ cur, cw }); cur = []; cw = 0; } cw += (cur.length ? sp : 0) + k.ww; cur.push(k); });
  if (cur.length) lines.push({ cur, cw });
  const wr = prog(t, p.tSent, 1.0), lh = 86, top = 702 - 86 * 0;
  lines.forEach((ln, li) => {
    let x = 170; const y = top + lh * li;
    const lp = clamp(wr * lines.length - li); if (lp <= 0) return;
    ctx.save(); ctx.beginPath(); ctx.rect(150, y - 70, 840 * lp, 100); ctx.clip();
    ln.cur.forEach(k => {
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      if (k.blank) {
        const bw = k.ww - (k.tail ? ctx.measureText(k.tail).width : 0);
        ctx.strokeStyle = '#D7263D'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x + 6, y + 10); ctx.lineTo(x + bw - 6, y + 10); ctx.stroke();
        const rv = prog(t, p.tReveal, .6);
        if (rv > 0) { ctx.save(); ctx.beginPath(); ctx.rect(x, y - 90, bw * rv, 120); ctx.clip(); ctx.fillStyle = '#D7263D'; font(ctx, 400, sz, F.hand); ctx.fillText(k.ans, x + 15, y); ctx.restore(); }
        if (k.tail) { ctx.fillStyle = '#1F3A8A'; ctx.fillText(k.tail, x + bw, y); }
      } else { ctx.fillStyle = '#1F3A8A'; ctx.fillText(k.w, x, y); }
      x += k.ww + sp;
    });
    ctx.restore();
  });
  const yEnd = top + lh * lines.length;
  // hint
  const ha = eBack(prog(t, p.tHint, .45)) * (1 - prog(t, p.tReveal, .3));
  if (ha > 0 && blankText) {
    ctx.save(); ctx.globalAlpha = clamp(ha); const n = blankText.replace(/[^A-Za-z]/g, '').length;
    arText(ctx, `تلميح: تبدأ بحرف «${blankText[0]}» وعدد حروفها ${n}`, W / 2, yEnd + 60, 700, 44, F.ar, '#6B4E00', 840);
    enText(ctx, blankText[0] + ' _'.repeat(Math.max(0, n - 1)), W / 2, yEnd + 140, 600, 54, F.en, '#6B4E00');
    ctx.restore();
  }
  ctx.restore();
  ring(ctx, W / 2, 1330, t, p.tCount, p.tReveal, '#D7263D', '#1F1F28', 'rgba(0,0,0,.1)');
  const ka = eBack(prog(t, p.tCard, .5));
  if (ka > 0) {
    ctx.save(); ctx.globalAlpha = clamp(ka); ctx.translate(W / 2, 1240); ctx.scale(.85 + .15 * clamp(ka), .85 + .15 * clamp(ka));
    card(ctx, -430, -120, 860, 240, '#15151C', 36);
    enText(ctx, e.w, 0, -62, 800, fitSize(ctx, e.w, 800, F.en, 60, 34, 780), F.en, '#FFE14D');
    arText(ctx, e.ar, 0, 8, 800, fitSizeAr(ctx, e.ar, 52, 800), F.ar, '#FFFFFF', 800);
    arText(ctx, 'النطق: ' + e.pr, 0, 74, 600, 38, F.ar, '#C9CEDC', 800);
    ctx.restore();
  }
  const cta = eOut(prog(t, p.tCta, .5));
  if (cta > 0) { ctx.save(); ctx.globalAlpha = cta; ctx.translate(0, (1 - cta) * 40); card(ctx, 110, 1440, 860, 120, '#D7263D', 60); arText(ctx, 'جاوبت صح؟ علّق «جبتها» بالتعليقات', W / 2, 1502, 800, 46, F.ar, '#FFFFFF', 800); ctx.restore(); }
  watermark(ctx, o, t, true);
}

function checkIcon(ctx, x, y, r, col, s = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = r * .16; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-r * .42, 0); ctx.lineTo(-r * .1, r * .32); ctx.lineTo(r * .45, -r * .3); ctx.stroke(); ctx.restore(); }
function crossIcon(ctx, x, y, r, col, s = 1) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = r * .16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-r * .35, -r * .35); ctx.lineTo(r * .35, r * .35); ctx.moveTo(r * .35, -r * .35); ctx.lineTo(-r * .35, r * .35); ctx.stroke(); ctx.restore(); }
function drawTF(ctx, t, e, p, o) {
  const tf = o.tf || { claim: e.ar, isTrue: true }, rv = eOut(prog(t, p.tReveal, .5)), win = tf.isTrue ? '#1DB954' : '#E53935';
  ctx.fillStyle = '#121419'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(29,185,84,.16)'; ctx.fillRect(0, 0, W / 2, H); ctx.fillStyle = 'rgba(229,57,53,.16)'; ctx.fillRect(W / 2, 0, W / 2, H);
  if (rv > 0) { ctx.save(); ctx.globalAlpha = rv * .92; ctx.fillStyle = win; ctx.beginPath(); ctx.arc(tf.isTrue ? 250 : 830, 1120, 2400 * rv, 0, 7); ctx.fill(); ctx.restore(); }
  headline(ctx, t, p.tHead, 'صح ولا خطأ؟', 'علّق برأيك قبل ما تشوف الإجابة', '#FFFFFF', 'rgba(255,255,255,.75)', 250);
  const wa = eBack(prog(t, p.tWord, .5));
  if (wa > 0) {
    ctx.save(); ctx.globalAlpha = clamp(wa); ctx.translate(W / 2, 500); ctx.scale(.7 + .3 * clamp(wa, 0, 1.1), .7 + .3 * clamp(wa, 0, 1.1));
    enText(ctx, e.w, 0, 0, 800, fitSize(ctx, e.w, 800, F.en, 150, 64, 900), F.en, '#FFFFFF');
    if (e.ipa) enText(ctx, e.ipa, 0, 110, 500, 46, F.ipa, 'rgba(255,255,255,.7)');
    ctx.restore();
  }
  const ba = eBack(prog(t, p.tBubble, .5));
  if (ba > 0) {
    ctx.save(); ctx.globalAlpha = clamp(ba) * (1 - .6 * rv); ctx.translate(W / 2, 800); ctx.scale(clamp(ba, 0, 1.1), clamp(ba, 0, 1.1));
    arText(ctx, 'المعنى المقترح:', 0, -125, 700, 38, F.ar, 'rgba(255,255,255,.75)', 600);
    card(ctx, -420, -80, 840, 170, '#FFFFFF', 40); ctx.beginPath(); ctx.moveTo(-40, 88); ctx.lineTo(0, 140); ctx.lineTo(40, 88); ctx.fill();
    arText(ctx, tf.claim, 0, 6, 800, fitSizeAr(ctx, tf.claim, 64, 780), F.ar, '#15151C', 780);
    if (rv > 0 && !tf.isTrue) { ctx.strokeStyle = '#E53935'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(-360, 6); ctx.lineTo(-360 + 720 * rv, 6); ctx.stroke(); }
    ctx.restore();
  }
  const ia = eBack(prog(t, p.tBubble + .3, .5));
  if (ia > 0) {
    const sL = 1 - .4 * rv, sR = 1 - .4 * rv;
    ctx.save(); ctx.globalAlpha = clamp(ia) * (1 - rv); checkIcon(ctx, 250, 1120, 120, '#1DB954', clamp(ia, 0, 1.1) * sL); crossIcon(ctx, 830, 1120, 120, '#E53935', clamp(ia, 0, 1.1) * sR);
    if (rv < 1) { ctx.globalAlpha = clamp(ia) * (1 - rv); arText(ctx, 'صح', 250, 1290, 900, 48, F.ar, '#7CF0A6', 200); arText(ctx, 'خطأ', 830, 1290, 900, 48, F.ar, '#FF8A80', 200); }
    ctx.restore();
  }
  ring(ctx, W / 2, 1120, t, p.tCount, p.tReveal, '#FFE14D', '#FFFFFF', 'rgba(255,255,255,.15)');
  if (rv > 0) {
    const sa = eBack(prog(t, p.tReveal + .1, .5));
    ctx.save(); ctx.translate(W / 2, 1120); ctx.rotate(-.08); ctx.scale(clamp(sa, 0, 1.2), clamp(sa, 0, 1.2));
    arText(ctx, tf.isTrue ? 'صحيح!' : 'غلط!', -70, 0, 900, 120, F.ar, '#FFFFFF', 600);
    (tf.isTrue ? checkIcon : crossIcon)(ctx, 230, -6, 85, 'rgba(255,255,255,.25)'); ctx.restore();
    const ma = eOut(prog(t, p.tReveal + .5, .5));
    ctx.save(); ctx.globalAlpha = ma; ctx.translate(0, (1 - ma) * 50);
    card(ctx, 90, 1250, 900, 200, 'rgba(0,0,0,.35)', 36);
    arText(ctx, 'المعنى الصحيح: ' + e.ar, W / 2, 1315, 800, fitSizeAr(ctx, 'المعنى الصحيح: ' + e.ar, 50, 840), F.ar, '#FFFFFF', 850);
    arText(ctx, 'النطق: ' + e.pr, W / 2, 1395, 600, 42, F.ar, 'rgba(255,255,255,.85)', 850);
    ctx.restore();
  }
  const cta = eOut(prog(t, p.tCta, .5));
  if (cta > 0) { ctx.save(); ctx.globalAlpha = cta; ctx.translate(0, (1 - cta) * 40); card(ctx, 110, 1480, 860, 120, '#15151C', 60); arText(ctx, 'كم واحد جاوب صح؟ علّق بالنتيجة', W / 2, 1542, 800, 46, F.ar, '#FFFFFF', 800); ctx.restore(); }
  watermark(ctx, o, t, true);
}

function warmBg(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, W * .4, H); g.addColorStop(0, '#FF9A1F'); g.addColorStop(.55, '#F2462E'); g.addColorStop(1, '#8E0E28'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 6; i++) { const x = ((rnd(i) * 1600 + t * (90 + i * 30)) % 2200) - 600; const lg = ctx.createLinearGradient(x, 0, x + 180, 0); lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(.5, `rgba(255,240,200,${.08 + rnd(i + 2) * .1})`); lg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = lg; ctx.save(); ctx.translate(x, 0); ctx.transform(1, 0, -.45, 1, 0, 0); ctx.fillRect(0, 0, 180, H); ctx.restore(); }
  ctx.restore();
}
function useSlide1(ctx, t, e, p) {
  const ba = eBack(prog(t, p.tHead, .45));
  if (ba > 0) { ctx.save(); ctx.translate(W / 2, 300); ctx.scale(clamp(ba, 0, 1.1), clamp(ba, 0, 1.1)); card(ctx, -170, -44, 340, 88, '#FFFFFF', 44); arText(ctx, 'كلمة اليوم', 0, 2, 900, 44, F.ar, '#E2402C', 320); ctx.restore(); }
  const wa = eBack(prog(t, p.tWord, .5));
  if (wa > 0) {
    ctx.save(); ctx.translate(W / 2, 540); ctx.scale(.5 + .5 * clamp(wa, 0, 1.15), .5 + .5 * clamp(wa, 0, 1.15)); ctx.globalAlpha = clamp(wa);
    const sz = fitSize(ctx, e.w, 800, F.en, 170, 70, 940); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.direction = 'ltr';
    ctx.fillStyle = 'rgba(80,0,10,.45)'; ctx.fillText(e.w, 6, 10); ctx.fillStyle = '#FFFFFF'; ctx.fillText(e.w, 0, 0);
    if (e.ipa) enText(ctx, e.ipa, 0, sz * .5 + 50, 500, 46, F.ipa, 'rgba(255,255,255,.85)');
    ctx.restore();
  }
  const pa = eBack(prog(t, p.tPron, .5));
  if (pa > 0) {
    ctx.save(); ctx.globalAlpha = clamp(pa); ctx.translate(W / 2, 820); ctx.scale(clamp(pa, 0, 1.1), clamp(pa, 0, 1.1));
    card(ctx, -430, -80, 860, 160, 'rgba(60,0,10,.35)', 40);
    arText(ctx, e.ar, 0, -18, 900, fitSizeAr(ctx, e.ar, 62, 800), F.ar, '#FFE14D', 800);
    arText(ctx, 'النطق: ' + e.pr, 0, 46, 700, 38, F.ar, '#FFFFFF', 800);
    ctx.restore();
  }
  if (p.tEx != null) {
    const xa = eOut(prog(t, p.tEx, .5));
    if (xa > 0) {
      ctx.save(); ctx.globalAlpha = xa; ctx.translate(0, (1 - xa) * 60);
      card(ctx, 80, 980, 920, 380, 'rgba(255,255,255,.95)', 40);
      const h1 = enSentence(ctx, e.ex, e.w, W / 2, 1010, 48, '#15151C', '#FFE14D', '#111', 840, 1);
      arBlock(ctx, e.exar, W / 2, 1025 + h1, 600, 40, F.ar, '#5D6272', 840, 1.4);
      ctx.restore();
    }
  }
}
function bubbleIcon(ctx, x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#FFFFFF'; rr(ctx, -110, -85, 220, 150, 40); ctx.fill(); ctx.beginPath(); ctx.moveTo(-50, 60); ctx.lineTo(-80, 115); ctx.lineTo(0, 62); ctx.fill(); ctx.fillStyle = '#E2402C'; [-50, 0, 50].forEach(x2 => { ctx.beginPath(); ctx.arc(x2, -10, 15, 0, 7); ctx.fill(); }); ctx.restore(); }
function shareIcon(ctx, x, y, s) { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(0, 0, 105, 0, 7); ctx.fill(); ctx.fillStyle = '#E2402C'; ctx.beginPath(); ctx.moveTo(-50, 45); ctx.quadraticCurveTo(-40, -25, 20, -25); ctx.lineTo(20, -60); ctx.lineTo(70, -5); ctx.lineTo(20, 50); ctx.lineTo(20, 15); ctx.quadraticCurveTo(-25, 12, -50, 45); ctx.fill(); ctx.restore(); }
function useSlide2(ctx, t, e, p, o) {
  const k = t - p.tCh;
  const ba = eBack(clamp((k - .3) / .45));
  if (ba > 0) {
    ctx.save(); ctx.translate(W / 2, 330); ctx.scale(clamp(ba, 0, 1.1), clamp(ba, 0, 1.1));
    for (let i = 3; i >= 1; i--) { ctx.fillStyle = i % 2 ? '#FFFFFF' : '#E2402C'; ctx.beginPath(); ctx.arc(-230, 0, i * 26, 0, 7); ctx.fill(); }
    arText(ctx, 'التحدّي', 40, 4, 900, 96, F.ar, '#FFFFFF', 500); ctx.restore();
  }
  const ta = eOut(clamp((k - .5) / .5));
  if (ta > 0) {
    ctx.save(); ctx.globalAlpha = ta; ctx.translate(0, (1 - ta) * 40);
    arBlock(ctx, 'استخدم هذي الكلمة اليوم بجملة من عندك', W / 2, 470, 900, 66, F.ar, '#FFFFFF', 900, 1.35);
    font(ctx, 800, 90, F.en); const pw = Math.min(940, ctx.measureText(e.w).width + 120);
    card(ctx, W / 2 - pw / 2, 690, pw, 150, '#FFE14D', 75); enText(ctx, e.w, W / 2, 768, 800, fitSize(ctx, e.w, 800, F.en, 90, 40, pw - 80), F.en, '#15151C');
    ctx.restore();
  }
  const ia = eBack(clamp((k - .8) / .5));
  if (ia > 0) { bubbleIcon(ctx, 340, 1040, clamp(ia, 0, 1.15)); shareIcon(ctx, 740, 1040, clamp(ia, 0, 1.15)); }
  const la = eOut(clamp((k - 1.1) / .5));
  if (la > 0) {
    ctx.save(); ctx.globalAlpha = la;
    arText(ctx, 'اكتب جملتك بالتعليقات', 340, 1210, 800, 40, F.ar, '#FFFFFF', 380); arText(ctx, 'وشاركها مع صديق', 740, 1210, 800, 40, F.ar, '#FFFFFF', 380);
    card(ctx, 110, 1320, 860, 190, 'rgba(60,0,10,.4)', 40);
    arText(ctx, 'شارك المنشور مع صديق يحتاج يتعلمها', W / 2, 1385, 800, 46, F.ar, '#FFFFFF', 820);
    arText(ctx, 'وتابع ' + o.page + ' لكلمة جديدة كل يوم', W / 2, 1455, 600, 38, F.ar, 'rgba(255,255,255,.85)', 820);
    ctx.restore();
  }
}
function drawUse(ctx, t, e, p, o) {
  warmBg(ctx, t);
  if (t < p.tCh) useSlide1(ctx, t, e, p);
  else {
    const q = eInOut(clamp((t - p.tCh) / .45));
    if (q < 1) { ctx.save(); ctx.translate(-q * W, 0); useSlide1(ctx, t, e, p); ctx.restore(); }
    ctx.save(); ctx.translate((1 - q) * W, 0); useSlide2(ctx, t, e, p, o); ctx.restore();
  }
  watermark(ctx, o, t, true);
}

export function draw10(ctx, t, e, p, o, lvl) {
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const k = STYLE10[p.style].kind;
  if (k === 'cine') drawCine(ctx, t, e, p, o, lvl);
  else if (p.style === 'i_guess') drawGuess(ctx, t, e, p, o);
  else if (p.style === 'i_blank') drawBlank(ctx, t, e, p, o);
  else if (p.style === 'i_tf') drawTF(ctx, t, e, p, o);
  else drawUse(ctx, t, e, p, o);
  ctx.restore();
  ctx.fillStyle = '#FFE14D'; ctx.globalAlpha = .9; ctx.fillRect(0, 0, W * clamp(t / p.total), 8); ctx.globalAlpha = 1;
}
// true/false claim: deterministic per word (half true, half a decoy meaning from another word)
export function tfClaim(e, pool) {
  const seed = [...e.w].reduce((a, c) => (a * 33 + c.charCodeAt(0)) >>> 0, 11);
  const isTrue = seed % 2 === 0, right = e.ar;
  if (isTrue) return { claim: right, isTrue };
  const cand = pool.filter(x => x.w !== e.w && x.ar && x.ar !== right), d = cand[seed % Math.max(1, cand.length)];
  return d ? { claim: d.ar, isTrue: false } : { claim: right, isTrue: true };
}
