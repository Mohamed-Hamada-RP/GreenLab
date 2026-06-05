export type UserRole = 'Admin' | 'Teacher' | 'TeacherAssistant';

export interface JwtPayload {
  userId: number;
  email: string;
  role: UserRole;
}

export interface AuthUser extends JwtPayload {
  fullName: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export interface LoginResponse {
  token: string;
  email: string;
  fullName: string;
  role: string;
  expiresAt: string;
}

export interface UserListItem {
  id: number;
  email: string;
  fullName: string;
  role: string;
  isActive: boolean;
  createdAt: string;
}

export interface CreateUserRequest {
  email: string;
  fullName: string;
  password: string;
  role: string;
  isActive: boolean;
}

export interface UpdateUserRequest {
  email: string;
  fullName: string;
  role: string;
  isActive: boolean;
  password?: string;
}

export interface LabDetailDto {
  id: number;
  name: string;
  deviceKey: string;
  lightThreshold: number;
  tempFanOnThresholdCelsius: number;
  cvLabCode: string | null;
  cameraRtspUrl: string | null;
}

export interface CreateLabRequest {
  name: string;
  deviceKey?: string;
  lightThreshold?: number;
  tempFanOnThresholdCelsius?: number;
  cvLabCode?: string;
  cameraRtspUrl?: string;
}

export interface LabOverrideDto {
  motionSensorDisabled: boolean;
  forceLightOn: boolean | null;
  forceFanOn: boolean | null;
  forceRelay3On: boolean | null;
  forceRelay4On: boolean | null;
}

export interface LabOverviewRow {
  id: number;
  name: string;
  lastOccupancyCount: number;
  lastOccupancyAt: string | null;
  inSession: boolean;
  override?: LabOverrideDto | null;
}

export interface CurrentLabRow {
  id: number;
  name: string;
  inSession: boolean;
  override?: LabOverrideDto | null;
}

export interface LabDeviceDto {
  id: number;
  labId: number;
  name: string;
  deviceType: string;
  ipAddress: string | null;
  isActive: boolean;
  lastSeenAt: string | null;
  createdAt: string;
}

export interface LabSectionRow {
  id: number;
  labId: number;
  labName: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  courseName: string | null;
}

export interface LabSectionSlot {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  courseName?: string;
}

export interface StaffAssignmentRow {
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
  isActive: boolean;
}

export interface CreateStaffAssignmentRequest {
  staffEmail: string;
  labId: number;
  dayOfWeek?: number;
  startTime?: string;
  endTime?: string;
  validFrom?: string;
  validUntil?: string;
}

export interface ControlResponse {
  success: boolean;
  message: string;
}
