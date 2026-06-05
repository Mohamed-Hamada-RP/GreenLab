import { db } from '../config/database';

/** Normalize HH:MM:SS or HH:MM to minutes since midnight */
function timeToMinutes(time: string): number {
  const parts = time.split(':').map(Number);
  return parts[0] * 60 + (parts[1] ?? 0);
}

/**
 * ASSUMPTION: inSession is true when current local day/time falls within any LabSection window.
 * dayOfWeek follows JS convention: 0=Sunday … 6=Saturday (matches Angular courses component).
 */
export function isLabInSession(labId: number, now: Date = new Date()): boolean {
  const dayOfWeek = now.getDay();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const sections = db
    .prepare(
      `SELECT dayOfWeek, startTime, endTime FROM LabSections WHERE labId = ?`
    )
    .all(labId) as { dayOfWeek: number; startTime: string; endTime: string }[];

  return sections.some((s) => {
    if (s.dayOfWeek !== dayOfWeek) return false;
    const start = timeToMinutes(s.startTime);
    const end = timeToMinutes(s.endTime);
    return currentMinutes >= start && currentMinutes < end;
  });
}
