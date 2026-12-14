// Character performance for «حوار الشخصيات».
// Every pose is a pure function of time (so preview, scrubbing and export always agree).
// Principles used: attention leads (head first, body a beat later), anticipation before a big move,
// squash on landing and a settle, listeners react on their own beat, and the word's meaning colours the reaction.

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const eOutC = x => 1 - Math.pow(1 - clamp(x), 3);
// 0 → 1 → 0 window with soft edges
const win = (t, a, b, r = .25) => smooth((t - a) / r) * smooth((b - t) / r);
// damped oscillation that starts at t0 (a settle / nod / wobble)
const ring = (t, t0, amp, freq = 12, damp = 6) => { const u = t - t0; return u < 0 ? 0 : amp * Math.exp(-damp * u) * Math.sin(freq * u); };

// ---- what kind of word is it? (English word + Arabic meaning) ----
const MOODS = [
  ['happy', /happ|joy|cheer|delight|glad|excit|thrill|merry|jolly|elat|ecsta|bliss|love|fun|smile|laugh|سعيد|سعاد|فرح|مبتهج|مسرور|بهج|متحمس|حماس|ضحك|يحب|حب/],
  ['sad', /sad|gloom|miser|upset|lonel|depress|sorrow|grief|unhapp|melanch|heartbr|cry|tear|حزين|حزن|كئيب|كآب|بائس|وحيد|يبكي|بكاء|أسى|مكتئب/],
  ['angry', /ang(e|r)|furi|annoy|irrit|rage|mad\b|cross|hostil|fierce|غاضب|غضب|منزعج|حانق|ثائر|عصب|غيظ/],
  ['afraid', /afraid|scare|fright|terrif|fear|nervous|anxi|timid|panic|worr|dread|خائف|خوف|مذعور|ذعر|قلق|متوتر|هلع|جبان|رعب/],
  ['surprise', /surpri|shock|astonish|amaz|stun|startl|unexpect|مندهش|دهش|مصدوم|صدم|مذهول|ذهول|مفاجئ|مفاجأة/],
  ['big', /huge|enorm|vast|giant|massiv|immens|ample|abundan|plent|tall|grand|colossal|large|big|ضخم|هائل|واسع|كبير|وفير|عملاق|طويل|شاسع|عظيم/],
  ['small', /tiny|little|minut|petite|small|short|scant|meager|slight|صغير|ضئيل|قصير|قليل|ضعيف/],
  ['fast', /fast|quick|rapid|swift|hast|speed|brisk|hurr|sudden|سريع|سرعة|عاجل|مستعجل|بسرعة/],
  ['tired', /tire|sleep|exhaust|lazy|slow|weary|drows|fatig|bore|dull|متعب|تعب|نعسان|نعس|منهك|كسول|بطيء|ممل|ملل/],
  ['smart', /savvy|clever|smart|wise|intellig|brillian|bright|genius|shrewd|astute|sharp|witty|ذكي|ذكاء|حكيم|حكمة|فطن|داهية|بارع|عبقري|ماهر|لبيب/],
  ['strong', /strong|power|brave|bold|courag|tough|mighty|robust|fearless|قوي|قوة|شجاع|جريء|جرأة|صلب|متين/],
];
export function moodOf(word = '', ar = '') {
  const s = (word + ' ' + ar).toLowerCase();
  for (const [m, re] of MOODS) if (re.test(s)) return m;
  return 'calm';
}

// syllable-ish beats of the voice track (rises of the loudness envelope), cached per envelope
const ONS = new WeakMap();
function onsets(env) {
  if (!env) return [];
  let o = ONS.get(env); if (o) return o;
  o = []; let mx = 1e-6, mn = 0, last = -1;
  for (let i = 0; i < env.length; i++) mx = Math.max(mx, env[i]);
  const hi = mx * .25;
  for (let i = 1; i < env.length; i++) {
    const v = (env[i] + env[i - 1]) / 2, ti = i / 30;
    mn = Math.min(mn, v);
    if (v > hi && v > mn * 1.8 + mx * .02 && ti - last > .18) { o.push(ti); last = ti; mn = v; }
  }
  ONS.set(env, o); return o;
}

// a hop: tiny crouch (anticipation) → jump → squash on landing → settle
function hop(t, t0, h = 38, d = .36) {
  const u = t - t0; if (u < -.14 || u > d + .5) return null;
  if (u < 0) { const k = Math.sin((u + .14) / .14 * Math.PI / 2); return { dy: 4 * k, sy: 1 - .045 * k, sx: 1 + .03 * k }; }
  if (u < d) { const p = u / d, s = 1 - Math.abs(2 * p - 1); return { dy: -h * 4 * p * (1 - p), sy: 1 + .035 * s, sx: 1 - .02 * s }; }
  const v = u - d, a = .055 * Math.exp(-7 * v) * Math.cos(13 * v);
  return { dy: 0, sy: 1 - a, sx: 1 + a * .7 };
}

const NO = { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1, head: 0, headDy: 0 };
function add(P, q, w = 1) { if (!q) return; P.dx += (q.dx || 0) * w; P.dy += (q.dy || 0) * w; P.rot += (q.rot || 0) * w; P.head += (q.head || 0) * w; P.headDy += (q.headDy || 0) * w; if (q.sx) P.sx *= 1 + (q.sx - 1) * w; if (q.sy) P.sy *= 1 + (q.sy - 1) * w; }

// who: 'A' (asker, left, faces right: side +1) or 'B' (answerer, right, side -1)
export function duoPose(who, t, p, env) {
  const side = who === 'A' ? 1 : -1, seed = who === 'A' ? 0 : 2.1, P = { ...NO };
  const W0 = 600;
  // ---- entrance: walk in from the edge, stagger, land with a small squash ----
  const e0 = who === 'A' ? .05 : .32, ed = .78, ep = (t - e0) / ed;
  if (ep < 1) {
    const k = eOutC(ep); P.dx -= side * W0 * (1 - k);
    P.dy -= Math.abs(Math.sin(clamp(ep) * Math.PI * 3)) * 16 * (1 - k);
    P.rot += side * .045 * (1 - k) * (ep > 0 ? 1 : 0);
  }
  { const a = ring(t, e0 + ed, .04, 14, 7); P.sy *= 1 - a; P.sx *= 1 + a * .7; P.rot -= ring(t, e0 + ed, side * .03, 10, 6); }

  // ---- idle life: breathing, weight shift, small head drift ----
  P.sy *= 1 + .008 * Math.sin(t * 2.3 + seed);
  P.dx += Math.sin(t * .7 + seed) * 3;
  P.rot += Math.sin(t * 1.1 + seed) * .005;
  P.head += Math.sin(t * .9 + seed * 1.7) * .012;

  const segs = p.segs || [], mine = segs.filter(s => s.who === who), theirs = segs.filter(s => s.who !== who);
  // ---- speaking: lean in, head leads, nods on the voice's beats ----
  let speak = 0; for (const s of mine) speak = Math.max(speak, win(t, s.at - .15, s.end + .2, .22));
  let listen = 0; for (const s of theirs) listen = Math.max(listen, win(t, s.at - .05, s.end + .35, .3));
  P.head += side * .05 * listen;                       // head turns to the speaker first…
  P.rot += side * .018 * smooth(listen * 1.4 - .4);    // …the body follows a beat later
  P.rot += side * .026 * speak; P.dy -= 5 * speak;
  const ons = onsets(env);
  for (const s of mine) {
    if (t < s.at - .2 || t > s.end + .6) continue;
    for (const o of ons) { if (o < s.at - .05 || o > s.end || o > t) continue; if (t - o > .6) continue; P.headDy += ring(t, o, 6, 15, 8); P.head += ring(t, o, side * .022, 15, 8); }
  }

  // ---- the question: A leans back (anticipation), then forward with a curious head tilt ----
  for (const c of p.caps || []) {
    if (who === 'A' && c.wAt != null) {
      const u = t - c.wAt;
      if (u > -.35 && u < 1.6) {
        P.rot -= side * .03 * win(t, c.wAt - .35, c.wAt - .02, .12);       // little pull back
        P.rot += side * .03 * win(t, c.wAt, c.wAt + 1.3, .2);             // lean towards B
        P.head += side * .05 * win(t, c.wAt + .05, c.wAt + 1.5, .25);     // curious tilt (rising question)
        P.dy -= 8 * win(t, c.wAt + .3, c.wAt + 1.2, .25);
      }
    }
  }
  // ---- thinking (B): head tips up and away, slow sway, weight shifts ----
  for (const k of p.thinks || []) {
    const w = win(t, k.at - .1, k.end + .2, .3); if (!w) continue;
    if (who === 'B') {
      P.head += (-side * .055 + Math.sin((t - k.at) * 3.2) * .02) * w;
      P.rot += Math.sin((t - k.at) * 2.1) * .014 * w;
      P.dx += Math.sin((t - k.at) * 2.1) * 9 * w;
      P.headDy -= 4 * w;
    } else { P.head += side * .03 * w; P.rot += side * .012 * w; } // A waits, leaning in
  }

  // ---- the answer: B "gets it" (crouch → pop), A reacts on a later beat; the word's mood shapes both ----
  for (const c of p.caps || []) {
    if (c.arAt == null) continue;
    const mood = c._mood || (c._mood = moodOf(c.word, c.ar));
    const t0 = c.arAt;
    if (t < t0 - .4 || t > t0 + 3) continue;
    if (who === 'B') add(P, hop(t, t0 - .02, mood === 'big' || mood === 'happy' || mood === 'surprise' ? 46 : 30));
    else { P.headDy += ring(t, t0 + .45, 7, 11, 4.5); P.head += ring(t, t0 + .45, side * .03, 11, 4.5); } // A nods "ahh, I see"
    const r0 = t0 + .45, w = win(t, r0, r0 + 1.5, .25), u = t - r0, me = who === 'B' ? 1 : .55; // the listener mirrors it more softly, later
    const lag = who === 'B' ? 0 : .18, uu = u - lag, ww = who === 'B' ? w : win(t, r0 + lag, r0 + 1.5 + lag, .25);
    if (!ww) continue;
    switch (mood) {
      case 'happy': add(P, hop(t, r0 + lag + .05, 34 * me, .3)); add(P, hop(t, r0 + lag + .55, 26 * me, .28)); P.head += Math.sin(uu * 9) * .05 * ww * me; break;
      case 'sad': P.dy += 14 * ww * me; P.head -= side * .08 * ww * me; P.headDy += 8 * ww * me; P.rot -= side * .02 * ww; P.sy *= 1 - .02 * ww * me; break;
      case 'angry': P.rot += Math.sin(uu * 30) * .02 * ww * me; P.dx += Math.sin(uu * 34) * 7 * ww * me; P.head += side * .04 * ww; add(P, hop(t, r0 + lag, 12 * me, .2)); break;
      case 'afraid': P.dx += Math.sin(uu * 52) * 4 * ww * me - side * 26 * ww * me; P.rot -= side * .035 * ww * me; P.head -= side * .05 * ww * me; P.sy *= 1 - .025 * ww * me; break;
      case 'surprise': P.dx -= side * 18 * ww * me; P.rot -= side * .04 * ww * me; P.sy *= 1 + .03 * ww * me; P.headDy -= 6 * ww * me; break;
      case 'big': P.sy *= 1 + .05 * ww * me; P.sx *= 1 + .035 * ww * me; P.dy -= 10 * ww * me; break;
      case 'small': P.sy *= 1 - .05 * ww * me; P.sx *= 1 - .02 * ww * me; P.dy += 4 * ww * me; P.head += side * .04 * ww; break;
      case 'fast': P.dx += Math.sin(uu * 14) * 22 * ww * me; P.rot += Math.sin(uu * 14 + .6) * .03 * ww * me; break;
      case 'tired': P.dy += 10 * ww * me; P.rot += Math.sin(uu * 1.8) * .03 * ww * me; P.head -= side * .1 * ww * me; P.headDy += 10 * ww * me; break;
      case 'smart': P.rot -= side * .02 * ww * me; P.head -= side * .05 * ww * me; P.sx *= 1 + .02 * ww * me; P.headDy -= 5 * ww * me; break;
      case 'strong': P.sx *= 1 + .04 * ww * me; P.sy *= 1 + .02 * ww * me; P.dy -= 6 * ww * me; P.rot += Math.sin(uu * 4) * .012 * ww; break;
      default: P.headDy += ring(t, r0 + lag, 6 * me, 10, 4); break; // calm: a confident nod
    }
  }

  // ---- ending: both celebrate (staggered hops), then a relaxed sway ----
  if (p.tEnd != null && t > p.tEnd - .2) {
    const o = who === 'A' ? 0 : .16;
    add(P, hop(t, p.tEnd + .1 + o, 40, .34)); add(P, hop(t, p.tEnd + .62 + o, 28, .3));
    const w = smooth((t - p.tEnd - 1.2) / .6); P.rot += Math.sin((t - p.tEnd) * 2.4 + seed) * .02 * w; P.head += Math.sin((t - p.tEnd) * 2.4 + seed + .5) * .035 * w;
  }
  return P;
}

// gentle camera: push in on whoever is speaking, a slow push during the thinking pause, back out for the recap
export function duoCamera(t, p, AX, BX, W) {
  let a = 0, b = 0, th = 0;
  for (const s of p.segs || []) { const w = win(t, s.at - .2, s.end + .25, .35); if (s.who === 'A') a = Math.max(a, w); else b = Math.max(b, w); }
  for (const k of p.thinks || []) th = Math.max(th, win(t, k.at, k.end + .3, .4));
  const out = p.tEnd != null ? 1 - smooth((t - p.tEnd) / .6) : 1;
  const z = 1 + (.03 * Math.max(a, b) + .05 * th) * out;
  const fx = W / 2 + ((AX - W / 2) * .35 * a + (BX - W / 2) * .35 * Math.max(b, th)) * out;
  return { z, fx };
}
