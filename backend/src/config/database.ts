import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const dbPath = process.env.DB_PATH ?? './greenlab.db';
const resolvedPath = path.isAbsolute(dbPath) ? dbPath : path.resolve(process.cwd(), dbPath);

const dir = path.dirname(resolvedPath);
if (!fs.existsSync(dir)) {
  fs.mkdirSync(dir, { recursive: true });
}

export const db = new Database(resolvedPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS Users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      fullName TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('Admin', 'Teacher', 'TeacherAssistant')),
      passwordHash TEXT NOT NULL,
      isActive INTEGER NOT NULL DEFAULT 1,
      createdAt TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS Labs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      deviceKey TEXT NOT NULL DEFAULT '',
      lightThreshold INTEGER NOT NULL DEFAULT 2000,
      tempFanOnThresholdCelsius REAL NOT NULL DEFAULT 28,
      cvLabCode TEXT,
      cameraRtspUrl TEXT,
      building TEXT NOT NULL DEFAULT '',
      floor TEXT NOT NULL DEFAULT '',
      roomNumber TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS LabDevices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      labId INTEGER NOT NULL,
      name TEXT NOT NULL,
      deviceType TEXT NOT NULL,
      ipAddress TEXT,
      isActive INTEGER NOT NULL DEFAULT 0,
      lastSeenAt TEXT,
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (labId) REFERENCES Labs(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS LabSections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      labId INTEGER NOT NULL,
      courseName TEXT,
      dayOfWeek INTEGER NOT NULL,
      startTime TEXT NOT NULL,
      endTime TEXT NOT NULL,
      FOREIGN KEY (labId) REFERENCES Labs(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS StaffAssignments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      labId INTEGER NOT NULL,
      dayOfWeek INTEGER,
      startTime TEXT,
      endTime TEXT,
      validFrom TEXT,
      validUntil TEXT,
      assignmentSource TEXT NOT NULL DEFAULT 'Manual',
      isActive INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (userId) REFERENCES Users(id) ON DELETE CASCADE,
      FOREIGN KEY (labId) REFERENCES Labs(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS LabOverrides (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      labId INTEGER NOT NULL UNIQUE,
      motionSensorDisabled INTEGER NOT NULL DEFAULT 0,
      forceLightOn INTEGER,
      forceFanOn INTEGER,
      forceRelay3On INTEGER,
      forceRelay4On INTEGER,
      FOREIGN KEY (labId) REFERENCES Labs(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS OccupancyDetections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      labId INTEGER NOT NULL,
      count INTEGER NOT NULL DEFAULT 0,
      detectedAt TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (labId) REFERENCES Labs(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_lab_devices_labId ON LabDevices(labId);
    CREATE INDEX IF NOT EXISTS idx_lab_sections_labId ON LabSections(labId);
    CREATE INDEX IF NOT EXISTS idx_staff_assignments_userId ON StaffAssignments(userId);
    CREATE INDEX IF NOT EXISTS idx_occupancy_labId ON OccupancyDetections(labId);
  `);
}
