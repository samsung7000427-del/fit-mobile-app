// แผนที่กล้ามเนื้อ เหรียญรางวัล และรูปสรุปสำหรับแชร์
const Body = (() => {
  // วาดครึ่งขวาแล้วสะท้อนเป็นครึ่งซ้าย (แกนกลาง x=0)
  const limb = (a, b, c, d, r1, r2) => { const l = Math.hypot(c - a, d - b), nx = -(d - b) / l, ny = (c - a) / l; return `M${a + nx * r1} ${b + ny * r1}L${c + nx * r2} ${d + ny * r2}A${r2} ${r2} 0 0 0 ${c - nx * r2} ${d - ny * r2}L${a - nx * r1} ${b - ny * r1}A${r1} ${r1} 0 0 0 ${a + nx * r1} ${b + ny * r1}Z`; };
  const base = ['M0 26L5 27C7 33 20 32 25 39C27 44 23 52 21 60C19 72 15.5 80 15.5 88C16 96 19 101 19 108L0 114Z', limb(25, 43, 30, 72, 6.6, 5), limb(30, 72, 35, 99, 5, 3.2), limb(35.4, 100, 36.6, 107, 3.4, 3), limb(10, 112, 11.5, 150, 10, 7), limb(11.5, 150, 12, 188, 7, 4), limb(12, 190, 15, 194, 4, 3.4)];
  const F = {
    sh: ['M15 34C22 33 29 37 29.5 45C29.5 50 26 52 23.6 50C22.6 44 19.5 40 15 38Z'], chest: ['M1 37.5C8 35.5 16 38 21.5 43.5C21.5 52 14 57 7 56C3 55 1 53 1 50Z'], bi: [limb(26.6, 54, 29.4, 68, 4.3, 3.6)],
    abs: ['M1 59H7.4V66.6H1Z', 'M1 68.2H7.4V75.8H1Z', 'M1 77.4H7.4V85H1Z', 'M1 86.6H7.4C7.4 93 5 99 1 103Z'], obl: ['M9.4 59C13 59 17 58 19 55C18 68 14 78 14 88C14 94 14 97 12 100C9 92 9 70 9.4 59Z'],
    hipf: ['M9 103C12 100 16 99 17.6 103L17 109L7 110Z'], quad: ['M2.6 116C8 111 17 110 19.4 118C21 132 18 144 15.4 150C11 152 7.4 150 6 146C4 136 2 125 2.6 116Z']
  };
  const B = {
    back: ['M.8 29C4 31 8 34 14 36C19 40 21 46 20.4 55C18 66 12 76 .8 82Z'], sh: F.sh, tri: [limb(26.4, 53, 29.4, 68, 4.4, 3.4)], low: ['M.8 84.5C6 81 11 78 13.6 75.5C13.4 84 13.4 90 14.4 95C9 96 4 97 .8 99Z'],
    glute: ['M.8 101C6 98 15 97 18.4 103C20.4 112 16 119 9 120C4 120 .8 117 .8 113Z'], ham: ['M3.6 122.5C9 122.5 15 121 19.4 117C20.4 130 18 142 16 149L7 149C5 140 3.6 131 3.6 122.5Z'], calf: ['M5.8 153C9 151 15 151 17.4 155C19 164 16 172 14 178L10 178C7 170 4.8 161 5.8 153Z']
  };
  const VAR = { base: 'var(--b0)', idle: 'var(--b1)', lv: ['#ffc2a8', '#ff8f60', '#fc4c02', '#c93a00'] };
  const lvl = n => n >= 12 ? 3 : n >= 7 ? 2 : n >= 3 ? 1 : 0;
  function map(sets, col = VAR, flat) { // sets: {กล้ามเนื้อ: จำนวนเซ็ต}  flat = แค่ใช้/ไม่ใช้
    const one = (g, x) => { const half = base.map(d => `<path d="${d}" fill="${col.base}"/>`).join('') + Object.entries(g).map(([m, ds]) => ds.map(d => `<path d="${d}" fill="${sets[m] ? flat ? '#fc4c02' : col.lv[lvl(sets[m])] : col.idle}"/>`).join('')).join(''); return `<g transform="translate(${x} 0)"><ellipse cx="0" cy="13" rx="8.6" ry="10.6" fill="${col.base}"/><g>${half}</g><g transform="scale(-1 1)">${half}</g></g>`; };
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 184 200" role="img" aria-label="แผนที่กล้ามเนื้อ ด้านหน้าและด้านหลัง">${one(F, 44)}${one(B, 140)}</svg>`;
  }
  const add = (o, id, n) => { EX.m[id].mus.forEach((m, i) => o[m] = (o[m] || 0) + n * (i ? .5 : 1)); return o; };
  const ofItems = its => its.reduce((o, i) => add(o, i.id, i.sets), {});
  const ofLogs = ls => ls.reduce((o, l) => (l.ex || []).reduce((q, x) => add(q, x.id, x.sets.length), o), {});

  // ---- เหรียญ ----
  const K = { s: ['ฝึกครบ', 'ครั้ง'], w: ['ครบเป้า', 'สัปดาห์ติดกัน'], v: ['ยกรวม', 'ตัน'], p: ['ทำลายสถิติ', 'ครั้ง'] };
  const LIST = [['s', 1], ['s', 5], ['w', 2], ['v', 1], ['p', 1], ['s', 10], ['v', 5], ['w', 4], ['p', 10], ['s', 25], ['v', 20], ['w', 8], ['s', 50], ['v', 50], ['p', 25], ['w', 12], ['s', 100], ['v', 100]];
  function score(logs, target, now) {
    const w = Logic.weeks(logs, target, now, 260); let r = 0, bw = 0; for (const x of w) { r = x.n >= target ? r + 1 : 0; bw = Math.max(bw, r); }
    return { s: logs.length, w: bw, v: logs.reduce((a, l) => a + (l.ex || []).reduce((b, x) => b + x.sets.reduce((c, q) => c + (q.kg || 0) * q.r, 0), 0), 0) / 1000, p: Object.values(Logic.prs(logs)).reduce((a, x) => a + x.n - 1, 0) };
  }
  const badges = sc => LIST.map(([k, n]) => ({ k, n, on: sc[k] >= n, pct: Math.min(1, sc[k] / n), have: sc[k], name: `${K[k][0]} ${n} ${K[k][1]}` }));
  const poly = (n, r1, r2, o = 0) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI - Math.PI / 2 + o, r = i % 2 ? r2 : r1; return (50 + r * Math.cos(a)).toFixed(1) + ' ' + (50 + r * Math.sin(a)).toFixed(1); }).join('L');
  const SHAPE = { s: `<circle cx="50" cy="50" r="45"/>`, w: `<path d="M50 4L90 18V52C90 74 72 89 50 97C28 89 10 74 10 52V18Z"/>`, v: `<path d="M${poly(6, 47, 47)}Z" stroke-linejoin="round" stroke-width="6"/>`, p: `<path d="M${poly(24, 48, 41)}Z"/>` };
  function medal(b) {
    const c = b.on ? { s: ['#fc4c02', '#c93a00'], w: ['#242428', '#fc4c02'], v: ['#e8a200', '#a86f00'], p: ['#d9d9e2', '#85858f'] }[b.k] : ['var(--b0)', 'var(--b1)'], t = b.on ? b.k === 'p' ? '#242428' : '#fff' : 'var(--mute)';
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="${c[0]}" stroke="${c[0]}">${SHAPE[b.k]}</g><g transform="translate(9 9) scale(.82)" fill="none" stroke="${c[1]}" stroke-width="3.4">${SHAPE[b.k].replace(/stroke-width="6"/, '')}</g>${b.on ? `<path d="M22 30C30 16 48 11 62 14" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="4" stroke-linecap="round"/>` : ''}<text x="50" y="${b.n > 99 ? 59 : 62}" text-anchor="middle" fill="${t}" style="font:700 ${b.n > 99 ? 27 : 35}px Prompt,sans-serif">${b.n}</text></svg>`;
  }

  // ---- รูปสรุปขนาด 1080×1350 ----
  async function poster({ name, date, stats, sets, pr }) {
    const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d'), T = (t, x, y, f, col = '#fff', al = 'left') => { g.font = f; g.fillStyle = col; g.textAlign = al; g.fillText(t, x, y); };
    try { await Promise.all(['700 60px Prompt', '500 32px "IBM Plex Sans Thai"'].map(f => document.fonts.load(f, 'กA1'))); } catch { }
    g.fillStyle = '#1b1b1f'; g.fillRect(0, 0, 1080, 1350); g.lineWidth = 3;
    for (const [r, f] of [[520, '#222227'], [440, '#27272d'], [150, '#1f1f24']]) { g.beginPath(); g.arc(540, 640, r, 0, 7); g.fillStyle = f; g.fill(); g.strokeStyle = '#34343b'; g.stroke(); }
    const svg = map(sets, { base: '#4a4a54', idle: '#5d5d69', lv: VAR.lv }, true).replace('<svg', '<svg width="782" height="850"');
    await new Promise((ok, no) => { const i = new Image(); i.onload = () => { g.drawImage(i, 149, 250, 782, 850); ok(); }; i.onerror = no; i.src = 'data:image/svg+xml,' + encodeURIComponent(svg); });
    let fs = 76; do g.font = `700 ${fs}px Prompt,sans-serif`; while (g.measureText(name).width > 930 && (fs -= 4) > 40); T(name, 75, 140, g.font); T(date + (pr ? ` · สถิติใหม่ ${pr} ท่า` : ''), 75, 200, '500 34px "IBM Plex Sans Thai",sans-serif', '#b9b9c4');
    stats.forEach(([n, l, u = ''], i) => { const x = 75 + i * 320; T(String(n), x, 1235, '700 88px Prompt,sans-serif'); const w = g.measureText(String(n)).width; if (u) T(u, x + w + 12, 1235, '600 32px Prompt,sans-serif'); T(l, x, 1285, '500 32px "IBM Plex Sans Thai",sans-serif', '#b9b9c4'); });
    g.fillStyle = '#fc4c02'; g.fillRect(0, 1332, 1080, 18); return new Promise(r => c.toBlob(r, 'image/png'));
  }
  return { map, ofItems, ofLogs, score, badges, medal, poster };
})();
