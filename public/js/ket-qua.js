// Trạng thái luôn hỏi máy chủ, không tin tham số trên URL
(async function () {
  const box = document.getElementById('box');
  box.classList.add('tk-center');
  const code = new URLSearchParams(location.search).get('code');
  const link = (href, textContent, line) => tkEl('a', { href, textContent, className: 'tk-btn' + (line ? ' line' : '') });
  const show = (ok, title, text, rows = [], actions = []) => box.replaceChildren(
    tkEl('div', { className: 'tk-icon' + (ok ? '' : ' bad'), textContent: ok ? '✓' : '!' }),
    tkEl('h1', { textContent: title }), tkEl('p', { textContent: text }),
    tkEl('div', { className: 'tk-info' }, ...rows.map(([a, b]) => tkEl('div', {}, tkEl('span', { textContent: a }), tkEl('strong', { textContent: b })))),
    tkEl('div', { className: 'tk-actions' }, ...actions));
  const home = link('index.html', 'Về trang chủ', true);
  const orders = link('account.html#orders', 'Đơn hàng của tôi');
  if (!code) return show(false, 'Không xác minh được giao dịch', 'Vui lòng kiểm tra lại đơn hàng của bạn.', [], [orders, home]);
  try {
    const b = await tkApi('/me/bookings/' + encodeURIComponent(code));
    const rows = [['Mã đặt chỗ', b.code], ['Tour', b.tourName], ['Khởi hành', tkDate(b.startDate)],
      ['Số khách', String(b.people)], ['Số tiền', tkMoney(b.total)]];
    if (b.status === 'confirmed') show(true, 'Thanh toán thành công!', 'Chỗ của bạn đã được xác nhận. Hẹn gặp bạn trên cung đường!', rows, [orders, home]);
    else if (b.status === 'needs_refund') show(false, 'Đợt này đã hết chỗ', 'Chúng tôi sẽ liên hệ hoàn tiền cho bạn.', rows, [orders, home]);
    else show(false, 'Thanh toán chưa thành công', 'Bạn có thể thử lại trong mục Đơn hàng khi còn thời gian giữ chỗ.', rows, [orders, home]);
  } catch (e) {
    show(false, 'Chưa xem được đơn', e.status === 401 ? 'Hãy đăng nhập để xem đơn ' + code : e.message, [], [link('account.html#login', 'Đăng nhập'), home]);
  }
})();
