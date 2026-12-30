// Giả lập VNPay gọi IPN khi chưa có ngrok. Chỉ dùng khi phát triển.
// Cách dùng: node scripts/gia-lap-ipn.js <txnRef> [fail]
require('dotenv').config();
const db = require('../src/db');
const { toQuery, sign } = require('../src/services/vnpay');

(async () => {
  if (process.env.NODE_ENV !== 'development') throw new Error('Chỉ chạy ở môi trường development');
  const [[p]] = await db.execute('SELECT amount FROM payments WHERE txn_ref=?', [process.argv[2] || '']);
  if (!p) throw new Error('Không tìm thấy txnRef');
  const code = process.argv[3] === 'fail' ? '24' : '00';
  const query = toQuery({ vnp_TxnRef: process.argv[2], vnp_Amount: p.amount * 100,
    vnp_ResponseCode: code, vnp_TransactionStatus: code === '00' ? '00' : '02', vnp_TransactionNo: '999999' });
  const res = await fetch(`http://localhost:${process.env.PORT || 3000}/api/payments/vnpay/ipn?${query}&vnp_SecureHash=${sign(query)}`);
  console.log(await res.json());
  await db.end();
})().catch((e) => { console.error(e.message); process.exit(1); });
