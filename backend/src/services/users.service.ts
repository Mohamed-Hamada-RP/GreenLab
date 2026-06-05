import bcrypt from 'bcrypt';
import { db } from '../config/database';
import {
  CreateUserRequest,
  UpdateUserRequest,
  UserListItem,
  UserRole,
} from '../types';

const VALID_ROLES: UserRole[] = ['Admin', 'Teacher', 'TeacherAssistant'];

function mapUser(row: {
  id: number;
  email: string;
  fullName: string;
  role: string;
  isActive: number;
  createdAt: string;
}): UserListItem {
  return {
    id: row.id,
    email: row.email,
    fullName: row.fullName,
    role: row.role,
    isActive: row.isActive === 1,
    createdAt: row.createdAt,
  };
}

export function listUsers(): UserListItem[] {
  const rows = db
    .prepare(
      `SELECT id, email, fullName, role, isActive, createdAt FROM Users ORDER BY id`
    )
    .all() as Parameters<typeof mapUser>[0][];
  return rows.map(mapUser);
}

export function createUser(body: CreateUserRequest): UserListItem {
  if (!VALID_ROLES.includes(body.role as UserRole)) {
    throw new Error('Invalid role');
  }
  const hash = bcrypt.hashSync(body.password, 10);
  const result = db
    .prepare(
      `INSERT INTO Users (email, fullName, role, passwordHash, isActive)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(body.email.trim(), body.fullName.trim(), body.role, hash, body.isActive ? 1 : 0);

  const row = db
    .prepare(`SELECT id, email, fullName, role, isActive, createdAt FROM Users WHERE id = ?`)
    .get(result.lastInsertRowid) as Parameters<typeof mapUser>[0];
  return mapUser(row);
}

export function updateUser(id: number, body: UpdateUserRequest): UserListItem | null {
  const existing = db.prepare(`SELECT id FROM Users WHERE id = ?`).get(id);
  if (!existing) return null;
  if (!VALID_ROLES.includes(body.role as UserRole)) {
    throw new Error('Invalid role');
  }

  if (body.password?.trim()) {
    const hash = bcrypt.hashSync(body.password, 10);
    db.prepare(
      `UPDATE Users SET email = ?, fullName = ?, role = ?, isActive = ?, passwordHash = ? WHERE id = ?`
    ).run(body.email.trim(), body.fullName.trim(), body.role, body.isActive ? 1 : 0, hash, id);
  } else {
    db.prepare(
      `UPDATE Users SET email = ?, fullName = ?, role = ?, isActive = ? WHERE id = ?`
    ).run(body.email.trim(), body.fullName.trim(), body.role, body.isActive ? 1 : 0, id);
  }

  const row = db
    .prepare(`SELECT id, email, fullName, role, isActive, createdAt FROM Users WHERE id = ?`)
    .get(id) as Parameters<typeof mapUser>[0];
  return mapUser(row);
}

export function deleteUser(id: number): boolean {
  const result = db.prepare(`DELETE FROM Users WHERE id = ?`).run(id);
  return result.changes > 0;
}
