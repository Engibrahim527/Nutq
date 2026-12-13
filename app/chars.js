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
  handAt(ctx, armPts(far * 98, -385, far, 0, st.t)[2], c.skin);
  // torso
  const tor = P(); tor.moveTo(-112, -400); tor.quadraticCurveTo(0, -425, 112, -400); tor.quadraticCurveTo(128, -300, 118, -185); tor.quadraticCurveTo(0, -165, -118, -185); tor.quadraticCurveTo(-128, -300, -112, -400); tor.closePath();
  if (c.back) c.back(ctx, st);
  cel(ctx, tor, c.top, darken(c.top, .2), { hl: [-50, -360, 120] });
  if (c.torso) c.torso(ctx, st);
  // front arm (the gesturing one)
  const arm = armPts(st.side * 98, -385, st.side, st.gest, st.t);
  limb(ctx, arm, 50, c.top, darken(c.top, .22)); handAt(ctx, arm[2], c.skin, st.gest);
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
  if (c.glasses) glasses(ctx, fx);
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

// rate: how the voice is played for this character (lower = deeper and a little slower, higher = cuter)
export const CAST = {
  omar: { name: 'عمر', en: 'am_michael', rate: .9, h: 1, draw: (ctx, x, y, s, st) => person(ctx, x, y, s, st, omar) },
  layla: { name: 'ليلى', en: 'af_heart', rate: 1, h: 1, draw: (ctx, x, y, s, st) => person(ctx, x, y, s, st, layla) },
  mishmish: { name: 'مشمش', en: 'af_heart', rate: 1.1, h: .86, draw: cat },
  bolbol: { name: 'بلبل', en: 'am_michael', rate: 1.12, h: .9, draw: parrot },
  nono: { name: 'نونو', en: 'am_michael', rate: 1.05, h: .98, draw: robot },
  jiddo: { name: 'جدّو', en: 'am_michael', rate: .84, h: 1, draw: (ctx, x, y, s, st) => person(ctx, x, y, s, st, jiddo) },
};
export const CAST_IDS = Object.keys(CAST);
