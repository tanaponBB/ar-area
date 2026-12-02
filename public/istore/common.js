// Shared helpers for the i-Store AR demo pages (plain script, no modules).
(function () {
  const QR_LIB = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
  let qrLoading = null;

  // Load qrcodejs once; resolves to window.QRCode.
  window.loadQR = function () {
    if (window.QRCode) return Promise.resolve(window.QRCode);
    if (!qrLoading) qrLoading = new Promise((ok, fail) => {
      const s = document.createElement('script');
      s.src = QR_LIB; s.onload = () => ok(window.QRCode); s.onerror = fail;
      document.head.appendChild(s);
    });
    return qrLoading;
  };

  // Draw a QR code for `text` into element `el`.
  window.drawQR = async function (el, text, size, dark) {
    const QRCode = await window.loadQR();
    el.innerHTML = '';
    new QRCode(el, { text, width: size || 160, height: size || 160, colorDark: dark || '#0f1e33', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M });
  };

  // On a desktop, show a QR code that opens this page on a phone.
  window.phoneQR = function (url) {
    const box = document.querySelector('.phoneqr');
    if (!box || !matchMedia('(min-width:1100px) and (hover:hover)').matches) return;
    const target = url || location.href;
    if (!box.querySelector('.qx')) { const x = document.createElement('button'); x.className = 'qx'; x.setAttribute('aria-label', 'ซ่อน'); x.textContent = '×'; x.onclick = () => box.classList.add('empty'); box.appendChild(x); }
    if (/^http:\/\/(localhost|127\.)/.test(target)) {
      box.querySelector('span').textContent = 'มือถือเปิด localhost ไม่ได้ ใช้ npm run tunnel หรือ deploy ขึ้น Vercel แล้วเปิดลิงก์ HTTPS';
    }
    window.drawQR(box.querySelector('.qr'), target, 112).catch(() => box.classList.add('empty'));
  };

  let toastTimer;
  window.toast = function (msg, ms) {
    let t = document.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('on'), ms || 2600);
  };

  window.store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };

  window.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
})();
