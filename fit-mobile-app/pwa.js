// ติดตั้งบนหน้าจอโฮมและใช้งานออฟไลน์
window.PWA = (() => {
  let ev = null; const on = () => matchMedia('(display-mode:standalone)').matches || navigator.standalone === true, ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const tell = () => dispatchEvent(new Event('pwa'));
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ev = e; tell(); }); addEventListener('appinstalled', () => { ev = null; tell(); });
  navigator.serviceWorker?.register('sw.js').catch(() => { }); navigator.storage?.persist?.().catch(() => { });
  return {
    install: async () => { if (!ev) return; ev.prompt(); await ev.userChoice; ev = null; tell(); },
    card: () => on() ? '' : `<section class="card"><h3>ติดตั้งเป็นแอพ</h3>${ev ? '<button class="go" data-a="install">ติดตั้งบนเครื่องนี้</button>' : ios ? '<p>เปิดหน้านี้ใน Safari กดปุ่มแชร์ แล้วเลือก "เพิ่มไปยังหน้าจอโฮม"</p>' : '<p>เปิดเมนูของ Chrome แล้วเลือก "ติดตั้งแอป" หรือ "เพิ่มลงในหน้าจอหลัก"</p>'}<p class="mute">ติดตั้งก่อนเริ่มบันทึก เพราะบน iPhone ข้อมูลในแอพกับใน Safari แยกกัน</p></section>`
  };
})();
