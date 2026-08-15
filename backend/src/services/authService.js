const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const UserModel = require('../models/userModel');
const ActivityLogService = require('./activityLogService');
const { getJwtSecret, getJwtSecretStatus } = require('../config/jwtSecret');
const { normalizeRole } = require('../utils/roleUtils');

const getRedirectPath = (role) => {
  const normalizedRole = normalizeRole(role);
  const paths = {
    Admin: '/admin',
    Graduate: '/graduate',
    Guest: '/guest',
    'Special Guest': '/vip',
    'Attendance Staff': '/attendance',
    'Event Staff': '/attendance',
    'Finance Staff': '/finance',
    'Exam Staff': '/exam'
  };
  return paths[normalizedRole] || '/';
};

const isBcryptHash = (value) => /^\$2[aby]\$\d{2}\$/.test(String(value || ''));

const maskUsername = (username) => {
  const value = String(username || '').trim();
  if (!value) return '<empty>';
  if (value.length <= 2) return `${value[0] || ''}***`;
  return `${value.slice(0, 2)}***${value.slice(-1)}`;
};

const AuthService = {
  async login(username, password) {
    // 1. Find user by username
    const cleanUsername = String(username || '').trim();
    console.log('[AUTH] Login attempt', {
      username: maskUsername(cleanUsername),
      usernameLength: cleanUsername.length
    });

    const user = await UserModel.findByUsername(cleanUsername);
    if (!user) {
      console.warn('[AUTH] Login failed: user not found', {
        username: maskUsername(cleanUsername)
      });
      throw new Error('Invalid username or password');
    }

    // 2. Check if user is active
    if (!user.is_active) {
      console.warn('[AUTH] Login failed: account inactive', {
        userId: user.id,
        username: maskUsername(user.username),
        role: user.role
      });
      throw new Error('Account inactive');
    }

    if (!user.password_hash && !user.generated_password) {
      console.warn('[AUTH] Login failed: no stored password', {
        userId: user.id,
        username: maskUsername(user.username),
        role: user.role
      });
      throw new Error('Invalid username or password');
    }

    // 3. Verify password. Some older/imported rows stored generated passwords
    // directly, so accept those while keeping bcrypt as the normal path.
    const cleanPassword = String(password || '');
    const storedPassword = String(user.password_hash || '');
    const generatedPassword = user.generated_password == null ? '' : String(user.generated_password);
    const isHashPasswordValid = storedPassword && isBcryptHash(storedPassword)
      ? await bcrypt.compare(cleanPassword, storedPassword)
      : cleanPassword === storedPassword;
    const isGeneratedPasswordValid = Boolean(generatedPassword) && cleanPassword === generatedPassword;
    const isPasswordValid = isHashPasswordValid || isGeneratedPasswordValid;

    if (!isPasswordValid) {
      console.warn('[AUTH] Login failed: password mismatch', {
        userId: user.id,
        username: maskUsername(user.username),
        role: user.role,
        hasPasswordHash: Boolean(storedPassword),
        passwordHashType: isBcryptHash(storedPassword) ? 'bcrypt' : storedPassword ? 'plain' : 'missing',
        hasGeneratedPassword: Boolean(generatedPassword),
        submittedPasswordLength: cleanPassword.length
      });
      throw new Error('Invalid username or password');
    }

    const jwtSecret = getJwtSecret();
    if (!jwtSecret) {
      console.error('Authentication secret is missing or too short:', getJwtSecretStatus());
      throw new Error('Authentication is not configured securely');
    }

    // 4. Generate JWT token
    const normalizedRole = normalizeRole(user.role);
    console.log('[AUTH] Login success', {
      userId: user.id,
      username: maskUsername(user.username),
      role: normalizedRole,
      usedGeneratedPassword: isGeneratedPasswordValid
    });

    const tokenPayload = {
      id: user.id,
      role: normalizedRole,
    };

    const token = jwt.sign(tokenPayload, jwtSecret, {
      expiresIn: process.env.JWT_EXPIRES_IN || '8h',
      algorithm: 'HS256',
    });

    // 5. Return user info (safe data only) and token
    const safeUser = {
      id: user.id,
      username: user.username,
      role: normalizedRole,
      created_at: user.created_at,
    };

    try {
      await ActivityLogService.log({
        actorUserId: user.id,
        actionType: 'USER_LOGIN',
        entityType: 'users',
        entityId: user.id,
        description: `User login: ${user.username}`
      });
    } catch (error) {
      console.error('Login activity log failed:', error);
    }

    return { user: safeUser, token, redirect_path: getRedirectPath(user.role) };
  }
};

module.exports = AuthService;
