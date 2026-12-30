// Hàm dùng chung cho các trang đặt tour
window.tkApi = async function (url, method = 'GET', body) {
  const res = await fetch('/api' + url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(json.error?.message || 'Không kết nối được máy chủ'), { status: res.status });
  return json.data;
};
window.tkMoney = (n) => Number(n).toLocaleString('vi-VN') + ' đ';
window.tkDate = (d) => d.split('-').reverse().join('/');
window.tkEl = (tag, attrs = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), attrs);
  node.append(...children);
  return node;
};
