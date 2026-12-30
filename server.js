require('dotenv').config();
const path = require('path');
const express = require('express');
const session = require('express-session');
const { errorHandler, ApiError } = require('./src/http');
const { runJobs } = require('./src/services/jobs');

if (!process.env.SESSION_SECRET) throw new Error('Thiếu SESSION_SECRET trong .env');

const app = express();
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
app.use(express.json({ limit: '50kb' }));
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production',
            maxAge: 2 * 60 * 60 * 1000 }
}));

app.use('/api', require('./src/routes/auth'));
app.use('/api', require('./src/routes/tours'));
app.use('/api', require('./src/routes/bookings'));
app.use('/api', require('./src/routes/payments'));
app.use('/api', (req, res, next) => next(new ApiError(404, 'NOT_FOUND', 'Không có API này')));

app.use(express.static(path.join(__dirname, 'public'))); // HTML/CSS/JS của frontend
app.use(errorHandler);

setInterval(() => runJobs().catch(console.error), 60 * 1000);
app.listen(process.env.PORT || 3000, () => console.log(`http://localhost:${process.env.PORT || 3000}`));
