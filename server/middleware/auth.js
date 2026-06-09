import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'focusflow_super_secret_key_change_me';

export function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  // Expecting format "Bearer <token>"
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required. Please log in.' });
  }

  jwt.verify(token, JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).json({ error: 'Session expired or invalid token. Please log in again.' });
    }
    
    // Attach decoded user metadata (id, email, role) to request
    req.user = decoded;
    next();
  });
}
