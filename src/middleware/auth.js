// Authentication middleware
const isAuthenticated = (req, res, next) => {
  if (req.session && req.session.userId) {
    next();
  } else {
    res.status(401).json({ success: false, message: 'Not authenticated' });
  }
};

// Ensure user is not already logged in
const isNotAuthenticated = (req, res, next) => {
  if (req.session && req.session.userId) {
    res.redirect('/dashboard');
  } else {
    next();
  }
};

// 2FA verification middleware
const requires2FA = (req, res, next) => {
  if (req.session && req.session.tempUserId) {
    next();
  } else {
    res.status(401).json({ success: false, message: '2FA verification required' });
  }
};

module.exports = {
  isAuthenticated,
  isNotAuthenticated,
  requires2FA,
};
