const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');

const TOKEN_EXPIRY = process.env.JWT_EXPIRES_IN || '8h';

function getAuthConfig() {
  const { ADMIN_USERNAME, ADMIN_PASSWORD, JWT_SECRET } = process.env;

  if (!ADMIN_USERNAME || !ADMIN_PASSWORD || !JWT_SECRET) {
    return null;
  }

  if (Buffer.byteLength(JWT_SECRET, 'utf8') < 32) {
    return null;
  }

  return { username: ADMIN_USERNAME, password: ADMIN_PASSWORD, secret: JWT_SECRET };
}

function passwordsMatch(candidate, expected) {
  const candidateBuffer = Buffer.from(candidate, 'utf8');
  const expectedBuffer = Buffer.from(expected, 'utf8');

  return candidateBuffer.length === expectedBuffer.length
    && crypto.timingSafeEqual(candidateBuffer, expectedBuffer);
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 64, (error, derivedKey) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(`${salt}:${derivedKey.toString('hex')}`);
    });
  });
}

async function verifyPassword(password, passwordHash) {
  const [salt, storedHash] = passwordHash.split(':');
  if (!salt || !/^[a-f0-9]{128}$/i.test(storedHash || '')) return false;

  const derivedKey = await new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 64, (error, key) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(key);
    });
  });
  return crypto.timingSafeEqual(derivedKey, Buffer.from(storedHash, 'hex'));
}

function issueToken(user) {
  const payload = {
    sub: user.id,
    username: user.username,
    nama: user.nama,
    role: user.role,
  };
  return jwt.sign(payload, user.secret, {
    expiresIn: TOKEN_EXPIRY,
    algorithm: 'HS256',
    issuer: 'rental-mobil-api',
    audience: 'rental-mobil-frontend',
  });
}

function createSession(user) {
  return {
    token: issueToken(user),
    tokenType: 'Bearer',
    expiresIn: TOKEN_EXPIRY,
    user: {
      id: user.id,
      username: user.username,
      nama: user.nama,
      email: user.email,
      role: user.role,
    },
  };
}

function sendSession(res, user) {
  return res.json(createSession(user));
}

exports.login = async (req, res, next) => {
  const config = getAuthConfig();
  if (!config) {
    return res.status(503).json({
      message: 'Autentikasi belum dikonfigurasi. Atur ADMIN_USERNAME, ADMIN_PASSWORD, dan JWT_SECRET.',
    });
  }

  const { username, password } = req.body || {};
  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(401).json({ message: 'Username atau password salah.' });
  }

  if (username === config.username) {
    if (!passwordsMatch(password, config.password)) {
      return res.status(401).json({ message: 'Username atau password salah.' });
    }

    return sendSession(res, {
      id: `admin:${config.username}`,
      username: config.username,
      nama: config.username,
      email: '',
      role: 'admin',
      secret: config.secret,
    });
  }

  try {
    const user = await User.findOne({ username: username.toLowerCase() }).select('+passwordHash');
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return res.status(401).json({ message: 'Username atau password salah.' });
    }

    return sendSession(res, {
      id: user.id,
      username: user.username,
      nama: user.nama,
      email: user.email,
      role: 'customer',
      secret: config.secret,
    });
  } catch (error) {
    return next(error);
  }
};

exports.register = async (req, res, next) => {
  const config = getAuthConfig();
  if (!config) {
    return res.status(503).json({
      message: 'Autentikasi belum dikonfigurasi. Atur kredensial admin dan JWT_SECRET.',
    });
  }

  const { nama, username, email, password } = req.body || {};
  if (
    typeof nama !== 'string'
    || nama.trim().length < 2
    || nama.trim().length > 80
    || typeof username !== 'string'
    || !/^[a-zA-Z0-9_.-]{3,30}$/.test(username)
    || username.toLowerCase() === config.username.toLowerCase()
    || typeof email !== 'string'
    || email.length > 254
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    || typeof password !== 'string'
    || password.length < 10
    || Buffer.byteLength(password, 'utf8') > 128
  ) {
    return res.status(400).json({
      message: 'Nama, username (3-30 karakter), email valid, dan password (10-128 byte) wajib diisi.',
    });
  }

  try {
    const passwordHash = await hashPassword(password);
    const normalizedUsername = username.toLowerCase();
    const user = await User.create({
      nama: nama.trim(),
      username: normalizedUsername,
      email: email.trim().toLowerCase(),
      passwordHash,
    });

    return res.status(201).json(createSession({
      id: user.id,
      username: user.username,
      nama: user.nama,
      email: user.email,
      role: 'customer',
      secret: config.secret,
    }));
  } catch (error) {
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern || {})[0];
      return res.status(409).json({
        message: field === 'email' ? 'Email sudah terdaftar.' : 'Username sudah digunakan.',
      });
    }
    return next(error);
  }
};

exports.getCurrentUser = (req, res) => {
  res.json({ user: req.auth });
};

exports.getAuthConfig = getAuthConfig;
exports.hashPassword = hashPassword;
