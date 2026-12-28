// วาดหุ่นสาธิตจากข้อต่อ: หนึ่งท่า = ชุดของ "ท่าหลัก" (F) แล้วคำนวณภาพระหว่างกลางให้
// มุมแขนขา: 0 = ชี้ลง, 90 = ไปข้างหน้า (ขวา), 180 = ชี้ขึ้น   พื้นอยู่ที่ y=180
const Fig = (() => {
  const L = { to: 50, ua: 28, fa: 26, th: 42, sh: 40 }, R = Math.PI / 180;
  const C = { skin: 'var(--f-skin)', far: 'var(--f-far)', hair: '#2a2320', top: 'var(--f-top)', topS: 'var(--f-topS)', short: 'var(--f-short)', shortF: 'var(--f-shortF)', mus: '#FC4C02', shoe: 'var(--f-shoe)', shoeF: 'var(--f-shoeF)', steel: 'var(--f-steel)', iron: 'var(--f-iron)', prop: 'var(--f-prop)', propL: 'var(--f-propL)' };
  const f1 = n => Math.round(n * 10) / 10;
  const add = (p, a, l) => [p[0] + Math.sin(a * R) * l, p[1] + Math.cos(a * R) * l];
  const mix = (a, b, t) => Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t;
  const lerp = (A, B, t) => { const o = {}; for (const k in A) o[k] = (typeof A[k] === 'string' || !(k in B)) ? A[k] : mix(A[k], B[k], t); return o; };

  function cap(p, q, r1, r2, fill) {
    let dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || .01; dx /= d; dy /= d;
    const n = [-dy, dx], a = (c, r, s) => f1(c[0] + n[0] * r * s) + ' ' + f1(c[1] + n[1] * r * s);
    return `<path fill="${fill}" d="M${a(p, r1, 1)}L${a(q, r2, 1)}A${r2} ${r2} 0 0 0 ${a(q, r2, -1)}L${a(p, r1, -1)}A${r1} ${r1} 0 0 0 ${a(p, r1, 1)}Z"/>`;
  }
  const dot = (p, r, fill, x = '') => `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${r}" fill="${fill}" ${x}/>`;
  const line = (p, q, w, c) => `<path d="M${f1(p[0])} ${f1(p[1])}L${f1(q[0])} ${f1(q[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
  const box = (x, y, w, h, c, r = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
  // ก้อนกล้ามเนื้อบนท่อน p→q ช่วง a..b เยื้องไปด้านหน้า (off>0)
  function blob(p, q, a, b, off, r1, r2, front) {
    const dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || 1, n = front(dx / d, dy / d);
    const at = t => [p[0] + dx * t + n[0] * off, p[1] + dy * t + n[1] * off];
    return cap(at(a), at(b), r1, r2, C.mus);
  }
  const nT = (x, y) => [-y, x], nL = (x, y) => [y, -x];

  function ik(p, q, a, b, sg) {
    let dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy) || .01; const ux = dx / d, uy = dy / d;
    d = Math.min(d, a + b - .3); d = Math.max(d, Math.abs(a - b) + .5);
    const x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x)), n = [uy * sg, -ux * sg];
    return [[p[0] + ux * x + n[0] * h, p[1] + uy * x + n[1] * h], [p[0] + ux * d, p[1] + uy * d]];
  }
  function limb(P, o, S, H, s) {
    const g = k => P[k + s] ?? P[k];
    if (o === 'arm') {
      const kind = ['aa', 'a', 'ar', 'ah'].find(k => s && P[k + s]) || ['aa', 'a', 'ar', 'ah'].find(k => P[k]);
      const v = g(kind);
      if (kind === 'aa') { const e = add(S, v[0], L.ua); return [e, add(e, v[1], L.fa)]; }
      const t = kind === 'a' ? v : kind === 'ar' ? [S[0] + v[0], S[1] + v[1]] : [H[0] + v[0], H[1] + v[1]];
      return ik(S, t, L.ua, L.fa, -1);
    }
    const kind = ['la', 'f'].find(k => s && P[k + s]) || (P.la ? 'la' : 'f'), v = g(kind);
    if (kind === 'la') { const k = add(H, v[0], L.th); return [k, add(k, v[1], L.sh)]; }
    return ik(H, v, L.th, L.sh, 1);
  }

  function side(P, ex) {
    const H = P.h, u = [Math.sin(P.t * R), -Math.cos(P.t * R)], S = [H[0] + u[0] * L.to, H[1] + u[1] * L.to], n = nT(...u), c = P.c || 0;
    const M = [H[0] + u[0] * 24 + n[0] * c, H[1] + u[1] * 24 + n[1] * c];
    const ha = (P.t + (P.n || 0)) * R, hu = [Math.sin(ha), -Math.cos(ha)], hn = nT(...hu);
    const N = [S[0] + hu[0] * 9, S[1] + hu[1] * 9], Hd = [S[0] + hu[0] * 21 + hn[0] * 2, S[1] + hu[1] * 21 + hn[1] * 2];
    const S2 = [S[0] + 3, S[1] - 1], H2 = [H[0] + 3, H[1] - 1];
    const [e, w] = limb(P, 'arm', S, H, ''), [e2, w2] = limb(P, 'arm', S2, H2, '2'), [k, a] = limb(P, 'leg', H, H, ''), [k2, a2] = limb(P, 'leg', H2, H2, '2');
    const J = { head: Hd, sh: S, el: e, ha: w, hip: H, kn: k, an: a, mid: M, ha2: w2, an2: a2, kn2: k2, el2: e2 };
    const mus = new Set(ex.mus), has = m => mus.has(m);
    const foot = (p, fa, c) => { const d = [Math.cos(fa * R), Math.sin(fa * R)], m = [-d[1], d[0]]; const b = [p[0] - d[0] * 2 + m[0] * 1.5, p[1] - d[1] * 2 + m[1] * 1.5]; return cap(b, [b[0] + d[0] * 14, b[1] + d[1] * 14 + m[1] * .5], 4.6, 3.4, c); };
    const leg = (h, k, a, fa, far) => {
      let s = foot(a, fa, far ? C.shoeF : C.shoe) + cap(k, a, 7.3, 4.6, far ? C.far : C.skin) + cap(h, k, 10.5, 7.4, far ? C.far : C.skin);
      const m = [h[0] + (k[0] - h[0]) * .52, h[1] + (k[1] - h[1]) * .52]; s += cap(h, m, 11, 9.8, far ? C.shortF : C.short);
      if (!far) {
        if (has('quad')) s += blob(h, k, .3, .84, 4.6, 5, 3.6, nL);
        if (has('ham')) s += blob(h, k, .3, .84, -4.6, 4.8, 3.4, nL);
        if (has('calf')) s += blob(k, a, .18, .55, -3.4, 4.2, 2.8, nL);
        if (has('glute')) s += blob(h, k, -.06, .16, -6, 6.8, 6, nL);
        if (has('hipf')) s += blob(h, k, 0, .28, 6, 4.4, 4, nL);
      }
      return s;
    };
    const arm = (s0, e, w, far) => {
      const sk = far ? C.far : C.skin; let s = cap(s0, e, 7, 5.4, sk) + cap(e, w, 5.3, 3.8, sk) + dot(w, 4.6, sk) + cap(s0, [s0[0] + (e[0] - s0[0]) * .3, s0[1] + (e[1] - s0[1]) * .3], 7.8, 7.2, far ? C.far : C.topS);
      if (!far) {
        if (has('bi')) s += blob(s0, e, .36, .82, 2.4, 4, 3.2, nL);
        if (has('tri')) s += blob(s0, e, .3, .82, -2.5, 4.2, 3.2, nL);
        if (has('sh')) s += blob(s0, e, -.04, .24, 0, 7, 5.6, nL);
      }
      return s;
    };
    let o = Props.back(ex, J, P) + arm(S2, e2, w2, 1) + Props.far(ex, J) + leg(H2, k2, a2, P.fa2 ?? P.fa ?? 0, 1);
    o += Props.plate(ex, J, S, n, H);
    o += cap(S, N, 6, 5.4, C.skin) + cap(N, Hd, 5.4, 6, C.skin);
    o += cap(H, M, 10.6, 10, C.top) + cap(M, S, 10, 12, C.top) + cap(H, [H[0] + u[0] * 5, H[1] + u[1] * 5], 11, 10.4, C.short);
    o += (u => { const q = (a, k) => [a[0] - n[0] * k, a[1] - n[1] * k]; return cap(q(M, 6), q(S, 6.6), 3.6, 5, C.topS) + cap(q(H, 6.4), q(M, 6), 3.8, 3.6, C.topS); })();
    if (has('chest')) o += blob(M, S, .45, .95, 6, 5.6, 5.2, nT);
    if (has('back')) o += blob(M, S, -.1, .85, -5.4, 5, 6.4, nT);
    if (has('abs')) o += blob(H, S, .2, .62, 5.6 + c * .8, 4.4, 4.6, nT);
    if (has('low')) o += blob(H, S, .14, .46, -6 + c * .7, 4, 4, nT);
    // ศีรษะ: ผมด้านหลัง ใบหน้าหันไปด้านหน้า
    o += dot(Hd, 10.4, C.hair) + cap([Hd[0] + hn[0] * 2.6 - hu[0] * 2, Hd[1] + hn[1] * 2.6 - hu[1] * 2], [Hd[0] + hn[0] * 2.4 + hu[0] * 1.5, Hd[1] + hn[1] * 2.4 + hu[1] * 1.5], 8.2, 7.6, C.skin) + dot([Hd[0] + hn[0] * 10, Hd[1] + hn[1] * 10], 1.9, C.skin) + dot([Hd[0] + hn[0] * 6.4 + hu[0] * 2, Hd[1] + hn[1] * 6.4 + hu[1] * 2], 1.1, C.hair);
    o += leg(H, k, a, P.fa || 0, 0) + arm(S, e, w, 0) + Props.front(ex, J, P);
    return [o, J];
  }

  function front(P, ex) {
    const cx = 130, gy = P.la ? 174 - (Math.cos(P.la[0] * R) * L.th + Math.cos(P.la[1] * R) * L.sh) : 93, hy = gy - (P.up || 0), ln = P.lean || 0;
    const H = [cx, hy], T = [cx + Math.sin(ln * R) * 50, hy - Math.cos(ln * R) * 50], pr = [Math.cos(ln * R), Math.sin(ln * R)], mus = new Set(ex.mus), has = m => mus.has(m);
    const J = { hip: H, mid: [(H[0] + T[0]) / 2, (H[1] + T[1]) / 2], head: [T[0] + Math.sin(ln * R) * 21, T[1] - Math.cos(ln * R) * 21] };
    let legs = '', arms = '';
    for (const s of [1, -1]) {
      const h = [H[0] + 8.5 * s, H[1] + 2], sh = [T[0] + 17 * s * pr[0], T[1] + 17 * s * pr[1] + 3];
      const k = add(h, P.la[0] * s, L.th), a = add(k, P.la[1] * s, L.sh - 2), e = add(sh, P.aa[0] * s - ln, L.ua), w = add(e, P.aa[1] * s - ln, L.fa);
      legs += cap(a, [a[0] + 4 * s, a[1] + 3], 4.8, 4.4, C.shoe) + cap(k, a, 7, 4.5, C.skin) + cap(h, k, 10, 7.2, C.skin) + cap(h, [h[0] + (k[0] - h[0]) * .5, h[1] + (k[1] - h[1]) * .5], 10.6, 9.6, C.short);
      if (has('quad')) legs += cap([h[0] + (k[0] - h[0]) * .5, h[1] + (k[1] - h[1]) * .5], [h[0] + (k[0] - h[0]) * .82, h[1] + (k[1] - h[1]) * .82], 6, 4.6, C.mus);
      if (has('calf')) legs += cap([k[0], k[1] + 8], [k[0] + (a[0] - k[0]) * .5, k[1] + 20], 4.6, 3.4, C.mus);
      arms += cap(sh, e, 7, 5.4, C.skin) + cap(e, w, 5.3, 3.8, C.skin) + dot(w, 4.6, C.skin) + cap(sh, [sh[0] + (e[0] - sh[0]) * .28, sh[1] + (e[1] - sh[1]) * .28], 7.8, 7, C.topS);
      if (has('sh')) arms += cap(sh, [sh[0] + (e[0] - sh[0]) * .26, sh[1] + (e[1] - sh[1]) * .26], 7, 5.6, C.mus);
      if (has('tri')) arms += cap([sh[0] + (e[0] - sh[0]) * .5, sh[1] + (e[1] - sh[1]) * .5], [sh[0] + (e[0] - sh[0]) * .82, sh[1] + (e[1] - sh[1]) * .82], 3.6, 3, C.mus);
      const q = s > 0 ? '' : '2'; J['sh' + q] = sh; J['el' + q] = e; J['ha' + q] = w; J['kn' + q] = k; J['an' + q] = a;
    }
    const tl = [T[0] - 14 * pr[0], T[1] - 14 * pr[1] + 2], tr = [T[0] + 14 * pr[0], T[1] + 14 * pr[1] + 2];
    let o = Props.back(ex, J, P) + legs + cap(T, J.head, 6, 6, C.skin) + cap(tl, [H[0] - 5, H[1]], 8.5, 8.5, C.top) + cap(tr, [H[0] + 5, H[1]], 8.5, 8.5, C.top) + cap(J.mid, H, 11, 11, C.top) + cap([T[0], T[1] + 6], J.mid, 12, 11, C.top) + cap(tl, tr, 8, 8, C.top) + cap([H[0] - 6, H[1] + 1], [H[0] + 6, H[1] + 1], 9.6, 9.6, C.short);
    if (has('abs')) o += cap([J.mid[0], J.mid[1] - 3], [H[0], H[1] - 13], 5.4, 4.6, C.mus);
    if (has('obl')) for (const s of [1, -1]) o += cap([J.mid[0] + 9 * s, J.mid[1] - 8], [H[0] + 9 * s, H[1] - 12], 4, 3.4, C.mus);
    o += dot(J.head, 10.6, C.hair) + cap([J.head[0], J.head[1] + 1], [J.head[0], J.head[1] + 4], 8.4, 7.2, C.skin) + dot([J.head[0] - 3.4, J.head[1] + 1.5], 1.1, C.hair) + dot([J.head[0] + 3.4, J.head[1] + 1.5], 1.1, C.hair);
    return [o + arms + Props.front(ex, J, P), J];
  }

  const db = (p, end) => end ? `<g>${dot(p, 8, C.iron)}${dot(p, 5.4, 'var(--f-iron2)')}${dot(p, 2.2, C.steel)}</g>` : line([p[0] - 8, p[1]], [p[0] + 8, p[1]], 3, C.steel) + box(f1(p[0] - 14), f1(p[1] - 6.5), 7, 13, C.iron, 2) + box(f1(p[0] + 7), f1(p[1] - 6.5), 7, 13, C.iron, 2);
  const disc = (p, r) => dot(p, r, C.iron) + dot(p, r * .8, 'var(--f-iron2)') + dot(p, r * .42, C.iron);
  const Props = {
    back(ex, J, P) {
      let o = ''; const p = ex.prop || {}, F0 = ex.F[0];
      if (p.wall) o += box(p.wall - 40, -60, 40, 240, C.prop, 0);
      if (p.post) o += box(p.post, 0, 12, 180, C.prop, 0) + box(p.post, 0, 5, 180, C.propL, 0);
      for (const b of p.box || []) o += box(b[0], b[1], b[2], b[3], C.prop) + box(b[0], b[1], b[2], 5, C.propL, 2);
      if (p.table) { const [x, y, w] = p.table; o += box(x, y, w, 6, C.propL, 2) + box(x + 6, y + 6, 6, 174 - y, C.prop, 0) + box(x + w - 12, y + 6, 6, 174 - y, C.prop, 0); }
      if (p.bench) { const [x, y, w] = p.bench; o += box(x + 14, y + 6, 6, 174 - y, C.prop, 0) + box(x + w - 20, y + 6, 6, 174 - y, C.prop, 0) + box(x, y, w, 9, C.propL, 4); }
      if (p.pad) { const u = [Math.sin(F0.t * R), -Math.cos(F0.t * R)], n = nT(...u), q = d => [F0.h[0] + u[0] * d - n[0] * 15, F0.h[1] + u[1] * d - n[1] * 15]; o += line(q(-2), q(62), 9, C.propL) + box(f1(F0.h[0] - 18), f1(F0.h[1] + 12), 44, 9, C.propL, 4) + box(f1(F0.h[0] - 4), f1(F0.h[1] + 20), 7, f1(160 - F0.h[1]), C.prop, 0); }
      if (p.cable) o += box(p.cable[0] - 5, p.cable[1] - 5, 10, 10, C.propL, 5) + line(p.cable, J.ha, 1.6, C.steel);
      if (p.press) { const a = J.an, d = [-.7, -.7], c = [a[0] + 5, a[1] - 5]; o += line([c[0] + d[0] * 26, c[1] + d[1] * 26], [c[0] - d[0] * 14, c[1] - d[1] * 14], 6, C.propL) + line(c, [c[0] + 40, c[1] - 40], 5, C.prop); }
      return o;
    },
    far(ex, J) { return ex.prop?.db === 'pair' && ex.view !== 'front' ? db(J.ha2, ex.prop.end) : ''; },
    plate(ex, J, S, n, H) { const b = ex.prop?.bar; return !b ? '' : b === 'back' ? disc([S[0] - n[0] * 9, S[1] - n[1] * 9 - 5], 21) : b === 'hip' ? disc([H[0] + n[0] * 12, H[1] + n[1] * 12], 19) : disc(J.ha, ex.prop.r || 19); },
    front(ex, J, P) {
      const p = ex.prop || {}; let o = '';
      if (ex.view === 'front') {
        if (p.db) o += db(J.ha) + db(J.ha2);
        if (p.bar) { const y = f1((J.ha[1] + J.ha2[1]) / 2); o += line([58, y], [202, y], 3.4, C.steel); for (const x of [58, 194]) o += box(x, y - 19, 8, 38, 'var(--f-iron2)', 3) + box(x < 100 ? x - 6 : x + 8, y - 13, 6, 26, C.iron, 2); }
        return o;
      }
      if (p.db === 'pair') o += db(J.ha, p.end);
      if (p.db === 'one') { const q = J.ha; o += box(f1(q[0] - 8), f1(q[1] - 12), 16, 7, C.iron, 2) + box(f1(q[0] - 8), f1(q[1] + 5), 16, 7, C.iron, 2) + line([q[0], q[1] - 6], [q[0], q[1] + 6], 4, C.steel); }
      if (p.bar === 'hand') o += dot(J.ha, 3, C.steel);
      if (p.cable) o += line([J.ha[0] - 4, J.ha[1]], [J.ha[0] + 4, J.ha[1]], 5, C.steel);
      if (p.roll) o += dot([J.an[0] + p.roll[0], J.an[1] + p.roll[1]], 6, C.propL, `stroke="${C.iron}" stroke-width="1.5"`);
      return o;
    }
  };

  const dur = f => (f.d ?? 1500), hold = f => (f.hd ?? 350);
  function at(ex, ms) {              // คืนท่า ณ เวลา ms และคำบอกจังหวะ
    const F = ex.F, n = F.length; let tot = 0; for (const f of F) tot += dur(f) + hold(f);
    let x = ((ms % tot) + tot) % tot;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, d = dur(F[j]), h = hold(F[j]);
      if (x < d + h) { const t = Math.min(1, x / d), e = t * t * (3 - 2 * t); return { P: lerp(F[i], F[j], e), l: F[j].l || '', j }; }
      x -= d + h;
    }
    return { P: F[0], l: '', j: 0 };
  }
  const total = ex => ex.F.reduce((s, f) => s + dur(f) + hold(f), 0);
  function svg(ex, P, pts) {
    const vb = ex.vb || [0, -28, 260, 218], [o, J] = (ex.view === 'front' ? front : side)(P, ex);
    let m = '';
    if (pts) ex.pts.forEach(([j, , dx = 0, dy = 0], i) => { const q = J[j]; if (q) m += `<g transform="translate(${f1(q[0] + dx)} ${f1(q[1] + dy)})"><circle r="8" fill="var(--f-dot)" stroke="var(--f-dotT)" stroke-width="1.6"/><text y="3.9" text-anchor="middle" font-size="11" font-weight="700" fill="var(--f-dotT)" font-family="Prompt,sans-serif">${i + 1}</text></g>`; });
    return `<svg viewBox="${vb.join(' ')}" role="img" aria-label="ภาพสาธิตท่า ${ex.th}"><rect x="-400" y="180" width="1100" height="80" fill="var(--f-floor)"/><ellipse cx="${f1(ex.view === 'front' ? 130 : (J.hip[0] + J.sh[0]) / 2)}" cy="181" rx="62" ry="3.4" fill="var(--f-shade)"/>${o}${m}</svg>`;
  }
  const still = (ex, i = ex.key ?? 1, pts) => svg(ex, ex.F[i % ex.F.length], pts);
  return { at, svg, still, total };
})();
if (typeof module !== 'undefined') module.exports = Fig;
