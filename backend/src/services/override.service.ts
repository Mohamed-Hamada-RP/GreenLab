import { db } from '../config/database';
import { LabOverrideDto } from '../types';

type OverrideRow = {
  motionSensorDisabled: number;
  forceLightOn: number | null;
  forceFanOn: number | null;
  forceRelay3On: number | null;
  forceRelay4On: number | null;
};

function triState(val: number | null): boolean | null {
  if (val === null || val === undefined) return null;
  return val === 1;
}

export function getLabOverride(labId: number): LabOverrideDto | null {
  const row = db
    .prepare(
      `SELECT motionSensorDisabled, forceLightOn, forceFanOn, forceRelay3On, forceRelay4On
       FROM LabOverrides WHERE labId = ?`
    )
    .get(labId) as OverrideRow | undefined;

  if (!row) return null;

  return {
    motionSensorDisabled: row.motionSensorDisabled === 1,
    forceLightOn: triState(row.forceLightOn),
    forceFanOn: triState(row.forceFanOn),
    forceRelay3On: triState(row.forceRelay3On),
    forceRelay4On: triState(row.forceRelay4On),
  };
}

export function ensureLabOverride(labId: number): void {
  const existing = db.prepare(`SELECT id FROM LabOverrides WHERE labId = ?`).get(labId);
  if (!existing) {
    db.prepare(
      `INSERT INTO LabOverrides (labId, motionSensorDisabled, forceLightOn, forceFanOn, forceRelay3On, forceRelay4On)
       VALUES (?, 0, NULL, NULL, NULL, NULL)`
    ).run(labId);
  }
}

export function setForceLight(labId: number, on: boolean): void {
  ensureLabOverride(labId);
  db.prepare(`UPDATE LabOverrides SET forceLightOn = ? WHERE labId = ?`).run(on ? 1 : 0, labId);
  // ASSUMPTION: sync relay device active state for mock hardware feedback
  db.prepare(
    `UPDATE LabDevices SET isActive = ?, lastSeenAt = datetime('now')
     WHERE labId = ? AND deviceType IN ('RelayModule', 'LightSensor')`
  ).run(on ? 1 : 0, labId);
}

export function setForceFan(labId: number, on: boolean): void {
  ensureLabOverride(labId);
  db.prepare(`UPDATE LabOverrides SET forceFanOn = ? WHERE labId = ?`).run(on ? 1 : 0, labId);
  db.prepare(
    `UPDATE LabDevices SET isActive = ?, lastSeenAt = datetime('now')
     WHERE labId = ? AND deviceType IN ('TemperatureSensor', 'HumiditySensor')`
  ).run(on ? 1 : 0, labId);
}
