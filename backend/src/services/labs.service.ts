import { db } from '../config/database';
import {
  CreateLabRequest,
  CurrentLabRow,
  LabDetailDto,
  LabDeviceDto,
  LabOverviewRow,
} from '../types';
import { getLabOverride } from './override.service';
import { isLabInSession } from './session.service';

type LabRow = {
  id: number;
  name: string;
  deviceKey: string;
  lightThreshold: number;
  tempFanOnThresholdCelsius: number;
  cvLabCode: string | null;
  cameraRtspUrl: string | null;
};

function mapLabDetail(row: LabRow): LabDetailDto {
  return {
    id: row.id,
    name: row.name,
    deviceKey: row.deviceKey,
    lightThreshold: row.lightThreshold,
    tempFanOnThresholdCelsius: row.tempFanOnThresholdCelsius,
    cvLabCode: row.cvLabCode,
    cameraRtspUrl: row.cameraRtspUrl,
  };
}

function latestOccupancy(labId: number): { count: number; detectedAt: string | null } {
  const row = db
    .prepare(
      `SELECT count, detectedAt FROM OccupancyDetections
       WHERE labId = ? ORDER BY detectedAt DESC LIMIT 1`
    )
    .get(labId) as { count: number; detectedAt: string } | undefined;

  return row
    ? { count: row.count, detectedAt: row.detectedAt }
    : { count: 0, detectedAt: null };
}

export function listLabs(): LabDetailDto[] {
  const rows = db.prepare(`SELECT * FROM Labs ORDER BY id`).all() as LabRow[];
  return rows.map(mapLabDetail);
}

export function getLabById(id: number): LabDetailDto | null {
  const row = db.prepare(`SELECT * FROM Labs WHERE id = ?`).get(id) as LabRow | undefined;
  return row ? mapLabDetail(row) : null;
}

export function createLab(body: CreateLabRequest): LabDetailDto {
  const deviceKey = body.deviceKey?.trim() || `lab-${Date.now()}`;
  const result = db
    .prepare(
      `INSERT INTO Labs (name, deviceKey, lightThreshold, tempFanOnThresholdCelsius, cvLabCode, cameraRtspUrl)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(
      body.name.trim(),
      deviceKey,
      body.lightThreshold ?? 2000,
      body.tempFanOnThresholdCelsius ?? 28,
      body.cvLabCode?.trim() || null,
      body.cameraRtspUrl?.trim() || null
    );

  const labId = Number(result.lastInsertRowid);

  // ASSUMPTION: auto-create default ESP32 controller device for new labs
  db.prepare(
    `INSERT INTO LabDevices (labId, name, deviceType, ipAddress, isActive, lastSeenAt)
     VALUES (?, 'ESP32 Controller', 'Esp32Controller', NULL, 1, datetime('now'))`
  ).run(labId);

  const row = db.prepare(`SELECT * FROM Labs WHERE id = ?`).get(labId) as LabRow;
  return mapLabDetail(row);
}

export function getLabsOverview(): LabOverviewRow[] {
  const labs = db.prepare(`SELECT id, name FROM Labs ORDER BY id`).all() as {
    id: number;
    name: string;
  }[];

  return labs.map((lab) => {
    const occ = latestOccupancy(lab.id);
    const override = getLabOverride(lab.id);
    const row: LabOverviewRow = {
      id: lab.id,
      name: lab.name,
      lastOccupancyCount: occ.count,
      lastOccupancyAt: occ.detectedAt,
      inSession: isLabInSession(lab.id),
    };
    if (override) row.override = override;
    return row;
  });
}

export function getLabDevices(labId: number): LabDeviceDto[] {
  const rows = db
    .prepare(
      `SELECT id, labId, name, deviceType, ipAddress, isActive, lastSeenAt, createdAt
       FROM LabDevices WHERE labId = ? ORDER BY id`
    )
    .all(labId) as {
    id: number;
    labId: number;
    name: string;
    deviceType: string;
    ipAddress: string | null;
    isActive: number;
    lastSeenAt: string | null;
    createdAt: string;
  }[];

  return rows.map((d) => ({
    id: d.id,
    labId: d.labId,
    name: d.name,
    deviceType: d.deviceType,
    ipAddress: d.ipAddress,
    isActive: d.isActive === 1,
    lastSeenAt: d.lastSeenAt,
    createdAt: d.createdAt,
  }));
}

/**
 * ASSUMPTION: staff sees labs with an active assignment matching current weekly window
 * OR a valid date-range assignment that includes today.
 */
export function getCurrentLabsForUser(userId: number): CurrentLabRow[] {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const todayIso = now.toISOString().slice(0, 10);

  const assignments = db
    .prepare(
      `SELECT sa.labId, l.name, sa.dayOfWeek, sa.startTime, sa.endTime, sa.validFrom, sa.validUntil
       FROM StaffAssignments sa
       JOIN Labs l ON l.id = sa.labId
       WHERE sa.userId = ? AND sa.isActive = 1`
    )
    .all(userId) as {
    labId: number;
    name: string;
    dayOfWeek: number | null;
    startTime: string | null;
    endTime: string | null;
    validFrom: string | null;
    validUntil: string | null;
  }[];

  const labMap = new Map<number, CurrentLabRow>();

  for (const a of assignments) {
    let matches = false;

    if (a.validFrom && a.validUntil) {
      const from = a.validFrom.slice(0, 10);
      const until = a.validUntil.slice(0, 10);
      matches = todayIso >= from && todayIso <= until;
    } else if (a.dayOfWeek != null && a.startTime && a.endTime) {
      const start = parseInt(a.startTime.split(':')[0], 10) * 60 + parseInt(a.startTime.split(':')[1], 10);
      const end = parseInt(a.endTime.split(':')[0], 10) * 60 + parseInt(a.endTime.split(':')[1], 10);
      matches = a.dayOfWeek === dayOfWeek && currentMinutes >= start && currentMinutes < end;
    } else {
      // ASSUMPTION: open assignment with no schedule = always visible to staff
      matches = true;
    }

    if (!matches) continue;

    const override = getLabOverride(a.labId);
    const row: CurrentLabRow = {
      id: a.labId,
      name: a.name,
      inSession: isLabInSession(a.labId),
    };
    if (override) row.override = override;
    labMap.set(a.labId, row);
  }

  return Array.from(labMap.values());
}
