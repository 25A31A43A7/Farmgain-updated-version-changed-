import type { Request, Response, NextFunction } from 'express';
import { eq, and, gt } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { appSessions, users } from '../db/schema.ts';
import { hashSessionToken } from '../utils/auth-helpers.ts';

export interface AuthUserRow {
  id: number;
  uid: string;
  email: string;
  role: string;
  fullName: string;
  mobile: string;
  village: string;
  district: string;
  state: string;
  preferredLanguage: string;
  landAreaAcres: number;
  primaryCrops: string[];
  savedCentreIds: number[];
  optInEarlierSlots: boolean;
  managedCentreId: number | null;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthUserRow;
      sessionTokenHash?: string;
    }
  }
}

async function resolveUserFromHeader(req: Request): Promise<AuthUserRow | null> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  if (!token || token.length < 32) return null;

  const tokenHash = hashSessionToken(token);
  const now = new Date();
  const sessionRows = await db
    .select()
    .from(appSessions)
    .where(and(eq(appSessions.tokenHash, tokenHash), gt(appSessions.expiresAt, now)))
    .limit(1);

  if (sessionRows.length === 0) return null;

  const userRows = await db
    .select({
      id: users.id,
      uid: users.uid,
      email: users.email,
      role: users.role,
      fullName: users.fullName,
      mobile: users.mobile,
      village: users.village,
      district: users.district,
      state: users.state,
      preferredLanguage: users.preferredLanguage,
      landAreaAcres: users.landAreaAcres,
      primaryCrops: users.primaryCrops,
      savedCentreIds: users.savedCentreIds,
      optInEarlierSlots: users.optInEarlierSlots,
      managedCentreId: users.managedCentreId,
    })
    .from(users)
    .where(eq(users.id, sessionRows[0].userId))
    .limit(1);

  if (userRows.length === 0) return null;
  req.sessionTokenHash = tokenHash;
  return userRows[0] as AuthUserRow;
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const user = await resolveUserFromHeader(req);
    if (user) req.authUser = user;
  } catch {
    // Ignore invalid optional tokens
  }
  next();
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await resolveUserFromHeader(req);
    if (!user) {
      res.status(401).json({ error: 'Please sign in first to access farmgain.' });
      return;
    }
    req.authUser = user;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
  }
}

export function requireRole(...allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.authUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!allowedRoles.includes(req.authUser.role)) {
      res.status(403).json({ error: 'You do not have permission for this action.' });
      return;
    }
    next();
  };
}

export function ensureCentreAccess(user: AuthUserRow, centreId: number, ownerUid: string | null): boolean {
  if (user.role === 'platform_admin') return true;
  if (user.role === 'centre_admin') {
    if (user.managedCentreId && user.managedCentreId === centreId) return true;
    if (ownerUid && ownerUid === user.uid) return true;
  }
  return false;
}
