// ติดตั้งบนหน้าจอโฮมและใช้งานออฟไลน์
window.PWA = (() => {
  let ev = null; const on = () => matchMedia('(display-mode:standalone)').matches || navigator.standalone === true, ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const tell = () => dispatchEvent(new Event('pwa'));
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ev = e; tell(); }); addEventListener('appinstalled', () => { ev = null; tell(); });
  // มีเวอร์ชันใหม่: ขึ้นแถบให้กด ไม่รีโหลดเอง และไม่ขึ้นระหว่างฝึก
  const sw = navigator.serviceWorker; let had = !!sw?.controller, fresh = false, busy = false;
  const bar = document.createElement('div'); bar.className = 'upd'; bar.hidden = true; bar.setAttribute('role', 'status'); bar.innerHTML = '<span>มีเวอร์ชันใหม่ ข้อมูลเดิมยังอยู่ครบ</span><button>อัปเดต</button>'; bar.lastChild.onclick = () => location.reload(); document.body.append(bar);
  const show = () => { bar.hidden = !fresh || busy; }; addEventListener('screen', e => { busy = e.detail; show(); });
  sw?.addEventListener('controllerchange', () => { if (had) { fresh = true; show(); } had = true; });
  sw?.register('sw.js', { updateViaCache: 'none' }).then(r => { let t = Date.now(); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - t > 6e5) { t = Date.now(); r.update().catch(() => { }); } }); }).catch(() => { }); navigator.storage?.persist?.().catch(() => { });
  return {
    ver: '2026.12.29-f2b2',
    install: async () => { if (!ev) return; ev.prompt(); await ev.userChoice; ev = null; tell(); },
    card: () => on() ? '' : `<section class="card"><h3>ติดตั้งเป็นแอพ</h3>${ev ? '<button class="go" data-a="install">ติดตั้งบนเครื่องนี้</button>' : ios ? '<p>เปิดหน้านี้ใน Safari กดปุ่มแชร์ แล้วเลือก "เพิ่มไปยังหน้าจอโฮม"</p>' : '<p>เปิดเมนูของ Chrome แล้วเลือก "ติดตั้งแอป" หรือ "เพิ่มลงในหน้าจอหลัก"</p>'}<p class="mute">ติดตั้งก่อนเริ่มบันทึก เพราะบน iPhone ข้อมูลในแอพกับใน Safari แยกกัน</p></section>`
  };
})();
