// Nạp toàn bộ tour của giao diện vào CSDL. Chạy lại được, không tạo trùng.
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const db = require('../src/db');

(async () => {
  const window = {};
  new Function('window', fs.readFileSync(path.join(__dirname, '../public/js/tours-data.js'), 'utf8'))(window);
  const slugify = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 100);
  const levels = { 'Dễ': 'easy', 'Trung bình': 'medium' };

  for (const t of window.TREKAHOLIC_TOURS) {
    const place = String(t.location).slice(0, 100);
    await db.execute('INSERT IGNORE INTO locations (name,slug) VALUES (?,?)', [place, slugify(place)]);
    const [[loc]] = await db.execute('SELECT id FROM locations WHERE slug=?', [slugify(place)]);
    await db.execute(
      `INSERT INTO tours (slug,name,location_id,level,days,distance_km,elevation_m,image) VALUES (?,?,?,?,?,?,?,?)
       ON DUPLICATE KEY UPDATE name=VALUES(name), image=VALUES(image)`,
      [t.slug, t.name, loc.id, levels[t.difficulty] || 'hard', parseInt(t.duration) || 1, t.km, t.elevation, t.image || null]);
    const [[row]] = await db.execute('SELECT id FROM tours WHERE slug=?', [t.slug]);
    const [deps] = await db.execute('SELECT id FROM departures WHERE tour_id=?', [row.id]);
    if (!deps.length) {
      for (const after of [20, 45]) {
        await db.execute(
          'INSERT INTO departures (tour_id,start_date,capacity,price_full,price_self) VALUES (?, CURDATE() + INTERVAL ? DAY, 12, ?, ?)',
          [row.id, after, t.price, t.price]);
      }
    }
    // Giá trong CSDL khớp giá hiển thị trên web
    await db.execute('UPDATE departures SET price_full=?, price_self=? WHERE tour_id=?', [t.price, t.price, row.id]);
  }
  console.log(`Đã nạp ${window.TREKAHOLIC_TOURS.length} tour`);
  await db.end();
})().catch((e) => { console.error(e.message); process.exit(1); });
