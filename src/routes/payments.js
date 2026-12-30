const router = require('express').Router();
const db = require('../db');
const vnpay = require('../services/vnpay');
const { takenSeats } = require('../services/slots');
const { sendMail } = require('../services/mail');
const { ApiError, wrap, requireLogin } = require('../http');

router.post('/bookings/:code/payments', requireLogin, wrap(async (req, res) => {
  const [[b]] = await db.execute(
    `SELECT *, hold_expires_at > NOW() AS still_held FROM bookings WHERE code=? AND user_id=?`,
    [req.params.code, req.session.user.id]);
  if (!b) throw new ApiError(404, 'NOT_FOUND', 'Không tìm thấy đơn');
  if (b.status !== 'pending_payment') throw new ApiError(409, 'INVALID_STATE', 'Đơn không chờ thanh toán');
  if (!b.still_held) throw new ApiError(409, 'HOLD_EXPIRED', 'Đã hết thời gian giữ chỗ, vui lòng đặt lại');

  const txnRef = `${b.code.replace('-', '')}${Date.now()}`;
  await db.execute('INSERT INTO payments (booking_id,txn_ref,amount) VALUES (?,?,?)', [b.id, txnRef, b.total]);
  res.json({ data: { paymentUrl: vnpay.paymentUrl({
    txnRef, amount: b.total, expiresAt: b.hold_expires_at,
    ip: req.ip === '::1' ? '127.0.0.1' : req.ip
  }) } });
}));

// Cập nhật đơn - dùng chung cho IPN và Return URL
async function processResult({ txnRef, ok, transactionNo, amount }) {
  const conn = await db.getConnection();
  let email;
  try {
    await conn.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED');
    await conn.beginTransaction();
    const [[ref]] = await conn.execute(
      `SELECT b.departure_id FROM payments p JOIN bookings b ON b.id=p.booking_id WHERE p.txn_ref=?`,
      [txnRef]);
    if (!ref) { await conn.rollback(); return { RspCode: '01', Message: 'Order not found' }; }

    // Khóa theo cùng thứ tự: departures -> payments/bookings
    const [[dep]] = await conn.execute('SELECT capacity FROM departures WHERE id=? FOR UPDATE', [ref.departure_id]);
    const [[p]] = await conn.execute(
      `SELECT p.id, p.status AS pay_status, p.amount, b.id AS booking_id, b.code, b.people, b.total,
              b.status, b.hold_expires_at > NOW() AS still_held, b.departure_id, u.email
       FROM payments p JOIN bookings b ON b.id=p.booking_id JOIN users u ON u.id=b.user_id
       WHERE p.txn_ref=? FOR UPDATE`, [txnRef]);

    if (amount !== undefined && amount !== p.amount) { await conn.rollback(); return { RspCode: '04', Message: 'Invalid amount' }; }
    if (p.pay_status !== 'pending') { await conn.rollback(); return { RspCode: '02', Message: 'Already confirmed' }; }

    await conn.execute('UPDATE payments SET status=?, transaction_no=? WHERE id=?',
      [ok ? 'success' : 'failed', transactionNo || null, p.id]);

    if (ok && ['pending_payment', 'cancelled'].includes(p.status)) {
      // Trả tiền trễ: phải kiểm tra lại chỗ
      const seatsLeft = dep.capacity - await takenSeats(conn, p.departure_id);
      const next = (p.status === 'pending_payment' && p.still_held) || p.people <= seatsLeft
        ? 'confirmed' : 'needs_refund';
      await conn.execute('UPDATE bookings SET status=? WHERE id=?', [next, p.booking_id]);
      await conn.execute('INSERT INTO booking_status_history (booking_id,from_status,to_status) VALUES (?,?,?)',
        [p.booking_id, p.status, next]);
      if (next === 'confirmed') email = p;
    }
    // Đơn đã xác nhận mà lại thu tiền lần nữa: ghi log để hoàn thủ công
    if (ok && !['pending_payment', 'cancelled'].includes(p.status)) {
      console.warn('Thanh toán trùng, cần hoàn tiền:', txnRef);
    }
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }

  if (email) {
    const [[i]] = await db.execute(
      `SELECT t.name, d.start_date FROM departures d JOIN tours t ON t.id=d.tour_id WHERE d.id=?`,
      [email.departure_id]);
    sendMail(email.email, `Xác nhận đặt tour ${email.code}`,
      `Mã đặt chỗ: ${email.code}\nTour: ${i.name}\nKhởi hành: ${i.start_date}\nSố tiền: ${email.total} VND`);
  }
  return { RspCode: '00', Message: 'Confirm Success' };
}

// Đọc kết quả VNPay (chỉ gọi sau khi đã kiểm tra chữ ký)
const fromVnpay = (q) => processResult({
  txnRef: String(q.vnp_TxnRef || ''),
  ok: q.vnp_ResponseCode === '00' && q.vnp_TransactionStatus === '00',
  transactionNo: q.vnp_TransactionNo,
  amount: Number(q.vnp_Amount) / 100
});

router.get('/payments/vnpay/ipn', async (req, res) => {
  try {
    if (!vnpay.verify(req.query)) return res.json({ RspCode: '97', Message: 'Invalid signature' });
    res.json(await fromVnpay(req.query));
  } catch (e) {
    console.error(e);
    res.json({ RspCode: '99', Message: 'Unknown error' });
  }
});

// Chuyển sang trang kết quả của website; trang đó tự hỏi trạng thái thật
async function showResult(res, txnRef) {
  const [[b]] = await db.execute(
    'SELECT b.code FROM payments p JOIN bookings b ON b.id=p.booking_id WHERE p.txn_ref=?', [txnRef]);
  res.redirect(b ? `/ket-qua.html?code=${encodeURIComponent(b.code)}` : '/ket-qua.html');
}

router.get('/payments/vnpay/return', wrap(async (req, res) => {
  if (!vnpay.verify(req.query)) return res.redirect('/ket-qua.html');
  // Chạy localhost thì VNPay không gọi IPN tới máy mình được, nên cập nhật ở đây
  if (process.env.NODE_ENV === 'development') await fromVnpay(req.query);
  await showResult(res, String(req.query.vnp_TxnRef || ''));
}));

module.exports = router;
