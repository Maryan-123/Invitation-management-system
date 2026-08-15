const AuthService = require('../services/authService');

const maskUsername = (username) => {
  const value = String(username || '').trim();
  if (!value) return '<empty>';
  if (value.length <= 2) return `${value[0] || ''}***`;
  return `${value.slice(0, 2)}***${value.slice(-1)}`;
};

const AuthController = {
  async login(req, res) {
    try {
      const { username, password } = req.body;

      const cleanUsername = String(username || '').trim();
      const cleanPassword = String(password || '');
      const logContext = {
        path: req.originalUrl,
        method: req.method,
        origin: req.headers.origin,
        username: maskUsername(cleanUsername),
        usernameLength: cleanUsername.length,
        passwordLength: cleanPassword.length
      };

      console.log('[AUTH] Login request received', logContext);

      if (!cleanUsername || !cleanPassword) {
        console.warn('[AUTH] Login rejected: missing username or password', logContext);
        return res.status(400).json({ error: 'Username and password are required' });
      }

      const { user, token, redirect_path } = await AuthService.login(cleanUsername, cleanPassword);

      // Return role to the frontend for navigation handling
      // Optionally, token could be set in an HTTP-only cookie here
      return res.status(200).json({
        message: 'Login successful',
        user,
        token,
        role: user.role,
        redirect_path
      });

    } catch (error) {
      console.warn('[AUTH] Login request failed', {
        path: req.originalUrl,
        method: req.method,
        origin: req.headers.origin,
        username: maskUsername(req.body?.username),
        reason: error.message
      });

      if (
        error.message === 'Invalid username or password' ||
        error.message === 'Account inactive'
      ) {
        return res.status(401).json({ error: 'Invalid username or password' });
      }

      if (error.message === 'Authentication is not configured securely') {
        return res.status(503).json({ error: 'Authentication service is not configured' });
      }
      
      console.error('Login error:', error);
      return res.status(500).json({ error: 'Internal server error' });
    }
  }
};

module.exports = AuthController;
