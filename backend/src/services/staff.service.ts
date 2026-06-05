import { db } from '../config/database';
import { CreateStaffAssignmentRequest, StaffAssignmentRow } from '../types';

export function listStaffAssignments(): StaffAssignmentRow[] {
  const rows = db
    .prepare(
      `SELECT sa.id, sa.userId, u.fullName AS staffName, u.email AS staffEmail, u.role AS staffRole,
              sa.labId, l.name AS labName, sa.dayOfWeek, sa.startTime, sa.endTime,
              sa.validFrom, sa.validUntil, sa.assignmentSource, sa.isActive
       FROM StaffAssignments sa
       JOIN Users u ON u.id = sa.userId
       JOIN Labs l ON l.id = sa.labId
       ORDER BY sa.id`
    )
    .all() as {
    id: number;
    userId: number;
    staffName: string;
    staffEmail: string;
    staffRole: string;
    labId: number;
    labName: string;
    dayOfWeek: number | null;
    startTime: string | null;
    endTime: string | null;
    validFrom: string | null;
    validUntil: string | null;
    assignmentSource: string;
    isActive: number;
  }[];

  return rows.map((r) => ({
    id: r.id,
    userId: r.userId,
    staffName: r.staffName,
    staffEmail: r.staffEmail,
    staffRole: r.staffRole,
    labId: r.labId,
    labName: r.labName,
    dayOfWeek: r.dayOfWeek,
    startTime: r.startTime,
    endTime: r.endTime,
    validFrom: r.validFrom,
    validUntil: r.validUntil,
    assignmentSource: r.assignmentSource,
    isActive: r.isActive === 1,
  }));
}

export function createStaffAssignment(
  body: CreateStaffAssignmentRequest
): StaffAssignmentRow {
  const user = db
    .prepare(`SELECT id, fullName, email, role FROM Users WHERE email = ? COLLATE NOCASE`)
    .get(body.staffEmail.trim()) as
    | { id: number; fullName: string; email: string; role: string }
    | undefined;

  if (!user) throw new Error('Staff user not found');
  if (user.role !== 'Teacher' && user.role !== 'TeacherAssistant') {
    throw new Error('User is not staff');
  }

  const lab = db.prepare(`SELECT id, name FROM Labs WHERE id = ?`).get(body.labId) as
    | { id: number; name: string }
    | undefined;
  if (!lab) throw new Error('Lab not found');

  const source = body.validFrom ? 'DateRange' : 'Weekly';

  const result = db
    .prepare(
      `INSERT INTO StaffAssignments
       (userId, labId, dayOfWeek, startTime, endTime, validFrom, validUntil, assignmentSource, isActive)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
    )
    .run(
      user.id,
      body.labId,
      body.dayOfWeek ?? null,
      body.startTime ?? null,
      body.endTime ?? null,
      body.validFrom ?? null,
      body.validUntil ?? null,
      source
    );

  const id = Number(result.lastInsertRowid);
  const rows = listStaffAssignments();
  const created = rows.find((r) => r.id === id);
  if (!created) throw new Error('Failed to create assignment');
  return created;
}
