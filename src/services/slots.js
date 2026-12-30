// Điều kiện "đơn đang chiếm chỗ" - dùng chung cho mọi nơi
const HOLDING = `(status IN ('confirmed','change_requested','completed')
  OR (status='pending_payment' AND hold_expires_at > NOW()))`;

async function takenSeats(conn, departureId) {
  const [[row]] = await conn.execute(
    `SELECT COALESCE(SUM(people),0) AS taken FROM bookings WHERE departure_id=? AND ${HOLDING}`, [departureId]);
  return Number(row.taken);
}

module.exports = { HOLDING, takenSeats };
