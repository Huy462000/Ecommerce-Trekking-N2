const mysql = require('mysql2/promise');

module.exports = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  timezone: '+07:00',
  dateStrings: ['DATE'],
  connectionLimit: 10
});

// NOW(), CURDATE() cũng dùng giờ Việt Nam
module.exports.pool.on('connection', (c) => c.query("SET time_zone = '+07:00'"));
