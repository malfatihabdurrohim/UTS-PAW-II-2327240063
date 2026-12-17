const jwt = require('jsonwebtoken');
const { getAuthConfig } = require('../controllers/authController');
const User = require('../models/userModel');

function authenticateBearer(req, res, next) {
  const config = getAuthConfig();
  if (!config) {
    return res.status(503).json({
      message: 'Autentikasi belum dikonfigurasi. Atur ADMIN_USERNAME, ADMIN_PASSWORD, dan JWT_SECRET.',
    });
  }

  const authorization = req.get('authorization') || '';
  const match = authorization.match(/^Bearer\s+(\S+)$/i);
  if (!match) {
    return res.status(401).json({ message: 'Bearer token diperlukan.' });
  }

  try {
    const payload = jwt.verify(match[1], config.secret, {
      algorithms: ['HS256'],
      issuer: 'rental-mobil-api',
      audience: 'rental-mobil-frontend',
    });

    if (
      typeof payload === 'string'
      || typeof payload.sub !== 'string'
      || typeof payload.username !== 'string'
      || !['admin', 'customer'].includes(payload.role)
    ) {
      return res.status(401).json({ message: 'Bearer token tidak valid.' });
    }

    if (
      (payload.role === 'admin'
        && (payload.username !== config.username || payload.sub !== `admin:${config.username}`))
      || (payload.role === 'customer' && !/^[a-f\d]{24}$/i.test(payload.sub))
    ) {
      return res.status(401).json({ message: 'Bearer token tidak valid.' });
    }

    req.auth = {
      id: payload.role === 'admin' ? null : payload.sub,
      username: payload.username,
      nama: typeof payload.nama === 'string' ? payload.nama : payload.username,
      role: payload.role,
    };
    if (payload.role === 'customer') {
      return User.exists({ _id: payload.sub })
        .then((exists) => {
          if (!exists) {
            return res.status(401).json({ message: 'Akun ini sudah tidak tersedia.' });
          }
          return next();
        })
        .catch(next);
    }

    return next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({ message: 'Bearer token tidak valid atau sudah kedaluwarsa.' });
    }

    return next(error);
  }
}

module.exports = authenticateBearer;
