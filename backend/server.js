require('dotenv').config();

const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { rateLimit } = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');
const COOKIE_NAME = 'auth_token';

if (!process.env.JWT_SECRET) {
  console.warn('[WARN] JWT_SECRET not set in .env; using a temporary secret for this session.');
}

// Activity & error logging helper with timestamp
function getTimestamp() {
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

function logActivity(message) {
  console.log(`[${getTimestamp()}] ${message}`);
}

function logError(context, detail) {
  console.error(`[${getTimestamp()}] ERROR [${context}]: ${detail}`);
}

// Track login attempts per email and currently active logged-in users
const loginAttempts = new Map();
const activeUsers = new Set();

// Middleware
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim()).filter(Boolean)
  : null;

app.use(cors({
  origin: allowedOrigins || true,
  credentials: true
}));
app.use(cookieParser());
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

// Serve static files from the root directory (for frontend)
app.use(express.static(path.join(__dirname, '..')));

// SQLite database initialization
const DB_FILE_PATH = path.join(__dirname, 'data', 'auth.db');
fs.mkdirSync(path.dirname(DB_FILE_PATH), { recursive: true });

const db = new DatabaseSync(DB_FILE_PATH);
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )
`);

// Rate limiters for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    logError('RATE_LIMIT', `Too many requests to ${req.originalUrl} from ${req.ip}`);
    res.status(429).json({ success: false, message: 'Too many attempts. Please try again later.' });
  }
});

// Validation helpers
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidEmail(email) {
  return typeof email === 'string' && email.length <= 254 && EMAIL_REGEX.test(email);
}

// Auth middleware
function requireAuth(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) {
    logError('AUTH', `Unauthorized ${req.method} ${req.originalUrl} (missing token)`);
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = db.prepare('SELECT id, name, email, created_at FROM users WHERE id = ?').get(payload.sub);
    if (!user) {
      logError('AUTH', `Invalid session for user id #${payload.sub} on ${req.originalUrl}`);
      return res.status(401).json({ success: false, message: 'Session invalid' });
    }
    req.user = user;
    next();
  } catch (err) {
    logError('AUTH', `Expired or invalid token on ${req.originalUrl}: ${err.message}`);
    return res.status(401).json({ success: false, message: 'Session expired or invalid' });
  }
}

function setAuthCookie(res, user) {
  const token = jwt.sign({ sub: user.id, email: user.email }, JWT_SECRET, { expiresIn: '24h' });
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 24 * 60 * 60 * 1000
  });
}

function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production'
  });
}

// API Routes

// Register a new user
app.post('/api/register', authLimiter, async (req, res) => {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!name || name.length > 100) {
      logError('REGISTER', `Invalid name provided for ${email || '(no email)'}`);
      return res.status(400).json({ success: false, message: 'Name is required (max 100 characters)' });
    }
    if (!isValidEmail(email)) {
      logError('REGISTER', `Invalid email format: ${email || '(empty)'}`);
      return res.status(400).json({ success: false, message: 'Please enter a valid email address' });
    }
    if (password.length < 6 || password.length > 128) {
      logError('REGISTER', `Invalid password length for ${email}`);
      return res.status(400).json({ success: false, message: 'Password must be 6 to 128 characters' });
    }

    const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existingUser) {
      logError('REGISTER', `Duplicate email registration blocked: ${email}`);
      return res.status(400).json({ success: false, message: 'Email is already registered!' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const result = db
      .prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)')
      .run(name, email, passwordHash);

    const newUser = { id: Number(result.lastInsertRowid), name, email };
    const { total } = db.prepare('SELECT COUNT(*) AS total FROM users').get();
    logActivity(`New user registered: ${name} (${email}) | Total registered users: ${total}`);

    res.status(201).json({
      success: true,
      message: 'Registration successful!',
      user: newUser
    });
  } catch (err) {
    logError('REGISTER', err.message);
    res.status(500).json({ success: false, message: 'Something went wrong on our end. Please try again.' });
  }
});

// Login user
app.post('/api/login', authLimiter, async (req, res) => {
  try {
    const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password || password.length > 128) {
      logError('LOGIN', `Invalid login payload for ${email || '(empty email)'}`);
      return res.status(400).json({ success: false, message: 'Valid email and password are required' });
    }

    const user = db.prepare('SELECT id, name, email, password_hash FROM users WHERE email = ?').get(email);
    const isMatch = user ? await bcrypt.compare(password, user.password_hash) : false;

    if (!isMatch) {
      const attempts = (loginAttempts.get(email) || 0) + 1;
      loginAttempts.set(email, attempts);
      logError('LOGIN', `Failed login attempt #${attempts} for ${email}`);
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const totalAttempts = (loginAttempts.get(email) || 0) + 1;
    loginAttempts.delete(email);
    activeUsers.add(user.email);

    setAuthCookie(res, user);
    logActivity(
      `${activeUsers.size} user(s) logged in | ${user.name} (${user.email}) logged in successfully in ${totalAttempts} attempt(s)`
    );

    res.json({
      success: true,
      message: `Login successful! Welcome ${user.name}`,
      user: { id: user.id, name: user.name, email: user.email }
    });
  } catch (err) {
    logError('LOGIN', err.message);
    res.status(500).json({ success: false, message: 'Something went wrong on our end. Please try again.' });
  }
});

// Logout user
app.post('/api/logout', (req, res) => {
  const token = req.cookies?.[COOKIE_NAME];
  if (token) {
    try {
      const payload = jwt.verify(token, JWT_SECRET);
      if (payload?.email) {
        activeUsers.delete(payload.email);
        logActivity(`User logged out: ${payload.email} | ${activeUsers.size} user(s) logged in`);
      }
    } catch (err) {
      logError('LOGOUT', `Token verify error during logout: ${err.message}`);
    }
  } else {
    logActivity('Logout called without active session cookie');
  }

  clearAuthCookie(res);
  res.json({ success: true, message: 'Logged out successfully' });
});

// Delete authenticated user's account
app.delete('/api/account', requireAuth, (req, res) => {
  try {
    const { id, name, email } = req.user;
    db.prepare('DELETE FROM users WHERE id = ?').run(id);
    activeUsers.delete(email);
    loginAttempts.delete(email);
    clearAuthCookie(res);

    const { total } = db.prepare('SELECT COUNT(*) AS total FROM users').get();
    logActivity(
      `Account deleted: ${name} (${email}, id #${id}) | Total registered users: ${total} | ${activeUsers.size} user(s) logged in`
    );

    res.json({ success: true, message: 'Account deleted successfully' });
  } catch (err) {
    logError('DELETE_ACCOUNT', err.message);
    res.status(500).json({ success: false, message: 'Something went wrong on our end. Please try again.' });
  }
});

// Current authenticated user
app.get('/api/me', requireAuth, (req, res) => {
  res.json({ success: true, user: req.user });
});

// Forgot password (placeholder endpoint)
app.post('/api/forgot-password', authLimiter, (req, res) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!isValidEmail(email)) {
    logError('FORGOT_PASSWORD', `Invalid email format: ${email || '(empty)'}`);
    return res.status(400).json({ success: false, message: 'Please enter a valid email address' });
  }
  logActivity(`Password reset requested for ${email}`);
  res.json({
    success: true,
    message: 'If an account exists for that email, password reset instructions have been sent.'
  });
});

// Protected user list
app.get('/api/users', requireAuth, (req, res) => {
  const users = db.prepare('SELECT id, name, email, created_at FROM users ORDER BY id DESC').all();
  logActivity(`User list viewed by ${req.user.email} (${users.length} users)`);
  res.json({ success: true, users });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Server is running', database: 'sqlite' });
});

// Global error handler (e.g., malformed JSON body)
app.use((err, req, res, next) => {
  logError('SERVER', `${req.method} ${req.originalUrl}: ${err.message}`);
  res.status(err.status || 500).json({ success: false, message: 'Something went wrong with your request. Please try again.' });
});

// Start server
app.listen(PORT, () => {
  logActivity(`Server running on http://localhost:${PORT}`);
  logActivity(`SQLite database: ${DB_FILE_PATH}`);
});
