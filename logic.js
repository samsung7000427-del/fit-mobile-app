// ตรรกะล้วน ไม่แตะหน้าจอ: จัดโปรแกรม เพิ่มความหนัก สถิติ
const Logic = (() => {
  const M = EX.m, DAY = 864e5;
  const GOALS = {
    fat: { th: 'ลดไขมัน', sets: 3, lo: 10, hi: 15, rest: 45 }, muscle: { th: 'เพิ่มกล้าม', sets: 3, lo: 8, hi: 12, rest: 75 },
    strength: { th: 'เพิ่มความแข็งแรง', sets: 4, lo: 5, hi: 8, rest: 120 }, endure: { th: 'เพิ่มความอึด', sets: 3, lo: 15, hi: 20, rest: 40 }, health: { th: 'สุขภาพทั่วไป', sets: 3, lo: 8, hi: 12, rest: 60 }
  };
  const LEVELS = { 1: 'มือใหม่', 2: 'ระดับกลาง', 3: 'ระดับสูง' }, EQS = { none: 'ไม่มีเลย', db: 'ดัมเบล', gym: 'ยิมเต็มรูปแบบ' }, CARE = { knee: 'เข่า', back: 'หลัง', sh: 'ไหล่' };
  const RANK = { none: 0, db: 1, gym: 2 };
  // แต่ละวันฝึก: ลำดับรูปแบบการเคลื่อนไหว เรียงจากสำคัญที่สุด (เวลาน้อยตัดท้ายออก)
  const DAYS = {
    fa: ['ทั้งตัว A', 'squat hpush hpull hinge core side biceps calf'], fb: ['ทั้งตัว B', 'hinge vpush vpull lunge hpush core triceps calf'], fc: ['ทั้งตัว C', 'lunge hpush hpull ham vpull core side triceps'],
    ua: ['ท่อนบน A', 'hpush hpull vpush vpull biceps triceps side core'], ub: ['ท่อนบน B', 'vpull vpush hpull hpush triceps biceps core side'],
    la: ['ท่อนล่าง A', 'squat hinge lunge calf core quad ham core'], lb: ['ท่อนล่าง B', 'hinge squat ham lunge core calf hinge core'],
    ps: ['วันดัน (อก ไหล่ หลังแขน)', 'hpush vpush hpush side triceps core core'], pl: ['วันดึง (หลัง หน้าแขน)', 'vpull hpull hinge biceps hpull core core'], lg: ['วันขา', 'squat hinge lunge ham quad calf core']
  };
  const split = d => d <= 2 ? ['fa', 'fb'] : d === 3 ? ['fa', 'fb', 'fc'] : d === 4 ? ['ua', 'la', 'ub', 'lb'] : ['ps', 'pl', 'lg'];
  const splitName = d => d <= 3 ? 'Full Body ฝึกทั้งตัวทุกครั้ง' : d === 4 ? 'Upper / Lower สลับท่อนบนกับท่อนล่าง' : 'Push / Pull / Legs แยกวันดัน ดึง ขา';
  const FOCUS = { full: ['ทั้งตัว', DAYS.fa[1]], upper: ['ท่อนบน', DAYS.ua[1]], lower: ['ท่อนล่าง', DAYS.la[1]], push: ['ดัน', DAYS.ps[1]], pull: ['ดึง', DAYS.pl[1]], core: ['แกนกลาง', 'core core core core core'] };
  // ---- InBody: แปลงผลวัดเป็นการปรับแผน ----
  let ctx = null; const JUMP = ['jack', 'highknee', 'jsquat', 'burpee'], UP = ['hpush', 'vpush', 'hpull', 'vpull'], LOW = ['squat', 'hinge', 'lunge'];
  const DAYS_UP = { fa: 'hpush squat hpull hinge core side biceps triceps', fb: 'vpull hinge vpush lunge core hpush triceps', fc: 'hpull lunge hpush ham core vpush biceps side' };
  const fatKg = r => r.kg * r.pbf / 100, avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  function read(recs) { // ใช้ผลล่าสุด ส่วนรายส่วนใช้ครั้งล่าสุดที่มีข้อมูล
    if (!recs.length) return null; const r = recs[recs.length - 1], g = [...recs].reverse().find(x => x.seg), hi = r.sex === 'f' ? 28 : 20, o = { r, hi, fat: r.pbf > hi || (r.vf || 0) >= 10, low: r.pbf >= hi + 10, emph: null, side: null };
    if (g) { const s = g.seg, u = avg([s.la, s.ra, s.tr]), l = avg([s.ll, s.rl]); o.seg = s; o.up = u; o.lo = l; if (u < l - 5) o.emph = 'up'; else if (l < u - 5) o.emph = 'low'; if (Math.abs(s.la - s.ra) >= 6) o.side = 'แขน'; else if (Math.abs(s.ll - s.rl) >= 6) o.side = 'ขา'; }
    const old = [...recs].reverse().find(x => r.t - x.t >= 21 * DAY); if (old) o.d = { t: old.t, fat: fatKg(r) - fatKg(old), smm: r.smm - old.smm, kg: r.kg - old.kg }; return o;
  }
  const setBody = x => { ctx = x; };
  const walkGoal = (x, t0, now) => { if (!x) return 0; const w = Math.floor((now - t0) / DAY / 7), b = w < 4 ? 100 : w < 8 ? 140 : 180; return x.fat ? b : 75; };
  const okEx = (e, p) => !(ctx?.low && JUMP.includes(e.id)) && RANK[e.eq] <= RANK[p.eq] && e.lv <= p.level && !e.avoid.some(a => p.care.includes(a));
  const work = e => e.k === 't' ? 40 : e.uni ? 75 : 40;

  function scheme(e, p, main) {
    const g = GOALS[p.goal]; let { sets, lo, hi, rest } = g;
    if (p.level === 1) sets = Math.min(sets, 3); if (p.level === 3) sets = Math.min(5, sets + 1);
    if (!main || ['side', 'biceps', 'triceps', 'calf', 'core', 'quad', 'ham'].includes(e.pat)) { if (p.goal === 'strength') { lo = 8; hi = 12; sets = 3; } rest = Math.min(rest, 60); }
    if (p.goal === 'strength' && e.k === 'r') { lo = 8; hi = 12; rest = Math.min(rest, 90); }
    if (e.k === 't') { lo = 20; hi = p.level === 1 ? 40 : 60; }
    return { id: e.id, sets, lo, hi, rest };
  }
  const cost = it => 45 + it.sets * (work(M[it.id]) + it.rest);
  const warmSec = min => min <= 10 ? 60 : min <= 20 ? 90 : 150;
  const minutes = items => Math.round((items.reduce((s, i) => s + cost(i), 0)) / 60);

  // เลือกท่าตามรูปแบบ อุปกรณ์ ระดับ และส่วนที่ต้องระวัง จนเต็มเวลา
  function build(pats, p, min, seed = 0, swaps = {}) {
    const used = new Set(), items = []; let left = min * 60 - warmSec(min);
    const base = pats.split(' '), pool = pats.startsWith('core') ? base : [...base, 'core', 'hinge', 'squat', 'hpull', 'calf', 'core'];
    for (const [i, pat] of pool.entries()) {
      if (i >= base.length && left < 480) break;
      const c = EX.list.filter(e => e.pat === pat && !used.has(e.id) && !e.alt && okEx(e, p)); if (!c.length) continue;
      c.sort((a, b) => RANK[b.eq] - RANK[a.eq] || (p.level > 1 ? b.lv - a.lv : a.lv - b.lv));
      const top = c.filter(e => e.eq === c[0].eq && (pat === 'core' || pat === 'cardio' || e.lv === c[0].lv)); let e = top[(seed + i) % top.length];
      const sw = swaps[e.id]; if (sw && M[sw] && !used.has(sw) && okEx({ ...M[sw], lv: 1 }, p)) e = M[sw];
      const it = scheme(e, p, i < 4); if (ctx?.emph && (ctx.emph === 'up' ? UP : LOW).includes(e.pat)) it.sets = Math.min(5, it.sets + 1); if (min <= 10) it.sets = 2;
      if (cost(it) > left && items.length >= 2) { if (it.sets > 2) it.sets = 2; if (cost(it) > left) break; }
      used.add(e.id); items.push(it); left -= cost(it);
    }
    for (let r = 0; r < 2; r++) for (const it of items) { if (ctx?.emph && [...UP, 'side', 'biceps', 'triceps'].includes(M[it.id].pat) && it.sets >= 4) continue; const c = work(M[it.id]) + it.rest; if (min > 10 && left > c && it.sets < 5) { it.sets++; left -= c; } }
    return items;
  }
  const cust = S => !!(S.planOn && S.plan?.some(d => d.items.length));
  const seq = S => cust(S) ? S.plan.flatMap((d, i) => d.items.length ? ['c' + i] : []) : split(S.profile.days);
  const dayKey = (S, i) => { const q = seq(S); return q[((i % q.length) + q.length) % q.length]; };
  // แผนที่สร้างเองใช้ท่าตามที่ตั้งไว้ ถ้าเลือกเวลาสั้นลงจะตัดท่าท้ายๆ ออก
  function planDay(S, key, min) {
    if (key[0] === 'c') { const d = S.plan[+key.slice(1)], items = d.items.map(i => ({ ...i })); while (min && items.length > 1 && minutes(items) + warmSec(min) / 60 > min + 2) items.pop(); return { key, name: d.name, items }; }
    return { key, name: DAYS[key][0], items: build(ctx?.emph === 'up' && DAYS_UP[key] || DAYS[key][1], S.profile, min || S.profile.time, Object.keys(DAYS).indexOf(key), S.swaps || {}) };
  }

  const d0 = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d; };
  const monday = t => { const d = d0(t); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d; };
  const wk = t => { const d = monday(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const gapDays = (logs, now) => logs.length ? Math.round((d0(now) - d0(logs[logs.length - 1].t)) / DAY) : null;
  const uniqDays = ls => new Set(ls.map(l => +d0(l.t))).size;

  const history = (logs, id) => logs.flatMap(l => (l.ex || []).filter(x => x.id === id && x.sets.length).map(x => ({ t: l.t, feel: l.feel, sets: x.sets, hi: x.hi, lo: x.lo })));
  const fmt = n => String(Math.round(n * 100) / 100);
  const unit = e => e.k === 't' ? 'วินาที' : 'ครั้ง';
  // เสนอน้ำหนัก/จำนวนครั้งของวันนี้จากครั้งก่อน
  function suggest(logs, it, cfg, now) {
    const e = M[it.id], H = history(logs, it.id), step = e.bar || e.eq === 'gym' ? (cfg.bar || 2.5) : (cfg.db || 2), rd = n => Math.max(e.bar && e.kg >= 20 ? 20 : step, Math.round(n / step) * step);
    if (!H.length) return { kg: e.k === 'w' ? e.kg : 0, r: e.k === 't' ? it.lo : it.lo, msg: e.k === 'w' ? 'ครั้งแรก ลองน้ำหนักเบาก่อน ควรเหลือแรงอีก 2–3 ครั้ง' : 'ครั้งแรก เอาฟอร์มให้ถูกก่อน', dir: 0 };
    const last = H[H.length - 1], kg = Math.max(...last.sets.map(s => s.kg || 0)), rs = last.sets.filter(s => (s.kg || 0) === kg).map(s => s.r), min = Math.min(...rs), prev = `${last.sets.length}×${min === Math.max(...rs) ? min : min + '–' + Math.max(...rs)}`;
    const gap = Math.round((d0(now) - d0(last.t)) / DAY), all = last.sets.length >= Math.min(it.sets, 3) && last.sets.every(s => s.r >= it.hi && (s.kg || 0) === kg);
    const bad = h => h.sets.filter(s => s.r < it.lo).length > h.sets.length / 2;
    if (e.k === 'w') {
      if (gap >= 14) return { kg: rd(kg * .85), r: it.lo, msg: `ห่างไป ${gap} วัน เริ่มเบาลงหน่อยแล้วค่อยกลับมาที่ ${fmt(kg)} กก.`, dir: -1 };
      if (all && last.feel !== 'hard') return { kg: kg + step, r: it.lo, msg: `ครั้งก่อนทำ ${prev} ครบที่ ${fmt(kg)} กก. ครั้งนี้ลอง ${fmt(kg + step)} กก.`, dir: 1 };
      if (bad(last) && H.length > 1 && bad(H[H.length - 2]) && kg > step) return { kg: rd(kg * .9), r: it.lo, msg: `สองครั้งล่าสุดยังไม่ถึง ${it.lo} ครั้ง ลดน้ำหนักลงเพื่อให้ฟอร์มดี`, dir: -1 };
      if (all) return { kg, r: it.hi, msg: 'ครั้งก่อนทำครบแต่รู้สึกหนัก ใช้น้ำหนักเดิมอีกครั้ง', dir: 0 };
      return { kg, r: Math.max(it.lo, Math.min(it.hi, min + 1)), msg: `ครั้งก่อน ${prev} ที่ ${fmt(kg)} กก. วันนี้ลองเพิ่มอีก 1 ครั้งต่อเซ็ต`, dir: 0 };
    }
    const add = e.k === 't' ? 5 : 1;
    if (gap >= 14) return { kg: 0, r: Math.max(e.k === 't' ? 15 : 5, Math.round(min * .8)), msg: `ห่างไป ${gap} วัน เริ่มเบาลงหน่อย`, dir: -1 };
    if (all && e.next) return { kg: 0, r: min + add, msg: `ทำ ${prev} ครบแล้ว พร้อมลองท่าที่ยากขึ้น`, dir: 1, next: e.next };
    if (last.feel === 'hard') return { kg: 0, r: min, msg: `ครั้งก่อนหนักไป ทำเท่าเดิมที่ ${min} ${unit(e)}`, dir: 0 };
    return { kg: 0, r: min + add, msg: `ครั้งก่อน ${prev} ${unit(e)} วันนี้ลองเพิ่มเป็น ${min + add}`, dir: 1 };
  }
  // ค่าที่ดีที่สุดของท่า: น้ำหนักก่อน แล้วจำนวนครั้ง
  const best = (e, sets) => sets.reduce((b, s) => !b || (s.kg || 0) > (b.kg || 0) || ((s.kg || 0) === (b.kg || 0) && s.r > b.r) ? s : b, null);
  function prs(logs) { const o = {}; for (const l of logs) for (const x of l.ex || []) { const e = M[x.id]; if (!e || !x.sets.length) continue; const b = best(e, x.sets), c = o[x.id]; if (!c || best(e, [c, b]) === b && (b.kg !== c.kg || b.r !== c.r)) o[x.id] = { ...b, t: l.t, n: (c?.n || 0) + 1 }; } return o; }
  function newPrs(before, log) { const p = prs(before); return (log.ex || []).filter(x => x.sets.length && p[x.id]).map(x => ({ id: x.id, b: best(M[x.id], x.sets), old: p[x.id] })).filter(q => q.b.kg > q.old.kg || (q.b.kg === q.old.kg && q.b.r > q.old.r)); }
  function weeks(logs, target, now, n = 8) { // จัดกลุ่มตามสัปดาห์รอบเดียว ไม่วนซ้ำทุกสัปดาห์
    const by = {}; for (const l of logs) (by[wk(l.t)] ||= new Set()).add(+d0(l.t));
    const out = [], m = monday(now); for (let i = n - 1; i >= 0; i--) { const d = new Date(m); d.setDate(d.getDate() - 7 * i); out.push({ d, n: by[wk(d)]?.size || 0 }); } return out;
  }
  function streak(logs, target, now) { // สัปดาห์ต่อเนื่องที่ครบเป้า สัปดาห์นี้ที่ยังไม่จบไม่ทำให้ขาด
    const w = weeks(logs, target, now, 260); let s = 0, i = w.length - 1; if (w[i].n >= target) s++; for (i--; i >= 0 && w[i].n >= target; i--) s++; return s;
  }
  const defDays = n => ({ 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 5, 6], 6: [1, 2, 3, 4, 5, 6] })[n];

  // ---- ช่วงเวลา ----
  function interval({ work: w, rest: r, rounds, ids, ready = 10, sets = 1, between = 60 }) {
    const ph = []; if (ready) ph.push({ k: 'ready', d: ready, id: ids[0] }); let n = 0;
    for (let s = 0; s < sets; s++) { for (let i = 0; i < rounds; i++) { const id = ids[n % ids.length]; n++; ph.push({ k: 'work', d: w, id, n, of: rounds * sets }); const nx = ids[n % ids.length]; if (r && i < rounds - 1) ph.push({ k: 'rest', d: r, id: nx }); } if (s < sets - 1) ph.push({ k: 'rest', d: between, id: ids[n % ids.length] }); }
    return ph;
  }
  const phaseAt = (ph, sec) => { let x = sec; for (let i = 0; i < ph.length; i++) { if (x < ph[i].d) return { i, left: ph[i].d - x }; x -= ph[i].d; } return null; };
  const cardio = (p, seed = 0, n = 4) => { const c = EX.list.filter(e => e.pat === 'cardio' && okEx(e, p)); c.sort((a, b) => (p.level > 1 ? b.lv - a.lv : a.lv - b.lv)); return Array.from({ length: Math.min(n, c.length) }, (_, i) => c[(i + seed) % c.length].id); };
  const warmIds = (p, min) => ['march', 'armraise', 'catcow', okEx(M.squat, p) && !p.care.includes('knee') ? 'squat' : 'bridge', 'sidebend'].slice(0, min <= 10 ? 2 : min <= 20 ? 3 : 5);
  const stretchIds = (p, n = 6) => EX.list.filter(e => e.pat === 'stretch' && okEx(e, p)).map(e => e.id).filter(x => x !== 'armraise').slice(0, n);
  const alts = (id, p) => EX.list.filter(e => e.pat === M[id].pat && e.id !== id && okEx({ ...e, lv: Math.min(e.lv, p.level + 1) - 1 }, p) && RANK[e.eq] <= RANK[p.eq]);
  return { read, setBody, walkGoal, fatKg, cust, GOALS, LEVELS, EQS, CARE, DAYS, FOCUS, split, splitName, okEx, build, seq, dayKey, planDay, minutes, warmSec, scheme, suggest, history, best, prs, newPrs, weeks, streak, defDays, interval, phaseAt, cardio, warmIds, stretchIds, alts, d0, monday, wk, gapDays, uniqDays, fmt, unit };
})();
if (typeof module !== 'undefined') module.exports = Logic;
