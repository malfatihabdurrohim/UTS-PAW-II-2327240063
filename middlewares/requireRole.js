function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.auth || !roles.includes(req.auth.role)) {
      return res.status(403).json({ message: 'Anda tidak memiliki izin untuk mengakses fitur ini.' });
    }

    return next();
  };
}

module.exports = requireRole;
