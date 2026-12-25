import { verifyToken } from '../utils/crypto.js';
import { storage, toSafeUser } from '../services/storageService.js';

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }
    const payload = verifyToken(token);
    const user = await storage.findUserById(payload.sub);
    if (!user) {
      return res.status(401).json({ error: 'Session expired or user no longer exists.' });
    }
    req.user = toSafeUser(user);
    req.userId = user.id;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}
