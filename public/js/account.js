/* Đăng ký, đăng nhập, hồ sơ và đơn hàng - bản gọi backend thật */
(function () {
  const $ = (id) => document.getElementById(id);
  const authPanel = $('auth-panel'), dashboard = $('customer-dashboard');
  if (!authPanel || !dashboard) return;
  const loginForm = $('login-form'), registerForm = $('register-form'), profileForm = $('profile-form');
  const STATUS = { pending_payment: 'Chờ thanh toán', confirmed: 'Đã xác nhận', change_requested: 'Yêu cầu hủy/dời',
    needs_refund: 'Cần hoàn tiền', completed: 'Hoàn thành', cancelled: 'Đã hủy' };

  async function api(url, method = 'GET', body) {
    const res = await fetch('/api' + url, { method, headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(json.error?.message || 'Không kết nối được máy chủ'), { status: res.status });
    return json.data;
  }
  const el = (tag, className, text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
  function message(id, text, success) { const n = $(id); n.textContent = text; n.classList.toggle('success', !!success); }

  async function renderOrders() {
    const list = $('orders-list');
    const orders = await api('/me/bookings');
    if (!orders.length) return list.replaceChildren(el('div', 'orders-empty', 'Bạn chưa có đơn đặt tour nào.'));
    list.replaceChildren(...orders.map((o) => {
      const card = el('article', 'order-card');
      const top = el('div', 'order-top');
      top.append(el('strong', '', `${o.code} · ${o.startDate.split('-').reverse().join('/')}`), el('span', 'order-status', STATUS[o.status]));
      card.append(top, el('p', 'order-items', `${o.tourName} × ${o.people}`),
        el('div', 'order-meta', 'Tổng tiền: ' + Number(o.total).toLocaleString('vi-VN') + ' đ'));
      if (o.status === 'pending_payment') {
        const pay = el('button', 'account-submit', 'Thanh toán ngay');
        pay.type = 'button';
        pay.onclick = async () => {
          try { location.href = (await api(`/bookings/${o.code}/payments`, 'POST')).paymentUrl; }
          catch (e) { pay.textContent = e.message; }
        };
        card.append(pay);
      }
      return card;
    }));
  }

  async function render() {
    let profile = null;
    try { profile = await api('/me/profile'); } catch (e) { if (e.status !== 401) message('login-feedback', e.message); }
    authPanel.hidden = !!profile;
    dashboard.hidden = !profile;
    if (!profile) return;
    $('welcome-name').textContent = profile.fullName;
    profileForm.elements.name.value = profile.fullName;
    profileForm.elements.email.value = profile.email;
    profileForm.elements.phone.value = profile.phone;
    await renderOrders();
  }

  function signedIn(user) {
    localStorage.setItem('trekaholic-user', JSON.stringify({ name: user.name }));
    const back = sessionStorage.getItem('tk-quay-lai');
    sessionStorage.removeItem('tk-quay-lai');
    if (back) location.href = back; else location.reload();
  }
  function submit(form, feedback, work) {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      try { await work(Object.fromEntries(new FormData(form))); }
      catch (e) { message(feedback, e.message); }
    });
  }
  submit(loginForm, 'login-feedback', async (d) =>
    signedIn(await api('/auth/login', 'POST', { identifier: d.email, password: d.password })));
  submit(registerForm, 'register-feedback', async (d) => {
    if (d.password !== d.confirm) throw new Error('Mật khẩu nhập lại chưa khớp.');
    await api('/auth/register', 'POST', { fullName: d.name, email: d.email, phone: d.phone, password: d.password });
    signedIn(await api('/auth/login', 'POST', { identifier: d.email, password: d.password }));
  });
  submit(profileForm, 'profile-feedback', async () => {
    const old = await api('/me/profile');
    await api('/me/profile', 'PUT', { ...old, fullName: profileForm.elements.name.value, phone: profileForm.elements.phone.value });
    message('profile-feedback', 'Đã lưu hồ sơ.', true);
  });

  function selectTab(name) {
    document.querySelectorAll('[data-auth-tab]').forEach((t) => {
      t.classList.toggle('is-active', t.dataset.authTab === name);
      t.setAttribute('aria-selected', String(t.dataset.authTab === name));
    });
    loginForm.hidden = name === 'register';
    registerForm.hidden = name !== 'register';
  }
  document.querySelectorAll('[data-auth-tab]').forEach((b) => b.addEventListener('click', () => selectTab(b.dataset.authTab)));
  selectTab(location.hash === '#register' ? 'register' : 'login');
  render();
})();
