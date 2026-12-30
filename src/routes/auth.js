const router = require('express').Router();
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const { rateLimit } = require('express-rate-limit');
const db = require('../db');
const { sendMail } = require('../services/mail');
const { ApiError, wrap, requireLogin, invalid } = require('../http');

const PHONE = /^0\d{9}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10 });

function checkPassword(p) {
  if (typeof p !== 'string' || p.length < 8 || Buffer.byteLength(p) > 72) {
    throw invalid('Mật khẩu cần từ 8 đến 72 ký tự');
  }
}

router.post('/auth/register', wrap(async (req, res) => {
  const { fullName, email, phone, password } = req.body;
  if (!String(fullName || '').trim()) throw invalid('Thiếu họ tên');
  if (!EMAIL.test(email)) throw invalid('Email không hợp lệ');
  if (!PHONE.test(phone)) throw invalid('Số điện thoại không hợp lệ');
  checkPassword(password);
  try {
    const [r] = await db.execute(
      'INSERT INTO users (full_name,email,phone,password_hash) VALUES (?,?,?,?)',
      [fullName.trim(), email.toLowerCase(), phone, await bcrypt.hash(password, 10)]);
    res.status(201).json({ data: { id: r.insertId } });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') throw new ApiError(409, 'DUPLICATE_ACCOUNT', 'Email hoặc SĐT đã được dùng');
    throw e;
  }
}));

router.post('/auth/login', limiter, wrap(async (req, res, next) => {
  const identifier = String(req.body.identifier || '').toLowerCase();
  const [[user]] = await db.execute('SELECT * FROM users WHERE email=? OR phone=?', [identifier, identifier]);
  if (!user || !(await bcrypt.compare(String(req.body.password || ''), user.password_hash))) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Sai tài khoản hoặc mật khẩu');
  }
  if (user.is_locked) throw new ApiError(403, 'FORBIDDEN', 'Tài khoản đã bị khóa');
  const cart = req.session.cart; // giữ lại giỏ hàng
  req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.cart = cart;
    req.session.user = { id: user.id, name: user.full_name, role: user.role };
    res.json({ data: req.session.user });
  });
}));

router.post('/auth/logout', (req, res, next) =>
  req.session.destroy((err) => (err ? next(err) : res.json({ data: true }))));

router.get('/auth/me', requireLogin, (req, res) => res.json({ data: req.session.user }));

router.post('/auth/forgot-password', limiter, wrap(async (req, res) => {
  const [[user]] = await db.execute('SELECT id,email FROM users WHERE email=?',
    [String(req.body.email || '').toLowerCase()]);
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    await db.execute(
      'INSERT INTO password_resets (user_id,token_hash,expires_at) VALUES (?,?,NOW() + INTERVAL 30 MINUTE)',
      [user.id, sha256(token)]);
    sendMail(user.email, 'Đặt lại mật khẩu Trekaholic',
      `Mở liên kết (hết hạn sau 30 phút): ${process.env.APP_URL}/reset-password.html?token=${token}`);
  }
  res.json({ data: { message: 'Nếu email tồn tại, hướng dẫn đã được gửi' } });
}));

router.post('/auth/reset-password', wrap(async (req, res) => {
  const { token, password } = req.body;
  checkPassword(password);
  const hash = sha256(String(token || ''));
  // UPDATE có điều kiện: hai request cùng lúc chỉ 1 request dùng được token
  const [used] = await db.execute(
    'UPDATE password_resets SET used_at=NOW() WHERE token_hash=? AND used_at IS NULL AND expires_at>NOW()', [hash]);
  if (!used.affectedRows) throw invalid('Liên kết không hợp lệ hoặc đã hết hạn');
  await db.execute(
    'UPDATE users u JOIN password_resets p ON p.user_id=u.id SET u.password_hash=? WHERE p.token_hash=?',
    [await bcrypt.hash(password, 10), hash]);
  res.json({ data: true });
}));

router.get('/me/profile', requireLogin, wrap(async (req, res) => {
  const [[p]] = await db.execute(
    `SELECT full_name AS fullName, email, phone, emergency_name AS emergencyName,
            emergency_phone AS emergencyPhone FROM users WHERE id=?`, [req.session.user.id]);
  res.json({ data: p });
}));

router.put('/me/profile', requireLogin, wrap(async (req, res) => {
  const { fullName, phone, emergencyName = null, emergencyPhone = null } = req.body;
  if (!String(fullName || '').trim()) throw invalid('Thiếu họ tên');
  if (!PHONE.test(phone) || (emergencyPhone && !PHONE.test(emergencyPhone))) {
    throw invalid('Số điện thoại không hợp lệ');
  }
  try {
    await db.execute('UPDATE users SET full_name=?, phone=?, emergency_name=?, emergency_phone=? WHERE id=?',
      [fullName.trim(), phone, emergencyName, emergencyPhone, req.session.user.id]);
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') throw new ApiError(409, 'DUPLICATE_ACCOUNT', 'SĐT đã được dùng');
    throw e;
  }
  res.json({ data: true });
}));

module.exports = router;
