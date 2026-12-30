const router = require('express').Router();
const db = require('../db');
const { HOLDING } = require('../services/slots');
const { ApiError, wrap, invalid } = require('../http');

// Lịch khởi hành kèm số chỗ trống
const DEPARTURES = `
  SELECT d.*, GREATEST(d.capacity - COALESCE(b.taken,0), 0) AS available
  FROM departures d
  LEFT JOIN (SELECT departure_id, SUM(people) AS taken FROM bookings
             WHERE ${HOLDING} GROUP BY departure_id) b ON b.departure_id = d.id`;

router.get('/tours', wrap(async (req, res) => {
  const { q, level, location, minPrice, maxPrice, from, to, people, maxDays, sort } = req.query;
  if (Object.values(req.query).some((v) => typeof v !== 'string')) throw invalid('Tham số không hợp lệ');
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 12, 1), 50);

  const where = ['t.is_hidden = 0'];
  const args = [];
  const add = (sql, ...values) => { where.push(sql); args.push(...values); };

  if (q) add('(t.name LIKE ? OR l.name LIKE ?)', `%${q}%`, `%${q}%`);
  if (level) {
    const levels = level.split(',');
    add(`t.level IN (${levels.map(() => '?').join(',')})`, ...levels);
  }
  if (location) add('l.slug = ?', location);
  if (maxDays) add('t.days <= ?', Number(maxDays) || 0);
  if (minPrice) add('p.priceFrom >= ?', Number(minPrice) || 0);
  if (maxPrice) add('p.priceFrom <= ?', Number(maxPrice) || 0);
  if (from || to || people) {
    add(`EXISTS (SELECT 1 FROM (${DEPARTURES}) x WHERE x.tour_id = t.id AND x.status='open'
          AND x.start_date > CURDATE() AND x.start_date BETWEEN ? AND ? AND x.available >= ?)`,
      from || '1000-01-01', to || '9999-12-31', Number(people) || 1);
  }

  const orders = {
    price_asc: 'p.priceFrom ASC', price_desc: 'p.priceFrom DESC',
    date_asc: 'p.nextDate ASC', newest: 't.created_at DESC'
  };
  const base = `
    FROM tours t
    JOIN locations l ON l.id = t.location_id
    LEFT JOIN (SELECT tour_id, MIN(price_self) AS priceFrom, MIN(start_date) AS nextDate
               FROM departures WHERE status='open' AND start_date > CURDATE() GROUP BY tour_id) p
      ON p.tour_id = t.id
    WHERE ${where.join(' AND ')}`;

  // db.query (không phải execute) vì LIMIT dạng số; giá trị vẫn được escape
  const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total ${base}`, args);
  const [rows] = await db.query(
    `SELECT t.slug, t.name, t.level, t.days, t.image, l.name AS location, p.priceFrom, p.nextDate
     ${base} ORDER BY ${orders[sort] || orders.newest}, t.id LIMIT ? OFFSET ?`,
    [...args, limit, (page - 1) * limit]);
  res.json({ data: rows, meta: { page, limit, total } });
}));

async function findTour(slug) {
  const [[tour]] = await db.execute(
    `SELECT t.*, l.name AS location FROM tours t JOIN locations l ON l.id=t.location_id
     WHERE t.slug=? AND t.is_hidden=0`, [slug]);
  if (!tour) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy tour');
  return tour;
}

router.get('/tours/:slug', wrap(async (req, res) => res.json({ data: await findTour(req.params.slug) })));

router.get('/tours/:slug/departures', wrap(async (req, res) => {
  const tour = await findTour(req.params.slug);
  const [rows] = await db.execute(
    `${DEPARTURES} WHERE d.tour_id=? AND d.start_date > CURDATE() ORDER BY d.start_date`, [tour.id]);
  res.json({ data: rows.map((d) => ({
    id: d.id, startDate: d.start_date, status: d.status, capacity: d.capacity,
    available: Number(d.available), priceFull: d.price_full, priceSelf: d.price_self,
    bookable: d.status === 'open' && Number(d.available) > 0
  })) });
}));

router.get('/departures/:id/availability', wrap(async (req, res) => {
  const [[d]] = await db.execute(`${DEPARTURES} JOIN tours t ON t.id=d.tour_id WHERE d.id=? AND t.is_hidden=0`, [req.params.id]);
  if (!d) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy đợt khởi hành');
  res.json({ data: { available: Number(d.available) } });
}));

router.get('/categories', wrap(async (req, res) => {
  const [locations] = await db.query('SELECT name, slug FROM locations ORDER BY name');
  res.json({ data: { levels: ['easy', 'medium', 'hard'], locations } });
}));

module.exports = router;
