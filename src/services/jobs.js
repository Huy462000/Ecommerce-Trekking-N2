const db = require('../db');

// Dọn trạng thái mỗi phút (số chỗ đã tự đúng, job này chỉ để hiển thị)
async function move(where, from, to) {
  const [rows] = await db.query(
    `SELECT b.id FROM bookings b JOIN departures d ON d.id=b.departure_id WHERE b.status=? AND ${where}`, [from]);
  for (const { id } of rows) {
    const [r] = await db.execute('UPDATE bookings SET status=? WHERE id=? AND status=?', [to, id, from]);
    if (r.affectedRows) {
      await db.execute('INSERT INTO booking_status_history (booking_id,from_status,to_status) VALUES (?,?,?)',
        [id, from, to]);
    }
  }
}

async function runJobs() {
  await move('b.hold_expires_at <= NOW()', 'pending_payment', 'cancelled');
  await move('d.start_date + INTERVAL (SELECT days FROM tours WHERE id=d.tour_id) DAY <= CURDATE()', 'confirmed', 'completed');
}

module.exports = { runJobs };
