import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { db } from '../config/database';
import { LoginResponse } from '../types';

export function login(email: string, password: string): LoginResponse | null {
  const row = db
    .prepare(
      `SELECT id, email, fullName, role, passwordHash, isActive FROM Users WHERE email = ? COLLATE NOCASE`
    )
    .get(email.trim()) as
    | {
        id: number;
        email: string;
        fullName: string;
        role: string;
        passwordHash: string;
        isActive: number;
      }
    | undefined;

  if (!row || row.isActive !== 1) return null;
  if (!bcrypt.compareSync(password, row.passwordHash)) return null;

  const expiryMinutes = Number(process.env.JWT_EXPIRY_MINUTES ?? 60);
  const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

  const token = jwt.sign(
    { userId: row.id, email: row.email, role: row.role },
    process.env.JWT_SECRET!,
    { expiresIn: `${expiryMinutes}m` }
  );

  return {
    token,
    email: row.email,
    fullName: row.fullName,
    role: row.role,
    expiresAt: expiresAt.toISOString(),
  };
}
