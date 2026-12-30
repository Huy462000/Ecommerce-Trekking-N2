// Nối các trang giao diện có sẵn với backend
(function () {
  const call = (url, method) => fetch('/api' + url, { method });
  const KEY = 'trekaholic-user';

  // Menu tài khoản đọc localStorage: đồng bộ theo phiên đăng nhập thật
  call('/auth/me').then(async (res) => {
    const saved = localStorage.getItem(KEY);
    if (res.status === 401 && saved) { localStorage.removeItem(KEY); location.reload(); }
    if (res.ok && !saved) {
      localStorage.setItem(KEY, JSON.stringify({ name: (await res.json()).data.name }));
      location.reload();
    }
  }).catch(() => {});

  const goPay = (slug) => { location.href = 'thanh-toan.html?tour=' + encodeURIComponent(slug); };

  document.addEventListener('click', (event) => {
    if (event.target.closest('[data-signout]')) call('/auth/logout', 'POST');
    // Nút "Đặt tour" trong giỏ: thay cho bản demo cũ
    if (event.target.closest('[data-checkout]')) {
      event.stopImmediatePropagation();
      const items = JSON.parse(localStorage.getItem('trekaholic-cart') || '[]');
      if (items.length) goPay(items[0].id);
    }
  }, true);

  // Trang chi tiết tour: "Chọn ngày khởi hành" dẫn tới thanh toán
  const add = document.querySelector('.detail-actions [data-add-cart]');
  const pick = document.querySelector('.detail-actions a');
  if (add && pick) pick.addEventListener('click', (event) => { event.preventDefault(); goPay(add.dataset.id); });
})();
