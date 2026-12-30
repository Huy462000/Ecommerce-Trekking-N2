const crypto = require('crypto');
const db = require('../db');
const { takenSeats } = require('./slots');
const { ApiError, invalid } = require('../http');

// Tính giá từ CSDL, không tin giá gửi từ trình duyệt
async function quote(conn, { departureId, people, ticketType, equipment = [] }, lock = false) {
  if (!Number.isInteger(people) || people < 1) throw invalid('Số người không hợp lệ');
  if (!['full', 'self'].includes(ticketType)) throw invalid('Hạng vé không hợp lệ');
  if (!Array.isArray(equipment)) throw invalid('Trang bị không hợp lệ');

  const [[dep]] = await conn.execute(
    `SELECT d.*, t.is_hidden, d.start_date > CURDATE() AS is_future
     FROM departures d JOIN tours t ON t.id=d.tour_id WHERE d.id=? ${lock ? 'FOR UPDATE' : ''}`,
    [Number(departureId) || 0]);
  if (!dep) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy đợt khởi hành');
  if (dep.status !== 'open' || dep.is_hidden || !dep.is_future) {
    throw new ApiError(409, 'DEPARTURE_CLOSED', 'Đợt này không nhận đặt chỗ');
  }
  const available = dep.capacity - await takenSeats(conn, dep.id);
  if (people > available) {
    throw new ApiError(409, 'NOT_ENOUGH_SLOTS', `Đợt này chỉ còn ${Math.max(available, 0)} chỗ`,
      { available: Math.max(available, 0) });
  }

  let total = people * (ticketType === 'full' ? dep.price_full : dep.price_self);
  const items = [];
  const seen = new Set();
  for (const e of equipment) {
    if (!Number.isInteger(e?.quantity) || e.quantity < 1 || e.quantity > 50 || seen.has(Number(e.id))) {
      throw invalid('Trang bị không hợp lệ');
    }
    seen.add(Number(e.id));
    const [[row]] = await conn.execute('SELECT id,price FROM equipment WHERE id=? AND is_active=1', [Number(e.id) || 0]);
    if (!row) throw invalid('Trang bị không tồn tại');
    total += row.price * e.quantity;
    items.push({ id: row.id, quantity: e.quantity, price: row.price });
  }
  return { total, items };
}

async function createBooking(userId, body) {
  const { departureId, people, ticketType, travelers, emergencyContact } = body;
  if (!Array.isArray(travelers) || travelers.length !== people ||
      travelers.some((t) => !String(t?.fullName || '').trim())) {
    throw invalid('Cần nhập đủ thông tin từng người đi');
  }
  if (!emergencyContact?.name || !/^0\d{9}$/.test(emergencyContact.phone)) {
    throw invalid('Thiếu liên hệ khẩn cấp');
  }

  const conn = await db.getConnection();
  try {
    await conn.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
    await conn.beginTransaction();
    const { total, items } = await quote(conn, body, true); // khóa dòng departures
    const code = 'TRK-' + crypto.randomBytes(4).toString('hex').toUpperCase();
    const [r] = await conn.execute(
      `INSERT INTO bookings (code,user_id,departure_id,people,ticket_type,total,status,
         emergency_name,emergency_phone,hold_expires_at)
       VALUES (?,?,?,?,?,?,'pending_payment',?,?, NOW() + INTERVAL 15 MINUTE)`,
      [code, userId, Number(departureId), people, ticketType, total, emergencyContact.name, emergencyContact.phone]);
    for (const t of travelers) {
      await conn.execute('INSERT INTO travelers (booking_id,full_name,phone) VALUES (?,?,?)',
        [r.insertId, t.fullName.trim(), t.phone || null]);
    }
    for (const i of items) {
      await conn.execute('INSERT INTO booking_equipment VALUES (?,?,?,?)', [r.insertId, i.id, i.quantity, i.price]);
    }
    await conn.execute("INSERT INTO booking_status_history (booking_id,to_status) VALUES (?,'pending_payment')",
      [r.insertId]);
    const [[b]] = await conn.execute('SELECT hold_expires_at FROM bookings WHERE id=?', [r.insertId]);
    await conn.commit();
    return { code, status: 'pending_payment', total, holdExpiresAt: b.hold_expires_at };
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

module.exports = { quote, createBooking };
