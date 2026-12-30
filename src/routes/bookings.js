const router = require('express').Router();
const db = require('../db');
const { quote, createBooking } = require('../services/booking');
const { ApiError, wrap, requireLogin, invalid } = require('../http');

router.get('/equipment', wrap(async (req, res) => {
  const [rows] = await db.query('SELECT id,name,price FROM equipment WHERE is_active=1');
  res.json({ data: rows });
}));

// Giỏ hàng nằm trong session, chỉ 1 tour, không giữ chỗ
router.get('/cart', wrap(async (req, res) => {
  const cart = req.session.cart;
  if (!cart) return res.json({ data: null });
  res.json({ data: { ...cart, total: (await quote(db, cart)).total } });
}));

router.put('/cart', wrap(async (req, res) => {
  const { departureId, people, ticketType, equipment = [] } = req.body;
  const cart = { departureId, people, ticketType, equipment };
  const { total } = await quote(db, cart);
  req.session.cart = cart;
  res.json({ data: { ...cart, total } });
}));

router.delete('/cart', (req, res) => { delete req.session.cart; res.json({ data: true }); });

router.post('/bookings', requireLogin, wrap(async (req, res) => {
  const booking = await createBooking(req.session.user.id, req.body);
  delete req.session.cart;
  res.status(201).json({ data: booking });
}));

const MY = `SELECT b.id, b.code, b.status, b.people, b.total, b.hold_expires_at AS holdExpiresAt,
    d.start_date AS startDate, t.name AS tourName, t.slug
  FROM bookings b JOIN departures d ON d.id=b.departure_id JOIN tours t ON t.id=d.tour_id
  WHERE b.user_id=?`;

router.get('/me/bookings', requireLogin, wrap(async (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status : '';
  const [rows] = await db.execute(
    `${MY} ${status ? 'AND b.status=?' : ''} ORDER BY b.created_at DESC`,
    status ? [req.session.user.id, status] : [req.session.user.id]);
  res.json({ data: rows });
}));

router.get('/me/bookings/:code', requireLogin, wrap(async (req, res) => {
  const [[b]] = await db.execute(`${MY} AND b.code=?`, [req.session.user.id, req.params.code]);
  if (!b) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy đơn');
  const [history] = await db.execute(
    'SELECT to_status AS status, changed_at AS changedAt FROM booking_status_history WHERE booking_id=? ORDER BY id',
    [b.id]);
  res.json({ data: { ...b, history } });
}));

router.post('/me/bookings/:code/cancel', requireLogin, wrap(async (req, res) => {
  const [r] = await db.execute(
    "UPDATE bookings SET status='cancelled' WHERE code=? AND user_id=? AND status='pending_payment'",
    [req.params.code, req.session.user.id]);
  if (!r.affectedRows) throw new ApiError(409, 'INVALID_STATE', 'Đơn này không hủy trực tiếp được');
  await db.execute(
    `INSERT INTO booking_status_history (booking_id,from_status,to_status)
     SELECT id,'pending_payment','cancelled' FROM bookings WHERE code=?`, [req.params.code]);
  res.json({ data: true });
}));

router.post('/me/bookings/:code/requests', requireLogin, wrap(async (req, res) => {
  const { type, reason = null, newDepartureId = null } = req.body;
  if (!['cancel', 'reschedule'].includes(type) || (type === 'reschedule' && !newDepartureId)) {
    throw invalid('Yêu cầu không hợp lệ');
  }
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [[b]] = await conn.execute(
      `SELECT b.id, b.status, d.tour_id, d.start_date > CURDATE() AS is_future FROM bookings b
       JOIN departures d ON d.id=b.departure_id WHERE b.code=? AND b.user_id=? FOR UPDATE`,
      [req.params.code, req.session.user.id]);
    if (!b) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy đơn');
    if (b.status !== 'confirmed' || !b.is_future) {
      throw new ApiError(409, 'INVALID_STATE', 'Đơn này không gửi yêu cầu được');
    }
    if (type === 'reschedule') {
      const [[d]] = await conn.execute(
        "SELECT id FROM departures WHERE id=? AND tour_id=? AND status='open' AND start_date>CURDATE()",
        [newDepartureId, b.tour_id]);
      if (!d) throw invalid('Đợt mới không hợp lệ');
    }
    await conn.execute('INSERT INTO booking_requests (booking_id,type,reason,new_departure_id) VALUES (?,?,?,?)',
      [b.id, type, reason, type === 'reschedule' ? newDepartureId : null]);
    await conn.execute("UPDATE bookings SET status='change_requested' WHERE id=?", [b.id]);
    await conn.execute(
      "INSERT INTO booking_status_history (booking_id,from_status,to_status) VALUES (?,'confirmed','change_requested')",
      [b.id]);
    await conn.commit();
    res.status(201).json({ data: true });
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}));

// Hành trình của khách
router.get('/me/journey', requireLogin, wrap(async (req, res) => {
  const [trips] = await db.execute(
    `SELECT t.name, t.slug, d.start_date AS startDate, t.distance_km AS km, t.elevation_m AS elevation
     FROM bookings b JOIN departures d ON d.id=b.departure_id JOIN tours t ON t.id=d.tour_id
     WHERE b.user_id=? AND b.status='completed' ORDER BY d.start_date DESC`, [req.session.user.id]);
  res.json({ data: {
    totalTrips: trips.length,
    totalKm: trips.reduce((s, t) => s + Number(t.km || 0), 0),
    highestM: Math.max(0, ...trips.map((t) => t.elevation || 0)),
    trips
  } });
}));

router.post('/consultations', require('express-rate-limit').rateLimit({ windowMs: 15 * 60 * 1000, limit: 5 }),
  wrap(async (req, res) => {
    const { fullName, phone, content } = req.body;
    if (!String(fullName || '').trim() || !/^0\d{9}$/.test(phone) || !String(content || '').trim()) {
      throw invalid('Vui lòng nhập đủ họ tên, SĐT và nội dung');
    }
    await db.execute('INSERT INTO consultations (full_name,phone,content) VALUES (?,?,?)',
      [fullName.trim(), phone, content.trim().slice(0, 2000)]);
    res.status(201).json({ data: true });
  }));

module.exports = router;
