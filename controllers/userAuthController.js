const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const validator = require('validator');
const db = require('../config/database');

const USER_JWT_SECRET = process.env.USER_JWT_SECRET || process.env.JWT_SECRET || 'user_jwt_secret_portfolio_key_28374';
const TOKEN_EXPIRY = '30d';

function makeToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name, role: 'user' },
    USER_JWT_SECRET,
    { expiresIn: TOKEN_EXPIRY }
  );
}

function setUserCookie(res, token) {
  const isProduction = process.env.NODE_ENV === 'production';
  res.cookie('user_token', token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
  });
}

async function logActivity(userId, eventType, metadata = null) {
  try {
    await db.query(
      'INSERT INTO user_activity_log (user_id, event_type, metadata) VALUES ($1, $2, $3)',
      [userId, eventType, metadata ? JSON.stringify(metadata) : null]
    );
  } catch (err) {
    console.warn('Failed to log user activity:', err.message);
  }
}

async function logLogin(userId, req) {
  try {
    const ip = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.ip || null;
    const ua = req.headers['user-agent']?.substring(0, 500) || null;
    await db.query(
      'INSERT INTO user_login_activity (user_id, auth_method, ip_address, user_agent) VALUES ($1, $2, $3, $4)',
      [userId, 'email', ip, ua]
    );
  } catch (err) {
    console.warn('Failed to log login activity:', err.message);
  }
}

// POST /api/user/auth/register
async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Name, email and password are required.' });
    }
    if (name.trim().length < 2 || name.trim().length > 100) {
      return res.status(400).json({ success: false, message: 'Name must be 2–100 characters.' });
    }
    if (!validator.isEmail(email)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ success: false, message: 'Password must be at least 8 characters.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await db.query('SELECT id FROM public_users WHERE email = $1', [normalizedEmail]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const salt = await bcrypt.genSalt(12);
    const hash = await bcrypt.hash(password, salt);

    const result = await db.query(
      `INSERT INTO public_users (name, email, password_hash, auth_provider, last_login, last_activity)
       VALUES ($1, $2, $3, 'email', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       RETURNING id, name, email, auth_provider, status, created_at`,
      [name.trim(), normalizedEmail, hash]
    );

    const user = result.rows[0];
    const token = makeToken(user);
    setUserCookie(res, token);

    await logLogin(user.id, req);
    await logActivity(user.id, 'register');

    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        authProvider: user.auth_provider,
        status: user.status,
        createdAt: user.created_at
      }
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/user/auth/login
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }
    if (!validator.isEmail(email)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const result = await db.query('SELECT * FROM public_users WHERE email = $1', [normalizedEmail]);
    if (result.rows.length === 0) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const user = result.rows[0];

    if (user.status !== 'active') {
      return res.status(403).json({ success: false, message: 'This account has been disabled. Please contact support.' });
    }

    if (!user.password_hash) {
      return res.status(401).json({ success: false, message: 'This account uses a different sign-in method.' });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    // Update last_login and last_activity
    await db.query(
      'UPDATE public_users SET last_login = CURRENT_TIMESTAMP, last_activity = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
      [user.id]
    );

    const token = makeToken(user);
    setUserCookie(res, token);

    await logLogin(user.id, req);
    await logActivity(user.id, 'login');

    return res.json({
      success: true,
      message: 'Login successful.',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        authProvider: user.auth_provider,
        status: user.status,
        avatarUrl: user.avatar_url
      }
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/user/auth/logout
async function logout(req, res) {
  if (req.user) {
    await logActivity(req.user.id, 'logout').catch(() => {});
  }
  res.clearCookie('user_token', { httpOnly: true, sameSite: 'lax' });
  res.json({ success: true, message: 'Logged out successfully.' });
}

// GET /api/user/auth/me
async function getMe(req, res, next) {
  try {
    const result = await db.query(
      'SELECT id, name, email, avatar_url, auth_provider, status, last_login, last_activity, created_at, updated_at FROM public_users WHERE id = $1',
      [req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    const user = result.rows[0];

    // Update last_activity
    await db.query('UPDATE public_users SET last_activity = CURRENT_TIMESTAMP WHERE id = $1', [user.id]);

    return res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
}

// PUT /api/user/auth/profile
async function updateProfile(req, res, next) {
  try {
    const { name, currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    const userResult = await db.query('SELECT * FROM public_users WHERE id = $1', [userId]);
    if (userResult.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }
    const user = userResult.rows[0];

    let updatedPasswordHash = user.password_hash;
    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ success: false, message: 'Current password is required.' });
      }
      if (!user.password_hash) {
        return res.status(400).json({ success: false, message: 'Password change not supported for this account.' });
      }
      const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
      if (!isMatch) {
        return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
      }
      if (newPassword.length < 8) {
        return res.status(400).json({ success: false, message: 'New password must be at least 8 characters.' });
      }
      const salt = await bcrypt.genSalt(12);
      updatedPasswordHash = await bcrypt.hash(newPassword, salt);
    }

    const updatedName = name ? name.trim() : user.name;
    await db.query(
      'UPDATE public_users SET name = $1, password_hash = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3',
      [updatedName, updatedPasswordHash, userId]
    );

    await logActivity(userId, 'profile_updated');

    return res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: { id: userId, name: updatedName, email: user.email }
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  login,
  logout,
  getMe,
  updateProfile,
  logActivity,
  USER_JWT_SECRET
};
