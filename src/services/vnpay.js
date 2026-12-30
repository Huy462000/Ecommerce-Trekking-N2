const crypto = require('crypto');

const encode = (v) => encodeURIComponent(v).replace(/%20/g, '+');

// Chuỗi tham số sắp xếp theo tên - dùng cả để ký và để đặt lên URL
const toQuery = (params) =>
  Object.keys(params).sort().map((k) => `${encode(k)}=${encode(params[k])}`).join('&');

const sign = (query) =>
  crypto.createHmac('sha512', process.env.VNP_HASH_SECRET).update(query, 'utf8').digest('hex');

// yyyyMMddHHmmss theo GMT+7
const vnpDate = (date) =>
  new Date(date.getTime() + 7 * 3600e3).toISOString().replace(/\D/g, '').slice(0, 14);

function paymentUrl({ txnRef, amount, ip, expiresAt }) {
  const query = toQuery({
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: process.env.VNP_TMN_CODE,
    vnp_Amount: amount * 100,
    vnp_CurrCode: 'VND',
    vnp_TxnRef: txnRef,
    vnp_OrderInfo: `Thanh toan don ${txnRef}`,
    vnp_OrderType: 'other',
    vnp_Locale: 'vn',
    vnp_ReturnUrl: `${process.env.APP_URL}/api/payments/vnpay/return`,
    vnp_IpAddr: ip,
    vnp_CreateDate: vnpDate(new Date()),
    vnp_ExpireDate: vnpDate(expiresAt)
  });
  return `${process.env.VNP_URL}?${query}&vnp_SecureHash=${sign(query)}`;
}

function verify(queryObject) {
  const params = {};
  for (const [k, v] of Object.entries(queryObject)) {
    if (k.startsWith('vnp_') && k !== 'vnp_SecureHash' && k !== 'vnp_SecureHashType') params[k] = v;
  }
  const received = Buffer.from(String(queryObject.vnp_SecureHash || '').toLowerCase());
  const expected = Buffer.from(sign(toQuery(params)));
  return received.length === expected.length && crypto.timingSafeEqual(received, expected);
}

module.exports = { paymentUrl, verify, toQuery, sign };
