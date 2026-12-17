import crypto from 'crypto';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { db } from './db.ts';
import type { UserRecord } from './types.ts';

const JWT_SECRET = (process.env.JWT_SECRET || '').trim() || crypto.randomBytes(32).toString('hex');

export interface JwtPayload {
  userId: string;
  role: 'admin' | 'student';
  sessionId: string;
}

export interface AuthenticatedRequest extends Request {
  authUser?: UserRecord;
}

export function signAuthToken(payload: JwtPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function generateSessionId(): string {
  return crypto.randomBytes(16).toString('hex');
}

export async function verifyToken(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ error: 'Invalid authentication token.' });
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
    if (!decoded || typeof decoded.userId !== 'string' || typeof decoded.sessionId !== 'string') {
      res.status(401).json({ error: 'Invalid session payload.' });
      return;
    }

    const user = await db.findUserById(decoded.userId);
    if (!user) {
      res.status(401).json({ error: 'Account no longer exists.' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({
        error: 'Your account has been deactivated. Contact PIT Admin (+91 89261 36018).',
      });
      return;
    }

    if (user.singleActiveSession && user.activeSessionId !== decoded.sessionId) {
      res.status(401).json({
        error: 'Your account was signed in on another device. Please log in again.',
      });
      return;
    }

    req.authUser = user;
    next();
  } catch {
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
  }
}

export function isAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser || req.authUser.role !== 'admin') {
    res.status(403).json({ error: 'Administrator privileges required.' });
    return;
  }
  next();
}

export function asString(val: unknown): string {
  return typeof val === 'string' ? val.trim() : '';
}

export function asSafeHttpUrl(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}
