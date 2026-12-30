const nodemailer = require('nodemailer');

const transport = process.env.MAIL_USER && nodemailer.createTransport({
  service: 'gmail',
  auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_APP_PASSWORD }
});

// Không làm hỏng request nếu gửi mail lỗi
function sendMail(to, subject, text) {
  if (!transport) return console.log(`[MAIL giả lập] ${to} | ${subject}\n${text}`);
  transport.sendMail({ from: process.env.MAIL_USER, to, subject, text })
    .catch((e) => console.error('Gửi mail lỗi:', e.message));
}

module.exports = { sendMail };
