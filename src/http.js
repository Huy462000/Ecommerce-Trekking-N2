class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    Object.assign(this, { status, code, details });
  }
}

// Bắt lỗi của hàm async
const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

const requireLogin = (req, res, next) =>
  req.session.user ? next() : next(new ApiError(401, 'UNAUTHENTICATED', 'Bạn cần đăng nhập'));

const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.session.user?.role) ? next() : next(new ApiError(403, 'FORBIDDEN', 'Không có quyền'));

const invalid = (message) => new ApiError(400, 'VALIDATION_ERROR', message);

function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') err = invalid('JSON không hợp lệ');
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({
    error: {
      code: err.status ? err.code : 'INTERNAL_ERROR',
      message: err.status ? err.message : 'Lỗi máy chủ',
      details: err.details
    }
  });
}

module.exports = { ApiError, wrap, requireLogin, requireRole, invalid, errorHandler };
