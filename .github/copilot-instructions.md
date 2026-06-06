<!-- Use this file to provide workspace-specific custom instructions to Copilot. For more details, visit https://code.visualstudio.com/docs/copilot/copilot-customization#_use-a-githubcopilotinstructionsmd-file -->

# Secure Login System - Project Setup

## Project Overview
This is a comprehensive, production-ready secure login web application with:
- User registration and login with bcrypt password hashing
- Two-factor authentication (TOTP)
- SQL injection protection with parameterized queries
- Session management with logout
- Rate limiting for brute force protection
- Input validation and sanitization

## Technology Stack
- **Backend**: Node.js with Express.js
- **Database**: SQLite3
- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Security**: bcrypt, express-validator, helmet, express-rate-limit, speakeasy (TOTP)

## Project Structure
```
├── src/
│   ├── db/database.js          # Database setup & promisified queries
│   ├── middleware/
│   │   ├── auth.js             # Authentication middleware
│   │   └── validation.js       # Input validation rules
│   └── routes/auth.js          # Authentication endpoints
├── public/
│   ├── index.html              # Login/Register page
│   ├── dashboard.html          # User dashboard
│   ├── auth.js                 # Frontend auth logic
│   ├── dashboard.js            # Dashboard logic
│   └── styles.css              # Styling
├── server.js                   # Express server
├── package.json
├── .env.example
└── README.md

## Setup Instructions

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and update SESSION_SECRET
3. Start server: `npm start`
4. Open http://localhost:3000

## Key Security Implementations

1. **Bcrypt Hashing**: 10 salt rounds, constant-time comparison
2. **SQL Injection Protection**: All queries use parameterized statements
3. **Session Security**: HTTPOnly, Secure (HTTPS), SameSite cookies
4. **Input Validation**: Both client and server-side validation
5. **2FA**: TOTP implementation with RFC 6238 compliance
6. **Rate Limiting**: Protects login and registration endpoints
7. **Security Headers**: Helmet.js implementation

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/verify-2fa` - Verify 2FA code during login
- `POST /api/auth/enable-2fa` - Enable 2FA
- `POST /api/auth/verify-2fa-setup` - Verify 2FA setup
- `POST /api/auth/disable-2fa` - Disable 2FA
- `GET /api/auth/user` - Get current user info
- `POST /api/auth/logout` - Logout user

## Development Notes

- Use `npm run dev` for development with nodemon
- Database is auto-initialized on first run
- All database operations are promisified for async/await
- Session data is cleared on logout
- QR codes for 2FA are generated on-the-fly
