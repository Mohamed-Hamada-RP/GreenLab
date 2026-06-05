import dotenv from 'dotenv';
dotenv.config();

import bcrypt from 'bcrypt';
import { db, initDatabase } from './src/config/database';

function clearAll(): void {
  db.exec(`
    DELETE FROM OccupancyDetections;
    DELETE FROM LabOverrides;
    DELETE FROM StaffAssignments;
    DELETE FROM LabSections;
    DELETE FROM LabDevices;
    DELETE FROM Labs;
    DELETE FROM Users;
  `);
}

function seed(): void {
  initDatabase();
  clearAll();

  const hash = (pwd: string) => bcrypt.hashSync(pwd, 10);

  const insertUser = db.prepare(
    `INSERT INTO Users (email, fullName, role, passwordHash, isActive) VALUES (?, ?, ?, ?, 1)`
  );

  insertUser.run('admin@greenlab.com', 'System Admin', 'Admin', hash('Admin@123'));
  insertUser.run('teacher@greenlab.com', 'Dr. Ahmed Hassan', 'Teacher', hash('Teacher@123'));
  insertUser.run('ta@greenlab.com', 'Sara Mohamed', 'TeacherAssistant', hash('TA@123'));

  const adminId = 1;
  const teacherId = 2;
  const taId = 3;

  const insertLab = db.prepare(
    `INSERT INTO Labs (name, deviceKey, lightThreshold, tempFanOnThresholdCelsius, cvLabCode, cameraRtspUrl, building, floor, roomNumber)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  insertLab.run(
    'Network Lab A',
    'net-lab-a-key',
    2000,
    28,
    'NET-A',
    'rtsp://192.168.1.10/stream1',
    'Engineering Building',
    '2',
    '201'
  );
  insertLab.run(
    'Software Lab B',
    'sw-lab-b-key',
    1800,
    26,
    'SW-B',
    'rtsp://192.168.1.11/stream1',
    'Engineering Building',
    '3',
    '305'
  );
  insertLab.run(
    'Hardware Lab C',
    'hw-lab-c-key',
    2200,
    30,
    'HW-C',
    null,
    'IT Annex',
    '1',
    '102'
  );

  const insertDevice = db.prepare(
    `INSERT INTO LabDevices (labId, name, deviceType, ipAddress, isActive, lastSeenAt)
     VALUES (?, ?, ?, ?, ?, datetime('now'))`
  );

  const deviceSets: [string, string, string][] = [
    ['ESP32 Controller', 'Esp32Controller', '192.168.1.101'],
    ['Motion Sensor', 'MotionSensor', '192.168.1.102'],
    ['Temperature Sensor', 'TemperatureSensor', '192.168.1.103'],
    ['Relay Module', 'RelayModule', '192.168.1.104'],
    ['Light Sensor', 'LightSensor', '192.168.1.105'],
  ];

  for (let labId = 1; labId <= 3; labId++) {
    for (const [name, type, ip] of deviceSets) {
      insertDevice.run(labId, name, type, ip, type === 'Esp32Controller' ? 1 : 0);
    }
  }

  const today = new Date().getDay();
  const insertSection = db.prepare(
    `INSERT INTO LabSections (labId, courseName, dayOfWeek, startTime, endTime) VALUES (?, ?, ?, ?, ?)`
  );

  // Lab 1: active session window today (wide range so seed works any time of day)
  insertSection.run(1, 'Computer Networks', today, '00:00:00', '23:59:59');
  insertSection.run(1, 'Network Security', 1, '09:00:00', '11:30:00');
  insertSection.run(2, 'Software Engineering', 2, '10:00:00', '12:30:00');
  insertSection.run(2, 'Web Development', 4, '13:00:00', '15:30:00');
  insertSection.run(3, 'Embedded Systems', 3, '08:30:00', '10:30:00');

  const insertOccupancy = db.prepare(
    `INSERT INTO OccupancyDetections (labId, count, detectedAt) VALUES (?, ?, datetime('now', ?))`
  );
  insertOccupancy.run(1, 24, '-5 minutes');
  insertOccupancy.run(2, 15, '-12 minutes');
  insertOccupancy.run(3, 8, '-30 minutes');

  const insertOverride = db.prepare(
    `INSERT INTO LabOverrides (labId, motionSensorDisabled, forceLightOn, forceFanOn, forceRelay3On, forceRelay4On)
     VALUES (?, 0, NULL, NULL, NULL, NULL)`
  );
  for (let labId = 1; labId <= 3; labId++) {
    insertOverride.run(labId);
  }

  const insertAssignment = db.prepare(
    `INSERT INTO StaffAssignments (userId, labId, dayOfWeek, startTime, endTime, validFrom, validUntil, assignmentSource, isActive)
     VALUES (?, ?, ?, ?, ?, NULL, NULL, 'Weekly', 1)`
  );

  for (let labId = 1; labId <= 3; labId++) {
    insertAssignment.run(teacherId, labId, today, '00:00:00', '23:59:59');
    insertAssignment.run(taId, labId, today, '00:00:00', '23:59:59');
  }

  // ASSUMPTION: extra weekday assignment so teacher sees labs on other days too
  for (let d = 0; d <= 6; d++) {
    if (d === today) continue;
    insertAssignment.run(teacherId, 1, d, '08:00:00', '18:00:00');
  }

  console.log('Database seeded successfully.');
  console.log('Users:', { adminId, teacherId, taId });
  console.log('Labs: 3 | Devices: 15 | Sections: 5 | Staff assignments created');
}

seed();
