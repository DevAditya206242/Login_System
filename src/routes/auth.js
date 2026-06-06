const express = require('express');
const bcrypt = require('bcrypt');
const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const { dbGet, dbRun, dbAll } = require('../db/database');
const { 
  validateRegistration, 
  validateLogin,
  validate2FA,
  handleValidationErrors 
} = require('../middleware/validation');
const { isAuthenticated, isNotAuthenticated, requires2FA } = require('../middleware/auth');

const router = express.Router();

// Register endpoint
router.post('/register', isNotAuthenticated, validateRegistration, handleValidationErrors, async (req, res) => {
  try {
    const { username, email, password } = req.body;

    // Check if user already exists - using parameterized query to prevent SQL injection
    const existingUser = await dbGet(
      'SELECT id FROM users WHERE username = ? OR email = ?',
      [username, email]
    );

    if (existingUser) {
      return res.status(400).json({ 
        success: false, 
        message: 'Username or email already exists' 
      });
    }

    // Hash password with bcrypt (10 rounds)
    const passwordHash = await bcrypt.hash(password, 10);

    // Insert user into database - parameterized query prevents SQL injection
    const result = await dbRun(
      'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
      [username, email, passwordHash]
    );

    res.status(201).json({
      success: true,
      message: 'User registered successfully. Please log in.',
      userId: result.id
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Registration failed. Please try again.' 
    });
  }
});

// Login endpoint
router.post('/login', isNotAuthenticated, validateLogin, handleValidationErrors, async (req, res) => {
  try {
    const { username, password } = req.body;
    const clientIP = req.ip || req.connection.remoteAddress;

    // Retrieve user by username - parameterized query
    const user = await dbGet(
      'SELECT id, username, password_hash, two_fa_enabled FROM users WHERE username = ?',
      [username]
    );

    // Log login attempt
    await dbRun(
      'INSERT INTO login_attempts (username, ip_address, success) VALUES (?, ?, ?)',
      [username, clientIP, !!user]
    );

    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid username or password' 
      });
    }

    // Compare password with hash
    const passwordMatch = await bcrypt.compare(password, user.password_hash);

    if (!passwordMatch) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid username or password' 
      });
    }

    // Check if 2FA is enabled
    if (user.two_fa_enabled) {
      // Store temporary user ID for 2FA verification
      req.session.tempUserId = user.id;
      req.session.tempUsername = user.username;
      
      return res.status(200).json({
        success: true,
        message: '2FA required. Please enter your code.',
        requiresAuthenticator: true
      });
    }

    // Set session for regular login
    req.session.userId = user.id;
    req.session.username = user.username;

    res.status(200).json({
      success: true,
      message: 'Login successful',
      username: user.username
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Login failed. Please try again.' 
    });
  }
});

// Enable 2FA endpoint
router.post('/enable-2fa', isAuthenticated, async (req, res) => {
  try {
    const userId = req.session.userId;

    // Generate secret for TOTP
    const secret = speakeasy.generateSecret({
      name: `SecureLoginApp (${req.session.username})`,
      issuer: 'SecureLoginApp',
      length: 32
    });

    // Generate QR code
    const qrCode = await QRCode.toDataURL(secret.otpauth_url);

    // Store secret temporarily in session (not in DB yet)
    req.session.tempSecret = secret.base32;

    res.status(200).json({
      success: true,
      message: 'Scan the QR code with your authenticator app',
      qrCode: qrCode,
      secret: secret.base32,
      backupCodes: generateBackupCodes() // For account recovery
    });

  } catch (error) {
    console.error('2FA enable error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to enable 2FA' 
    });
  }
});

// Verify 2FA setup
router.post('/verify-2fa-setup', isAuthenticated, validate2FA, handleValidationErrors, async (req, res) => {
  try {
    const userId = req.session.userId;
    const code = req.body.code;
    const secret = req.session.tempSecret;

    if (!secret) {
      return res.status(400).json({ 
        success: false, 
        message: '2FA setup not initiated' 
      });
    }

    // Verify the code
    const verified = speakeasy.totp.verify({
      secret: secret,
      encoding: 'base32',
      token: code,
      window: 2
    });

    if (!verified) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid 2FA code' 
      });
    }

    // Save 2FA secret to database
    await dbRun(
      'UPDATE users SET two_fa_enabled = 1, two_fa_secret = ? WHERE id = ?',
      [secret, userId]
    );

    delete req.session.tempSecret;

    res.status(200).json({
      success: true,
      message: '2FA enabled successfully'
    });

  } catch (error) {
    console.error('2FA verify error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to verify 2FA' 
    });
  }
});

// Verify 2FA code during login
router.post('/verify-2fa', requires2FA, validate2FA, handleValidationErrors, async (req, res) => {
  try {
    const userId = req.session.tempUserId;
    const code = req.body.code;

    // Get user's 2FA secret from database
    const user = await dbGet(
      'SELECT two_fa_secret FROM users WHERE id = ?',
      [userId]
    );

    if (!user || !user.two_fa_secret) {
      return res.status(400).json({ 
        success: false, 
        message: '2FA not configured' 
      });
    }

    // Verify the TOTP code
    const verified = speakeasy.totp.verify({
      secret: user.two_fa_secret,
      encoding: 'base32',
      token: code,
      window: 2
    });

    if (!verified) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid 2FA code' 
      });
    }

    // Clear temporary session data and set authenticated session
    delete req.session.tempUserId;
    delete req.session.tempUsername;
    req.session.userId = userId;

    // Get username for response
    const userData = await dbGet(
      'SELECT username FROM users WHERE id = ?',
      [userId]
    );

    req.session.username = userData.username;

    res.status(200).json({
      success: true,
      message: '2FA verification successful. Logged in.',
      username: userData.username
    });

  } catch (error) {
    console.error('2FA verification error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to verify 2FA' 
    });
  }
});

// Disable 2FA endpoint
router.post('/disable-2fa', isAuthenticated, validate2FA, handleValidationErrors, async (req, res) => {
  try {
    const userId = req.session.userId;
    const code = req.body.code;

    // Get current 2FA secret
    const user = await dbGet(
      'SELECT two_fa_secret FROM users WHERE id = ?',
      [userId]
    );

    if (!user || !user.two_fa_secret) {
      return res.status(400).json({ 
        success: false, 
        message: '2FA not enabled' 
      });
    }

    // Verify code before disabling
    const verified = speakeasy.totp.verify({
      secret: user.two_fa_secret,
      encoding: 'base32',
      token: code,
      window: 2
    });

    if (!verified) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid 2FA code' 
      });
    }

    // Disable 2FA in database
    await dbRun(
      'UPDATE users SET two_fa_enabled = 0, two_fa_secret = NULL WHERE id = ?',
      [userId]
    );

    res.status(200).json({
      success: true,
      message: '2FA disabled successfully'
    });

  } catch (error) {
    console.error('Disable 2FA error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to disable 2FA' 
    });
  }
});

// Logout endpoint
router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ 
        success: false, 
        message: 'Logout failed' 
      });
    }
    res.status(200).json({ 
      success: true, 
      message: 'Logged out successfully' 
    });
  });
});

// Get current user info
router.get('/user', isAuthenticated, async (req, res) => {
  try {
    const user = await dbGet(
      'SELECT id, username, email, two_fa_enabled FROM users WHERE id = ?',
      [req.session.userId]
    );

    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    res.status(200).json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        twoFAEnabled: user.two_fa_enabled === 1
      }
    });

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to retrieve user info' 
    });
  }
});

// Helper function to generate backup codes
function generateBackupCodes() {
  const codes = [];
  for (let i = 0; i < 10; i++) {
    codes.push(Math.random().toString(36).substring(2, 10).toUpperCase());
  }
  return codes;
}

module.exports = router;
