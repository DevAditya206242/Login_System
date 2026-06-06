# 🔐 Secure Login System

A comprehensive, production-ready web application featuring secure user authentication with advanced security features including two-factor authentication, bcrypt password hashing, SQL injection protection, and session management.

## ✨ Features

### Security Features
- **Bcrypt Password Hashing** - Passwords hashed with 10 rounds using industry-standard bcrypt
- **SQL Injection Protection** - Parameterized queries prevent SQL injection attacks
- **Input Validation** - Comprehensive client and server-side validation
- **CSRF Protection** - Secure session cookies with SameSite attribute
- **Rate Limiting** - Protection against brute force attacks
- **Two-Factor Authentication (2FA)** - TOTP-based authentication using Google Authenticator
- **Secure Session Management** - HTTPOnly cookies, secure session handling
- **Security Headers** - Implemented via Helmet.js

### Core Features
- **User Registration** with email validation
- **User Login** with session management
- **Two-Factor Authentication Setup** with QR code generation
- **2FA Verification** during login
- **2FA Disable** with code verification
- **Logout** with session destruction
- **User Profile** display
- **Security Information** dashboard

## 🛠️ Tech Stack

- **Backend**: Node.js + Express.js
- **Database**: SQLite3 (easily portable to MySQL/PostgreSQL)
- **Password Hashing**: bcrypt
- **2FA**: TOTP (speakeasy library)
- **QR Code**: qrcode library
- **Session Management**: express-session
- **Security**: helmet, express-rate-limit
- **Validation**: express-validator
- **Frontend**: HTML5 + CSS3 + Vanilla JavaScript

## 📋 Prerequisites

- Node.js (v14 or higher)
- npm or yarn package manager
- For 2FA: Google Authenticator, Microsoft Authenticator, or similar TOTP app

## 🚀 Installation & Setup

### 1. Clone or Download the Project
```bash
cd secure-login-system
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Create a `.env` file in the root directory (copy from `.env.example`):
```bash
cp .env.example .env
```

Edit `.env` and update the following (especially `SESSION_SECRET`):
```env
PORT=3000
NODE_ENV=development
SESSION_SECRET=your_super_secure_random_key_here_change_this_in_production
DB_PATH=./users.db
```

### 4. Start the Server
```bash
npm start
```

Or for development with auto-reload:
```bash
npm run dev
```

The application will be available at: `http://localhost:3000`

## 📖 Usage Guide

### 1. Registration
1. Click "Register" on the login page
2. Enter a username (3-20 characters, alphanumeric with hyphens/underscores)
3. Enter a valid email address
4. Create a password (minimum 8 characters with uppercase, lowercase, number, and special character)
5. Confirm password
6. Click "Register"

### 2. Login
1. Enter your username
2. Enter your password
3. Click "Login"
4. If 2FA is enabled, enter the 6-digit code from your authenticator app

### 3. Enable Two-Factor Authentication
1. Login to your account
2. Go to the Dashboard
3. In the "Two-Factor Authentication" section, click "Enable 2FA"
4. A modal will appear with:
   - QR code to scan with authenticator app
   - Manual secret code
   - Backup codes for account recovery
5. Scan the QR code with your authenticator app
6. Enter the 6-digit code shown in the authenticator app
7. Click "Verify & Enable"

### 4. Disable Two-Factor Authentication
1. In the Dashboard, click "Disable 2FA"
2. Enter the 6-digit code from your authenticator app
3. Click "Disable 2FA"

### 5. Logout
1. Click the "Logout" button in the top-right corner
2. You'll be redirected to the login page

## 🔐 Security Explanations

### Password Hashing
- Uses bcrypt with 10 salt rounds
- Salt and hash are stored in the database
- Original password never stored or logged
- Comparison done using constant-time functions to prevent timing attacks

### SQL Injection Protection
All database queries use parameterized queries:
```javascript
// ✅ Safe - parameterized query
const user = await dbGet(
  'SELECT id FROM users WHERE username = ?',
  [username]
);

// ❌ Unsafe - string concatenation (never do this)
const user = await dbGet(`SELECT id FROM users WHERE username = '${username}'`);
```

### Session Security
- **HTTPOnly**: JavaScript cannot access session cookies
- **Secure**: Only sent over HTTPS in production
- **SameSite**: Set to "strict" to prevent CSRF attacks
- **Max Age**: 24-hour expiration by default

### Input Validation
- **Client-side**: Real-time validation with user feedback
- **Server-side**: Strict validation before processing
- **Sanitization**: All inputs trimmed and validated

Rules:
- Username: 3-20 chars, alphanumeric with `-` and `_`
- Email: Valid email format
- Password: 8+ chars with uppercase, lowercase, digit, special char
- 2FA Code: Exactly 6 digits

### Rate Limiting
- **Login**: 5 attempts per 15 minutes per IP
- **Registration**: 3 attempts per hour per IP
- Returns 429 (Too Many Requests) when exceeded

### Two-Factor Authentication
- **Type**: Time-Based One-Time Password (TOTP)
- **Standard**: RFC 6238 compliant
- **Time Window**: 30-second validity window (current ± 1 window)
- **Backup Codes**: 10 backup codes generated (for account recovery)

## 📁 Project Structure

```
secure-login-system/
├── src/
│   ├── db/
│   │   └── database.js          # Database initialization & queries
│   ├── middleware/
│   │   ├── auth.js              # Authentication middleware
│   │   └── validation.js        # Input validation rules
│   └── routes/
│       └── auth.js              # Authentication endpoints
├── public/
│   ├── index.html               # Login/Register page
│   ├── dashboard.html           # Authenticated user dashboard
│   ├── auth.js                  # Frontend auth logic
│   ├── dashboard.js             # Dashboard logic
│   └── styles.css               # Styling
├── server.js                    # Express server setup
├── package.json                 # Dependencies
├── .env.example                 # Environment variables template
├── .gitignore                   # Git ignore rules
└── README.md                    # This file
```

## 📡 API Endpoints

### Authentication Routes

#### Register User
```
POST /api/auth/register
Content-Type: application/json

{
  "username": "johndoe",
  "email": "john@example.com",
  "password": "Secure@123",
  "confirmPassword": "Secure@123"
}
```

#### Login
```
POST /api/auth/login
Content-Type: application/json

{
  "username": "johndoe",
  "password": "Secure@123"
}

Response (if 2FA enabled):
{
  "success": true,
  "message": "2FA required. Please enter your code.",
  "requiresAuthenticator": true
}
```

#### Verify 2FA During Login
```
POST /api/auth/verify-2fa
Content-Type: application/json

{
  "code": "123456"
}
```

#### Enable 2FA
```
POST /api/auth/enable-2fa
(Requires authentication)

Response includes QR code and secret
```

#### Verify 2FA Setup
```
POST /api/auth/verify-2fa-setup
Content-Type: application/json

{
  "code": "123456"
}
```

#### Disable 2FA
```
POST /api/auth/disable-2fa
Content-Type: application/json

{
  "code": "123456"
}
```

#### Get Current User
```
GET /api/auth/user
(Requires authentication)
```

#### Logout
```
POST /api/auth/logout
```

## 🧪 Testing the Application

### Test Account Setup
1. Register with:
   - Username: `testuser`
   - Email: `test@example.com`
   - Password: `TestPass@123`

2. Login with the credentials
3. Enable 2FA and scan QR code with authenticator app
4. Test 2FA login flow

### Test Security
1. Try SQL injection: `username: ' OR '1'='1`
2. Try weak password: `pass123` (should be rejected)
3. Try invalid email: `notanemail`
4. Multiple failed logins (should get rate limited)

## ⚠️ Production Deployment

Before deploying to production:

1. **Change SESSION_SECRET**
   ```bash
   # Generate a secure random string
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

2. **Use HTTPS**
   - Deploy with SSL/TLS certificate
   - Set `NODE_ENV=production`
   - Cookies automatically become secure

3. **Database**
   - Consider upgrading from SQLite to PostgreSQL or MySQL
   - Enable database backups
   - Use connection pooling

4. **Environment Variables**
   - Store in secure vault (not in code)
   - Use strong SESSION_SECRET

5. **Monitoring**
   - Set up error logging (Sentry, LogRocket)
   - Monitor login attempts
   - Alert on suspicious activity

6. **Backup Codes**
   - Implement backup code verification for 2FA recovery
   - Store backup codes securely (hashed)

## 🤝 Contributing

This is a template project. Feel free to:
- Add additional features
- Improve security
- Optimize performance
- Enhance UI/UX

## 📝 License

ISC License - Use freely in your projects

## 🆘 Troubleshooting

### Port Already in Use
```bash
# Change PORT in .env
PORT=3001

# Or kill process on port 3000
lsof -i :3000
kill -9 <PID>
```

### Database Issues
```bash
# Delete database and reinitialize
rm users.db
npm start
```

### 2FA Code Not Working
- Ensure device time is synchronized
- Try older codes (window of ±1)
- Check authenticator app permissions

## 📚 Additional Resources

- [bcrypt Documentation](https://www.npmjs.com/package/bcrypt)
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
- [RFC 6238 - TOTP](https://tools.ietf.org/html/rfc6238)
- [Express Security Best Practices](https://expressjs.com/en/advanced/best-practice-security.html)
- [OWASP SQL Injection Prevention](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)

---

**Built with Security in Mind** 🔒
