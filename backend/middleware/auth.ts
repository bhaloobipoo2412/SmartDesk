import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import type { UserRole } from '../models/User.ts';

const RUNTIME_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getSigningSecret(): string {
  return process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length > 0
    ? process.env.JWT_SECRET
    : RUNTIME_FALLBACK_SECRET;
}

export interface AuthPayload {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  department: string;
  jobTitle: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthPayload;
}

export function signSessionToken(payload: AuthPayload): string {
  return jwt.sign(payload, getSigningSecret(), {
    expiresIn: '8h',
    issuer: 'smartdesk-hybrid',
  });
}

export function verifySessionToken(token: string): AuthPayload {
  return jwt.verify(token, getSigningSecret(), {
    issuer: 'smartdesk-hybrid',
  }) as AuthPayload;
}

export function createSignedQrToken(bookingId: string, userId: string, timestamp: number): string {
  const payload = `${bookingId}|${userId}|${timestamp}`;
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('hex')
    .slice(0, 16);
  return `SDH:${bookingId}:${userId}:${timestamp}:${sig}`;
}

export function verifySignedQrToken(token: string): {
  valid: boolean;
  bookingId?: string;
  userId?: string;
  timestamp?: number;
  reason?: string;
} {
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

  // Allow 15 minutes validity window for dynamic QR tokens
  const ageMs = Date.now() - timestamp;
  if (ageMs > 15 * 60 * 1000) {
    return { valid: false, reason: 'QR token expired. Refresh QR pass and retry.' };
  }

  return { valid: true, bookingId, userId, timestamp };
}

export function authenticateJWT(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Missing Bearer token.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  try {
    const decoded = verifySessionToken(token);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Session expired or invalid token.' });
  }
}

export function requireRole(role: UserRole) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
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
