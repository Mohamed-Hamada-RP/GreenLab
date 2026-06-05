import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../config/database';
import { AuthUser, JwtPayload } from '../types';

export function authMiddleware(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Unauthorized' });
    return;
  }

  const token = header.slice(7);
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    res.status(500).json({ message: 'Server misconfiguration' });
    return;
  }

  try {
    const decoded = jwt.verify(token, secret) as JwtPayload;
    const row = db
      .prepare(
        `SELECT id, email, fullName, role, isActive FROM Users WHERE id = ? AND isActive = 1`
      )
      .get(decoded.userId) as
      | { id: number; email: string; fullName: string; role: string; isActive: number }
      | undefined;

    if (!row) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    req.user = {
      userId: row.id,
      email: row.email,
      fullName: row.fullName,
      role: row.role as AuthUser['role'],
    };
    next();
  } catch {
    res.status(401).json({ message: 'Unauthorized' });
  }
}
