import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

const RUNTIME_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getSigningSecret() {
  return process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length > 0
    ? process.env.JWT_SECRET
    : RUNTIME_FALLBACK_SECRET;
}

export function signSessionToken(payload) {
  return jwt.sign(payload, getSigningSecret(), {
    expiresIn: '8h',
    issuer: 'smartdesk-hybrid',
  });
}

export function verifySessionToken(token) {
  return jwt.verify(token, getSigningSecret(), {
    issuer: 'smartdesk-hybrid',
  });
}

export function createSignedQrToken(bookingId, userId, timestamp) {
  const payload = `${bookingId}|${userId}|${timestamp}`;
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('hex')
    .slice(0, 16);
  return `SDH:${bookingId}:${userId}:${timestamp}:${sig}`;
}

export function verifySignedQrToken(token) {
  if (typeof token !== 'string' || !token.startsWith('SDH:')) {
    return { valid: false, reason: 'Malformed QR token format.' };
  }
  const parts = token.split(':');
  if (parts.length !== 5) {
    return { valid: false, reason: 'Incomplete QR token payload.' };
  }
  const [, bookingId, userId, tsStr, sig] = parts;
  const timestamp = Number(tsStr);
  if (!bookingId || !userId || !Number.isFinite(timestamp)) {
    return { valid: false, reason: 'Invalid QR token fields.' };
  }
  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(`${bookingId}|${userId}|${timestamp}`)
    .digest('hex')
    .slice(0, 16);

  if (
    sig.length !== expectedSig.length ||
    !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))
  ) {
    return { valid: false, reason: 'QR cryptographic signature mismatch.' };
  }

  const ageMs = Date.now() - timestamp;
  if (ageMs > 15 * 60 * 1000) {
    return { valid: false, reason: 'QR token expired. Refresh QR pass and retry.' };
  }

  return { valid: true, bookingId, userId, timestamp };
}

export function authenticateJWT(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Missing Bearer token.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  try {
    req.user = verifySessionToken(token);
    next();
  } catch {
    res.status(401).json({ error: 'Session expired or invalid token.' });
  }
}

export function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (req.user.role !== role) {
      res.status(403).json({
        error: `Access denied. ${role === 'admin' ? 'Admin/Manager' : role} privileges required.`,
      });
      return;
    }
    next();
  };
}
