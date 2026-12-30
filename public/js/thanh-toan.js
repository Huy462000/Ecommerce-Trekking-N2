(async function () {
  const box = document.getElementById('box');
  const slug = new URLSearchParams(location.search).get('tour') || 'fansipan-sinchai';
  const show = (...nodes) => box.replaceChildren(...nodes);
  try {
    let profile;
    try { profile = await tkApi('/me/profile'); } catch (e) {
      if (e.status !== 401) throw e;
      sessionStorage.setItem('tk-quay-lai', location.pathname + location.search);
      location.href = 'account.html#login';
      return;
    }
    const base = '/tours/' + encodeURIComponent(slug);
    const [tour, all] = await Promise.all([tkApi(base), tkApi(base + '/departures')]);
    const departures = all.filter((d) => d.bookable);
    if (!departures.length) return show(tkEl('h1', { textContent: tour.name }), tkEl('p', { textContent: 'Tour này hiện chưa có đợt còn chỗ.' }));

    const select = tkEl('select');
    departures.forEach((d) => select.append(tkEl('option', { value: d.id,
      textContent: `${tkDate(d.startDate)} · còn ${d.available} chỗ · ${tkMoney(d.priceFull)}/khách` })));
    const inCart = JSON.parse(localStorage.getItem('trekaholic-cart') || '[]').find((i) => i.id === slug);
    const people = tkEl('input', { type: 'number', min: 1, max: 12, value: inCart?.qty || 1 });
    const names = tkEl('div');
    const contact = tkEl('input', { required: true, value: profile.emergencyName || '' });
    const phone = tkEl('input', { required: true, pattern: '0[0-9]{9}', value: profile.emergencyPhone || '' });
    const total = tkEl('strong');
    const error = tkEl('p', { className: 'tk-error' });
    const button = tkEl('button', { className: 'tk-btn tk-full', textContent: 'Thanh toán qua VNPay' });
    let code, sent; // đơn đã tạo, bấm lại không tạo trùng

    function redraw() {
      const n = Math.min(Math.max(parseInt(people.value) || 1, 1), 12);
      const old = [...names.querySelectorAll('input')].map((i) => i.value);
      names.replaceChildren(...Array.from({ length: n }, (_, i) => tkEl('div', {},
        tkEl('label', { textContent: `Họ tên khách ${i + 1}` }),
        tkEl('input', { required: true, value: old[i] ?? (i === 0 ? profile.fullName : '') }))));
      total.textContent = tkMoney(n * departures.find((d) => d.id == select.value).priceFull);
    }
    select.onchange = people.oninput = redraw;

    const form = tkEl('form', {},
      tkEl('label', { textContent: 'Ngày khởi hành' }), select,
      tkEl('label', { textContent: 'Số khách' }), people, names,
      tkEl('label', { textContent: 'Người liên hệ khẩn cấp' }), contact,
      tkEl('label', { textContent: 'SĐT khẩn cấp (10 số)' }), phone,
      tkEl('div', { className: 'tk-total' }, tkEl('span', { textContent: 'Tổng tiền' }), total),
      error, button,
      tkEl('p', { textContent: 'Chỗ được giữ 15 phút kể từ khi bạn bấm thanh toán.' }));
    form.onsubmit = async (event) => {
      event.preventDefault();
      button.disabled = true;
      error.textContent = '';
      try {
        const travelers = [...names.querySelectorAll('input')].map((i) => ({ fullName: i.value }));
        const order = { departureId: Number(select.value), people: travelers.length, ticketType: 'full',
          travelers, emergencyContact: { name: contact.value, phone: phone.value } };
        const key = JSON.stringify(order);
        if (key !== sent) {
          if (code) await tkApi(`/me/bookings/${code}/cancel`, 'POST').catch(() => {});
          code = (await tkApi('/bookings', 'POST', order)).code;
          sent = key;
        }
        const { paymentUrl } = await tkApi(`/bookings/${code}/payments`, 'POST');
        localStorage.removeItem('trekaholic-cart');
        location.href = paymentUrl;
      } catch (e) {
        error.textContent = e.message;
        button.disabled = false;
      }
    };
    show(tkEl('h1', { textContent: 'Đặt tour & thanh toán' }), tkEl('p', { textContent: tour.name }), form);
    redraw();
  } catch (e) {
    show(tkEl('p', { className: 'tk-error', textContent: e.message }), tkEl('a', { href: 'tours.html', textContent: 'Quay lại danh sách tour' }));
  }
})();
