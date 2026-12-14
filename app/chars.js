// Nutq Studio — cartoon cast for the dialogue style.
// Every character is drawn in code (cel shading, outline, glossy eyes) with a live mouth, blinks, breathing and gestures.
// draw(ctx, x, y, s, st): feet at (x, y), scale s (1 ≈ 760 px tall). st = { t, talk 0..1, look -1..1, gest 0..1, blink 0..1, side ±1 (where the partner stands), think 0..1 }

const OL = '#2A2233', LW = 7;
const P = () => new Path2D();
const ell = (cx, cy, rx, ry, rot = 0) => { const p = P(); p.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2); return p; };
const rrect = (x, y, w, h, r) => { const p = P(); p.roundRect(x, y, w, h, r); return p; };
// cel shading: dark base, the lit shape shifted up-left on top, a soft highlight, then the outline
function cel(ctx, path, base, dark, { dx = 14, dy = 10, hl = null, lw = LW, line = OL } = {}) {
  ctx.fillStyle = dark; ctx.fill(path);
  ctx.save(); ctx.clip(path);
  ctx.save(); ctx.translate(-dx, -dy); ctx.fillStyle = base; ctx.fill(path); ctx.restore();
  if (hl) { const g = ctx.createRadialGradient(hl[0], hl[1], 0, hl[0], hl[1], hl[2]); g.addColorStop(0, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(hl[0] - hl[2], hl[1] - hl[2], hl[2] * 2, hl[2] * 2); }
  ctx.restore();
  if (lw) { ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = line; ctx.stroke(path); }
}
function limb(ctx, pts, w, color, dark) {
  const p = P(); p.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]);
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.lineWidth = w + LW * 2; ctx.strokeStyle = OL; ctx.stroke(p);
  ctx.lineWidth = w; ctx.strokeStyle = dark; ctx.stroke(p);
  ctx.save(); ctx.translate(-w * .14, -w * .1); ctx.lineWidth = w * .62; ctx.strokeStyle = color; ctx.stroke(p); ctx.restore();
}
// glossy cartoon eye; look shifts the iris; blink closes the lid with the given skin colour
function eye(ctx, x, y, rx, ry, iris, look, blink, lid, { lash = false, side = 1 } = {}) {
  ctx.save();
  const w = ell(x, y, rx, ry);
  ctx.fillStyle = '#FFFFFF'; ctx.fill(w);
  ctx.save(); ctx.clip(w);
  const ix = x + look * rx * .32, iy = y + ry * .08, ir = rx * .74;
  const g = ctx.createRadialGradient(ix, iy + ir * .35, ir * .1, ix, iy, ir); g.addColorStop(0, lighten(iris, .45)); g.addColorStop(.7, iris); g.addColorStop(1, darken(iris, .35));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(ix, iy, ir, 0, 7); ctx.fill();
  ctx.fillStyle = '#16121C'; ctx.beginPath(); ctx.arc(ix, iy, ir * .5, 0, 7); ctx.fill();
  ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(ix - ir * .35, iy - ir * .38, ir * .3, ir * .24, -.5, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(ix + ir * .32, iy + ir * .3, ir * .13, 0, 7); ctx.fill();
  // upper-lid shadow + blink
  ctx.fillStyle = 'rgba(40,20,60,.12)'; ctx.fillRect(x - rx, y - ry, rx * 2, ry * .45);
  if (blink > 0) { ctx.fillStyle = lid; ctx.fillRect(x - rx - 2, y - ry - 2, rx * 2 + 4, (ry * 2 + 4) * blink); }
  ctx.restore();
  ctx.lineWidth = 5; ctx.strokeStyle = OL; ctx.stroke(w);
  if (blink > .5) { ctx.beginPath(); ctx.moveTo(x - rx, y - ry + ry * 2 * blink); ctx.quadraticCurveTo(x, y - ry + ry * 2 * blink + 10, x + rx, y - ry + ry * 2 * blink); ctx.stroke(); }
  if (lash) { ctx.lineWidth = 5; ctx.lineCap = 'round'; const ly = y - ry + ry * 2 * blink * .9; [[-1, -.4], [-.6, -.9]].forEach(([a, b]) => { const sx = x + side * rx * .78 * (a < -.8 ? 1 : .55) * -a; ctx.beginPath(); ctx.moveTo(x + side * rx * .85 * -a, ly + 6); ctx.lineTo(x + side * rx * (1.15 + .1 * -b) * -a, ly - 10 + b * 6); ctx.stroke(); }); }
  ctx.restore();
}
function mouth(ctx, x, y, w, talk, { smile = 1, tongue = '#F27C8E', inside = '#6B1E2E', teeth = true } = {}) {
  const open = talk * w * .62;
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (open < 3) {
    ctx.lineWidth = 6; ctx.strokeStyle = OL; ctx.beginPath(); ctx.moveTo(x - w / 2, y - 4 * smile); ctx.quadraticCurveTo(x, y + 18 * smile, x + w / 2, y - 4 * smile); ctx.stroke();
  } else {
    const m = P(); m.moveTo(x - w / 2, y - 4); m.quadraticCurveTo(x, y + 6, x + w / 2, y - 4); m.quadraticCurveTo(x + w * .42, y + open, x, y + open + 6); m.quadraticCurveTo(x - w * .42, y + open, x - w / 2, y - 4); m.closePath();
    ctx.fillStyle = inside; ctx.fill(m); ctx.save(); ctx.clip(m);
    ctx.fillStyle = tongue; ctx.beginPath(); ctx.ellipse(x, y + open + 4, w * .3, open * .45, 0, 0, 7); ctx.fill();
    if (teeth) { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(x - w / 2, y - 8, w, Math.min(10, open * .28) + 6); }
    ctx.restore(); ctx.lineWidth = 6; ctx.strokeStyle = OL; ctx.stroke(m);
  }
  ctx.restore();
}
function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function lighten(h, k) { const [r, g, b] = hexToRgb(h); return `rgb(${r + (255 - r) * k | 0},${g + (255 - g) * k | 0},${b + (255 - b) * k | 0})`; }
function darken(h, k) { const [r, g, b] = hexToRgb(h); return `rgb(${r * (1 - k) | 0},${g * (1 - k) | 0},${b * (1 - k) | 0})`; }
function shadow(ctx, w) { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w); g.addColorStop(0, 'rgba(0,0,0,.38)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.save(); ctx.scale(1, .22); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, w, 0, 7); ctx.fill(); ctx.restore(); }
function cheeks(ctx, dx, y, r) { ctx.fillStyle = 'rgba(255,110,130,.32)'; [-1, 1].forEach(s => { ctx.beginPath(); ctx.ellipse(s * dx, y, r, r * .62, 0, 0, 7); ctx.fill(); }); }
function brows(ctx, dx, y, w, raise, color = OL, lw = 8) { ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(s * (dx - w / 2), y - raise * 14 + 4); ctx.quadraticCurveTo(s * dx, y - 12 - raise * 20, s * (dx + w / 2), y - raise * 8 + 2); ctx.stroke(); }); ctx.restore(); }
// the idle body motion shared by everyone
function pose(st) { const br = Math.sin(st.t * 2.3 + (st.seed || 0)); return { sy: 1 + .012 * br, bob: -st.talk * 7 - Math.abs(Math.sin(st.t * 9)) * st.talk * 6, tilt: st.look * .05 + Math.sin(st.t * 1.3 + (st.seed || 0)) * .015 }; }
// raised hand while asking: the arm towards the partner lifts and waves a little
function armPts(sx, sy, side, lift, t, len = 120) {
  const a = -Math.PI / 2 * .15 + lift * (-Math.PI * .62) + Math.sin(t * 7) * .08 * lift;
  const ex = sx + side * Math.sin(Math.PI * .1 + lift * .9) * len * .55, ey = sy + Math.cos(lift * 2.1) * len * .55;
  const hx = ex + side * Math.cos(a + Math.PI / 2) * len * .1 + side * lift * len * .25, hy = ey + len * .5 * (1 - lift * 1.9);
  return [[sx, sy], [ex, ey], [hx, hy]];
}

// ---------- people ----------
function person(ctx, x, y, s, st, c) {
  const { sy, bob, tilt } = pose(st);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shadow(ctx, 170);
  ctx.translate(0, bob); ctx.scale(1, sy);
  // legs + shoes
  [-1, 1].forEach(k => {
    limb(ctx, [[k * 45, -200], [k * 48, -40]], 62, c.pants, darken(c.pants, .25));
    cel(ctx, ell(k * 58, -26, 58, 32), c.shoes, darken(c.shoes, .3), { dx: 6, dy: 6 });
    ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fillRect(k * 58 - 40, -14, 80, 8);
  });
  // back arm
  const far = -st.side;
  limb(ctx, armPts(far * 98, -385, far, 0, st.t), 50, c.top, darken(c.top, .22));
  handAt(ctx, armPts(far * 98, -385, far, 0, st.t)[2], c.hand || c.skin);
  // torso
  const tor = P(); tor.moveTo(-112, -400); tor.quadraticCurveTo(0, -425, 112, -400); tor.quadraticCurveTo(128, -300, 118, -185); tor.quadraticCurveTo(0, -165, -118, -185); tor.quadraticCurveTo(-128, -300, -112, -400); tor.closePath();
  if (c.back) c.back(ctx, st);
  cel(ctx, tor, c.top, darken(c.top, .2), { hl: [-50, -360, 120] });
  if (c.torso) c.torso(ctx, st);
  // front arm (the gesturing one)
  const arm = armPts(st.side * 98, -385, st.side, st.gest, st.t);
  limb(ctx, arm, 50, c.top, darken(c.top, .22)); handAt(ctx, arm[2], c.hand || c.skin, st.gest);
  if (c.prop) c.prop(ctx, arm[2], st);
  // head
  ctx.save(); ctx.translate(0, -545); ctx.rotate(tilt);
  if (c.hairBack) c.hairBack(ctx, st);
  if (c.ears !== false) [-1, 1].forEach(k => cel(ctx, ell(k * 140, 15, 26, 34), c.skin, darken(c.skin, .15), { dx: 4, dy: 3, lw: 6 }));
  cel(ctx, c.face ? c.face() : ell(0, 0, 148, 140), c.skin, darken(c.skin, .12), { dx: 16, dy: 10, hl: [-60, -60, 110] });
  const fx = c.faceDY || 0;
  cheeks(ctx, 92, 55 + fx, 26);
  eye(ctx, -56, 8 + fx, 33, 40, c.eyes, st.look, st.blink, c.skin, { lash: c.lash, side: -1 });
  eye(ctx, 56, 8 + fx, 33, 40, c.eyes, st.look, st.blink, c.skin, { lash: c.lash, side: 1 });
  brows(ctx, 58, -50 + fx, 54, st.gest * .9 + st.think * .5, c.browC || OL);
  ctx.strokeStyle = darken(c.skin, .3); ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-6, 52 + fx); ctx.quadraticCurveTo(4, 60 + fx, 10, 52 + fx); ctx.stroke();
  if (c.beard) c.beard(ctx, st);
  mouth(ctx, 0, 84 + fx, 58, st.talk, { teeth: !c.beard });
  if (c.hair) c.hair(ctx, st);
  if (c.fangs && st.talk < .6) { ctx.save(); ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = OL; ctx.lineWidth = 3; [-14, 14].forEach(d => { ctx.beginPath(); ctx.moveTo(d - 7, 84 + fx + st.talk * 4); ctx.lineTo(d + 7, 84 + fx + st.talk * 4); ctx.lineTo(d, 100 + fx + st.talk * 4); ctx.closePath(); ctx.fill(); ctx.stroke(); }); ctx.restore(); }
  if (c.glasses) glasses(ctx, fx);
  if (c.hat) c.hat(ctx, st);
  ctx.restore();
  ctx.restore();
}
function handAt(ctx, [hx, hy], skin, open = 0) {
  cel(ctx, ell(hx, hy, 30, 30), skin, darken(skin, .15), { dx: 5, dy: 4, lw: 6 });
}
function glasses(ctx, fx) { ctx.save(); ctx.strokeStyle = '#2D2A3A'; ctx.lineWidth = 8; [-56, 56].forEach(gx => { ctx.beginPath(); ctx.arc(gx, 8 + fx, 48, 0, 7); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill(); }); ctx.beginPath(); ctx.moveTo(-10, 0 + fx); ctx.quadraticCurveTo(0, -8 + fx, 10, 0 + fx); ctx.stroke(); ctx.restore(); }
function hoodie(color) {
  return (ctx) => {
    cel(ctx, rrect(-70, -265, 140, 62, 22), darken(color, .08), darken(color, .25), { dx: 4, dy: 4, lw: 6 });
    ctx.save(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 6; ctx.lineCap = 'round'; [-24, 24].forEach(d => { ctx.beginPath(); ctx.moveTo(d, -395); ctx.lineTo(d + (d > 0 ? 4 : -4), -335); ctx.stroke(); }); ctx.restore();
    ctx.save(); ctx.fillStyle = darken(color, .15); ctx.strokeStyle = OL; ctx.lineWidth = 6; const hd = P(); hd.moveTo(-80, -408); hd.quadraticCurveTo(0, -370, 80, -408); hd.quadraticCurveTo(0, -385, -80, -408); ctx.fill(hd); ctx.stroke(hd); ctx.restore();
  };
}

const omar = {
  skin: '#E8B48A', eyes: '#5B3A1E', top: '#FFB627', pants: '#3D5A99', shoes: '#F25F5C', torso: hoodie('#FFB627'), glasses: false,
  hair: (ctx) => {
    const hp = P(); const pts = [[-146, -30, 30], [-136, -72, 38], [-104, -112, 42], [-55, -136, 44], [0, -146, 46], [55, -136, 44], [104, -112, 42], [136, -72, 38], [146, -30, 30], [-70, -92, 34], [-20, -98, 34], [30, -96, 34], [78, -88, 32]];
    pts.forEach(([x, y, r]) => { hp.moveTo(x + r, y); hp.arc(x, y, r, 0, Math.PI * 2); });
    hp.moveTo(140, -95); hp.ellipse(0, -95, 140, 50, 0, 0, Math.PI * 2);
    cel(ctx, hp, '#5A3A28', '#3A2418', { dx: 8, dy: 6, hl: [-40, -125, 100], lw: 0 });
    ctx.save(); ctx.lineWidth = LW; ctx.strokeStyle = OL; pts.forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); }); ctx.restore();
  },
};
const layla = {
  skin: '#F2C7A5', eyes: '#3E7C59', top: '#7C5CD6', pants: '#2F3B66', shoes: '#FFFFFF', lash: true, ears: false, faceDY: 6,
  face: () => ell(0, 12, 122, 126),
  hairBack: (ctx) => {
    // hijab: a soft dome around the face that drapes over the shoulders
    const h = P(); h.moveTo(-165, 20); h.bezierCurveTo(-185, -175, 185, -175, 165, 20); h.bezierCurveTo(175, 90, 150, 140, 120, 160); h.quadraticCurveTo(0, 200, -120, 160); h.bezierCurveTo(-150, 140, -175, 90, -165, 20); h.closePath();
    cel(ctx, h, '#FF8FB1', '#E0638E', { dx: 18, dy: 10, hl: [-70, -90, 150] });
  },
  hair: (ctx) => {
    ctx.save(); ctx.lineWidth = 16; ctx.strokeStyle = '#F06F9B'; ctx.beginPath(); ctx.ellipse(0, 12, 130, 134, 0, Math.PI * 1.04, Math.PI * 1.96); ctx.stroke();
    ctx.lineWidth = 5; ctx.strokeStyle = OL; ctx.beginPath(); ctx.ellipse(0, 12, 139, 143, 0, Math.PI * 1.02, Math.PI * 1.98); ctx.stroke();
    // a small brooch
    ctx.fillStyle = '#FFE066'; ctx.beginPath(); ctx.arc(118, 120, 13, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
  },
  torso: (ctx) => { ctx.save(); ctx.fillStyle = 'rgba(255,255,255,.85)'; [[-40, -330], [30, -290], [-20, -240], [50, -220]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill(); }); ctx.restore(); },
};
const jiddo = {
  skin: '#D9A27A', eyes: '#4A3424', top: '#5E8C6A', pants: '#6B5B4B', shoes: '#4A3428', glasses: true, browC: '#E8E8E8',
  torso: (ctx) => { ctx.save(); const v = P(); v.moveTo(-60, -405); v.lineTo(0, -300); v.lineTo(60, -405); v.closePath(); ctx.fillStyle = '#F4EFE6'; ctx.fill(v); ctx.strokeStyle = OL; ctx.lineWidth = 5; ctx.stroke(v); ctx.fillStyle = '#C9A227'; [-330, -280, -230].forEach(y => { ctx.beginPath(); ctx.arc(0, y + 30, 8, 0, 7); ctx.fill(); ctx.stroke(); }); ctx.restore(); },
  hair: (ctx) => {
    [-1, 1].forEach(k => { const h = P(); h.ellipse(k * 128, -40, 34, 52, k * .3, 0, Math.PI * 2); cel(ctx, h, '#EDEDED', '#C9C9C9', { dx: 4, dy: 4, lw: 6 }); });
    // red-and-white shemagh cap folded on top
    const cap = P(); cap.moveTo(-150, -40); cap.bezierCurveTo(-150, -175, 150, -175, 150, -40); cap.quadraticCurveTo(0, -70, -150, -40); cap.closePath();
    cel(ctx, cap, '#FFFFFF', '#DCDCDC', { dx: 8, dy: 6 });
    ctx.save(); ctx.clip(cap); ctx.strokeStyle = '#D64545'; ctx.lineWidth = 7; for (let i = -200; i < 200; i += 34) { ctx.beginPath(); ctx.moveTo(i, -170); ctx.lineTo(i + 120, -30); ctx.stroke(); ctx.beginPath(); ctx.moveTo(i + 120, -170); ctx.lineTo(i, -30); ctx.stroke(); } ctx.restore();
    ctx.save(); ctx.lineWidth = 16; ctx.strokeStyle = '#1F1F1F'; ctx.beginPath(); ctx.ellipse(0, -58, 152, 22, 0, Math.PI * .95, Math.PI * 2.05); ctx.stroke(); ctx.restore();
  },
  beard: (ctx, st) => {
    const b = P(); b.moveTo(-120, 40); b.bezierCurveTo(-130, 150, -60, 215, 0, 215); b.bezierCurveTo(60, 215, 130, 150, 120, 40); b.quadraticCurveTo(60, 100, 0, 100); b.quadraticCurveTo(-60, 100, -120, 40); b.closePath();
    cel(ctx, b, '#F4F4F4', '#D2D2D2', { dx: 8, dy: 6 });
    const m = P(); m.moveTo(-70, 78); m.quadraticCurveTo(-30, 48, 0, 66); m.quadraticCurveTo(30, 48, 70, 78); m.quadraticCurveTo(30, 82, 0, 76); m.quadraticCurveTo(-30, 82, -70, 78); m.closePath();
    cel(ctx, m, '#FFFFFF', '#D8D8D8', { dx: 3, dy: 3, lw: 5 });
  },
};

// ---------- animals & robot ----------
function cat(ctx, x, y, s, st) {
  const { sy, bob, tilt } = pose(st), O = '#FF9F43', D = '#E07B1F', Wt = '#FFF6EA';
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); shadow(ctx, 160); ctx.translate(0, bob); ctx.scale(1, sy);
  // tail
  const sw = Math.sin(st.t * 2.1) * 30, tp = P(); tp.moveTo(-st.side * 80, -120); tp.bezierCurveTo(-st.side * 230, -120, -st.side * (220 + sw), -330, -st.side * (150 + sw), -400);
  ctx.lineCap = 'round'; ctx.lineWidth = 50 + LW * 2; ctx.strokeStyle = OL; ctx.stroke(tp); ctx.lineWidth = 50; ctx.strokeStyle = O; ctx.stroke(tp);
  // legs
  [-1, 1].forEach(k => cel(ctx, ell(k * 62, -34, 62, 40), O, D, { dx: 6, dy: 5 }));
  // body
  const b = P(); b.moveTo(-100, -360); b.bezierCurveTo(-170, -250, -150, -60, -90, -40); b.lineTo(90, -40); b.bezierCurveTo(150, -60, 170, -250, 100, -360); b.quadraticCurveTo(0, -390, -100, -360); b.closePath();
  cel(ctx, b, O, D, { hl: [-50, -280, 120] });
  ctx.save(); ctx.clip(b); cel(ctx, ell(0, -170, 78, 120), Wt, '#F0DCC4', { dx: 6, dy: 4, lw: 0 }); ctx.restore();
  // arms
  [-1, 1].forEach(k => { const l = k === st.side ? st.gest : 0, wv = Math.sin(st.t * 7) * 10 * l;
    const a = [[k * 88, -318], [k * (100 + 40 * l), -262 - 60 * l], [k * (62 + 90 * l) + wv, -222 - 170 * l]];
    limb(ctx, a, 42, O, D); cel(ctx, ell(a[2][0], a[2][1], 27, 25), Wt, '#E8D3BB', { dx: 4, dy: 3, lw: 6 }); });
  // head
  ctx.save(); ctx.translate(0, -510); ctx.rotate(tilt);
  [-1, 1].forEach(k => { const e = P(); e.moveTo(k * 70, -100); e.quadraticCurveTo(k * 150, -230, k * 168, -215); e.quadraticCurveTo(k * 190, -120, k * 150, -60); e.closePath(); cel(ctx, e, O, D, { dx: 6, dy: 4 });
    const ei = P(); ei.moveTo(k * 95, -105); ei.quadraticCurveTo(k * 148, -190, k * 160, -180); ei.quadraticCurveTo(k * 170, -120, k * 145, -85); ei.closePath(); ctx.fillStyle = '#FFB3C1'; ctx.fill(ei); });
  const hd = P(); hd.ellipse(0, 0, 175, 140, 0, 0, Math.PI * 2);
  cel(ctx, hd, O, D, { dx: 16, dy: 10, hl: [-70, -60, 120] });
  ctx.save(); ctx.clip(hd); ctx.fillStyle = D; [-30, 0, 30].forEach(d => { ctx.beginPath(); ctx.moveTo(d - 10, -140); ctx.quadraticCurveTo(d, -95, d + 10, -140); ctx.fill(); }); [-1, 1].forEach(k => [-20, 15].forEach(d => { ctx.beginPath(); ctx.moveTo(k * 175, d - 10); ctx.quadraticCurveTo(k * 135, d, k * 175, d + 10); ctx.fill(); })); ctx.restore();
  cel(ctx, ell(0, 62, 88, 58), Wt, '#EEDBC6', { dx: 4, dy: 4, lw: 5 });
  cheeks(ctx, 118, 50, 24);
  eye(ctx, -62, -8, 40, 46, '#3CB371', st.look, st.blink, O, { lash: true, side: -1 });
  eye(ctx, 62, -8, 40, 46, '#3CB371', st.look, st.blink, O, { lash: true, side: 1 });
  brows(ctx, 62, -72, 46, st.gest * .9 + st.think * .5, D, 7);
  const n = P(); n.moveTo(-16, 30); n.lineTo(16, 30); n.lineTo(0, 46); n.closePath(); ctx.fillStyle = '#FF7A93'; ctx.fill(n); ctx.lineWidth = 5; ctx.strokeStyle = OL; ctx.stroke(n);
  ctx.save(); ctx.strokeStyle = 'rgba(42,34,51,.75)'; ctx.lineWidth = 4; [-1, 1].forEach(k => [-8, 12].forEach(d => { ctx.beginPath(); ctx.moveTo(k * 70, 55 + d * .4); ctx.lineTo(k * 175, 40 + d * 1.6); ctx.stroke(); })); ctx.restore();
  mouth(ctx, 0, 70, 50, st.talk, { teeth: false });
  ctx.restore();
  ctx.restore();
}
function parrot(ctx, x, y, s, st) {
  const { sy, bob, tilt } = pose(st), G = '#2ECC71', GD = '#1E9E55', Y = '#FFD93B';
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); shadow(ctx, 150); ctx.translate(0, bob); ctx.scale(1, sy);
  // tail feathers
  [['#E74C3C', -32], ['#3498DB', 0], ['#F1C40F', 32]].forEach(([c, a], i) => { ctx.save(); ctx.translate(0, -120); ctx.rotate(a * Math.PI / 180 + Math.sin(st.t * 1.7) * .03); const f = P(); f.moveTo(-28, 0); f.quadraticCurveTo(-38, 110, 0, 165); f.quadraticCurveTo(38, 110, 28, 0); f.closePath(); cel(ctx, f, c, darken(c, .25), { dx: 4, dy: 4, lw: 6 }); ctx.restore(); });
  // feet
  [-1, 1].forEach(k => { ctx.save(); ctx.strokeStyle = OL; ctx.lineWidth = 18; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(k * 45, -80); ctx.lineTo(k * 45, -18); ctx.stroke(); ctx.strokeStyle = '#9AA0A6'; ctx.lineWidth = 10; ctx.stroke(); [-24, 0, 24].forEach(d => { ctx.strokeStyle = OL; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(k * 40, -18); ctx.lineTo(k * 40 + d, -2); ctx.stroke(); ctx.strokeStyle = '#9AA0A6'; ctx.lineWidth = 8; ctx.stroke(); }); ctx.restore(); });
  // body
  const b = P(); b.ellipse(0, -250, 140, 200, 0, 0, Math.PI * 2);
  cel(ctx, b, G, GD, { hl: [-50, -330, 130] });
  ctx.save(); ctx.clip(b); cel(ctx, ell(10, -170, 90, 130), Y, '#F0B90B', { dx: 6, dy: 4, lw: 0 }); ctx.restore();
  // wings (flap while talking / asking)
  [-1, 1].forEach(k => {
    const fl = (k === st.side ? st.gest * .9 : 0) + st.talk * .25 * Math.sin(st.t * 18);
    ctx.save(); ctx.translate(k * 100, -385); ctx.rotate(-k * fl * .5);
    const w = P(); w.moveTo(k * -10, 0); w.bezierCurveTo(k * 60, -10, k * 75, 120, k * 50, 220); w.quadraticCurveTo(k * 35, 270, k * 5, 285); w.bezierCurveTo(k * -5, 200, k * -40, 90, k * -10, 0); w.closePath();
    cel(ctx, w, '#27AE60', '#1B8447', { dx: 5, dy: 5 });
    ctx.save(); ctx.clip(w); ctx.fillStyle = '#2E86DE'; ctx.fillRect(-120, 190, 240, 120); ctx.fillStyle = '#E74C3C'; ctx.fillRect(-120, 245, 240, 60); ctx.strokeStyle = 'rgba(0,60,30,.35)'; ctx.lineWidth = 4; [70, 120, 170].forEach(yy => { ctx.beginPath(); ctx.moveTo(k * -30, yy); ctx.quadraticCurveTo(k * 20, yy + 20, k * 70, yy - 10); ctx.stroke(); }); ctx.restore(); ctx.lineWidth = LW; ctx.strokeStyle = OL; ctx.stroke(w);
    ctx.restore();
  });
  // head
  ctx.save(); ctx.translate(0, -505); ctx.rotate(tilt);
  [-.5, 0, .5].forEach((a, i) => { ctx.save(); ctx.rotate(a + Math.sin(st.t * 3 + i) * .04); const c = P(); c.moveTo(-30, -105); c.bezierCurveTo(-40, -190, 0, -235, 26, -245); c.bezierCurveTo(10, -200, 30, -150, 28, -105); c.closePath(); cel(ctx, c, ['#E74C3C', '#FF7F50', '#F1C40F'][i], '#C0392B', { dx: 3, dy: 3, lw: 6 }); ctx.restore(); });
  const hd = ell(0, 0, 135, 125);
  cel(ctx, hd, G, GD, { dx: 14, dy: 10, hl: [-50, -55, 100] });
  [-1, 1].forEach(k => { ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.ellipse(k * 58, -12, 54, 58, 0, 0, 7); ctx.fill(); });
  cheeks(ctx, 95, 40, 20);
  eye(ctx, -58, -12, 36, 42, '#2C3E50', st.look, st.blink, '#FFFFFF', { side: -1 });
  eye(ctx, 58, -12, 36, 42, '#2C3E50', st.look, st.blink, '#FFFFFF', { side: 1 });
  brows(ctx, 58, -72, 44, st.gest * .9 + st.think * .5, GD, 7);
  // beak: the lower jaw opens with the voice
  const open = st.talk * 34;
  const lo = P(); lo.moveTo(-34, 42); lo.quadraticCurveTo(0, 86 + open, 34, 42); lo.closePath(); cel(ctx, lo, '#F39C12', '#C47A08', { dx: 3, dy: 3, lw: 6 });
  if (open > 3) { ctx.fillStyle = '#7A1E2E'; ctx.beginPath(); ctx.ellipse(0, 48, 26, Math.min(open * .5, 18), 0, 0, 7); ctx.fill(); }
  const up = P(); up.moveTo(-42, 30); up.bezierCurveTo(-40, -15, 40, -15, 42, 30); up.bezierCurveTo(36, 62, 10, 78, 0, 92 - open * .2); up.bezierCurveTo(-10, 78, -36, 62, -42, 30); up.closePath();
  cel(ctx, up, '#FFB627', '#E08E0B', { dx: 6, dy: 4, hl: [-14, 8, 30] });
  ctx.restore();
  ctx.restore();
}
function robot(ctx, x, y, s, st) {
  const { sy, bob, tilt } = pose(st), Wt = '#F4F7FB', Sh = '#C9D3E0', Tl = '#22C3C3';
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); shadow(ctx, 150); ctx.translate(0, bob); ctx.scale(1, sy);
  [-1, 1].forEach(k => { limb(ctx, [[k * 42, -190], [k * 44, -50]], 40, '#9AA5B5', '#7D889A'); cel(ctx, rrect(k * 46 - 50, -60, 100, 54, 24), Tl, '#169C9C', { dx: 6, dy: 5 }); });
  [-1, 1].forEach(k => { const lift = k === st.side ? st.gest : 0; const a = armPts(k * 112, -360, k, lift, st.t, 120); limb(ctx, a, 34, '#9AA5B5', '#7D889A'); cel(ctx, ell(a[2][0], a[2][1], 30, 28), Tl, '#169C9C', { dx: 4, dy: 3, lw: 6 }); });
  const bd = rrect(-120, -400, 240, 230, 70); cel(ctx, bd, Wt, Sh, { hl: [-50, -360, 120] });
  const ring = .5 + .5 * Math.sin(st.t * 4); ctx.save(); ctx.shadowColor = Tl; ctx.shadowBlur = 20 + 20 * ring; ctx.fillStyle = Tl; ctx.beginPath(); ctx.arc(0, -290, 34, 0, 7); ctx.fill(); ctx.restore();
  ctx.lineWidth = 6; ctx.strokeStyle = OL; ctx.beginPath(); ctx.arc(0, -290, 34, 0, 7); ctx.stroke(); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(-10, -300, 9, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(0, -560); ctx.rotate(tilt);
  // antenna
  ctx.strokeStyle = OL; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(0, -150); ctx.lineTo(0, -215); ctx.stroke();
  ctx.save(); ctx.shadowColor = '#FF5E7E'; ctx.shadowBlur = 10 + 25 * (.5 + .5 * Math.sin(st.t * 5)); ctx.fillStyle = '#FF5E7E'; ctx.beginPath(); ctx.arc(0, -225, 22, 0, 7); ctx.fill(); ctx.restore(); ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, -225, 22, 0, 7); ctx.stroke();
  [-1, 1].forEach(k => cel(ctx, ell(k * 172, 0, 26, 52), Tl, '#169C9C', { dx: 4, dy: 4, lw: 6 }));
  const hd = rrect(-170, -150, 340, 290, 90); cel(ctx, hd, Wt, Sh, { dx: 16, dy: 12, hl: [-70, -90, 130] });
  const sc = rrect(-130, -100, 260, 190, 60); ctx.fillStyle = '#16213E'; ctx.fill(sc); ctx.lineWidth = 6; ctx.strokeStyle = OL; ctx.stroke(sc);
  ctx.save(); ctx.clip(sc);
  const ex = st.look * 14, bl = 1 - st.blink * .9;
  ctx.shadowColor = '#5CF2FF'; ctx.shadowBlur = 24; ctx.fillStyle = '#5CF2FF';
  [-1, 1].forEach(k => { ctx.beginPath(); ctx.roundRect(k * 55 - 24 + ex, -40 - 30 * bl + (st.gest * -6), 48, 60 * bl + 2, 22); ctx.fill(); });
  if (st.talk > .05) { for (let i = -3; i <= 3; i++) { const h = 8 + st.talk * 46 * (.5 + .5 * Math.abs(Math.sin(st.t * 23 + i * 1.7))); ctx.fillRect(i * 16 - 5, 48 - h / 2, 10, h); } }
  else { ctx.lineWidth = 9; ctx.strokeStyle = '#5CF2FF'; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, 26, 34, .25 * Math.PI, .75 * Math.PI); ctx.stroke(); }
  ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,120,170,.35)'; [-1, 1].forEach(k => { ctx.beginPath(); ctx.ellipse(k * 98, 40, 20, 12, 0, 0, 7); ctx.fill(); });
  ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.beginPath(); ctx.ellipse(-60, -70, 70, 26, -.3, 0, 7); ctx.fill();
  ctx.restore();
  ctx.restore();
  ctx.restore();
}

// ---------- world-famous classic characters (public-domain stories & history), drawn in our own style ----------
function pattern(ctx, path, color, step, lw = 4, cross = true) {
  ctx.save(); ctx.clip(path); ctx.strokeStyle = color; ctx.lineWidth = lw;
  for (let i = -900; i < 900; i += step) { ctx.beginPath(); ctx.moveTo(i, -900); ctx.lineTo(i, 300); ctx.stroke(); if (cross) { ctx.beginPath(); ctx.moveTo(-900, i - 600); ctx.lineTo(900, i - 600); ctx.stroke(); } }
  ctx.restore();
}
function stars(ctx, path, n, seed, color = '#FFE066') {
  ctx.save(); ctx.clip(path); ctx.fillStyle = color;
  for (let i = 0; i < n; i++) { const r = Math.sin(i * 91.7 + seed) * 43758.5; const x = (r - Math.floor(r)) * 400 - 200, r2 = Math.sin(i * 47.3 + seed * 3) * 23421.6, y = -(r2 - Math.floor(r2)) * 500; star(ctx, x, y, 12 + (i % 3) * 5); }
  ctx.restore();
}
function star(ctx, x, y, r) { ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * .45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
function shortHair(color, dark, { top = -146, side = 130 } = {}) {
  return (ctx) => {
    const h = P(); h.moveTo(-side - 16, 10); h.bezierCurveTo(-side - 30, top - 40, side + 30, top - 40, side + 16, 10); h.quadraticCurveTo(side - 6, -60, 70, -88); h.quadraticCurveTo(0, -70, -70, -88); h.quadraticCurveTo(-side + 6, -60, -side - 16, 10); h.closePath();
    cel(ctx, h, color, dark, { dx: 8, dy: 6, hl: [-40, -120, 90] });
  };
}
function mustache(color, dark, w = 70) {
  return (ctx) => { const m = P(); m.moveTo(-w, 82); m.quadraticCurveTo(-w * .45, 44, 0, 64); m.quadraticCurveTo(w * .45, 44, w, 82); m.quadraticCurveTo(w * .4, 78, 0, 74); m.quadraticCurveTo(-w * .4, 78, -w, 82); m.closePath(); cel(ctx, m, color, dark, { dx: 3, dy: 3, lw: 5 }); };
}
function longBeard(color, dark, len = 215) {
  return (ctx) => {
    const b = P(); b.moveTo(-122, 40); b.bezierCurveTo(-135, 150, -70, len, 0, len + 30); b.bezierCurveTo(70, len, 135, 150, 122, 40); b.quadraticCurveTo(60, 100, 0, 100); b.quadraticCurveTo(-60, 100, -122, 40); b.closePath();
    cel(ctx, b, color, dark, { dx: 8, dy: 6 });
    mustache('#FFFFFF', '#D8D8D8')(ctx);
  };
}
function collarV(color) { return (ctx) => { ctx.save(); const v = P(); v.moveTo(-55, -405); v.lineTo(0, -320); v.lineTo(55, -405); v.closePath(); ctx.fillStyle = color; ctx.fill(v); ctx.strokeStyle = OL; ctx.lineWidth = 5; ctx.stroke(v); ctx.restore(); }; }
function skirt(color, dark, flare = 60) { return (ctx) => { const s = P(); s.moveTo(-118, -200); s.lineTo(118, -200); s.lineTo(118 + flare, -110); s.quadraticCurveTo(0, -90, -118 - flare, -110); s.closePath(); cel(ctx, s, color, dark, { dx: 6, dy: 5 }); }; }
function both(...fs) { return (ctx, st) => fs.forEach(f => f && f(ctx, st)); }

const sherlock = {
  skin: '#F0C8A0', eyes: '#3E5A6B', top: '#8A6A48', pants: '#3E3329', shoes: '#2B2018',
  hair: shortHair('#3A2A20', '#24180F'),
  torso: both((ctx) => {
    // the short cape over the shoulders, with a check pattern
    const c = P(); c.moveTo(-150, -300); c.quadraticCurveTo(-140, -410, 0, -418); c.quadraticCurveTo(140, -410, 150, -300); c.quadraticCurveTo(0, -270, -150, -300); c.closePath();
    cel(ctx, c, '#9C7B55', '#7A5C3E', { dx: 8, dy: 6 }); pattern(ctx, c, 'rgba(60,40,25,.35)', 34, 4);
  }, collarV('#F4EFE6')),
  hat: (ctx) => {
    // deerstalker: round cap, a brim at the front and back, ear flaps tied on top
    const cap = P(); cap.moveTo(-150, -50); cap.bezierCurveTo(-150, -200, 150, -200, 150, -50); cap.quadraticCurveTo(0, -80, -150, -50); cap.closePath();
    cel(ctx, cap, '#A8865E', '#86663F', { dx: 8, dy: 6, hl: [-40, -140, 90] }); pattern(ctx, cap, 'rgba(70,45,25,.35)', 30, 4);
    const br = P(); br.moveTo(-60, -55); br.quadraticCurveTo(0, -78, 60, -55); br.quadraticCurveTo(10, -10, -60, -55); br.closePath();
    cel(ctx, br, '#A8865E', '#86663F', { dx: 3, dy: 3, lw: 6 });
    [-1, 1].forEach(k => { const f = P(); f.ellipse(k * 138, -40, 30, 48, k * .25, 0, 7); cel(ctx, f, '#A8865E', '#86663F', { dx: 3, dy: 3, lw: 6 }); });
    ctx.save(); ctx.fillStyle = '#6B4E30'; ctx.strokeStyle = OL; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(0, -172, 26, 12, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
  },
  prop: (ctx, [hx, hy], st) => {
    // a magnifying glass
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(-.5);
    ctx.lineCap = 'round'; ctx.strokeStyle = OL; ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -90); ctx.stroke(); ctx.strokeStyle = '#6B3F1F'; ctx.lineWidth = 14; ctx.stroke();
    ctx.fillStyle = 'rgba(190,230,255,.55)'; ctx.beginPath(); ctx.arc(0, -150, 58, 0, 7); ctx.fill(); ctx.lineWidth = 16; ctx.strokeStyle = '#C9A227'; ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = OL; ctx.beginPath(); ctx.arc(0, -150, 66, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, -150, 38, Math.PI * 1.1, Math.PI * 1.45); ctx.stroke(); ctx.restore();
  },
};
const watson = {
  skin: '#EBC29C', eyes: '#4A3424', top: '#5B4636', pants: '#3A2E25', shoes: '#1E1A16',
  hair: shortHair('#8A6A44', '#6A4E30'),
  beard: mustache('#8A6A44', '#6A4E30', 74),
  torso: (ctx) => { collarV('#F4EFE6')(ctx); ctx.save(); ctx.fillStyle = '#8E2B2B'; ctx.strokeStyle = OL; ctx.lineWidth = 5; const t = P(); t.moveTo(-14, -392); t.lineTo(14, -392); t.lineTo(20, -330); t.lineTo(0, -310); t.lineTo(-20, -330); t.closePath(); ctx.fill(t); ctx.stroke(t); ctx.fillStyle = '#C9A227'; [-280, -240].forEach(y => { ctx.beginPath(); ctx.arc(0, y, 8, 0, 7); ctx.fill(); ctx.stroke(); }); ctx.restore(); },
  hat: (ctx) => {
    // bowler hat
    const b = P(); b.ellipse(0, -92, 175, 30, 0, 0, 7); cel(ctx, b, '#2A2A30', '#18181C', { dx: 4, dy: 4, lw: 6 });
    const d = P(); d.moveTo(-118, -95); d.bezierCurveTo(-120, -245, 120, -245, 118, -95); d.closePath(); cel(ctx, d, '#2A2A30', '#18181C', { dx: 10, dy: 8, hl: [-40, -190, 70] });
    ctx.save(); ctx.fillStyle = '#5A3A2A'; ctx.fillRect(-118, -122, 236, 22); ctx.restore();
  },
};
const shakespeare = {
  skin: '#EFC9A4', eyes: '#5B3A1E', top: '#2D2A3A', pants: '#2D2A3A', shoes: '#1E1A16',
  torso: (ctx) => {
    ctx.save(); ctx.fillStyle = '#C9A227'; ctx.strokeStyle = OL; ctx.lineWidth = 4; [-350, -300, -250, -205].forEach(y => { ctx.beginPath(); ctx.arc(0, y, 9, 0, 7); ctx.fill(); ctx.stroke(); }); ctx.restore();
    // the white ruff around the neck
    const r = P(); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; r.moveTo(Math.cos(a) * 150 + 28, -405 + Math.sin(a) * 34); r.ellipse(Math.cos(a) * 150, -405 + Math.sin(a) * 34, 28, 20, 0, 0, 7); }
    r.ellipse(0, -405, 150, 34, 0, 0, 7); cel(ctx, r, '#FFFFFF', '#DADCE3', { dx: 3, dy: 3, lw: 5 });
  },
  hairBack: (ctx) => { [-1, 1].forEach(k => { const h = P(); h.moveTo(k * 100, -60); h.bezierCurveTo(k * 190, -40, k * 190, 110, k * 150, 140); h.quadraticCurveTo(k * 120, 90, k * 110, 30); h.closePath(); cel(ctx, h, '#6B4A2E', '#4E341F', { dx: 6, dy: 4 }); }); },
  hair: (ctx) => { [-1, 1].forEach(k => { const h = P(); h.moveTo(k * 145, 40); h.bezierCurveTo(k * 165, -40, k * 135, -95, k * 95, -110); h.quadraticCurveTo(k * 120, -40, k * 120, 40); h.closePath(); cel(ctx, h, '#6B4A2E', '#4E341F', { dx: 4, dy: 3, lw: 5 }); });
    ctx.save(); ctx.fillStyle = '#C9A227'; ctx.strokeStyle = OL; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(-146, 60, 9, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); },
  beard: (ctx) => { mustache('#6B4A2E', '#4E341F', 62)(ctx); const g = P(); g.moveTo(-28, 112); g.quadraticCurveTo(0, 175, 28, 112); g.quadraticCurveTo(0, 124, -28, 112); g.closePath(); cel(ctx, g, '#6B4A2E', '#4E341F', { dx: 3, dy: 3, lw: 5 }); },
  prop: (ctx, [hx, hy]) => { ctx.save(); ctx.translate(hx, hy); ctx.rotate(-.35); const q = P(); q.moveTo(0, 10); q.bezierCurveTo(-36, -60, -14, -150, 26, -190); q.bezierCurveTo(16, -120, 30, -50, 0, 10); q.closePath(); cel(ctx, q, '#FFFFFF', '#D8DCE6', { dx: 4, dy: 3, lw: 5 }); ctx.restore(); },
};
const newton = {
  skin: '#F1CBA8', eyes: '#3E5A6B', top: '#5A2E2E', pants: '#3A2424', shoes: '#1E1A16',
  hairBack: (ctx) => { const h = P(); [[-150, 20], [-160, 90], [-140, 150], [150, 20], [160, 90], [140, 150], [-120, -90], [120, -90], [0, -130], [-70, -125], [70, -125]].forEach(([x, y]) => { h.moveTo(x + 50, y); h.arc(x, y, 50, 0, 7); }); cel(ctx, h, '#EDEDF2', '#C6C6D0', { dx: 6, dy: 5 }); },
  hair: (ctx) => { const h = P(); [[-95, -108], [-35, -126], [35, -126], [95, -108]].forEach(([x, y]) => { h.moveTo(x + 44, y); h.arc(x, y, 44, 0, 7); }); cel(ctx, h, '#F2F2F6', '#CFCFD8', { dx: 5, dy: 4, lw: 6 }); },
  torso: (ctx) => { const c = P(); c.moveTo(-30, -405); c.quadraticCurveTo(0, -330, 30, -405); c.quadraticCurveTo(40, -330, 0, -300); c.quadraticCurveTo(-40, -330, -30, -405); c.closePath(); cel(ctx, c, '#FFFFFF', '#DADCE3', { dx: 3, dy: 3, lw: 5 }); },
  prop: (ctx, [hx, hy]) => { const a = ell(hx, hy - 48, 40, 37); cel(ctx, a, '#E53935', '#B71C1C', { dx: 6, dy: 5, hl: [hx - 14, hy - 62, 22] }); ctx.save(); ctx.strokeStyle = OL; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(hx, hy - 82); ctx.lineTo(hx + 6, hy - 102); ctx.stroke(); const l = ell(hx + 22, hy - 98, 16, 8, -.5); ctx.fillStyle = '#43A047'; ctx.fill(l); ctx.lineWidth = 4; ctx.stroke(l); ctx.restore(); },
};
const alice = {
  skin: '#F6D3B8', eyes: '#3A78C2', top: '#6FA8DC', pants: '#F4F4F4', shoes: '#1E1E1E', lash: true,
  hairBack: (ctx) => { const h = P(); h.moveTo(-150, -20); h.bezierCurveTo(-150, -190, 150, -190, 150, -20); h.closePath(); [-1, 1].forEach(k => { h.moveTo(k * 150, -40); h.bezierCurveTo(k * 205, 60, k * 200, 170, k * 160, 215); h.quadraticCurveTo(k * 125, 160, k * 105, 60); h.closePath(); }); cel(ctx, h, '#F7D46A', '#D9AE3A', { dx: 10, dy: 6, hl: [-60, -100, 120] }); },
  hair: (ctx) => {
    const b = P(); b.moveTo(-150, 0); b.bezierCurveTo(-160, -170, 160, -170, 150, 0); b.quadraticCurveTo(100, -70, 40, -60); b.quadraticCurveTo(0, -40, -40, -62); b.quadraticCurveTo(-100, -70, -150, 0); b.closePath();
    cel(ctx, b, '#F7D46A', '#D9AE3A', { dx: 6, dy: 5, hl: [-40, -110, 80] });
    ctx.save(); ctx.lineWidth = 18; ctx.strokeStyle = '#1E1E1E'; ctx.beginPath(); ctx.ellipse(0, -30, 152, 120, 0, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.fillStyle = '#1E1E1E'; [-1, 1].forEach(k => { ctx.beginPath(); ctx.ellipse(110 + k * 26, -128, 26, 15, k * .5, 0, 7); ctx.fill(); }); ctx.restore();
  },
  torso: both(skirt('#6FA8DC', '#4F86BC'), (ctx) => { const a = P(); a.moveTo(-70, -380); a.lineTo(70, -380); a.lineTo(95, -120); a.quadraticCurveTo(0, -105, -95, -120); a.closePath(); cel(ctx, a, '#FFFFFF', '#E1E4EC', { dx: 4, dy: 3, lw: 5 }); }),
};
const hatter = {
  skin: '#F2D5C0', eyes: '#3E7C59', top: '#3F7D5C', pants: '#6B4E8E', shoes: '#4A3428',
  hairBack: (ctx) => { const h = P(); [[-150, 30], [-170, 90], [150, 30], [170, 90], [-140, -30], [140, -30]].forEach(([x, y]) => { h.moveTo(x + 42, y); h.arc(x, y, 42, 0, 7); }); cel(ctx, h, '#E8743B', '#C2531E', { dx: 5, dy: 4 }); },
  torso: (ctx) => { collarV('#F6F0E1')(ctx); const b = P(); b.moveTo(0, -385); b.lineTo(-70, -415); b.lineTo(-70, -355); b.closePath(); b.moveTo(0, -385); b.lineTo(70, -415); b.lineTo(70, -355); b.closePath(); cel(ctx, b, '#F2C94C', '#D4A72C', { dx: 3, dy: 3, lw: 5 }); ctx.save(); ctx.fillStyle = '#E53935'; [[-45, -395], [-40, -372], [45, -395], [40, -372]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); }); ctx.restore(); cel(ctx, ell(0, -385, 16, 14), '#F2C94C', '#D4A72C', { dx: 2, dy: 2, lw: 5 }); },
  hat: (ctx) => {
    ctx.save(); ctx.rotate(.08);
    const br = P(); br.ellipse(0, -100, 185, 34, 0, 0, 7); cel(ctx, br, '#2F6B4A', '#1F4D34', { dx: 4, dy: 4, lw: 6 });
    const tp = P(); tp.moveTo(-120, -110); tp.lineTo(-138, -360); tp.quadraticCurveTo(0, -385, 138, -360); tp.lineTo(120, -110); tp.quadraticCurveTo(0, -95, -120, -110); tp.closePath(); cel(ctx, tp, '#3F8A5E', '#2F6B4A', { dx: 12, dy: 8, hl: [-50, -300, 100] });
    const band = P(); band.moveTo(-124, -165); band.lineTo(124, -165); band.lineTo(122, -125); band.lineTo(-122, -125); band.closePath(); cel(ctx, band, '#8E3B8E', '#6E2A6E', { dx: 3, dy: 2, lw: 5 });
    const card = P(); card.roundRect(52, -235, 66, 86, 8); cel(ctx, card, '#FFFDF5', '#E8E2D0', { dx: 2, dy: 2, lw: 5 });
    ctx.fillStyle = '#1E1E1E'; ctx.font = '800 26px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('10/6', 85, -184); ctx.restore();
  },
};
const robin = {
  skin: '#D9A57B', eyes: '#4A3424', top: '#3E7B3A', pants: '#5B4A2E', shoes: '#4A3428',
  hair: shortHair('#6B4A2E', '#4E341F', { top: -140 }),
  beard: (ctx) => { const b = P(); b.moveTo(-110, 50); b.quadraticCurveTo(-100, 150, 0, 160); b.quadraticCurveTo(100, 150, 110, 50); b.quadraticCurveTo(60, 120, 0, 118); b.quadraticCurveTo(-60, 120, -110, 50); b.closePath(); cel(ctx, b, '#6B4A2E', '#4E341F', { dx: 4, dy: 3, lw: 5 }); mustache('#6B4A2E', '#4E341F', 58)(ctx); },
  back: (ctx) => { ctx.save(); ctx.rotate(.35); const q = P(); q.roundRect(40, -560, 70, 260, 18); cel(ctx, q, '#8B5A2B', '#6B421D', { dx: 4, dy: 4 }); ctx.strokeStyle = OL; ctx.lineWidth = 6; [55, 75, 95].forEach((x, i) => { ctx.beginPath(); ctx.moveTo(x, -560); ctx.lineTo(x, -610); ctx.stroke(); ctx.fillStyle = ['#E53935', '#FFFFFF', '#E53935'][i]; const f = P(); f.moveTo(x, -600); f.lineTo(x - 12, -640); f.lineTo(x + 12, -640); f.closePath(); ctx.fill(f); ctx.lineWidth = 4; ctx.stroke(f); ctx.lineWidth = 6; }); ctx.restore(); },
  torso: (ctx) => { ctx.save(); ctx.fillStyle = '#6B421D'; ctx.fillRect(-122, -230, 244, 26); ctx.strokeStyle = OL; ctx.lineWidth = 5; ctx.strokeRect(-122, -230, 244, 26); ctx.fillStyle = '#C9A227'; ctx.fillRect(-16, -234, 32, 34); ctx.strokeRect(-16, -234, 32, 34); ctx.restore(); const c = P(); c.moveTo(-60, -408); c.lineTo(0, -350); c.lineTo(60, -408); c.closePath(); cel(ctx, c, '#5B4A2E', '#43361F', { dx: 2, dy: 2, lw: 5 }); },
  hat: (ctx) => {
    const h = P(); h.moveTo(-165, -60); h.quadraticCurveTo(-120, -200, 40, -215); h.quadraticCurveTo(200, -190, 220, -120); h.quadraticCurveTo(120, -110, 165, -60); h.quadraticCurveTo(0, -95, -165, -60); h.closePath();
    cel(ctx, h, '#4C9A45', '#3A7A34', { dx: 8, dy: 6, hl: [-30, -160, 90] });
    ctx.save(); ctx.translate(-60, -150); ctx.rotate(-.9); const f = P(); f.moveTo(0, 0); f.bezierCurveTo(-30, -60, -10, -150, 20, -190); f.bezierCurveTo(30, -120, 30, -50, 0, 0); f.closePath(); cel(ctx, f, '#E53935', '#B71C1C', { dx: 3, dy: 3, lw: 5 }); ctx.restore();
  },
};
const redhood = {
  skin: '#F6D3B8', eyes: '#5B3A1E', top: '#F4EFE6', pants: '#3E3329', shoes: '#5A3A28', lash: true, ears: false, hand: '#F6D3B8',
  back: (ctx) => { const c = P(); c.moveTo(-150, -420); c.quadraticCurveTo(-230, -250, -190, -120); c.lineTo(190, -120); c.quadraticCurveTo(230, -250, 150, -420); c.closePath(); cel(ctx, c, '#D32F2F', '#A61F1F', { dx: 8, dy: 6 }); },
  hairBack: (ctx) => { const h = P(); h.moveTo(-170, 30); h.bezierCurveTo(-195, -205, 195, -205, 170, 30); h.bezierCurveTo(180, 110, 150, 160, 120, 175); h.quadraticCurveTo(0, 200, -120, 175); h.bezierCurveTo(-150, 160, -180, 110, -170, 30); h.closePath(); cel(ctx, h, '#E53935', '#B71C1C', { dx: 16, dy: 10, hl: [-70, -100, 150] }); },
  hair: (ctx) => { const b = P(); b.moveTo(-130, 10); b.bezierCurveTo(-140, -150, 140, -150, 130, 10); b.quadraticCurveTo(90, -60, 30, -58); b.quadraticCurveTo(0, -40, -30, -60); b.quadraticCurveTo(-90, -60, -130, 10); b.closePath(); cel(ctx, b, '#7A4A2A', '#5A341C', { dx: 5, dy: 4 }); ctx.save(); ctx.fillStyle = '#FFE066'; ctx.strokeStyle = OL; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-30, 160); ctx.quadraticCurveTo(0, 185, 30, 160); ctx.lineWidth = 8; ctx.strokeStyle = '#B71C1C'; ctx.stroke(); ctx.restore(); },
  torso: both(skirt('#3D5A99', '#2D467A'), (ctx) => { const v = P(); v.moveTo(-90, -330); v.lineTo(90, -330); v.lineTo(100, -200); v.lineTo(-100, -200); v.closePath(); cel(ctx, v, '#2E2A3A', '#1E1A28', { dx: 3, dy: 3, lw: 5 }); ctx.save(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 4; for (let y = -315; y < -210; y += 24) { ctx.beginPath(); ctx.moveTo(-14, y); ctx.lineTo(14, y + 12); ctx.moveTo(14, y); ctx.lineTo(-14, y + 12); ctx.stroke(); } ctx.restore(); }),
  prop: (ctx, [hx, hy]) => { const b = P(); b.moveTo(hx - 70, hy + 10); b.lineTo(hx + 70, hy + 10); b.lineTo(hx + 52, hy + 85); b.lineTo(hx - 52, hy + 85); b.closePath(); cel(ctx, b, '#C8935A', '#A06E3A', { dx: 4, dy: 3, lw: 6 }); pattern(ctx, b, 'rgba(90,55,25,.4)', 22, 4); ctx.save(); ctx.strokeStyle = OL; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(hx, hy + 10, 58, Math.PI, 0); ctx.stroke(); ctx.strokeStyle = '#C8935A'; ctx.lineWidth = 7; ctx.stroke(); ctx.fillStyle = '#F4EFE6'; ctx.fillRect(hx - 55, hy, 110, 14); ctx.restore(); },
};
const dracula = {
  skin: '#DCD6E8', eyes: '#8B1E2E', top: '#1C1C24', pants: '#1C1C24', shoes: '#0E0E12', fangs: true, browC: '#1C1C24',
  back: (ctx) => { const c = P(); c.moveTo(-160, -380); c.lineTo(-215, -700); c.quadraticCurveTo(-120, -600, -60, -420); c.lineTo(60, -420); c.quadraticCurveTo(120, -600, 215, -700); c.lineTo(160, -380); c.lineTo(190, -60); c.lineTo(-190, -60); c.closePath(); cel(ctx, c, '#B71C2C', '#8A1220', { dx: 8, dy: 6 }); },
  torso: (ctx) => { const v = P(); v.moveTo(-60, -410); v.lineTo(0, -300); v.lineTo(60, -410); v.closePath(); ctx.save(); ctx.fillStyle = '#FFFFFF'; ctx.fill(v); ctx.strokeStyle = OL; ctx.lineWidth = 5; ctx.stroke(v); ctx.fillStyle = '#C9A227'; ctx.beginPath(); ctx.arc(0, -330, 18, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#B71C2C'; ctx.beginPath(); ctx.arc(0, -330, 8, 0, 7); ctx.fill(); ctx.restore(); },
  hair: (ctx) => { const h = P(); h.moveTo(-150, 10); h.bezierCurveTo(-165, -175, 165, -175, 150, 10); h.quadraticCurveTo(140, -70, 60, -90); h.lineTo(0, -40); h.lineTo(-60, -90); h.quadraticCurveTo(-140, -70, -150, 10); h.closePath(); cel(ctx, h, '#24242E', '#121218', { dx: 6, dy: 5, hl: [-50, -120, 80] }); },
};
const merlin = {
  skin: '#EFC9A4', eyes: '#3A78C2', top: '#3B4FA0', pants: '#3B4FA0', shoes: '#2A2A40', browC: '#F2F2F2',
  beard: longBeard('#F4F4F4', '#D2D2D2', 230),
  torso: (ctx) => { const tor = P(); tor.rect(-130, -420, 260, 240); stars(ctx, tor, 9, 3); },
  hat: (ctx) => {
    const br = P(); br.ellipse(0, -80, 190, 36, 0, 0, 7); cel(ctx, br, '#3B4FA0', '#2A3A80', { dx: 4, dy: 4, lw: 6 });
    const c = P(); c.moveTo(-135, -85); c.quadraticCurveTo(-60, -260, 40, -420); c.quadraticCurveTo(70, -430, 60, -390); c.quadraticCurveTo(110, -240, 135, -85); c.quadraticCurveTo(0, -60, -135, -85); c.closePath();
    cel(ctx, c, '#4A62C2', '#3B4FA0', { dx: 10, dy: 8, hl: [-30, -230, 100] }); stars(ctx, c, 7, 11);
    ctx.save(); ctx.fillStyle = '#FFE066'; ctx.strokeStyle = OL; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(-30, -180, 26, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#4A62C2'; ctx.beginPath(); ctx.arc(-18, -188, 22, 0, 7); ctx.fill(); ctx.restore();
  },
  prop: (ctx, [hx, hy], st) => { ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = OL; ctx.lineWidth = 24; ctx.beginPath(); ctx.moveTo(hx, hy + 150); ctx.lineTo(hx, hy - 170); ctx.stroke(); ctx.strokeStyle = '#8B5A2B'; ctx.lineWidth = 12; ctx.stroke(); ctx.shadowColor = '#FFE066'; ctx.shadowBlur = 20 + 20 * Math.sin(st.t * 4); ctx.fillStyle = '#FFE066'; star(ctx, hx, hy - 195, 40); ctx.restore(); },
};
const dorothy = {
  skin: '#F6D3B8', eyes: '#5B3A1E', top: '#FFFFFF', pants: '#F4F4F4', shoes: '#C0C6D0', lash: true,
  hairBack: (ctx) => { [-1, 1].forEach(k => { const b = P(); for (let i = 0; i < 4; i++) { b.moveTo(k * 150 + 26, 40 + i * 42); b.ellipse(k * 150, 40 + i * 42, 26, 24, 0, 0, 7); } cel(ctx, b, '#7A4A2A', '#5A341C', { dx: 3, dy: 3, lw: 5 }); ctx.save(); ctx.fillStyle = '#3D7DD8'; ctx.strokeStyle = OL; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(k * 150, 208, 24, 14, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore(); }); },
  hair: (ctx) => { const b = P(); b.moveTo(-148, 10); b.bezierCurveTo(-158, -170, 158, -170, 148, 10); b.quadraticCurveTo(100, -70, 0, -80); b.quadraticCurveTo(-100, -70, -148, 10); b.closePath(); cel(ctx, b, '#7A4A2A', '#5A341C', { dx: 6, dy: 5, hl: [-40, -110, 80] }); },
  torso: both(skirt('#5B8DD6', '#4472B8', 50), (ctx) => { const pf = P(); pf.moveTo(-80, -360); pf.lineTo(80, -360); pf.lineTo(100, -195); pf.lineTo(-100, -195); pf.closePath(); cel(ctx, pf, '#5B8DD6', '#4472B8', { dx: 3, dy: 3, lw: 5 }); const sk = P(); sk.moveTo(-118, -200); sk.lineTo(118, -200); sk.lineTo(168, -110); sk.quadraticCurveTo(0, -90, -168, -110); sk.closePath(); pattern(ctx, pf, 'rgba(255,255,255,.55)', 26, 7); pattern(ctx, sk, 'rgba(255,255,255,.55)', 26, 7); }),
};
const tinman = {
  skin: '#C9D1DA', eyes: '#2C3E50', top: '#B5BEC9', pants: '#AAB3BE', shoes: '#8A94A0', hand: '#C9D1DA', ears: false,
  torso: (ctx) => { ctx.save(); ctx.fillStyle = '#7D8794'; [[-80, -380], [80, -380], [-90, -220], [90, -220], [0, -390]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill(); }); ctx.strokeStyle = 'rgba(80,90,100,.5)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-118, -300); ctx.quadraticCurveTo(0, -285, 118, -300); ctx.stroke(); ctx.restore(); },
  hat: (ctx) => {
    // the funnel hat
    const f = P(); f.moveTo(-110, -105); f.lineTo(-40, -230); f.lineTo(40, -230); f.lineTo(110, -105); f.quadraticCurveTo(0, -85, -110, -105); f.closePath(); cel(ctx, f, '#C9D1DA', '#9AA4B0', { dx: 8, dy: 6, hl: [-30, -190, 70] });
    const sp = P(); sp.moveTo(-14, -228); sp.lineTo(-10, -330); sp.lineTo(10, -330); sp.lineTo(14, -228); sp.closePath(); cel(ctx, sp, '#C9D1DA', '#9AA4B0', { dx: 3, dy: 3, lw: 5 });
    const rim = P(); rim.ellipse(0, -100, 150, 24, 0, 0, 7); cel(ctx, rim, '#B5BEC9', '#8A94A0', { dx: 3, dy: 3, lw: 6 });
    ctx.save(); ctx.fillStyle = '#7D8794'; [-100, -50, 0, 50, 100].forEach(x => { ctx.beginPath(); ctx.arc(x, -100, 6, 0, 7); ctx.fill(); }); ctx.restore();
  },
  prop: (ctx, [hx, hy]) => { ctx.save(); ctx.translate(hx, hy); ctx.rotate(-.3); ctx.lineCap = 'round'; ctx.strokeStyle = OL; ctx.lineWidth = 24; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -130); ctx.stroke(); ctx.strokeStyle = '#8B5A2B'; ctx.lineWidth = 12; ctx.stroke(); const ax = P(); ax.moveTo(0, -150); ax.quadraticCurveTo(70, -170, 80, -110); ax.quadraticCurveTo(40, -100, 0, -110); ax.closePath(); cel(ctx, ax, '#D7DDE4', '#9AA4B0', { dx: 3, dy: 3, lw: 6 }); ctx.restore(); },
};
const cleopatra = {
  skin: '#C98E62', eyes: '#2E1E12', top: '#F6F0E1', pants: '#F6F0E1', shoes: '#C9A227', lash: true, ears: false,
  hairBack: (ctx) => { const h = P(); h.moveTo(-160, -20); h.bezierCurveTo(-170, -200, 170, -200, 160, -20); h.closePath(); [-1, 1].forEach(k => { h.moveTo(k * 168, -40); h.lineTo(k * 172, 140); h.lineTo(k * 95, 140); h.lineTo(k * 110, -40); h.closePath(); }); cel(ctx, h, '#1E1A28', '#0E0C14', { dx: 8, dy: 6, hl: [-60, -120, 90] }); },
  hair: (ctx) => {
    const b = P(); b.moveTo(-150, -10); b.bezierCurveTo(-160, -175, 160, -175, 150, -10); b.lineTo(150, -40); b.lineTo(-150, -40); b.closePath(); cel(ctx, b, '#1E1A28', '#0E0C14', { dx: 6, dy: 5 });
    ctx.save(); ctx.lineWidth = 16; ctx.strokeStyle = '#C9A227'; ctx.beginPath(); ctx.ellipse(0, -60, 154, 60, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke(); ctx.fillStyle = '#2E86DE'; ctx.strokeStyle = OL; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, -118, 16, 0, 7); ctx.fill(); ctx.stroke(); ctx.restore();
    // eyeliner
    ctx.save(); ctx.strokeStyle = '#0E0C14'; ctx.lineWidth = 6; ctx.lineCap = 'round'; [-1, 1].forEach(k => { ctx.beginPath(); ctx.moveTo(k * 92, 0); ctx.lineTo(k * 112, -10); ctx.stroke(); }); ctx.restore();
  },
  torso: both(skirt('#F6F0E1', '#DDD3BA', 40), (ctx) => { for (let i = 3; i >= 0; i--) { const c = P(); c.ellipse(0, -405, 120 - i * 4 + i * 0, 60 + i * 18, 0, 0, Math.PI); ctx.save(); ctx.fillStyle = ['#C9A227', '#2E86DE', '#C9A227', '#E53935'][i]; ctx.fill(c); ctx.strokeStyle = OL; ctx.lineWidth = 4; ctx.stroke(c); ctx.restore(); } }),
};
const santa = {
  skin: '#F2C4A4', eyes: '#3A78C2', top: '#D32F2F', pants: '#D32F2F', shoes: '#1E1E1E', glasses: true, browC: '#F2F2F2',
  beard: longBeard('#FFFFFF', '#DADCE3', 200),
  torso: (ctx) => { ctx.save(); ctx.fillStyle = '#1E1E1E'; ctx.fillRect(-124, -240, 248, 36); ctx.strokeStyle = OL; ctx.lineWidth = 5; ctx.strokeRect(-124, -240, 248, 36); ctx.strokeStyle = '#FFD54F'; ctx.lineWidth = 9; ctx.strokeRect(-24, -246, 48, 48); ctx.fillStyle = '#FFFFFF'; ctx.fillRect(-12, -420, 24, 180); ctx.restore(); },
  hat: (ctx, st) => {
    const h = P(); h.moveTo(-150, -70); h.bezierCurveTo(-130, -230, 80, -260, 190, -150); h.quadraticCurveTo(170, -110, 150, -70); h.closePath(); cel(ctx, h, '#D32F2F', '#A61F1F', { dx: 8, dy: 6 });
    const f = P(); f.roundRect(-165, -100, 330, 56, 28); cel(ctx, f, '#FFFFFF', '#DADCE3', { dx: 4, dy: 4, lw: 6 });
    cel(ctx, ell(196 + Math.sin(st.t * 2) * 4, -150, 32, 32), '#FFFFFF', '#DADCE3', { dx: 4, dy: 4, lw: 6 });
  },
};

// rate: how the voice is played for this character (lower = deeper and a little slower, higher = cuter)

// ---------- real-looking people (photos): closed mouth + open mouth, animated in code ----------
const PH = {};
function photoLoad(id) {
  if (PH[id]) return PH[id].p;
  const ld = src => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
  const e = PH[id] = { c: null, o: null };
  e.p = Promise.all([ld(`data/cast/${id}.webp`), ld(`data/cast/${id}_o.webp`)]).then(([c, o]) => { e.c = c; e.o = o; return e; }).catch(err => { delete PH[id]; throw err; });
  return e.p;
}
// split once into a body layer and head layers (closed / open mouth) so the head can nod and tilt on its own.
// body: nothing above the neck band; head: opaque above the neck, fading out just below it, drawn on top — no gaps, no ghost outline.
function splitPhoto(e, neck) {
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const w = e.c.width, h = e.c.height, f = 16, ny = Math.round(neck);
  const body = mk(w, h), bg = body.getContext('2d'); bg.drawImage(e.c, 0, 0);
  bg.globalCompositeOperation = 'destination-out';
  // the body keeps the neck and chin area (under the head layer) so a tilted head never uncovers a hole
  const gb = bg.createLinearGradient(0, ny - 60, 0, ny - 26); gb.addColorStop(0, 'rgba(0,0,0,1)'); gb.addColorStop(1, 'rgba(0,0,0,0)');
  bg.fillStyle = '#000'; bg.fillRect(0, 0, w, ny - 60); bg.fillStyle = gb; bg.fillRect(0, ny - 60, w, 34);
  const hh = ny + f + 2, head = img => { const c = mk(w, hh), g = c.getContext('2d'); g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'destination-in'; const gr = g.createLinearGradient(0, ny, 0, ny + f); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, hh); return c; };
  // pivot: middle of the neck row
  let nx = w / 2; try { const d = bg.getImageData(0, ny + 2, w, 1).data; let sx = 0, n = 0; for (let x = 0; x < w; x++) if (d[x * 4 + 3] > 128) { sx += x; n++; } if (n) nx = sx / n; } catch (err) { }
  e.split = { body, hc: head(e.c), ho: head(e.o), ny, nx };
}
// st.m: pose from motion.js {dx, dy, rot, sx, sy, head, headDy}
function photo(id, neck) {
  return (ctx, x, y, s, st) => {
    const e = PH[id]; if (!e?.c) { photoLoad(id).catch(() => { }); return; }
    if (!e.split && neck) splitPhoto(e, neck);
    const k = s * 760 / 980, w = e.c.width * k, h = e.c.height * k, seed = st.seed || 0, top = -h + 18 * k;
    const m = st.m || { dx: 0, dy: -st.talk * 7 - Math.abs(Math.sin(st.t * 8)) * st.talk * 5, rot: st.side * (.022 * st.gest + .012 * st.talk) + Math.sin(st.t * 1.2 + seed) * .006 - st.think * st.side * .02, sx: 1, sy: 1 + .009 * Math.sin(st.t * 2.3 + seed), head: 0, headDy: 0 };
    ctx.save(); ctx.translate(x + m.dx, y);
    // contact shadow stays on the ground and shrinks while in the air
    const air = Math.max(0, -m.dy), sh = Math.max(.35, 1 - air / 120);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w * .55); g.addColorStop(0, `rgba(0,0,0,${.35 * sh})`); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.save(); ctx.scale(sh, .16 * sh); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, w * .55, 0, 7); ctx.fill(); ctx.restore();
    ctx.translate(0, m.dy); ctx.rotate(m.rot); ctx.scale(m.sx, m.sy);
    const open = st.talk > .28;
    if (e.split) {
      const S = e.split; ctx.drawImage(S.body, -w / 2, top, w, h);
      const px = -w / 2 + S.nx * k, py = top + (S.ny + 10) * k;
      ctx.translate(px, py + Math.max(-9, Math.min(9, m.headDy)) * k * 1.3); ctx.rotate(Math.max(-.075, Math.min(.075, m.head))); ctx.translate(-px, -py);
      ctx.drawImage(open ? S.ho : S.hc, -w / 2, top, w, S.hc.height * k);
    } else ctx.drawImage(open ? e.o : e.c, -w / 2, top, w, h);
    ctx.restore();
  };
}
export const loadCast = ids => Promise.all(ids.filter(id => CAST[id]?.photo).map(photoLoad));

// rate: cartoon speed of the English word (1 = natural). g: m/f picks the male or female Arabic voice.
const pd = c => (ctx, x, y, s, st) => person(ctx, x, y, s, st, c);
export const CAST = {
  sherlock: { name: 'شيرلوك هولمز', en: 'bm_george', g: 'm', rate: 1, h: 1.2, photo: true, neck: 196, draw: photo('sherlock', 196) },
  watson: { name: 'الدكتور واطسن', en: 'bm_george', g: 'm', rate: 1, h: 1.2, photo: true, neck: 196, draw: photo('watson', 196) },
  shakespeare: { name: 'شكسبير', en: 'bm_george', g: 'm', rate: 1, h: 1.2, photo: true, neck: 182, draw: photo('shakespeare', 182) },
  newton: { name: 'إسحاق نيوتن', en: 'bm_george', g: 'm', rate: 1, h: 1.2, photo: true, neck: 180, draw: photo('newton', 180) },
  alice: { name: 'أليس', en: 'bf_emma', g: 'f', rate: 1, h: 1.2, photo: true, neck: 180, draw: photo('alice', 180) },
  hatter: { name: 'صانع القبعات', en: 'bm_george', g: 'm', rate: 1, h: 1.2, photo: true, neck: 222, draw: photo('hatter', 222) },
  robin: { name: 'روبن هود', en: 'am_michael', g: 'm', rate: 1, h: 1.2, photo: true, neck: 188, draw: photo('robin', 188) },
  redhood: { name: 'ذات الرداء الأحمر', en: 'af_heart', g: 'f', rate: 1, h: 1.2, photo: true, neck: 168, draw: photo('redhood', 168) },
  dracula: { name: 'دراكولا', en: 'am_michael', g: 'm', rate: 1, h: 1.2, photo: true, neck: 150, draw: photo('dracula', 150) },
  merlin: { name: 'الساحر ميرلين', en: 'bm_george', g: 'm', rate: 1, h: 1.2, photo: true, neck: 190, draw: photo('merlin', 190) },
  dorothy: { name: 'دوروثي', en: 'af_heart', g: 'f', rate: 1, h: 1.2, photo: true, neck: 158, draw: photo('dorothy', 158) },
  tinman: { name: 'رجل الصفيح', en: 'am_michael', g: 'm', rate: 1, h: 1.2, photo: true, neck: 188, draw: photo('tinman', 188) },
  cleopatra: { name: 'كليوباترا', en: 'bf_emma', g: 'f', rate: 1, h: 1.2, photo: true, neck: 182, draw: photo('cleopatra', 182) },
  santa: { name: 'سانتا كلوز', en: 'am_michael', g: 'm', rate: 1, h: 1.2, photo: true, neck: 190, draw: photo('santa', 190) },
  omar: { name: 'عمر', en: 'am_michael', g: 'm', rate: 1, h: 1, draw: pd(omar) },
  layla: { name: 'ليلى', en: 'af_heart', g: 'f', rate: 1, h: 1, draw: pd(layla) },
  mishmish: { name: 'مشمش', en: 'af_heart', g: 'f', rate: 1, h: .86, draw: cat },
  bolbol: { name: 'بلبل', en: 'am_michael', g: 'm', rate: 1, h: .9, draw: parrot },
  nono: { name: 'نونو', en: 'am_michael', g: 'm', rate: 1, h: .98, draw: robot },
  jiddo: { name: 'جدّو', en: 'am_michael', g: 'm', rate: 1, h: 1, draw: pd(jiddo) },
};
export const CAST_IDS = Object.keys(CAST);
