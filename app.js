{
const $ = (q, r = document) => r.querySelector(q), app = $('#app'), nav = $('#nav'), dlg = $('#dlg'), M = EX.m, L = Logic;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const TH = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'], dt = t => new Date(t).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' }), mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const KEY = 'fit-system-v1';

// ---------- ข้อมูล ----------
const blank = () => ({ v: 1, at: 0, profile: null, wdays: null, next: 0, swaps: {}, custom: [], plan: null, planOn: false, body: [], walks: [], inOn: true, inAt: 0, bk: 0, bkz: 0, sore: {}, cfg: { sound: true, db: 2, bar: 2.5, timer: { work: 40, rest: 20, rounds: 8, hold: 45, brk: 60 } }, del: [] });
let inb = [], IB = null, S = blank(), logs = [], W = null, I = null, db = null, sync = 'local';
const okLog = l => l && typeof l.id === 'string' && /^[\w-]{1,40}$/.test(l.id) && Number.isFinite(l.t) && (!l.ex || (Array.isArray(l.ex) && l.ex.every(x => M[x.id] && Array.isArray(x.sets) && x.sets.every(s => Number.isFinite(s.r) && Number.isFinite(s.kg || 0)))));
const okIn = r => r && typeof r.id === 'string' && /^[\w-]{1,40}$/.test(r.id) && [r.t, r.kg, r.smm, r.pbf].every(Number.isFinite) && r.kg > 0 && (!r.vf || Number.isFinite(r.vf)) && (!r.seg || ['la', 'ra', 'tr', 'll', 'rl'].every(k => Number.isFinite(r.seg[k])));
const mergeIn = add => { const m = new Map(inb.map(l => [l.id, l])); for (const l of add || []) if (okIn(l)) m.set(l.id, l); inb = [...m.values()].filter(l => !S.del.includes(l.id)).sort((a, b) => a.t - b.t); syncIn(); };
const SORE = 14 * 864e5, soreNow = () => Object.keys(S.sore || {}).filter(k => L.CARE[k] && Date.now() - S.sore[k] < SORE);
const syncIn = () => { L.setMe(S.profile, soreNow()); IB = L.read(inb); L.setBody(S.inOn ? IB : null); if ((IB || S.profile?.age) && S.profile && !S.inAt) { S.inAt = Date.now(); save(); } };
const okMain = m => m && (!m.profile || (L.GOALS[m.profile.goal] && L.EQS[m.profile.eq] && [1, 2, 3].includes(m.profile.level) && [2, 3, 4, 5, 6].includes(m.profile.days) && Array.isArray(m.profile.care) && (!m.profile.health || (Array.isArray(m.profile.health) && m.profile.health.every(h => L.HEALTH[h]))) && ['age', 'cm', 'kg0'].every(k => m.profile[k] == null || Number.isFinite(m.profile[k])))) && (!m.plan || (Array.isArray(m.plan) && m.plan.every(d => Array.isArray(d.items) && d.items.every(i => M[i.id] && [i.sets, i.lo, i.hi, i.rest].every(Number.isFinite))))) && (!m.body || (Array.isArray(m.body) && m.body.every(b => Number.isFinite(b.t))));
const adopt = m => { const b = blank(); S = { ...b, ...m, cfg: { ...b.cfg, ...m.cfg, timer: { ...b.cfg.timer, ...m.cfg?.timer } } }; };
const merge = add => { const m = new Map(logs.map(l => [l.id, l])); for (const l of add) if (okLog(l)) m.set(l.id, l); logs = [...m.values()].filter(l => !S.del.includes(l.id)).sort((a, b) => a.t - b.t); };
let full = false; function local() { try { localStorage.setItem(KEY, JSON.stringify({ S, logs, inb, W, I })); full = false; } catch { if (!full) setTimeout(() => toast('บันทึกลงเครื่องไม่ได้ พื้นที่อาจเต็ม กรุณาสำรองข้อมูล'), 0); full = true; } }
let q = Promise.resolve(), pend = new Set();
function remote(path, val) { if (!db) return; pend.add(path); q = q.then(async () => { try { val ? await db.doc(path).set(JSON.parse(JSON.stringify(val))) : await db.doc(path).delete(); pend.delete(path); sync = 'cloud'; } catch { sync = 'error'; } }); }
function save() { S.at = Date.now(); local(); remote('app/main', S); }
// เปิดข้อมูล: ถ้าชุดล่าสุดเสีย ใช้สำเนาก่อนหน้า (เก็บใหม่วันละครั้ง) และไม่เขียนทับชุดที่เสีย
let rescued = false;
function open1(raw) { const d = JSON.parse(raw); if (!d || !okMain(d.S)) throw 0; adopt(d.S); merge(d.logs || []); mergeIn(d.inb); syncIn(); W = d.W?.items?.every(i => M[i.id]) ? d.W : null; I = d.I?.ph?.every(p => !p.id || M[p.id]) ? d.I : null; }
try {
  const raw = localStorage.getItem(KEY), pv = localStorage.getItem(KEY + '-prev');
  if (raw) try { open1(raw); const day = new Date().toDateString(); if (S.profile && localStorage.getItem(KEY + '-day') !== day) { localStorage.setItem(KEY + '-prev', raw); localStorage.setItem(KEY + '-day', day); } } catch { S = blank(); logs = []; inb = []; W = I = null; localStorage.setItem(KEY + '-bad', raw); if (pv) { open1(pv); rescued = true; } }
} catch { }
async function connect() {
  try {
    db = await window.claude?.use?.('db') || null; if (!db) return;
    const [m, ls, ib] = await Promise.all([db.doc('app/main').get(), db.collection('logs').get(), db.collection('inbody').get()]);
    const r = m.exists ? m.data() : null, had = new Set(ls.docs.map(d => d.id)), empty = !S.profile;
    const del = [...new Set([...S.del, ...(r?.del || [])])];
    if (r && okMain(r) && r.at > S.at) adopt(JSON.parse(JSON.stringify(r))); else if (S.at && (!r || r.at < S.at)) remote('app/main', { ...S, del });
    S.del = del; merge(ls.docs.map(d => d.data())); for (const l of logs) if (!had.has(l.id)) remote('logs/' + l.id, l);
    const hi = new Set(ib.docs.map(d => d.id)); mergeIn(ib.docs.map(d => d.data())); for (const l of inb) if (!hi.has(l.id)) remote('inbody/' + l.id, l);
    sync = 'cloud'; local(); if (empty && S.profile) ob = null; if (!W && !I && !dlg.open) { if (empty || !ob) render(); }
  } catch { sync = 'error'; }
}

// ---------- เสียง / จอไม่ดับ ----------
let ac, lock;
const wake = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch { } try { navigator.wakeLock?.request('screen').then(l => lock = l, () => { }); } catch { } };
const beep = (f = 880, d = .15) => { if (!S.cfg.sound) return; try { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.25, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + d); o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + d); } catch { } };
const buzz = p => { try { navigator.vibrate?.(p); } catch { } };
const toast = t => { $('.toast')?.remove(); const e = document.createElement('div'); e.className = 'toast'; e.setAttribute('role', 'status'); e.textContent = t; document.body.append(e); setTimeout(() => e.remove(), 2600); };

// ---------- ภาพเคลื่อนไหว ----------
const still = matchMedia('(prefers-reduced-motion:reduce)').matches; let speed = 1, playing = !still, clock = 0, lastT = 0;
const stageHTML = (id, pts = 0, ctl = 1) => `<div class="stage cue" data-fig="${id}" data-pts="${pts}"><div class="v">${Fig.still(M[id], undefined, pts)}</div><div class="bot"><output></output>${ctl ? `<div class="ctl"><button data-a="slow" aria-pressed="${speed < 1}">ช้า</button><button data-a="play">${playing ? 'หยุดภาพ' : 'เล่นภาพ'}</button></div>` : ''}</div></div>`;
function frame(now) {
  requestAnimationFrame(frame); if (now - lastT < 32) return; if (playing) clock += Math.min(100, now - lastT) * speed; lastT = now;
  const f = dlg.open ? $('[data-fig]', dlg) : $('[data-fig]', app); if (!f || (!playing && f.dataset.c === String(clock))) return; f.dataset.c = clock;
  const e = M[f.dataset.fig], r = Fig.at(e, clock); f.firstChild.innerHTML = Fig.svg(e, r.P, +f.dataset.pts); const o = $('output', f); if (o.textContent !== r.l) o.textContent = r.l;
}
requestAnimationFrame(frame);
const thumb = id => `<span class="th">${Fig.still(M[id])}</span>`;
const mus = e => e.mus.map(m => MUS[m]).join(' · ');
const repTxt = it => `${it.sets} เซ็ต × ${it.lo}–${it.hi} ${L.unit(M[it.id])}${M[it.id].uni ? ' ต่อข้าง' : ''}`;
const kgTxt = e => e.bar ? 'กก. (รวมบาร์)' : e.one || e.eq === 'gym' && e.prop?.db !== 'pair' ? 'กก.' : 'กก. ต่อข้าง';

// ---------- สถานะหน้าจอ ----------
const TABS = [['today', 'วันนี้', '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>'], ['train', 'เลือกฝึก', '<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>'], ['plan', 'แผน', '<path d="M4 5h16v16H4zM4 10h16M8 3v4M16 3v4"/>'], ['moves', 'ท่าฝึก', '<circle cx="12" cy="5" r="2.5"/><path d="M4 10l8 1 8-1M12 11v5M12 16l-4 6M12 16l4 6"/>'], ['progress', 'ก้าวหน้า', '<path d="M4 20V4M4 20h16M8 15l4-5 3 3 5-7"/>']];
const hashTab = () => TABS.find(t => '#' + t[0] === location.hash)?.[0] || 'today';
let tab = hashTab(), min = null, mode = 'gym', focus = 'full', sel = [], filt = 'all', exSel = null, ob = null, quick = null, done = null;
addEventListener('hashchange', () => { if (!W && !I) { tab = hashTab(); render(); scrollTo(0, 0); } });
const P = () => S.profile, setMin = () => min || P().time;
const today = () => { const p = L.planDay(S, L.dayKey(S, S.next), L.cust(S) ? min : setMin()); return p; };
const doneToday = () => logs.filter(l => +L.d0(l.t) === +L.d0(Date.now()));

const chips = (name, opts, val, multi) => `<div class="row" role="group">${opts.map(([v, t]) => `<button class="chip" data-a="${name}" data-v="${v}" aria-pressed="${multi ? val.includes(v) : String(val) === String(v)}">${t}</button>`).join('')}</div>`;
const list = (items, swap) => items.map((it, i) => { const e = M[it.id], s = L.suggest(logs, it, S.cfg, Date.now()); return `<div style="position:relative"><button class="ex" data-a="info" data-v="${it.id}" ${swap ? `data-i="${i}"` : ''}>${thumb(it.id)}<span><b>${e.th}</b><small>${repTxt(it)}${s.kg ? ` · <span class="nb">${L.fmt(s.kg)} ${kgTxt(e)}</span>` : ''}</small><small>${mus(e)}</small></span><svg class="go2" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>`; }).join('');

const vol = x => (x.ex || []).reduce((a, e) => a + e.sets.reduce((b, q) => b + (q.kg || 0) * q.r, 0), 0), nset = x => (x.ex || []).reduce((a, e) => a + e.sets.length, 0);
const top = (h, p = '', r = '') => `<header class="top"><div><h1>${h}</h1>${p ? `<p>${p}</p>` : ''}</div>${r}</header>`;
const AR = '<svg class="go2" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
const seg = (name, opts, val) => `<div class="seg" role="group">${opts.map(([v, t]) => `<button data-a="${name}" data-v="${v}" aria-pressed="${String(val) === String(v)}">${t}</button>`).join('')}</div>`;
const mins = () => seg('min', [10, 20, 30, 45, 60].map(n => [n, n]), setMin());
const FLAME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2c1 4 6 6 6 12a7 7 0 0 1-14 0c0-3 2-5 3-7 1 2 2 3 3 3 1-3 0-5 2-8z"/></svg>';
const musBars = (o, n = 6) => { const a = Object.entries(o).sort((x, y) => y[1] - x[1]).slice(0, n), mx = a[0]?.[1] || 1; return `<div class="mb">${a.map(([m, v]) => `<span><div><b>${MUS[m]}</b><span class="mute">${L.fmt(v)} เซ็ต</span></div><i style="width:${v / mx * 100}%"></i></span>`).join('')}</div>`; };
const ringSvg = (pct, id) => `<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="54"/><circle id="${id}" cx="60" cy="60" r="54" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 - pct * 100}"/></svg>`;
const stats = (a, c = '') => `<div class="st ${c}">${a.map(([n, t, u = '']) => `<div><span class="num">${n}${u ? ` <small>${u}</small>` : ''}</span>${t}</div>`).join('')}</div>`;
const pregTxt = '<p>ท่าหลายท่าในแอพนี้ไม่ได้ออกแบบสำหรับคนตั้งครรภ์หรือเพิ่งคลอด แอพจึงไม่จัดโปรแกรมให้ การออกกำลังกายช่วงนี้มักทำได้และมีประโยชน์ แต่ควรให้แพทย์หรือผดุงครรภ์ช่วยเลือกแบบที่เหมาะกับคุณ</p><p class="mute">ยังใช้ดูท่า จับเวลา และบันทึกน้ำหนักตัวได้ เมื่อพร้อมแล้วแก้คำตอบได้ที่หน้าแผน</p>';
let obs = 0, seen = new Set();
const OB = [
  ['goal', 'อยากได้อะไรจากการฝึก', 'ใช้กำหนดจำนวนครั้ง เซ็ต และเวลาพัก', [['muscle', 'เพิ่มกล้าม', 'กล้ามเนื้อใหญ่และชัดขึ้น', 'curl'], ['fat', 'ลดไขมัน', 'พักสั้น เหนื่อยต่อเนื่อง', 'box'], ['strength', 'เพิ่มความแข็งแรง', 'ยกหนักขึ้น จำนวนครั้งน้อย', 'deadlift'], ['endure', 'เพิ่มความอึด', 'จำนวนครั้งมาก ทนขึ้น', 'march'], ['health', 'สุขภาพทั่วไป', 'แข็งแรง คล่องตัว ไม่หักโหม', 'birddog']]],
  ['level', 'ตอนนี้ฝึกมาแค่ไหน', 'เลือกตามจริง ปรับทีหลังได้', [[1, 'มือใหม่', 'เพิ่งเริ่ม หรือหยุดไปนาน', 'incpush'], [2, 'ระดับกลาง', 'ฝึกสม่ำเสมอมาหลายเดือน', 'pushup'], [3, 'ระดับสูง', 'ฝึกมาเป็นปี ฟอร์มมั่นคง', 'bsquat']]],
  ['days', 'สัปดาห์หนึ่งฝึกได้กี่วัน', 'เลือกจำนวนที่ทำได้จริง น้อยแต่ครบดีกว่าเยอะแล้วขาด', [[2, 'วัน', 'ฝึกทั้งตัว'], [3, 'วัน', 'ฝึกทั้งตัว'], [4, 'วัน', 'สลับท่อนบนกับท่อนล่าง'], [5, 'วัน', 'ดัน ดึง ขา'], [6, 'วัน', 'ดัน ดึง ขา สองรอบ']]],
  ['time', 'ครั้งละกี่นาที', 'วันไหนยุ่ง ย่อเหลือ 10 นาทีได้จากหน้าแรก', [[20, 'นาที', '3–4 ท่า'], [30, 'นาที', '4–5 ท่า'], [45, 'นาที', '5–7 ท่า'], [60, 'นาทีขึ้นไป', '6–8 ท่า']]],
  ['eq', 'มีอุปกรณ์อะไรบ้าง', '', [['none', 'ไม่มีเลย', 'ใช้น้ำหนักตัว โต๊ะ และเก้าอี้', 'pushup'], ['db', 'ดัมเบล', 'ฝึกที่บ้านหรือห้องเล็ก', 'goblet'], ['gym', 'ยิมเต็มรูปแบบ', 'บาร์เบล เคเบิล และเครื่อง', 'pulldown']]]
];
const safeNote = p => { const g = L.guard(p); if (!g.gentle && !g.old) return ''; return `<section class="card warn2"><h3>${g.gentle ? 'จัดเป็นแบบเบาให้แล้ว' : 'ปรับให้เหมาะกับวัยแล้ว'}</h3><p>${g.gentle ? 'ท่าพื้นฐาน เซ็ตน้อยลง พักนานขึ้น และไม่มีท่ากระโดด' : 'พักนานขึ้น น้ำหนักเริ่มต้นเบาลง และไม่มีท่ากระโดด'}${g.iso ? ' ไม่มีท่าเกร็งค้างนาน และไม่ควรกลั้นหายใจตอนออกแรง' : ''}</p>${g.stop === 'doc' ? '<p><b>ก่อนฝึกครั้งแรก ให้แพทย์ยืนยันก่อนว่าออกกำลังกายได้</b></p>' : p.health?.includes('ill') ? '<p>ถามแพทย์หรือเภสัชกรเรื่องยากับการออกกำลังกายด้วย โดยเฉพาะถ้าใช้ยาลดน้ำตาล</p>' : ''}</section>`; };
function gate() { // ยังไม่ให้เริ่มฝึกจนกว่าแพทย์จะยืนยัน
  const st = L.guard(P()).stop; if (!st) return false;
  dlg.innerHTML = `<div class="pad">${st === 'preg' ? `<h2>ยังไม่มีโปรแกรมที่เหมาะกับช่วงนี้</h2>${pregTxt}` : `<h2>ให้แพทย์ยืนยันก่อนเริ่ม</h2><p>คุณตอบว่า: ${P().health.filter(h => h !== 'ill').map(h => L.HEALTH[h]).join(', ')}</p><p>ควรให้แพทย์ประเมินก่อนว่าออกกำลังกายแบบมีแรงต้านได้ไหม และมีข้อจำกัดอะไร</p>${P().health.includes('chest') ? '<div class="warn"><b>ถ้ามีอาการเจ็บแน่นหน้าอก หายใจไม่ออก หรือหน้ามืดตอนนี้</b><p>ให้หยุดทุกอย่างและโทร 1669 ทันที</p></div>' : ''}<button class="go" data-a="okdoc">แพทย์ตรวจแล้ว ให้ออกกำลังกายได้</button>`}<button data-a="close" style="width:100%">ปิด</button></div>`; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; return true;
}
function moreCard() { // ผู้ใช้เดิมที่ยังไม่เคยตอบ / ความเจ็บที่ยังพักอยู่
  const so = soreNow(); return `${!P().age || !P().health ? `<section class="card"><h2>เพิ่มข้อมูลอีก 1 นาที</h2><p>อายุ ร่างกาย และสุขภาพ ใช้ตั้งน้ำหนักเริ่มต้นและความหนักให้เหมาะกับคุณ</p><button class="go" data-a="ob-more">ตอบเพิ่ม 2 หน้า</button></section>` : ''}${so.map(k => `<section class="card warn2"><h3>พักท่าที่ใช้${L.CARE[k]}ถึง ${dt(S.sore[k] + SORE)}</h3><p>${S.planOn ? 'คุณใช้แผนที่สร้างเอง ให้ข้ามท่าที่ทำแล้วเจ็บ' : 'เพราะบอกว่าเจ็บหลังฝึก แอพเปลี่ยนท่าให้แล้ว'}${logs.filter(l => l.pain?.includes(k) && Date.now() - l.t < 28 * 864e5).length > 1 ? ' เจ็บซ้ำจุดเดิมแล้ว ควรให้แพทย์หรือนักกายภาพตรวจ' : ''}</p><button data-a="healed" data-v="${k}">หายแล้ว กลับมาใช้ท่าเดิม</button></section>`).join('')}`;
}
function vSetup() {
  const p = ob, bar = `<div class="segs" style="padding:14px 4px 0">${Array.from({ length: 9 }, (_, i) => `<i style="--p:${i <= obs ? 100 : 0}%"></i>`).join('')}</div><div class="row sp" style="min-height:52px">${obs ? '<button class="lnk" data-a="ob-back">ย้อนกลับ</button>' : '<b style="font:700 18px var(--disp);padding-left:4px">ฝึกเป็นระบบ</b>'}${S.profile ? '<button class="lnk" data-a="ob-cancel">ยกเลิก</button>' : ''}</div>`;
  if (obs < 5) { const [k, t, d, os] = OB[obs]; return `${bar}<h1 style="padding:0 4px">${t}</h1><p class="mute" style="padding:4px 4px 16px">${d}</p><div class="opt">${os.map(([v, a, b, art]) => `<button data-a="ob-${k}" data-v="${v}" aria-pressed="${(S.profile || seen.has(k)) && p[k] === v}">${art ? thumb(art) : `<span class="n num">${v}</span>`}<span>${a}<small>${b}</small></span></button>`).join('')}</div>`; }
  if (obs === 5) return `${bar}<h1 style="padding:0 4px">มีส่วนไหนต้องระวังไหม</h1><p class="mute" style="padding:4px 4px 16px">เลือกได้หลายข้อ แอพจะตัดท่าที่กดส่วนนั้นมากออก</p><section class="card" style="margin-top:0">${chips('ob-care', [...Object.entries(L.CARE), ['no', 'ไม่มี']], p.care.length ? p.care : ['no'], 1)}<div style="max-width:300px;margin:18px auto 0">${Body.map({ ...(p.care.includes('sh') ? { sh: 12 } : {}), ...(p.care.includes('back') ? { low: 12, back: 12 } : {}), ...(p.care.includes('knee') ? { quad: 12, ham: 12 } : {}) }, undefined, 1)}</div></section><button class="go" style="margin-top:16px" data-a="ob-next">ต่อไป</button>`;
  if (obs === 6) { const f = (k, t, a, z, st) => `<label for="o-${k}">${t}<input id="o-${k}" data-ob="${k}" type="number" inputmode="decimal" min="${a}" max="${z}" step="${st}" value="${p[k] ?? ''}"></label>`; return `${bar}<h1 style="padding:0 4px">เล่าเรื่องคุณอีกนิด</h1><p class="mute" style="padding:4px 4px 16px">ใช้ตั้งน้ำหนักเริ่มต้น เวลาพัก และท่าที่เหมาะกับคุณ</p><section class="card" style="margin-top:0"><h3>เพศ</h3>${chips('ob-sex', [['m', 'ชาย'], ['f', 'หญิง'], ['x', 'ไม่ระบุ']], p.sex)}<div class="bg3">${f('age', 'อายุ (ปี)', 18, 100, 1)}${f('cm', 'ส่วนสูง (ซม.)', 120, 230, 1)}${f('kg0', 'น้ำหนัก (กก.)', 30, 300, .1)}</div><p class="mute">ส่วนสูงและน้ำหนักเว้นว่างได้</p></section><button class="go" style="margin-top:16px" data-a="ob-next">ต่อไป</button>`; }
  if (obs === 7) return `${bar}<h1 style="padding:0 4px">เช็กสุขภาพก่อนเริ่ม</h1><p class="mute" style="padding:4px 4px 16px">ข้อไหนตรงกับคุณบ้าง เลือกได้หลายข้อ</p><div class="hl">${[...Object.entries(L.HEALTH), ['no', 'ไม่มีข้อไหนเลย']].map(([k, t]) => `<button data-a="ob-health" data-v="${k}" aria-pressed="${!!p.health && (k === 'no' ? !p.health.length : p.health.includes(k))}"><span>${t}</span><u></u></button>`).join('')}</div><p class="mute" style="padding:14px 4px">${window.claude ? 'คำตอบเก็บในบัญชีของคุณ' : 'คำตอบเก็บในเครื่องนี้เท่านั้น ไม่มีใครเห็น'} แอพใช้ปรับความหนักเบื้องต้น ไม่ใช่การวินิจฉัยหรือคำแนะนำแทนแพทย์</p><button class="go" data-a="ob-next" ${p.health ? '' : 'disabled'}>ดูโปรแกรมของฉัน</button>`;
  if (L.guard(p).stop === 'preg') return `${bar}<h1 style="padding:0 4px">ยังไม่มีโปรแกรมที่เหมาะกับช่วงนี้</h1><section class="card">${pregTxt}</section><button class="go" style="margin-top:16px" data-a="ob-done">เข้าใช้แอพ</button>`;
  const q = L.split(p.days).map(k => L.planDay({ profile: p }, k)), all = Array.from({ length: p.days }, (_, i) => q[i % q.length]).flatMap(d => d.items);
  return `${bar}<h1 style="padding:0 4px">โปรแกรมของคุณพร้อมแล้ว</h1><section class="hero"><div class="mp">${Body.map(Body.ofItems(all))}<div><h2>${L.GOALS[p.goal].th}</h2><p class="mute">${L.splitName(p.days)}</p></div></div><div style="margin-top:16px">${stats([[p.days, 'ต่อสัปดาห์', 'วัน'], [p.time, 'ต่อครั้ง', 'นาที'], [all.reduce((a, i) => a + i.sets, 0), 'ต่อสัปดาห์', 'เซ็ต']])}</div></section>
  <section class="card">${q.map(d => `<div class="row nw"><span class="th" style="width:76px;height:62px;flex:none">${Fig.still(M[d.items[0].id])}</span><div><b style="font:600 16px var(--disp)">${d.name}</b><p class="mute" style="line-height:1.4">${d.items.map(i => M[i.id].th).join(', ')}</p></div></div>`).join('')}</section>${safeNote(p)}<button class="go" style="margin-top:16px" data-a="ob-done">${S.profile ? 'ใช้โปรแกรมนี้' : 'เริ่มใช้โปรแกรมนี้'}</button>`;
}
function week(edit) { // แถบสัปดาห์: วงส้มทึบ = ฝึกแล้ว, วงเส้นส้ม = วันฝึก
  const m = L.monday(Date.now()), t0 = +L.d0(Date.now());
  return `<div class="wk">${[1, 2, 3, 4, 5, 6, 0].map((w, i) => { const d = new Date(m); d.setDate(d.getDate() + i); const ok = logs.some(l => +L.d0(l.t) === +d), on = S.wdays.includes(w), c = `class="${ok ? 'ok' : on ? 'on' : ''} ${+d === t0 ? 'now' : ''}"`, t = ok ? 'เสร็จ' : on ? 'ฝึก' : 'พัก', b = `${TH[w]}<b>${ok ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5 9-11"/></svg>' : d.getDate()}</b>${t}`; return edit ? `<button data-a="wd" data-v="${w}" ${c} aria-pressed="${on}" aria-label="วัน${TH[w]} ${t}">${b}</button>` : `<button data-a="goday" data-v="${+d}" ${c} aria-label="วัน${FULL[w]} ${t}">${b}</button>`; }).join('')}</div>`;
}
function vToday() {
  const d = today(), dn = doneToday(), gap = L.gapDays(logs, Date.now()), wn = L.weeks(logs, P().days, Date.now(), 1)[0].n, on = S.wdays.includes(new Date().getDay()), m = Math.round(L.minutes(d.items) + L.warmSec(setMin()) / 60);
  const note = dn.length ? 'วันนี้ฝึกไปแล้ว ด้านล่างคือครั้งถัดไป' : gap >= 14 ? `ห่างไป ${gap} วัน ไม่เป็นไร แอพลดความหนักให้แล้ว เริ่มจากตรงนี้ได้เลย` : gap >= 3 && gap > 7 / P().days + 1 ? `เว้นไป ${gap} วัน แผนเลื่อนให้แล้ว ฝึกต่อจากเดิมได้เลย` : on ? `สัปดาห์นี้ฝึกแล้ว ${wn} จาก ${P().days} วัน` : 'วันนี้เป็นวันพักตามแผน จะฝึกก่อนก็ได้';
  const h = new Date().getHours(), hi = h < 12 ? 'สวัสดีตอนเช้า' : h < 16 ? 'สวัสดีตอนบ่าย' : h < 19 ? 'สวัสดีตอนเย็น' : 'สวัสดีตอนค่ำ', sk = L.streak(logs, P().days, Date.now()), bs = Body.badges(Body.score(logs, P().days, Date.now())), nb = bs.filter(b => !b.on).sort((a, b) => b.pct - a.pct)[0], mm = Body.ofItems(d.items);
  return `${top(hi, note, sk ? `<span class="pill">${FLAME}${sk} สัปดาห์</span>` : '')}<section class="hero fl">${stageHTML(d.items[0].id, 0, 0)}<div class="pad"><div><h1>${d.name}</h1>${IB && S.inOn && !S.planOn ? `<p class="mute">ปรับตาม InBody${IB.emph ? ` · เน้น${IB.emph === 'up' ? 'ท่อนบน' : 'ท่อนล่าง'}` : ''}</p>` : ''}</div>${stats([[m, 'ประมาณ', 'นาที'], [d.items.length, 'ท่า'], [d.items.reduce((a, i) => a + i.sets, 0), 'เซ็ต']])}<div><p class="mute" style="margin-bottom:6px">วันนี้มีเวลากี่นาที</p>${mins()}</div><button class="go" data-a="start">เริ่มเลย</button></div></section>
  ${moreCard()}${bkCard()}<section class="card"><div class="row sp"><h2>สัปดาห์นี้</h2><span class="mute">${wn} จาก ${P().days} วัน</span></div>${week()}</section>
  ${walkX() ? walkCard() : ''}<section class="card"><h2>กล้ามเนื้อที่ได้วันนี้</h2><div class="mp">${Body.map(mm)}${musBars(mm, 5)}</div></section>
  <section class="card"><h2>ท่าในวันนี้</h2><div>${list(d.items, 1)}</div><p class="mute">มีวอร์มอัป ${L.warmSec(setMin())} วินาทีก่อนเริ่ม ข้ามได้ แตะท่าเพื่อดูภาพสาธิตหรือเปลี่ยนท่า</p>${!on && !dn.length ? '<button data-a="stretch" style="width:100%">ยืดเหยียดเบาๆ 5 นาทีแทน</button>' : ''}</section>
  ${nb ? `<section class="card"><h2>เหรียญถัดไป</h2>${nextBadge(nb)}</section>` : ''}`;
}
const nextBadge = b => `<div class="nx">${Body.medal(b)}<div><b>${b.name}</b><p class="mute">ตอนนี้ ${b.k === 'v' ? (Math.floor(b.have * 10) / 10) : b.have} จาก ${b.n}</p><div class="pg"><i style="width:${b.pct * 100}%"></i></div></div></div>`;
const MART = { gym: 'bsquat', body: 'pushup', hiit: 'highknee', tabata: 'climber', core: 'legraise', stretch: 'sidebend', own: 'goblet' };
const MODES = { gym: ['เวท', 'ตามอุปกรณ์ที่มี'], body: ['บอดี้เวท', 'ไม่ใช้อุปกรณ์'], hiit: ['HIIT', 'หนักสลับพัก'], tabata: ['Tabata', '20/10 × 8 รอบ'], core: ['แกนกลาง', 'หน้าท้องและหลังล่าง'], stretch: ['ยืดเหยียด', 'ผ่อนคลาย ลดตึง'], own: ['เลือกท่าเอง', 'จัดชุดของตัวเอง'] };
function free() { // คืนชุดฝึกอิสระตามโหมดที่เลือก
  const p = P(), t = setMin(), T = S.cfg.timer, seed = logs.length;
  if (mode === 'hiit') { const r = T.rounds, one = r * (T.work + T.rest), n = Math.max(1, Math.floor((t * 60 - 10 + 60) / (one + 60))); return { name: 'HIIT', ph: L.interval({ work: T.work, rest: T.rest, rounds: r, sets: n, ids: L.cardio(p, seed) }), ids: L.cardio(p, seed) }; }
  if (mode === 'tabata') { const n = Math.max(1, Math.floor((t * 60 + 50) / 290)), ids = L.cardio(p, seed, 2); return { name: 'Tabata', ph: L.interval({ work: 20, rest: 10, rounds: 8, sets: n, ids }), ids }; }
  if (mode === 'stretch') { const ids = L.stretchIds(p, 8), k = Math.max(ids.length, Math.floor(t * 60 / 50)); return { name: 'ยืดเหยียด', ph: L.interval({ work: 40, rest: 10, rounds: Math.min(k, ids.length * 3), ids, ready: 5 }), ids }; }
  if (mode === 'own') return { name: 'ชุดของฉัน', items: S.custom.filter(i => M[i]).map((i, n) => ({ ...L.scheme(M[i], p, n < 3) })) };
  if (mode === 'core') return { name: 'แกนกลาง', items: L.build(L.FOCUS.core[1], p, Math.min(t, 30), seed) };
  return { name: MODES[mode][0] + ' ' + L.FOCUS[focus][0], items: L.build(L.FOCUS[focus][1], mode === 'body' ? { ...p, eq: 'none' } : p, t, seed) };
}
function vTrain() {
  if (L.guard(P()).gentle && ['hiit', 'tabata'].includes(mode)) mode = 'gym';
  const f = free(), sec = f.ph?.reduce((s, p) => s + p.d, 0), T = S.cfg.timer;
  return `${top('วันนี้อยากฝึกแบบไหน')}<div class="modes">${Object.entries(MODES).filter(([k]) => !(L.guard(P()).gentle && ['hiit', 'tabata'].includes(k))).map(([k, [a, b]]) => `<button class="${k === 'own' ? 'wide' : ''}" data-a="mode" data-v="${k}" aria-pressed="${k === mode}">${thumb(MART[k])}<span class="t">${a}<small>${b}</small></span></button>`).join('')}</div><section class="card">
  ${mode === 'own' ? '' : `<h3>กี่นาที</h3>${mins()}`}
  ${['gym', 'body'].includes(mode) ? `<h3>ส่วนที่ฝึก</h3>${chips('focus', ['full', 'upper', 'lower', 'push', 'pull'].map(k => [k, L.FOCUS[k][0]]), focus)}` : ''}
  <button class="go" data-a="freego" ${f.ph || f.items.length ? '' : 'disabled'}>เริ่ม ${f.name} · ${Math.round(f.ph ? sec / 60 : L.minutes(f.items))} นาที</button></section><section class="card"><h3>ท่าในชุดนี้</h3>
  ${mode === 'own' ? `<p class="mute">แตะเพื่อเลือกหรือเอาออก เลือกแล้ว ${f.items.length} ท่า จำชุดนี้ไว้ให้</p>${lib(EX.list.filter(e => !['cardio', 'stretch'].includes(e.pat) && !e.avoid.some(a => P().care.includes(a))), S.custom, 'pick')}` : f.items ? `<div>${list(f.items)}</div>` : `<div class="lib">${f.ids.map(i => `<button data-a="info" data-v="${i}">${thumb(i)}${M[i].th}<small>${mus(M[i])}</small></button>`).join('')}</div>`}</section>
  <section class="card"><h2>ตัวจับเวลาอย่างเดียว</h2><div class="tms"><button data-a="tm" data-v="rest">พัก<small>${T.brk} วินาที</small></button><button data-a="tm" data-v="hold">ค้างท่า<small>${T.hold} วินาที เช่น แพลงก์</small></button><button data-a="tm" data-v="hiit">Interval / HIIT<small>${T.work}/${T.rest} วินาที × ${T.rounds} รอบ</small></button><button data-a="tm" data-v="tabata">Tabata<small>20/10 วินาที × 8 รอบ</small></button></div>
  <details id="tset"><summary>ปรับเวลา</summary>${[['work', 'HIIT ช่วงเล่น (วินาที)', 5, 300], ['rest', 'HIIT ช่วงพัก (วินาที)', 5, 300], ['rounds', 'HIIT จำนวนรอบ', 1, 30], ['hold', 'ค้างท่า (วินาที)', 5, 600], ['brk', 'พัก (วินาที)', 5, 600]].map(([k, t, a, b]) => `<div class="fld"><label for="t-${k}">${t}</label><input id="t-${k}" data-t="${k}" type="number" inputmode="numeric" min="${a}" max="${b}" value="${T[k]}"></div>`).join('')}</details></section>`;
}
// ---------- ปฏิทิน 7 วัน / 1 เดือน: ที่ผ่านมา = ประวัติ, จากวันนี้ไป = แผน ----------
let cm = 'w', cd = null, cs = null; const DAYMS = 864e5, plus = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; }, same = (a, b) => +L.d0(a) === +L.d0(b);
const FULL = ['อาทิตย์', 'จันทร์', 'อังคาร', 'พุธ', 'พฤหัสบดี', 'ศุกร์', 'เสาร์'], long = d => new Date(d).toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'long' });
const range = () => { const b = cd || L.d0(Date.now()); if (cm === 'w') { const a = L.monday(b); return [a, plus(a, 6)]; } return [new Date(b.getFullYear(), b.getMonth(), 1), new Date(b.getFullYear(), b.getMonth() + 1, 0)]; };
function planned(end) { const o = {}, t = L.d0(Date.now()); let k = S.next; for (let d = t; d <= end; d = plus(d, 1)) if (S.wdays.includes(d.getDay()) && !(same(d, t) && doneToday().length)) o[+d] = L.dayKey(S, k++); return o; }
const sum = (a, b) => { const ls = logs.filter(l => L.d0(l.t) >= a && L.d0(l.t) <= b); return { ls, days: L.uniqDays(ls), min: Math.round(ls.reduce((x, l) => x + (l.dur || 0), 0) / 60), sets: ls.reduce((x, l) => x + nset(l), 0), kg: ls.reduce((x, l) => x + vol(l), 0), walk: S.walks.filter(w => L.d0(w.t) >= a && L.d0(w.t) <= b).reduce((x, w) => x + w.m, 0) }; };
function dayDetail(d, pm) {
  const ls = logs.filter(l => same(l.t, d)), w = S.walks.filter(x => same(x.t, d)).reduce((a, x) => a + x.m, 0), ib = inb.filter(x => same(x.t, d)), k = pm[+d], past = d < L.d0(Date.now()), p = k && L.planDay(S, k);
  return `<div class="det"><h3>${long(d)}</h3>${ls.map(l => { const n = nset(l), v = vol(l); return `<div class="${n ? 'fd' : ''}"><div><b>${esc(l.name)}</b>${stats([[Math.max(1, Math.round((l.dur || 0) / 60)), 'เวลา', 'นาที'], ...(n ? [[n, 'เซ็ต']] : []), ...(v ? [[Math.round(v).toLocaleString(), 'ยกรวม', 'กก.']] : [])], 's')}</div>${n ? Body.map(Body.ofLogs([l]), undefined, 1) : ''}</div>${(l.ex || []).filter(x => x.sets.length).map(x => `<p>${M[x.id].th}: ${x.sets.map(q => M[x.id].k === 'w' ? L.fmt(q.kg) + '×' + q.r : q.r).join(', ')}</p>`).join('')}`; }).join('')}
  ${w ? `<p><b>เดินเร็ว</b> ${w} นาที</p>` : ''}${ib.map(x => `<p><b>วัด InBody</b> ไขมัน ${n1(x.pbf)}% กล้ามเนื้อ ${n1(x.smm)} กก.</p>`).join('')}
  ${p ? `<div><b>แผน: ${esc(p.name)}</b><p class="mute">${p.items.length} ท่า · ${p.items.reduce((a, i) => a + i.sets, 0)} เซ็ต · ประมาณ ${L.minutes(p.items)} นาที</p></div><div>${list(p.items)}</div>${same(d, Date.now()) ? '<button class="go" data-a="tab" data-v="today">ไปหน้าเริ่มฝึก</button>' : ''}` : ''}
  ${!ls.length && !w && !ib.length && !p ? `<p class="mute">${past ? 'ไม่มีบันทึกในวันนี้' : 'วันพักตามแผน'}</p>` : ''}</div>`;
}
function vCal() {
  const [a, b] = range(), pm = planned(b), now = Date.now(), t0 = L.d0(now), q = sum(a, b), left = Object.keys(pm).filter(t => +t >= +a).length, cur = t0 >= a && t0 <= b, days = Array.from({ length: Math.round((b - a) / DAYMS) + 1 }, (_, i) => plus(a, i));
  const cls = d => `${logs.some(l => same(l.t, d)) ? 'ok' : pm[+d] ? 'pl' : ''} ${same(d, now) ? 'now' : ''}`, sel = d => cs && same(cs, d), title = cm === 'w' ? `${dt(a)} – ${dt(b)}` : a.toLocaleDateString('th-TH', { month: 'long', year: 'numeric' });
  const say = d => { const ls = logs.filter(l => same(l.t, d)); if (ls.length) return [ls.map(l => l.name).join(', '), `ฝึกแล้ว ${Math.max(1, Math.round(ls.reduce((x, l) => x + (l.dur || 0), 0) / 60))} นาที`]; if (pm[+d]) return [L.planDay(S, pm[+d]).name, 'ตามแผน']; return [d < t0 ? 'ไม่มีบันทึก' : 'พัก', '']; }, wk1 = d => S.walks.filter(w => same(w.t, d)).reduce((x, w) => x + w.m, 0);
  const body = cm === 'w' ? `<div class="ag">${days.map(d => { const [h, u] = say(d), w = wk1(d), i = inb.some(x => same(x.t, d)), sub = [u, w ? `เดิน ${w} นาที` : '', i ? 'วัด InBody' : ''].filter(Boolean).join(' · '); return `<button class="${cls(d)}" data-a="cday" data-v="${+d}" aria-pressed="${!!sel(d)}"><span class="dn">${d.getDate()}</span><span>${esc(h)}<small>${FULL[d.getDay()]}${sub ? ' · ' + sub : ''}</small></span>${AR}</button>${sel(d) ? dayDetail(d, pm) : ''}`; }).join('')}</div>`
    : `<div class="mo">${['จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส', 'อา'].map(x => `<span>${x}</span>`).join('')}${'<span></span>'.repeat((a.getDay() + 6) % 7)}${days.map(d => `<button class="${cls(d)}" data-a="cday" data-v="${+d}" aria-pressed="${!!sel(d)}" aria-label="${long(d)} ${esc(say(d).join(' '))}"><span class="dn">${d.getDate()}</span><span class="mk">${wk1(d) ? '<i></i>' : ''}${inb.some(x => same(x.t, d)) ? '<i class="b"></i>' : ''}</span></button>`).join('')}</div><div class="lg"><span><i style="background:var(--or)"></i>ฝึกแล้ว</span><span><i style="box-shadow:inset 0 0 0 2px var(--or)"></i>ตามแผน</span><span><i style="width:7px;height:7px;background:var(--ink)"></i>เดิน</span><span><i style="width:7px;height:7px;border-radius:1px;background:var(--mute)"></i>InBody</span></div>${cs && cs >= a && cs <= b ? dayDetail(cs, pm) : '<p class="mute">แตะวันเพื่อดูสิ่งที่ฝึกไปแล้วหรือแผนของวันนั้น</p>'}`;
  const ch = (d, l) => `<button data-a="cnav" data-v="${d}" aria-label="${l}"><svg viewBox="0 0 24 24"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg></button>`;
  return `<section class="card">${seg('cmode', [['w', '7 วัน'], ['m', '1 เดือน']], cm)}<div class="calh">${ch(-1, 'ก่อนหน้า')}<div><h2>${title}</h2>${cur ? '' : '<button class="lnk" style="min-height:36px;padding:2px 10px;margin:auto" data-a="cnow">กลับมาวันนี้</button>'}</div>${ch(1, 'ถัดไป')}</div>
  ${stats([[q.days, left ? `ฝึกแล้ว เหลือในแผน ${left}` : 'ฝึกแล้ว', 'วัน'], ...(q.min ? [[q.min, 'เวลาฝึก', 'นาที']] : []), ...(q.walk ? [[q.walk, 'เดินเร็ว', 'นาที']] : []), ...(q.kg ? [[Math.round(q.kg).toLocaleString(), 'ยกรวม', 'กก.']] : [])], 's')}${body}</section>`;
}
const wdCard = () => `<section class="card"><h3>วันที่ฝึกประจำ</h3><div class="seg">${[1, 2, 3, 4, 5, 6, 0].map(w => `<button data-a="wd" data-v="${w}" aria-pressed="${S.wdays.includes(w)}" aria-label="วัน${FULL[w]}">${TH[w]}</button>`).join('')}</div><p class="mute">แตะเพื่อเปิดหรือปิดวันฝึก ถ้าพลาดวันไหน แผนจะเลื่อนไปครั้งถัดไปเอง ไม่ต้องทำชดเชย</p></section>`;
// สรุปย้อนหลัง 7 หรือ 30 วัน เทียบกับช่วงก่อนหน้า
let pr7 = 7;
function vRange() {
  const t = L.d0(Date.now()), a = plus(t, 1 - pr7), q = sum(a, t), o = sum(plus(a, -pr7), plus(a, -1)), m = Body.ofLogs(q.ls), miss = ['chest', 'back', 'sh', 'abs', 'quad', 'ham', 'glute'].filter(k => !m[k]), df = q.days - o.days;
  return `<section class="card">${seg('prange', [[7, '7 วัน'], [30, '1 เดือน']], pr7)}${stats([[q.days, 'ฝึก', 'วัน'], [q.min, 'เวลา', 'นาที'], [q.sets, 'เซ็ต'], ...(q.walk ? [[q.walk, 'เดินเร็ว', 'นาที']] : [])], 's')}${o.ls.length ? `<p>${df > 0 ? `ฝึกมากกว่า ${pr7} วันก่อนหน้า ${df} วัน` : df < 0 ? `ฝึกน้อยกว่า ${pr7} วันก่อนหน้า ${-df} วัน` : `ฝึกเท่ากับ ${pr7} วันก่อนหน้า`}${q.kg && o.kg ? ` น้ำหนักรวมที่ยก ${sg(Math.round((q.kg / o.kg - 1) * 100))}%` : ''}</p>` : ''}
  <h2>กล้ามเนื้อที่ฝึก</h2>${Object.keys(m).length ? `<div class="mp">${Body.map(pr7 === 7 ? m : Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v / 30 * 7])))}${musBars(m)}</div><p class="mute">${miss.length ? `ยังไม่ได้ฝึก: ${miss.map(k => MUS[k]).join(' ')}` : 'ครบทุกส่วนหลักแล้ว'}</p>` : '<p class="mute">ยังไม่มีการฝึกแบบนับเซ็ตในช่วงนี้</p>'}<button data-a="tocal" style="width:100%">ดูในปฏิทิน</button></section>`;
}
const vWhy = () => { const o = L.insight(logs, P(), Date.now()); return o.length ? `<section class="card"><h2>ผล 4 สัปดาห์ล่าสุดบอกอะไร</h2><ol class="stp">${o.map(([a, b]) => `<li><b>${a}</b><br><span class="mute">${b}</span></li>`).join('')}</ol><p class="mute">อ่านจากที่บันทึกเท่านั้น แอพไม่รู้เรื่องการนอนและอาหาร</p></section>` : ''; };
function vEdit() {
  return `<section class="card"><h2>แก้แผน</h2><p class="mute">เริ่มจากแผนที่แอพจัดไว้ เพิ่ม ลบ หรือสลับลำดับได้ บันทึกให้ทันที</p>${S.plan.map((d, n) => `<details class="ed"><summary>${esc(d.name)} · ${d.items.length} ท่า · ${L.minutes(d.items)} นาที</summary>
  <div class="fld" style="grid-template-columns:1fr 1.6fr"><label for="pn-${n}">ชื่อโปรแกรม</label><input id="pn-${n}" data-pn="${n}" maxlength="40" value="${esc(d.name)}"></div>
  ${d.items.map((it, i) => { const e = M[it.id], f = (k, l, a, b) => `<label for="p-${n}-${i}-${k}">${l}<input id="p-${n}-${i}-${k}" data-pi="${n},${i},${k}" type="number" inputmode="numeric" min="${a}" max="${b}" value="${it[k]}"></label>`; return `<div class="edx">${thumb(it.id)}<div><b>${e.th}</b><div class="nums">${f('sets', 'เซ็ต', 1, 8)}${f('lo', L.unit(e) + ' ต่ำสุด', 1, 300)}${f('hi', 'สูงสุด', 1, 300)}${f('rest', 'พัก (วิ)', 10, 300)}</div><div class="row"><button data-a="pmv" data-v="${n},${i},-1" ${i ? '' : 'disabled'}>ขึ้น</button><button data-a="pmv" data-v="${n},${i},1" ${i < d.items.length - 1 ? '' : 'disabled'}>ลง</button><button data-a="pdel" data-v="${n},${i}">เอาออก</button></div></div></div>`; }).join('')}
  <div class="row"><button data-a="padd" data-v="${n}">เพิ่มท่า</button><button class="lnk" data-a="pday" data-v="${n}">ลบโปรแกรมนี้</button></div></details>`).join('')}<button data-a="pnew" style="width:100%">เพิ่มโปรแกรมใหม่</button></section>`;
}
function picker(n) {
  const has = S.plan[n].items.map(i => i.id), sc = dlg.open ? dlg.scrollTop : 0;
  dlg.innerHTML = `<div class="pad"><div class="row sp" style="flex-wrap:nowrap;position:sticky;top:0;background:var(--card);z-index:2;padding:4px 0"><h2>เลือกท่า · ${has.length} ท่า</h2><button class="go" style="width:auto;min-height:44px;font-size:16px" data-a="close">เสร็จ</button></div>${Object.entries(CP).filter(([k]) => !['cardio', 'stretch'].includes(k)).map(([k, v]) => `<h3>${CAT[k]}</h3><div class="lib">${EX.list.filter(e => v.split(' ').includes(e.pat)).map(e => { const c = e.avoid.filter(a => P().care.includes(a)); return `<button data-a="ptog" data-v="${n},${e.id}" aria-pressed="${has.includes(e.id)}">${thumb(e.id)}${e.th}<small>${c.length ? 'ระวัง' + c.map(a => L.CARE[a]).join(' ') : mus(e)}</small></button>`; }).join('')}</div>`).join('')}</div>`;
  if (!dlg.open) dlg.showModal(); dlg.scrollTop = sc;
}
const BODY = { kg: ['น้ำหนักตัว', 'กก.', 20, 300], waist: ['รอบเอว', 'ซม.', 30, 250], chest: ['รอบอก', 'ซม.', 30, 250], hip: ['สะโพก', 'ซม.', 30, 250], arm: ['ต้นแขน', 'ซม.', 10, 100], thigh: ['ต้นขา', 'ซม.', 20, 150] };
let bk = 'kg';
const n1 = n => L.fmt(Math.round(n * 10) / 10), sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + n1(Math.abs(n));
const SEG = { la: 'แขนซ้าย', ra: 'แขนขวา', tr: 'ลำตัว', ll: 'ขาซ้าย', rl: 'ขาขวา' };
const weekWalk = () => S.walks.filter(w => L.wk(w.t) === L.wk(Date.now())).reduce((a, w) => a + w.m, 0);
const walkX = () => L.guard(P()).stop ? null : IB && S.inOn ? IB : P().age ? { fat: (L.bmi(P()) || 0) >= 25 } : null;
function walkCard() { const g = L.walkGoal(walkX(), S.inAt || Date.now(), Date.now()), m = weekWalk(); return `<section class="card"><div class="row sp"><h2>เดินเร็วสัปดาห์นี้</h2><span class="mute">เป้า ${g} นาที</span></div>${stats([[m, m >= g ? 'ครบเป้าแล้ว' : `อีก ${g - m} นาที`, 'นาที']])}<div class="pg" style="margin-top:10px"><i style="width:${Math.min(100, m / g * 100)}%"></i></div><p class="mute">เร็วพอที่ยังพูดเป็นประโยคได้แต่ร้องเพลงไม่ไหว เดินเสร็จแล้วแตะเวลาที่เดิน</p><div class="row">${[15, 20, 30, 40].map(n => `<button data-a="walk" data-v="${n}">+${n}</button>`).join('')}${m ? '<button class="lnk" data-a="unwalk">ลบครั้งล่าสุด</button>' : ''}</div></section>`; }
function fxList() { // บอกตรงๆ ว่าผลวัดเปลี่ยนอะไรในแผน
  const x = IB, o = []; if (x.emph) o.push([x.emph === 'up' ? 'เน้นท่อนบน' : 'เน้นท่อนล่าง', `มวลไร้ไขมันแขนและลำตัวเฉลี่ย ${n1(x.up)}% ขา ${n1(x.lo)}% จึงเพิ่มท่าหลักของส่วนที่น้อยกว่าอีกท่าละ 1 เซ็ต${x.emph === 'up' ? ' และจัดขึ้นก่อนในวันฝึกทั้งตัว' : ''}`]); else if (x.seg) o.push(['ฝึกสมดุลทั้งตัว', 'ท่อนบนและท่อนล่างใกล้เคียงกัน']);
  if (x.fat) o.push([`เดินเร็ว ${L.walkGoal(x, S.inAt || Date.now(), Date.now())} นาทีต่อสัปดาห์`, `ไขมัน ${n1(x.r.pbf)}%${x.r.vf ? ` และไขมันช่องท้องระดับ ${x.r.vf}` : ''} เป้าจะเพิ่มทีละขั้นทุก 4 สัปดาห์`]);
  if (x.low) o.push(['ตัดท่ากระโดดออก', 'ลดแรงกระแทกที่เข่าและข้อเท้าในช่วงแรก ใช้ย่ำเท้าและชกลมแทน']);
  if (x.side) o.push([`${x.side}สองข้างต่างกัน`, 'เลือกท่าที่ทำทีละข้าง และเริ่มจากข้างที่อ่อนกว่า']); return `<ol class="stp">${o.map(([a, b]) => `<li><b>${a}</b><br><span class="mute">${b}</span></li>`).join('')}</ol>`;
}
const vFit = () => !IB ? '' : `<section class="card"><h2>ปรับแผนตาม InBody</h2>${chips('inon', [[1, 'ปรับให้'], [0, 'ไม่ปรับ']], S.inOn ? 1 : 0)}${S.inOn ? `${S.planOn ? '<p class="mute">ตอนนี้ใช้แผนที่สร้างเอง การเน้นส่วนและจำนวนเซ็ตจึงไม่เปลี่ยน</p>' : ''}${fxList()}${IB.fat && P().goal === 'fat' ? '<p>ตอนนี้ตั้งเป้า "ลดไขมัน" ซึ่งใช้น้ำหนักเบาและพักสั้น ถ้าอยากรักษากล้ามเนื้อระหว่างลดไขมัน แนะนำแบบ 8–12 ครั้ง ส่วนไขมันลดจากอาหารและการเดิน</p><button data-a="goalm">เปลี่ยนเป็น 8–12 ครั้ง</button>' : ''}` : ''}</section>`;
function review() { const d = IB.d; if (!d) return inb.length > 1 ? 'ผลสองครั้งห่างกันไม่ถึง 3 สัปดาห์ ยังเทียบไม่ได้ ตัวเลขต่างกันได้จากน้ำ อาหาร และเวลาที่วัด' : 'วัดครั้งถัดไปแล้วแอพจะเทียบให้'; return `เทียบกับ ${dt(d.t)}: ` + (d.fat < -.5 && d.smm > -.6 ? 'ไขมันลดและกล้ามเนื้อยังอยู่ ไปถูกทางแล้ว' : d.fat < -.5 ? 'ไขมันลด แต่กล้ามเนื้อลดด้วย ลดน้ำหนักให้ช้าลงและดูโปรตีนให้พอ' : d.fat > .5 && d.smm < -.6 ? 'ไขมันเพิ่มและกล้ามเนื้อลด เริ่มจากฝึกให้ครบวันและเดินให้ถึงเป้า' : d.fat > .5 ? 'ไขมันเพิ่ม ลองดูเรื่องอาหารและเดินให้ถึงเป้า' : 'ใกล้เคียงเดิม'); }
function vIn() {
  const x = IB, r = x?.r, sx = ['m', 'f'].includes(P().sex) ? P().sex : r?.sex || 'm', f = (k, l, a, z, st = .1, h = '', v = '') => `<label for="i-${k}"><b>${l}</b>${h ? `<span>${h}</span>` : ''}<input id="i-${k}" type="number" inputmode="decimal" step="${st}" min="${a}" max="${z}" value="${v}"></label>`, td = new Date(), iso = `${td.getFullYear()}-${String(td.getMonth() + 1).padStart(2, '0')}-${String(td.getDate()).padStart(2, '0')}`;
  return `<section class="card"><div class="row sp"><h2>InBody</h2>${r ? `<span class="mute">${dt(r.t)}</span>` : ''}</div>${r ? `${stats([[n1(L.fatKg(r)), `ไขมัน ${n1(r.pbf)}%`, 'กก.'], [n1(r.smm), 'กล้ามเนื้อโครงร่าง', 'กก.'], [n1(r.kg), 'น้ำหนัก', 'กก.']], 'i')}<p>${review()}${x.d ? ` (ไขมัน ${sg(x.d.fat)} กก. กล้ามเนื้อ ${sg(x.d.smm)} กก.)` : ''}</p>${inb.length > 1 ? '<div id="ichart"></div>' : ''}
  ${x.seg ? `<h3>มวลไร้ไขมันรายส่วน เทียบเกณฑ์ 100%</h3><div class="sgs">${Object.entries(SEG).map(([k, t]) => `<div><span>${t}</span><span class="tr"><i style="width:${Math.min(100, x.seg[k] / 1.3)}%"></i><u></u></span><b class="num">${n1(x.seg[k])}%</b></div>`).join('')}</div>` : ''}<p class="mute">วัดครั้งถัดไปราว ${dt(r.t + 28 * 864e5)} ตอนเช้า ก่อนกินและก่อนฝึก เพื่อให้เทียบกันได้</p>` : '<p class="mute">ใส่ผลจากใบ InBody แล้วแอพจะปรับโปรแกรมให้ เช่น ส่วนที่ควรเน้น และเป้าการเดินต่อสัปดาห์</p>'}
  <details><summary>ใส่ผลใหม่</summary><form id="inf"><p class="mute" style="margin-bottom:10px">กรอกตามใบ ค่าที่ต้องใส่มี 5 ช่องแรก</p><div class="bg inb"><label for="i-d"><b>วันที่ทดสอบ</b><span>มุมขวาบนของใบ</span><input id="i-d" type="date" max="${iso}"></label>${f('kg', 'น้ำหนัก (กก.)', 25, 300, .1, 'ตารางแรก แถวล่างสุด')}${f('bfm', 'มวลไขมัน (กก.)', 1, 200, .1, 'ตารางแรก แถว "มวลไขมันในร่างกาย"')}${f('pbf', 'ไขมัน (%)', 3, 70, .1, 'หัวข้อวิเคราะห์ภาวะอ้วน')}${f('smm', 'กล้ามเนื้อโครงร่าง (กก.)', 5, 100, .1, 'หัวข้อวิเคราะห์กล้ามเนื้อและไขมัน')}${f('vf', 'ไขมันช่องท้อง (เกรด)', 1, 30, 1, 'คอลัมน์ขวา ไม่มีเว้นได้')}<label for="i-sex"><b>เพศ</b><span>ใช้เกณฑ์ไขมัน</span><select id="i-sex"><option value="m">ชาย</option><option value="f" ${sx === 'f' ? 'selected' : ''}>หญิง</option></select></label></div><h3 style="margin:16px 0 8px">มวลไร้ไขมันรายส่วน (%) ถ้ามี</h3><p class="mute" style="margin-bottom:8px">รูปคนตัวซ้าย ใช้ตัวเลขที่มีเครื่องหมาย %</p><div class="bg">${Object.entries(SEG).map(([k, t]) => f(k, t, 40, 200)).join('')}</div><p id="ierr" class="warn" role="alert" hidden style="margin-top:14px"></p><button class="go" style="margin-top:14px">บันทึกและปรับแผน</button></form></details>
  ${inb.length ? `<details><summary>ผลทั้งหมด</summary>${[...inb].reverse().map(q => `<div class="rec"><span>${dt(q.t)}<br><small class="mute">${n1(q.kg)} กก. · กล้ามเนื้อ ${n1(q.smm)} · ไขมัน ${n1(q.pbf)}%</small></span><button class="lnk" data-a="idel" data-v="${q.id}">ลบ</button></div>`).join('')}</details>` : ''}<p class="mute">InBody เป็นค่าประเมิน ไม่ใช่การวินิจฉัย${r?.vf >= 10 ? ' ไขมันช่องท้องระดับ 10 ขึ้นไป ควรตรวจความดัน น้ำตาล และไขมันในเลือดกับแพทย์' : ''}</p></section>`;
}
function duo(c) { // ไขมันกับกล้ามเนื้อ แกนเดียวกัน
  const H = inb.slice(-12), W0 = c.clientWidth, h = 220, a = H.map(L.fatKg), b = H.map(x => x.smm), all = [...a, ...b], lo = Math.min(...all) - 1.5, hi = Math.max(...all) + 1.5, t0 = H[0].t, t1 = H[H.length - 1].t, X = i => 14 + i * (W0 - 96) / (H.length - 1), Y = v => 14 + (hi - v) / (hi - lo) * (h - 50), n = H.length - 1;
  let ya = Y(a[n]), yb = Y(b[n]); if (Math.abs(ya - yb) < 36) { const m = (ya + yb) / 2, k = ya < yb ? -18 : 18; ya = m + k; yb = m - k; }
  const ln = (y, col) => `<path d="${y.map((v, i) => (i ? 'L' : 'M') + X(i) + ' ' + Y(v)).join('')}" fill="none" stroke="${col}" stroke-width="3" stroke-linejoin="round"/>${y.map((v, i) => `<circle cx="${X(i)}" cy="${Y(v)}" r="4.5" fill="${col}"/>`).join('')}`, tx = (y, t, v, col) => `<text x="${X(n) + 12}" y="${y - 2}" fill="var(--ink)" style="font-weight:700">${t}</text><text x="${X(n) + 12}" y="${y + 14}" fill="var(--mute)">${n1(v)} กก.</text>`;
  c.innerHTML = `<svg width="${W0}" height="${h}" role="img" aria-label="กราฟมวลไขมันและกล้ามเนื้อ" style="display:block;font:500 13px var(--sans)">${ln(b, 'var(--ink)')}${ln(a, '#FC4C02')}${tx(ya, 'ไขมัน', a[n])}${tx(yb, 'กล้ามเนื้อ', b[n])}<text x="${X(0)}" y="${h - 6}" fill="var(--mute)">${dt(t0)}</text><text x="${X(n)}" y="${h - 6}" text-anchor="end" fill="var(--mute)">${dt(t1)}</text></svg>`;
}
function bmiTxt() { const w = [...S.body].reverse().find(b => b.kg)?.kg || P().kg0, b = P().cm && w ? w / (P().cm / 100) ** 2 : 0; return b ? `<p>BMI ${n1(b)} <span class="mute">${b < 18.5 ? 'ต่ำกว่าเกณฑ์ ถ้าน้ำหนักลดเองหรือเพลีย ควรพบแพทย์' : b < 23 ? 'อยู่ในเกณฑ์สำหรับคนเอเชีย' : 'สูงกว่าเกณฑ์คนเอเชีย (23)'} เป็นตัวเลขคร่าวๆ แยกกล้ามเนื้อกับไขมันไม่ได้ ดูรอบเอวประกอบ</span></p>` : ''; }
function vBody() {
  const last = k => [...S.body].reverse().find(b => b[k]), hist = [...S.body].reverse().slice(0, 12);
  return `<section class="card"><h2>น้ำหนักตัวและสัดส่วน</h2>${bmiTxt()}${S.body.length ? `<div class="scr">${Object.keys(BODY).filter(last).map(k => `<button class="chip" data-a="bk" data-v="${k}" aria-pressed="${k === bk}">${BODY[k][0]}</button>`).join('')}</div><div id="bchart"></div>` : '<p class="mute">กรอกเฉพาะช่องที่อยากบันทึก วัดเวลาเดิมของวันจะเทียบกันได้ดีกว่า</p>'}
  <details ${S.body.length ? '' : 'open'}><summary>บันทึกค่าใหม่</summary><form id="bf"><div class="bg">${Object.entries(BODY).map(([k, [t, u, a, z]]) => `<label for="b-${k}">${t} (${u})<input id="b-${k}" type="number" inputmode="decimal" step="0.1" min="${a}" max="${z}" placeholder="${last(k) ? L.fmt(last(k)[k]) : ''}"></label>`).join('')}</div><button class="go" style="margin-top:12px">บันทึก</button></form></details>
  ${hist.length ? `<details><summary>รายการที่บันทึก</summary>${hist.map(b => `<div class="rec"><span>${dt(b.t)}<br><small class="mute">${Object.keys(BODY).filter(k => b[k]).map(k => BODY[k][0] + ' ' + L.fmt(b[k])).join(' · ')}</small></span><button class="lnk" data-a="bdel" data-v="${b.t}">ลบ</button></div>`).join('')}</details>` : ''}</section>`;
}
function vPlan() {
  const q = L.seq(S), p = P();
  return `${top('แผนของฉัน', `${L.cust(S) ? 'แผนที่สร้างเอง ' + q.length + ' โปรแกรม' : L.splitName(p.days)} · ${p.days} วันต่อสัปดาห์ · ${p.time} นาที`)}${vCal()}${vFit()}${wdCard()}<section class="card"><h3>ใช้แผนแบบไหน</h3>${chips('planon', [[0, 'แอพจัดให้'], [1, 'สร้างเอง']], S.planOn ? 1 : 0)}</section>${S.planOn ? vEdit() : ''}${S.planOn && !L.cust(S) ? '' : `<section class="card"><h2>ลำดับการฝึก</h2>
  ${q.map((_, i) => { const n = S.next + i, d = L.planDay(S, L.dayKey(S, n)); return `<details ${i ? '' : 'open'}><summary>${i ? '' : 'ถัดไป: '}${d.name}</summary>${list(d.items)}${i ? `<button data-a="jump" data-v="${n}" style="margin-top:10px">ฝึกวันนี้ก่อน</button>` : ''}</details>`; }).join('')}
  </section>`}<section class="card"><h2>ตั้งค่า</h2><p class="mute">${L.GOALS[p.goal].th} · ${L.LEVELS[p.level]} · ${L.EQS[p.eq]} · ระวัง ${p.care.length ? p.care.map(c => L.CARE[c]).join(' ') : 'ไม่มี'}${p.age ? ` · อายุ ${p.age}` : ''}${L.guard(p).gentle ? ' · แบบเบา' : ''}</p><button data-a="ob-open">แก้คำตอบทั้งหมด</button>
  <h3>ดัมเบลเพิ่มครั้งละ</h3>${chips('cfgdb', [1, 2, 2.5].map(n => [n, n + ' กก.']), S.cfg.db)}<h3>บาร์และเครื่องเพิ่มครั้งละ</h3>${chips('cfgbar', [1.25, 2.5, 5].map(n => [n, n + ' กก.']), S.cfg.bar)}<h3>เสียงเตือน</h3>${chips('cfgsnd', [[1, 'เปิด'], [0, 'ปิด']], S.cfg.sound ? 1 : 0)}
  </section>${window.PWA?.card() || ''}<section class="card"><h3>ข้อมูล</h3><p class="mute">${sync === 'cloud' ? 'บันทึกในบัญชีของคุณแล้ว เปิดจากเครื่องอื่นได้' : sync === 'error' ? 'บันทึกในเครื่องนี้ แต่ยังส่งขึ้นบัญชีไม่สำเร็จ จะลองใหม่เมื่อเปิดแอพครั้งหน้า' : 'บันทึกในเครื่องนี้เท่านั้น'}${window.claude ? '' : ` · ${S.bk ? 'สำรองล่าสุด ' + dt(S.bk) : 'ยังไม่เคยสำรอง'}`}${window.PWA ? ` · เวอร์ชัน ${window.PWA.ver}` : ''}</p><div class="row"><button data-a="export">สำรองข้อมูล</button><button data-a="import">นำเข้าข้อมูล</button><input id="file" type="file" accept=".json,.txt,application/json,text/plain" hidden></div></section>`;
}
const lib = (es, on, act = 'info') => `<div class="lib">${es.map(e => `<button data-a="${act}" data-v="${e.id}" ${on ? `aria-pressed="${on.includes(e.id)}"` : ''}>${thumb(e.id)}${e.th}<small>${mus(e)}</small></button>`).join('')}</div>`;
const CAT = { all: 'ทั้งหมด', leg: 'ขาและก้น', push: 'อกและไหล่', pull: 'หลัง', arm: 'แขน', core: 'แกนกลาง', cardio: 'คาร์ดิโอ', stretch: 'ยืดเหยียด' }, CP = { leg: 'squat hinge lunge quad ham calf', push: 'hpush vpush side', pull: 'hpull vpull', arm: 'biceps triceps', core: 'core', cardio: 'cardio', stretch: 'stretch' };
let term = '';
const libList = () => { const s = term.trim().toLowerCase(), es = EX.list.filter(e => (filt === 'all' || CP[filt].split(' ').includes(e.pat)) && (e.th + e.en + mus(e)).toLowerCase().includes(s)); return es.length ? lib(es) : '<p>ไม่พบท่านี้ ลองค้นด้วยชื่อกล้ามเนื้อ เช่น หลัง</p>'; };
const vMoves = () => `${top(`ท่าฝึก ${EX.list.length} ท่า`, 'แตะเพื่อดูภาพเคลื่อนไหว สีส้มคือกล้ามเนื้อที่ใช้')}<section class="card"><input id="find" type="search" placeholder="ค้นชื่อท่าหรือกล้ามเนื้อ" aria-label="ค้นหาท่า" value="${esc(term)}" style="width:100%;background:var(--soft);padding:0 16px"><div class="scr">${Object.entries(CAT).map(([k, t]) => `<button class="chip" data-a="filt" data-v="${k}" aria-pressed="${filt === k}">${t}</button>`).join('')}</div></section><section class="card"><div id="lib">${libList()}</div></section>`;
const val = (e, s) => e.k === 'w' ? `${L.fmt(s.kg)} กก. × ${s.r}` : `${s.r} ${L.unit(e)}`;
function vProgress() {
  if (!logs.length) return `${top('ความก้าวหน้า')}<section class="card fl">${stageHTML('squat', 0, 0)}<div class="pad"><h2>เริ่มนับที่ครั้งแรก</h2><p>ฝึกจบหนึ่งครั้ง ที่นี่จะแสดงสัปดาห์ที่ทำครบ สถิติที่ดีที่สุด และกราฟน้ำหนักของแต่ละท่า</p><button class="go" data-a="tab" data-v="today">ไปฝึกครั้งแรก</button></div></section>${vIn()}${vBody()}`;
  const now = Date.now(), g = P().days, w = L.weeks(logs, g, now), mx = Math.max(g, ...w.map(x => x.n)), pr = L.prs(logs), ids = Object.keys(pr).sort((a, b) => pr[b].t - pr[a].t); if (!exSel || !pr[exSel]) exSel = ids[0];
  const sc = Body.score(logs, g, now), bs = Body.badges(sc), nb = bs.filter(b => !b.on).sort((a, b) => b.pct - a.pct)[0];
  return `${top('ความก้าวหน้า', w[7].n >= g ? 'สัปดาห์นี้ครบเป้าแล้ว' : `สัปดาห์นี้อีก ${g - w[7].n} วันครบเป้า`)}<section class="card">${stats([[L.streak(logs, g, now), 'ครบเป้าติดกัน', 'สัปดาห์'], [L.uniqDays(logs), 'ฝึกทั้งหมด', 'วัน'], [L.fmt(Math.round(sc.v * 10) / 10), 'ยกรวม', 'ตัน']])}</section>
  ${vRange()}${vWhy()}${vIn()}
  <section class="card"><div class="row sp"><h2>เหรียญ</h2><span class="mute">${bs.filter(b => b.on).length} จาก ${bs.length}</span></div>${nb ? nextBadge(nb) : ''}<div class="bd">${bs.map(b => `<div class="${b.on ? '' : 'off'}">${Body.medal(b)}${b.name}</div>`).join('')}</div></section>
  <section class="card"><h2>วันฝึกต่อสัปดาห์</h2><div class="bars">${w.map(x => `<div class="${x.n >= g ? 'hit' : ''}"><span class="num">${x.n}</span><i style="height:${x.n / mx * 96}px"></i>${x.d.getDate()}/${x.d.getMonth() + 1}</div>`).join('')}</div></section>
  ${ids.length ? `<section class="card"><h2>พัฒนาการของท่า</h2><div class="scr">${ids.map(i => `<button class="chip" data-a="exsel" data-v="${i}" aria-pressed="${i === exSel}">${M[i].th}</button>`).join('')}</div><div id="chart"></div></section><section class="card"><h2>สถิติที่ดีที่สุด</h2><div>${ids.map(i => `<div class="rec"><span>${M[i].th}<br><small class="mute">${dt(pr[i].t)}</small></span><b class="num">${val(M[i], pr[i])}</b></div>`).join('')}</div></section>` : ''}
  ${vBody()}<h2 style="padding:22px 4px 0">ประวัติ</h2>${logs.slice(-20).reverse().map(l => { const v = vol(l), n = nset(l), a = (l.ex || []).filter(x => x.sets.length); return `<article class="card"><div class="${n ? 'fd' : ''}"><div><p class="mute">${new Date(l.t).toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'short' })}${l.feel ? ' · ' + ({ easy: 'ง่ายไป', ok: 'กำลังดี', hard: 'หนักไป' }[l.feel] || '') : ''}${l.pain?.length ? ' · เจ็บ' + l.pain.map(k => L.CARE[k] || 'ที่อื่น').join(' ') : ''}</p><h2>${esc(l.name)}</h2></div>${n ? Body.map(Body.ofLogs([l]), undefined, 1) : ''}</div>${stats([[Math.max(1, Math.round((l.dur || 0) / 60)), 'เวลา', 'นาที'], ...(n ? [[n, 'เซ็ต']] : []), ...(v ? [[Math.round(v).toLocaleString(), 'ยกรวม', 'กก.']] : [])], 's')}<details><summary class="mute">รายละเอียด</summary>${a.map(x => `<p>${M[x.id].th}: ${x.sets.map(q => M[x.id].k === 'w' ? L.fmt(q.kg) + '×' + q.r : q.r).join(', ')}</p>`).join('')}${n ? `<button data-a="share" data-v="${l.id}">บันทึกเป็นรูป</button>` : ''}<button class="lnk" data-a="dellog" data-v="${l.id}">ลบรายการนี้</button></details></article>`; }).join('')}`;
}
function chart() {
  const ic = $('#ichart'); if (ic) duo(ic); const e = M[exSel], c = $('#chart'), b = $('#bchart');
  if (c && e) { const H = L.history(logs, exSel).slice(-16); plot(c, H, H.map(x => { const q = L.best(e, x.sets); return e.k === 'w' ? q.kg : q.r; }), e.k === 'w' ? 'กก.' : L.unit(e), e.th); }
  if (b) { if (!S.body.some(x => x[bk])) bk = Object.keys(BODY).find(k => S.body.some(x => x[k])); const H = S.body.filter(x => x[bk]).slice(-24); plot(b, H, H.map(x => x[bk]), BODY[bk][1], BODY[bk][0]); }
}
function plot(c, H, y, u, name) {
  const W0 = c.clientWidth, h = 210;
  let lo = Math.min(...y), hi = Math.max(...y); const pd = Math.max(1, (hi - lo) * .2); lo = Math.max(0, lo - pd); hi += pd;
  const X = i => H.length === 1 ? W0 / 2 : 26 + i * (W0 - 56) / (H.length - 1), Y = v => 34 + (hi - v) / (hi - lo) * (h - 74), n = y.length - 1;
  c.innerHTML = `<svg width="${W0}" height="${h}" role="img" aria-label="กราฟ${name}" style="display:block;font:600 14px var(--sans)"><path d="M0 ${h - 28}H${W0}" stroke="var(--line)"/>${n ? `<path d="M${X(0)} ${h - 28}${y.map((v, i) => 'L' + X(i) + ' ' + Y(v)).join('')}L${X(n)} ${h - 28}Z" fill="var(--tint)"/>` : ''}<path d="${y.map((v, i) => (i ? 'L' : 'M') + X(i) + ' ' + Y(v)).join('')}" fill="none" stroke="#FC4C02" stroke-width="3" stroke-linejoin="round"/>${y.map((v, i) => `<circle cx="${X(i)}" cy="${Y(v)}" r="${i === n ? 6 : 4}" fill="${i === n ? '#FC4C02' : 'var(--card)'}" stroke="#FC4C02" stroke-width="2.5"/>`).join('')}${[...new Set([0, n])].map(i => `<text x="${X(i)}" y="${Y(y[i]) - 13}" text-anchor="${n ? i ? 'end' : 'start' : 'middle'}" fill="var(--ink)">${L.fmt(y[i])} ${u}</text><text x="${X(i)}" y="${h - 8}" text-anchor="${n ? i ? 'end' : 'start' : 'middle'}" fill="var(--mute)">${dt(H[i].t)}</text>`).join('')}</svg>`;
}

// ---------- รายละเอียดท่า ----------
function info(id, i) {
  const e = M[id], al = i !== undefined ? L.alts(id, P()) : [];
  dlg.innerHTML = `${stageHTML(id, 1)}<div class="pad"><div class="row sp" style="flex-wrap:nowrap"><div><h2>${e.th}</h2><p class="mute">${e.en} · ใช้ ${mus(e)}</p></div><button data-a="close">ปิด</button></div>
  <h3>จุดที่ต้องดู</h3><ol class="pts">${e.pts.map((p, n) => `<li><i>${n + 1}</i>${p[1]}</li>`).join('')}</ol><h3>ทำทีละขั้น</h3><ol class="stp">${e.steps.map(s => `<li>${s}</li>`).join('')}</ol><div class="warn"><b>พลาดบ่อย</b><ul>${e.err.map(s => `<li>${s}</li>`).join('')}</ul></div>
  ${e.avoid.length ? `<p class="mute">ท่านี้ใช้${e.avoid.map(a => L.CARE[a]).join(' ')}มาก ถ้าเจ็บแปลบหรือชา ให้หยุดทันที</p>` : '<p class="mute">ถ้าเจ็บแปลบหรือชา ให้หยุดทันที</p>'}
  ${al.length ? `<h3>เปลี่ยนเป็นท่าอื่นที่ฝึกส่วนเดียวกัน</h3>${al.map(a => `<button class="ex" data-a="swap" data-v="${id}" data-to="${a.id}" data-i="${i}">${thumb(a.id)}<span><b>${a.th}</b><small>${mus(a)} · ${L.EQS[a.eq] === 'ไม่มีเลย' ? 'ไม่ใช้อุปกรณ์' : L.EQS[a.eq]}</small></span><span class="mute">เลือก</span></button>`).join('')}` : ''}</div>`;
  if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0; clock = 0;
}
function swapId(from, to, i) {
  if (W) { const it = W.items[i]; if (it.done.length) return toast('เริ่มท่านี้ไปแล้ว จบท่าก่อนหรือกดข้าม'); W.items[i] = prep(L.scheme(M[to], P(), i < 4)); W.items[i].sets = it.sets; local(); }
  else if (L.cust(S)) { const d = S.plan[+L.dayKey(S, S.next).slice(1)]; if (d.items.some(x => x.id === to)) return toast('มีท่านี้ในวันนี้แล้ว'); d.items[i] = L.scheme(M[to], P(), i < 4); save(); }
  else { for (const k in S.swaps) if (S.swaps[k] === from) { delete S.swaps[k]; if (k !== to) S.swaps[k] = to; save(); return; } S.swaps[from] = to; save(); }
}

// ---------- ระหว่างฝึก ----------
const prep = it => { const s = L.suggest(logs, it, S.cfg, Date.now()); return { ...it, kg: s.kg, r: s.r, msg: s.msg, next: s.next, done: [] }; };
function begin(name, items, key) {
  if (gate()) return;
  wake(); W = { id: 'w' + Date.now().toString(36), t0: Date.now(), name, key: key || null, i: 0, items: items.map(prep), rest: null, hold: null }; clock = 0;
  const ids = L.warmIds(P(), setMin()), d = Math.round(L.warmSec(setMin()) / ids.length); runI('วอร์มอัป', L.interval({ work: d, rest: 0, rounds: ids.length, ids, ready: 5 }), 'warm');
}
const setsDone = () => W.items.reduce((s, i) => s + i.done.length, 0);
function vWork() {
  if (W.end) return vEnd(); const it = W.items[W.i], e = M[it.id], n = it.done.length, tot = W.items.reduce((s, i) => s + i.sets, 0), w = e.k === 'w', step = w ? (e.eq === 'gym' || e.bar ? S.cfg.bar : S.cfg.db) : 1;
  const box = (k, l, v, st) => `<div class="step"><label for="w-${k}">${l}</label><div><button data-a="st" data-k="${k}" data-v="-${st}" aria-label="ลด${l}">−</button><input id="w-${k}" data-w="${k}" type="number" inputmode="decimal" min="0" max="999" value="${L.fmt(v)}"><button data-a="st" data-k="${k}" data-v="${st}" aria-label="เพิ่ม${l}">+</button></div></div>`;
  return `<div class="segs" role="img" aria-label="เสร็จ ${setsDone()} จาก ${tot} เซ็ต" style="background:var(--stage)">${W.items.map(x => `<i style="--p:${Math.min(100, x.done.length / x.sets * 100)}%"></i>`).join('')}</div>${stageHTML(it.id, 1)}<div class="pad sheet" style="margin-top:0;border-radius:0"><div class="row sp" style="flex-wrap:nowrap"><div><p class="mute">ท่าที่ ${W.i + 1} จาก ${W.items.length}</p><h2>${e.th}</h2></div><button data-a="info" data-v="${it.id}" data-i="${W.i}">วิธีทำ / เปลี่ยน</button></div>
  <div class="dots">${Array.from({ length: Math.max(it.sets, n) }, (_, i) => `<span class="${i < n ? 'd' : i === n ? 'c' : ''}">${i < n ? (w ? L.fmt(it.done[i].kg) + '×' : '') + it.done[i].r : 'เซ็ต ' + (i + 1)}</span>`).join('')}</div>
  <p>${it.msg}</p>${it.next ? `<button data-a="up" data-v="${it.next}" ${L.alts(it.id, P()).some(a => a.id === it.next) || L.okEx({ ...M[it.next], lv: 1 }, P()) ? '' : 'hidden'}>ลอง ${M[it.next].th}</button>` : ''}
  <div class="big ${w ? '' : 'one'}">${w ? box('kg', 'น้ำหนัก ' + kgTxt(e), it.kg, step) : ''}${box('r', L.unit(e) + (e.uni ? ' ต่อข้าง' : ''), it.r, e.k === 't' ? 5 : 1)}</div>
  <div class="row sp"><button class="lnk" data-a="undo" ${setsDone() ? '' : 'disabled'}>ย้อนเซ็ตล่าสุด</button><button class="lnk" data-a="skip">ข้ามท่านี้</button><button class="lnk" data-a="finish">พอแค่นี้</button></div>
  <details><summary>ท่าทั้งหมดวันนี้</summary>${W.items.map((x, i) => `<button class="ex" data-a="goto" data-v="${i}">${thumb(x.id)}<span><b>${M[x.id].th}</b><small>${x.done.length} จาก ${x.sets} เซ็ต</small></span><span class="mute">${i === W.i ? 'กำลังทำ' : 'ไป'}</span></button>`).join('')}</details></div>
  <div class="dock">${W.rest ? `<div class="rest"><button data-a="r" data-v="-15">−15</button><div class="rg">${ringSvg(Math.max(0, (W.rest.end - Date.now()) / 1000 / (W.rest.tot || 60)), 'rr')}<div>พัก<span class="num" id="rt">${mmss((W.rest.end - Date.now()) / 1000)}</span></div></div><button data-a="r" data-v="15">+15</button><button class="go" data-a="rskip">ข้ามพัก เริ่มเซ็ตต่อไป</button></div>` : e.k === 't' ? `<button class="go" data-a="hold">เริ่มจับเวลา ${it.r} วินาที</button>` : `<button class="go" data-a="set">เซ็ตที่ ${n + 1} เสร็จ</button>`}</div>`;
}
function setDone(r) {
  const it = W.items[W.i]; it.done.push({ kg: M[it.id].k === 'w' ? it.kg : 0, r: r ?? it.r }); buzz(40); wake(); W.last = [...(W.last || []), W.i];
  if (it.done.length >= it.sets) { const n = W.items.findIndex(x => x.done.length < x.sets && !x.skip); if (n < 0) return finish(); W.i = n > W.i ? n : (W.items.findIndex((x, i) => i > W.i && x.done.length < x.sets && !x.skip) + 1 || n + 1) - 1; clock = 0; }
  W.rest = { end: Date.now() + it.rest * 1000, tot: it.rest }; local(); render(); if (it.done.length >= it.sets) scrollTo(0, 0);
}
function finish() { W.rest = null; if (!setsDone()) { W = null; local(); toast('ยังไม่ได้บันทึก เพราะยังไม่มีเซ็ตที่เสร็จ'); render(); return; } W.end = Date.now(); local(); render(); scrollTo(0, 0); beep(660, .2); setTimeout(() => beep(990, .35), 200); }
const toLog = feel => ({ id: W.id, t: W.end, name: W.name, key: W.key, dur: Math.round((W.end - W.t0) / 1000), feel, ...(W.pain?.length ? { pain: W.pain } : {}), ex: W.items.filter(i => i.done.length).map(i => ({ id: i.id, lo: i.lo, hi: i.hi, sets: i.done })) });
function vEnd() {
  const g = toLog(), pr = L.newPrs(logs, g), vol = g.ex.reduce((s, x) => s + x.sets.reduce((a, b) => a + b.kg * b.r, 0), 0);
  const T = P().days, now = Date.now(), a0 = Body.badges(Body.score(logs, T, now)), nw = Body.badges(Body.score([...logs, g], T, now)).filter((b, i) => b.on && !a0[i].on);
  return `<div class="cf">${still || W.pain ? '' : Array.from({ length: 34 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${['#fc4c02', '#ffc2a8', '#1b1b1f', '#e8a200'][i % 4]};animation-duration:${1.9 + (i * 7 % 16) / 10}s;animation-delay:${(i * 3 % 10) / 14}s"></i>`).join('')}</div>${top('เยี่ยมมาก ฝึกจบแล้ว', `ครั้งที่ ${logs.length + 1} ของคุณ`)}<section class="hero"><h1>${esc(g.name)}</h1><p class="mute">${new Date(W.end).toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'long' })}</p><div style="max-width:330px;margin:14px auto">${Body.map(Body.ofLogs([g]), undefined, 1)}</div><div>${stats([[Math.max(1, Math.round(g.dur / 60)), 'เวลา', 'นาที'], [setsDone(), 'เซ็ต'], vol ? [Math.round(vol).toLocaleString(), 'ยกรวม', 'กก.'] : [g.ex.length, 'ท่า']])}</div></section><section class="card">${nw.length ? `<h2>ได้เหรียญใหม่</h2><div class="bd">${nw.map(b => `<div>${Body.medal(b)}${b.name}</div>`).join('')}</div>` : ''}${pr.length ? `<h2>สถิติใหม่</h2>${pr.map(p => `<p><b>${M[p.id].th}</b> ${val(M[p.id], p.old)} เป็น <b>${val(M[p.id], p.b)}</b></p>`).join('')}` : ''}<h2>เจ็บตรงไหนไหม</h2><p class="mute">หมายถึงเจ็บข้อหรือเจ็บแปลบ ไม่นับเมื่อยกล้ามเนื้อตามปกติ</p>${chips('pain', [['no', 'ไม่เจ็บ'], ...Object.entries(L.CARE), ['oth', 'ที่อื่น']], W.pain?.length ? W.pain : ['no'], 1)}${W.pain?.length ? `<div class="warn">${W.pain.some(x => L.CARE[x]) ? '<p>แอพจะพักท่าที่ใช้ส่วนนั้นให้ 14 วัน</p>' : ''}<p>ถ้าปวดบวม ชา อ่อนแรง หรือไม่ดีขึ้นใน 1–2 สัปดาห์ ให้พบแพทย์ ถ้าเจ็บแน่นหน้าอก โทร 1669</p></div>` : ''}<h2>วันนี้รู้สึกอย่างไร</h2><p class="mute">แตะเพื่อบันทึก ถ้าหนักไป ครั้งหน้าแอพจะยังไม่เพิ่มน้ำหนัก</p><div class="feel"><button data-a="feel" data-v="easy">ง่ายไป</button><button data-a="feel" data-v="ok">กำลังดี</button><button data-a="feel" data-v="hard">หนักไป</button></div><button data-a="share" style="width:100%">บันทึกสรุปเป็นรูป</button></section>`;
}
async function share(id) { // รูปสรุป: แชร์ได้บนมือถือ ไม่งั้นบันทึกเป็นไฟล์
  const l = logs.find(x => x.id === id) || (W && toLog()), v = vol(l), i = logs.findIndex(x => x.id === l.id), pr = L.newPrs(i < 0 ? logs : logs.slice(0, i), l).length;
  try {
    const b = await Body.poster({ name: l.name, date: new Date(l.t).toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' }), sets: Body.ofLogs([l]), pr, stats: [[Math.max(1, Math.round(l.dur / 60)), 'เวลา', 'นาที'], [nset(l), 'เซ็ต'], v ? [Math.round(v).toLocaleString(), 'ยกรวม', 'กก.'] : [l.ex.length, 'ท่า']] }), f = 'workout.png';
    const d = await window.claude?.use?.('downloads'); if (d) return void await d.save({ filename: f, data: b }); if (window.claude) return toast('บันทึกรูปจากหน้านี้ไม่ได้');
    const file = new File([b], f, { type: 'image/png' }); if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer:coarse)').matches) return void await navigator.share({ files: [file] });
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  } catch (e) { if (e?.name !== 'AbortError') toast('ยังไม่ได้บันทึกรูป'); }
}
// สำรองข้อมูล: มือถือเปิดเมนูแชร์ (เก็บลงไฟล์ iCloud หรือ Drive ได้) เครื่องอื่นดาวน์โหลด
async function backup() {
  const t = new Date(), nm = `workout-backup-${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`, txt = JSON.stringify({ S, logs, inb }), ok = () => { S.bk = Date.now(); save(); render(); toast('สำรองข้อมูลแล้ว'); };
  try {
    if (window.claude) { const d = await window.claude.use?.('downloads'); if (!d) throw 0; await d.save({ filename: nm + '.json', data: new Blob([txt], { type: 'application/json' }) }); return ok(); }
    if (matchMedia('(pointer:coarse)').matches) for (const [x, ty] of [['.json', 'application/json'], ['.txt', 'text/plain']]) { const f = new File([txt], nm + x, { type: ty }); if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }); return ok(); } }
  } catch (e) { if (e?.name === 'AbortError') return; if (window.claude) return toast('สำรองข้อมูลไม่สำเร็จ'); }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' })); a.download = nm + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); ok();
}
function bkCard() { // เตือนทุก 14 วันเมื่อมีข้อมูลใหม่ เลื่อนได้ 3 วัน
  if (window.claude) return ''; const now = Date.now(), nw = logs.filter(l => l.t > S.bk).length, from = S.bk || logs[0]?.t; if (nw < 2 || !from || now - from < 14 * 864e5 || now - S.bkz < 3 * 864e5) return '';
  return `<section class="card"><h2>เก็บสำเนาไว้หน่อย</h2><p>มีการฝึก ${nw} ครั้งที่ยังไม่ได้สำรอง ข้อมูลอยู่ในเครื่องนี้ที่เดียว ถ้าเครื่องหายหรือลบแอพจะกู้คืนไม่ได้</p><button class="go" data-a="export">สำรองตอนนี้</button><button class="lnk" data-a="later" style="width:100%">เตือนอีก 3 วัน</button></section>`;
}
function addLog(l) { logs.push(l); logs.sort((a, b) => a.t - b.t); remote('logs/' + l.id, l); }

// ---------- ช่วงเวลา (วอร์มอัป / HIIT / Tabata / ค้างท่า / พัก) ----------
function runI(name, ph, then) { wake(); I = { name, ph, then, t0: Date.now(), pause: null, r: null }; tick.p = -1; local(); render(); scrollTo(0, 0); }
const elapsed = () => ((I.pause || Date.now()) - I.t0) / 1000;
const KN = { ready: 'เตรียมตัว', work: 'เล่น', rest: 'พัก' };
function vInt() {
  const a = L.phaseAt(I.ph, elapsed()) || { i: 0, left: 0 }, p = I.ph[a.i], tot = I.ph.reduce((s, x) => s + x.d, 0), nx = I.ph.slice(a.i + 1).find(x => x.k === 'work');
  return `<div class="segs" style="background:var(--card)">${I.ph.filter(x => x.k === 'work').length > 24 ? `<i style="--p:${elapsed() / tot * 100}%"></i>` : I.ph.map((x, i) => x.k === 'work' ? `<i style="--p:${i <= a.i ? 100 : 0}%"></i>` : '').join('')}</div><div class="clock ${p.k}"><h2>${KN[p.k]}${p.id ? ' · ' + (p.k === 'work' ? '' : 'ต่อไป ') + M[p.id].th : ''}</h2><div class="rg">${ringSvg(a.left / p.d, 'ir')}<div><span class="num" id="it" role="timer">${Math.ceil(a.left)}</span></div></div><p>${esc(I.name)}${p.of > 1 ? ` · รอบ ${p.n} จาก ${p.of}` : ''}</p></div>${p.id ? stageHTML(p.id, 1) : ''}
  <div class="dock"><div class="row" style="flex-wrap:nowrap"><button data-a="iprev" aria-label="ย้อนช่วงก่อน">ย้อน</button><button class="go" data-a="ipause">${I.pause ? 'เล่นต่อ' : 'หยุดชั่วคราว'}</button><button data-a="inext">ข้าม</button></div>${!nx || p.k === 'work' && !nx ? '' : `<p class="mute" style="text-align:center;margin-top:6px">ต่อไป ${nx.id ? M[nx.id].th : ''} ${nx.d} วินาที</p>`}<button class="lnk" data-a="iend" style="width:100%">${I.then === 'warm' ? 'ข้ามวอร์มอัป' : 'จบ'}</button></div>`;
}
function endI(full) {
  const x = I, el = Math.min(elapsed(), I.ph.reduce((s, p) => s + p.d, 0)); I = null; if (full) { beep(990, .5); buzz([200, 100, 200]); }
  if (x.then === 'hold' && W) { const w = x.ph.find(p => p.k === 'work').d, n = x.ph.filter(p => p.k === 'work').length; if (full) return setDone(w); const held = Math.min(w, Math.round((el - x.ph[0].d) / n)); if (held >= 5) return setDone(held); }
  if (x.then === 'log' && el >= 60) { const cur = L.phaseAt(x.ph, el), n = cur ? cur.i : x.ph.length; addLog({ id: 'i' + x.t0.toString(36), t: Date.now(), name: x.name, dur: Math.round(el), ex: [] }); save(); toast(`บันทึกแล้ว ${x.ph.slice(0, n).filter(p => p.k === 'work').length} รอบ`); }
  local(); render(); scrollTo(0, 0);
}
function seek(d) { const a = L.phaseAt(I.ph, elapsed()); if (!a) return; const j = Math.max(0, a.i + d); if (j >= I.ph.length) return endI(true); const s = I.ph.slice(0, j).reduce((x, p) => x + p.d, 0); I.t0 = (I.pause || Date.now()) - s * 1000; tick.p = -1; local(); render(); }
const tick = () => {
  if (I) {
    if (I.pause) return; const a = L.phaseAt(I.ph, elapsed()); if (!a) return endI(true); const s = Math.ceil(a.left);
    if (a.i !== tick.p) { if (tick.p >= 0) { const wk = I.ph[a.i].k === 'work'; beep(wk ? 1050 : 520, .35); buzz(wk ? 200 : 90); clock = 0; render(); } tick.p = a.i; tick.s = s; }
    const ir = $('#ir'); if (ir) ir.style.strokeDashoffset = 100 - a.left / I.ph[a.i].d * 100; if (s !== tick.s) { tick.s = s; if (s <= 3 && s > 0) beep(760, .09); } const e = $('#it'); if (e) { e.textContent = s;  }
  } else if (W?.rest) { const s = Math.ceil((W.rest.end - Date.now()) / 1000); if (s <= 0) { W.rest = null; beep(1050, .4); buzz([150, 80, 150]); local(); render(); return; } const rr = $('#rr'); if (rr) rr.style.strokeDashoffset = 100 - Math.min(1, (W.rest.end - Date.now()) / 1000 / (W.rest.tot || 60)) * 100; if (s !== tick.s) { tick.s = s; if (s <= 3) beep(760, .09); const e = $('#rt'); if (e) e.textContent = mmss(s); } }
};
setInterval(tick, 200);

// ---------- วาดหน้าจอ ----------
function render() {
  const op = [...app.querySelectorAll('details')].map(d => d.open), sc = app.dataset.v, scx = $('.scr', app)?.scrollLeft;
  const v = I ? 'int' : W ? 'work' : ob || !S.profile ? 'setup' : tab; if (v === 'setup' && !ob) ob = { goal: 'muscle', level: 1, days: 3, time: 30, eq: 'none', care: [] };
  app.innerHTML = { int: vInt, work: vWork, setup: vSetup, today: vToday, train: vTrain, plan: vPlan, moves: vMoves, progress: vProgress }[v](); app.dataset.v = v; app.toggleAttribute('data-full', v === 'work' && !W.end || v === 'int'); if (sc !== v || render.t !== tab) { app.classList.remove('enter'); void app.offsetWidth; app.classList.add('enter'); setTimeout(() => app.classList.remove('enter'), 600); } render.t = tab; dispatchEvent(new CustomEvent('screen', { detail: !!(W || I) }));
  if (sc === v) { app.querySelectorAll('details').forEach((d, i) => { if (op[i] !== undefined && (v !== 'progress' && op.length === app.querySelectorAll('details').length)) d.open = op[i]; }); if (scx) $('.scr', app).scrollLeft = scx; }
  nav.hidden = !['today', 'train', 'plan', 'moves', 'progress'].includes(v); app.style.paddingBottom = nav.hidden ? v === 'setup' || v === 'work' && W.end ? '28px' : 0 : '';
  nav.innerHTML = TABS.map(([k, t, i]) => `<button data-a="tab" data-v="${k}" ${k === tab ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${i}</svg>${t}</button>`).join(''); chart();
}
const nudge = {};
const A = {
  tab: v => { tab = v; try { history.replaceState(null, '', '#' + v); } catch { } render(); scrollTo(0, 0); }, slow: () => { speed = speed < 1 ? 1 : .4; document.querySelectorAll('[data-a=slow]').forEach(b => b.setAttribute('aria-pressed', speed < 1)); }, play: () => { playing = !playing; document.querySelectorAll('[data-a=play]').forEach(b => b.textContent = playing ? 'หยุดภาพ' : 'เล่นภาพ'); },
  share: v => share(v), 'ob-back': () => { obs--; render(); scrollTo(0, 0); }, 'ob-next': () => {
    if (obs === 6) { const b = L.bmi(ob); if (!ob.sex) return toast('เลือกเพศ หรือกด "ไม่ระบุ"'); if (!ob.age) return toast('ใส่อายุก่อน'); if (ob.age < 18) return toast('แอพนี้ออกแบบสำหรับอายุ 18 ปีขึ้นไป ถ้าอายุน้อยกว่านี้ ควรฝึกกับครูหรือผู้ฝึกสอน'); if (ob.age > 100 || (ob.cm && (ob.cm < 120 || ob.cm > 230)) || (ob.kg0 && (ob.kg0 < 30 || ob.kg0 > 300))) return toast('ตัวเลขดูไม่ถูกต้อง ลองเช็กอีกครั้ง'); if (b && b < 18.5 && ob.goal === 'fat') { ob.goal = 'health'; toast('น้ำหนักของคุณน้อยอยู่แล้ว จึงเปลี่ยนเป้าจากลดไขมันเป็นสุขภาพทั่วไป'); } }
    obs++; render(); scrollTo(0, 0); },
  'ob-open': () => { obs = 0; seen = new Set(); ob = { ...P(), care: [...P().care] }; render(); scrollTo(0, 0); }, 'ob-cancel': () => { ob = null; render(); },
  'ob-health': v => { ob.health ||= []; ob.health = v === 'no' ? [] : ob.health.includes(v) ? ob.health.filter(x => x !== v) : [...ob.health, v]; if (!ob.health.length && v !== 'no') delete ob.health; ob.okdoc = false; render(); }, 'ob-more': () => { ob = { ...P(), care: [...P().care] }; obs = 6; render(); scrollTo(0, 0); },
  okdoc: () => { S.profile.okdoc = true; save(); dlg.close(); render(); toast('บันทึกแล้ว เริ่มเบาๆ และทำตามข้อจำกัดที่แพทย์บอก'); }, healed: v => { delete S.sore[v]; syncIn(); save(); render(); }, pain: v => { W.pain = v === 'no' ? [] : (W.pain || []).includes(v) ? W.pain.filter(x => x !== v) : [...(W.pain || []), v]; local(); render(); },
  'ob-care': v => { ob.care = v === 'no' ? [] : ob.care.includes(v) ? ob.care.filter(x => x !== v) : [...ob.care, v]; render(); },
  'ob-done': () => { const nd = !P() || P().days !== ob.days, ne = !P() || P().eq !== ob.eq; S.profile = ob; if (ob.kg0 && !S.body.length) S.body.push({ t: Date.now(), kg: ob.kg0 }); if (ne) S.swaps = {}; if (nd) { S.wdays = L.defDays(ob.days); S.next = 0; } ob = null; min = null; obs = 0; syncIn(); tab = 'today'; save(); render(); scrollTo(0, 0); },
  min: v => { min = +v; render(); }, mode: v => { mode = v; render(); }, focus: v => { focus = v; render(); }, start: () => { const d = today(); begin(d.name, d.items, d.key); },
  freego: () => { const f = free(); f.ph ? (mode !== 'stretch' && gate()) || runI(f.name, f.ph, 'log') : begin(f.name, f.items); }, stretch: () => { const ids = L.stretchIds(P(), 6); runI('ยืดเหยียด', L.interval({ work: 40, rest: 10, rounds: 6, ids, ready: 5 }), 'log'); },
  pick: v => { S.custom = S.custom.includes(v) ? S.custom.filter(x => x !== v) : [...S.custom, v]; save(); render(); },
  tm: v => { const T = S.cfg.timer; if (v === 'rest') runI('พัก', [{ k: 'rest', d: T.brk }]); else if (v === 'hold') runI('ค้างท่า', [{ k: 'ready', d: 5 }, { k: 'work', d: T.hold }]); else runI(v === 'hiit' ? 'Interval' : 'Tabata', L.interval(v === 'hiit' ? { work: T.work, rest: T.rest, rounds: T.rounds, ids: [undefined] } : { work: 20, rest: 10, rounds: 8, ids: [undefined] }), 'log'); },
  wd: v => { v = +v; const on = S.wdays.includes(v); if (on && S.wdays.length < 2) return toast('ต้องมีวันฝึกอย่างน้อย 1 วัน'); S.wdays = on ? S.wdays.filter(x => x !== v) : [...S.wdays, v]; save(); render(); if (S.wdays.length !== P().days) toast(`เลือกไว้ ${S.wdays.length} วัน เป้าหมายคือ ${P().days} วันต่อสัปดาห์`); },
  jump: v => { S.next = +v; save(); A.tab('today'); }, cfgdb: v => { S.cfg.db = +v; save(); render(); }, cfgbar: v => { S.cfg.bar = +v; save(); render(); }, cfgsnd: v => { S.cfg.sound = v === '1'; save(); render(); wake(); beep(); },
  cmode: v => { cm = v; if (cs) cd = cs; render(); }, cnav: v => { const b = cd || L.d0(Date.now()); cd = cm === 'w' ? plus(b, 7 * v) : new Date(b.getFullYear(), b.getMonth() + +v, 1); cs = null; render(); }, cnow: () => { cd = cs = null; render(); }, cday: v => { const d = new Date(+v); cs = cs && same(cs, d) ? null : d; render(); },
  goday: v => { cm = 'w'; cd = null; cs = new Date(+v); A.tab('plan'); }, prange: v => { pr7 = +v; render(); }, tocal: () => { cm = pr7 === 7 ? 'w' : 'm'; cd = cs = null; A.tab('plan'); },
  inon: v => { S.inOn = v === '1'; syncIn(); save(); render(); }, goalm: () => { S.profile.goal = 'muscle'; save(); render(); toast('ปรับจำนวนครั้งเป็น 8–12 แล้ว'); },
  walk: v => { S.walks.push({ t: Date.now(), m: +v }); save(); render(); buzz(40); toast(`บันทึกเดิน ${v} นาที`); }, unwalk: () => { const i = S.walks.findLastIndex(w => L.wk(w.t) === L.wk(Date.now())); if (i >= 0) S.walks.splice(i, 1); save(); render(); },
  idel: (v, b) => { if (nudge.i !== v) { nudge.i = v; b.textContent = 'แตะอีกครั้ง'; return; } S.del.push(v); inb = inb.filter(x => x.id !== v); remote('inbody/' + v, null); syncIn(); save(); render(); },
  planon: v => { S.planOn = v === '1'; S.next = 0; if (S.planOn && !S.plan) S.plan = L.split(P().days).map(k => { const d = L.planDay({ ...S, planOn: false }, k); return { name: d.name, items: d.items }; }); save(); render(); },
  pmv: v => { const [n, i, d] = v.split(',').map(Number), a = S.plan[n].items; [a[i], a[i + d]] = [a[i + d], a[i]]; save(); render(); }, pdel: v => { const [n, i] = v.split(',').map(Number); S.plan[n].items.splice(i, 1); save(); render(); },
  padd: v => picker(+v), ptog: v => { const [n, id] = v.split(','), d = S.plan[n], i = d.items.findIndex(x => x.id === id); i < 0 ? d.items.push(L.scheme(M[id], P(), d.items.length < 4)) : d.items.splice(i, 1); save(); render(); picker(+n); },
  pnew: () => { if (S.plan.length >= 10) return toast('สร้างได้สูงสุด 10 โปรแกรม'); S.plan.push({ name: 'โปรแกรม ' + (S.plan.length + 1), items: [] }); save(); render(); [...app.querySelectorAll('.ed')].pop().open = true; picker(S.plan.length - 1); },
  pday: (v, b) => { if (nudge.p !== v) { nudge.p = v; b.textContent = 'แตะอีกครั้งเพื่อลบ'; return; } nudge.p = null; S.plan.splice(+v, 1); if (!S.plan.length) { S.plan = null; S.planOn = false; } S.next = 0; save(); render(); },
  bk: v => { bk = v; render(); }, bdel: (v, b) => { if (nudge.b !== v) { nudge.b = v; b.textContent = 'แตะอีกครั้ง'; return; } S.body = S.body.filter(x => x.t !== +v); save(); render(); }, install: () => window.PWA?.install(),
  filt: v => { filt = v; render(); }, exsel: v => { exSel = v; render(); }, info: (v, b) => info(v, b.dataset.i), close: () => dlg.close(), swap: (v, b) => { swapId(v, b.dataset.to, +b.dataset.i); dlg.close(); render(); },
  st: (v, b) => { const it = W.items[W.i], k = b.dataset.k; it[k] = Math.max(k === 'r' ? 1 : 0, Math.round((it[k] + +v) * 100) / 100); $('#w-' + k).value = L.fmt(it[k]); const h = $('[data-a=hold]'); if (h) h.textContent = `เริ่มจับเวลา ${it.r} วินาที`; local(); },
  set: () => setDone(), hold: () => { const it = W.items[W.i]; runI(M[it.id].th, L.interval({ work: it.r, rest: 5, rounds: M[it.id].uni ? 2 : 1, ids: [it.id], ready: 5 }), 'hold'); },
  r: v => { W.rest.end = Math.max(Date.now() + 1000, W.rest.end + v * 1000); local(); tick.s = -1; tick(); }, rskip: () => { W.rest = null; local(); render(); },
  undo: () => { const i = W.last?.pop(); if (i === undefined) return; W.i = i; W.items[i].done.pop(); W.rest = null; local(); render(); }, up: v => { swapId(W.items[W.i].id, v, W.i); render(); },
  skip: () => { W.items[W.i].skip = true; W.rest = null; const n = W.items.findIndex(x => x.done.length < x.sets && !x.skip); if (n < 0) return finish(); W.i = n; clock = 0; local(); render(); scrollTo(0, 0); }, goto: v => { W.i = +v; W.items[W.i].skip = false; clock = 0; local(); render(); scrollTo(0, 0); }, finish,
  feel: v => { const g = toLog(v); addLog(g); for (const k of g.pain || []) if (L.CARE[k]) (S.sore ||= {})[k] = Date.now(); syncIn(); if (W.key) S.next++; W = null; tab = 'progress'; save(); lock?.release?.(); render(); scrollTo(0, 0); toast('บันทึกแล้ว'); },
  ipause: () => { if (I.pause) { I.t0 += Date.now() - I.pause; I.pause = null; } else I.pause = Date.now(); local(); render(); }, inext: () => seek(1), iprev: () => seek(-1), iend: () => endI(false),
  dellog: (v, b) => { if (nudge.d !== v) { nudge.d = v; b.textContent = 'แตะอีกครั้งเพื่อลบถาวร'; return; } S.del.push(v); logs = logs.filter(l => l.id !== v); remote('logs/' + v, null); save(); render(); },
  export: () => backup(), later: () => { S.bkz = Date.now(); save(); render(); }, import: () => $('#file').click()
};
document.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (b && !b.disabled) A[b.dataset.a.startsWith('ob-') && !A[b.dataset.a] ? 'obset' : b.dataset.a](b.dataset.v, b); else if (ev.target === dlg) dlg.close(); });
A.obset = (v, b) => { const k = b.dataset.a.slice(3); ob[k] = isNaN(v) ? v : +v; seen.add(k); render(); setTimeout(() => { if (OB[obs]?.[0] === k && ob) { obs++; render(); scrollTo(0, 0); } }, 180); };
document.addEventListener('input', ev => { if (ev.target.dataset.ob && ob) { const n = parseFloat(ev.target.value); if (n) ob[ev.target.dataset.ob] = n; else delete ob[ev.target.dataset.ob]; } if (ev.target.id === 'find') { term = ev.target.value; $('#lib').innerHTML = libList(); } });
document.addEventListener('change', async ev => {
  const e = ev.target; if (e.dataset.w) { const it = W.items[W.i], n = Math.min(999, Math.max(e.dataset.w === 'r' ? 1 : 0, +e.value || 0)); it[e.dataset.w] = e.dataset.w === 'r' ? Math.round(n) : n; local(); e.value = L.fmt(it[e.dataset.w]); const h = $('[data-a=hold]'); if (h) h.textContent = `เริ่มจับเวลา ${it.r} วินาที`; }
  if (e.dataset.pn) { S.plan[+e.dataset.pn].name = e.value.trim() || 'โปรแกรม ' + (+e.dataset.pn + 1); save(); render(); }
  if (e.dataset.pi) { const [n, i, k] = e.dataset.pi.split(','), it = S.plan[+n].items[+i]; it[k] = Math.round(Math.min(+e.max, Math.max(+e.min, +e.value || +e.min))); if (it.hi < it.lo) k === 'lo' ? it.hi = it.lo : it.lo = it.hi; save(); render(); }
  if (e.dataset.t) { S.cfg.timer[e.dataset.t] = Math.round(Math.min(+e.max, Math.max(+e.min, +e.value || +e.min))); save(); render(); }
  if (e.id === 'file' && e.files[0]) { try { const d = JSON.parse(await e.files[0].text()); const pushIn = () => { S.del = S.del.filter(i => !(d.inb || []).some(l => l.id === i)); mergeIn(d.inb); for (const l of inb) remote('inbody/' + l.id, l); }; if (!d.S && Array.isArray(d.inb) && d.inb.length && d.inb.every(okIn)) { pushIn(); save(); render(); toast(`นำเข้า InBody แล้ว ${d.inb.length} ครั้ง`); e.value = ''; return; } if (!okMain(d.S) || !d.S.profile || !Array.isArray(d.logs)) throw 0; const del = S.del; adopt(d.S); S.del = del.filter(i => !d.logs.some(l => l.id === i)); merge(d.logs); pushIn(); save(); for (const l of logs) remote('logs/' + l.id, l); render(); toast(`นำเข้าแล้ว ${d.logs.length} ครั้ง`); } catch { toast('ไฟล์นี้ไม่ใช่ข้อมูลสำรองของแอพ'); } }
});
document.addEventListener('submit', ev => { ev.preventDefault(); if (ev.target.id === 'inf') {
    const g = k => parseFloat($('#i-' + k).value), [y, m, d] = $('#i-d').value.split('-').map(Number), r = { id: 'b' + Date.now().toString(36), t: +new Date(y, m - 1, d, 8), sex: $('#i-sex').value, kg: g('kg'), smm: g('smm'), pbf: g('pbf') }, q = Object.keys(SEG).map(k => [k, g(k)]), n = q.filter(z => z[1]).length;
    const bf = g('bfm'), er = t => { const e = $('#ierr'); e.hidden = false; e.textContent = t; e.scrollIntoView({ block: 'center' }); };
    if (!y || !r.kg || !r.smm || !r.pbf || !bf) return er('ใส่ 5 ช่องแรกให้ครบ: วันที่ น้ำหนัก มวลไขมัน ไขมัน % และกล้ามเนื้อ');
    if (r.t > Date.now() + 864e5) return er('วันที่อยู่ในอนาคต ลองดูวันที่บนใบอีกครั้ง');
    if (Math.abs(r.kg * r.pbf / 100 - bf) > .6) return er(`ตัวเลขไม่ตรงกัน น้ำหนัก ${n1(r.kg)} กก. ไขมัน ${n1(r.pbf)}% ควรได้มวลไขมันราว ${n1(r.kg * r.pbf / 100)} กก. แต่กรอก ${n1(bf)} กก. ลองดูว่าสลับช่อง กก. กับ % หรือไม่`);
    const ra = r.smm / (r.kg - bf); if (ra < .42 || ra > .68) return er(`กล้ามเนื้อโครงร่าง ${n1(r.smm)} กก. ดูไม่เข้ากับน้ำหนัก ลองดูว่าใช้แถว "มวลกล้ามเนื้อโครงร่าง" หรือไม่`);
    if (inb.some(x => same(x.t, r.t))) return er('มีผลของวันนี้อยู่แล้ว ลบรายการเดิมใน "ผลทั้งหมด" ก่อน'); if (n && n < 5) return toast('ค่ารายส่วนต้องใส่ครบ 5 ช่อง หรือเว้นไว้ทั้งหมด'); if (n) r.seg = Object.fromEntries(q); if (g('vf')) r.vf = g('vf');
    mergeIn([r]); remote('inbody/' + r.id, r); save(); render(); return toast('บันทึกแล้ว แผนปรับตามผลใหม่'); }
  if (ev.target.id !== 'bf') return; const b = { t: Date.now() }; for (const k in BODY) { const v = parseFloat($('#b-' + k).value); if (v) b[k] = v; } if (Object.keys(b).length < 2) return toast('กรอกอย่างน้อยหนึ่งช่อง'); S.body.push(b); save(); render(); toast('บันทึกแล้ว'); });
if (rescued) toast('ข้อมูลล่าสุดเสีย จึงกู้จากสำเนาก่อนหน้าให้แล้ว');
addEventListener('pwa', () => { if (!W && !I && tab === 'plan') render(); });
new ResizeObserver(chart).observe(app);
document.addEventListener('visibilitychange', () => { if (!document.hidden && (W || I)) { wake(); tick(); } });
render(); connect();
}
