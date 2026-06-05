import { db } from '../config/database';
import { LabSectionRow, LabSectionSlot } from '../types';

export function listSections(): LabSectionRow[] {
  const rows = db
    .prepare(
      `SELECT s.id, s.labId, l.name AS labName, s.dayOfWeek, s.startTime, s.endTime, s.courseName
       FROM LabSections s
       JOIN Labs l ON l.id = s.labId
       ORDER BY s.dayOfWeek, s.startTime`
    )
    .all() as {
    id: number;
    labId: number;
    labName: string;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    courseName: string | null;
  }[];

  return rows.map((r) => ({
    id: r.id,
    labId: r.labId,
    labName: r.labName,
    dayOfWeek: r.dayOfWeek,
    startTime: r.startTime,
    endTime: r.endTime,
    courseName: r.courseName,
  }));
}

export function addSections(labId: number, sections: LabSectionSlot[]): void {
  const lab = db.prepare(`SELECT id FROM Labs WHERE id = ?`).get(labId);
  if (!lab) throw new Error('Lab not found');

  const insert = db.prepare(
    `INSERT INTO LabSections (labId, courseName, dayOfWeek, startTime, endTime)
     VALUES (?, ?, ?, ?, ?)`
  );

  const tx = db.transaction((slots: LabSectionSlot[]) => {
    for (const s of slots) {
      insert.run(
        labId,
        s.courseName?.trim() || null,
        s.dayOfWeek,
        s.startTime,
        s.endTime
      );
    }
  });

  tx(sections);
}
