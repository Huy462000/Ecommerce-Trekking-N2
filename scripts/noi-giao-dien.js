// Chạy sau khi chép giao diện vào public/. Chạy lại nhiều lần cũng không sao.
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..', 'public');
const tag = '<script src="js/noi-backend.js"></script>';
let count = 0;
for (const name of fs.readdirSync(dir).filter((f) => f.endsWith('.html') && !['thanh-toan.html', 'ket-qua.html'].includes(f))) {
  const file = path.join(dir, name);
  const html = fs.readFileSync(file, 'utf8');
  if (html.includes('js/noi-backend.js')) continue;
  const next = html.includes('</body>') ? html.replace('</body>', tag + '</body>') : html + tag;
  fs.writeFileSync(file, next.replaceAll('minlength="6"', 'minlength="8"').replace('ít nhất 6 ký tự', 'ít nhất 8 ký tự'));
  count++;
}
console.log(`Đã nối ${count} trang`);
