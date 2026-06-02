// ── API wrapper ───────────────────────────────────────────────────────────────
export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  errors?: { field: string; message: string }[];
}

// ── Auth ──────────────────────────────────────────────────────────────────────
export interface LoginRequest  { email: string; password: string; }
export interface AuthUser {
  adminId?: string;
  userId?:  string;
  full_name: string;
  email:     string;
  role:      'super_admin' | 'admin' | 'operator';
}
export interface LoginResponse { accessToken: string; admin: AuthUser; }

// ── Device ────────────────────────────────────────────────────────────────────
export interface DeviceLocation {
  latitude:   number | null;
  longitude:  number | null;
  accuracy:   number | null;
  provider:   string | null;
  capturedAt: string | null;
}

export interface Device {
  _id:            string;
  deviceId:       string;
  deviceName:     string;
  manufacturer:   string;
  model:          string;
  androidVersion: string;
  sdkVersion:     string;
  serialNumber:   string;
  batteryLevel:   number | null;
  connected:      boolean;
  lastSeen:       string;
  registeredAt:   string;
  location?:      DeviceLocation;
}
export interface DeviceListData  { total: number; connected: number; devices: Device[]; }

// ── Command ───────────────────────────────────────────────────────────────────
export interface CommandLog {
  _id:        string;
  commandId:  string;
  deviceId:   string;
  type:       string;
  payload:    Record<string, unknown>;
  status:     'SENT' | 'SUCCESS' | 'FAILURE' | 'DEVICE_OFFLINE';
  resultMsg:  string;
  sentAt:     string;
  resolvedAt: string | null;
}
export interface CommandRequest  { type: string; payload?: Record<string, unknown>; }
export interface SendCommandRequest { deviceId: string; type: string; payload?: Record<string, unknown>; }
export interface CommandData          { commandId: string; image?: string; }
export interface BroadcastData        { commandId: string; sentTo: string[]; count: number; }
export interface CommandHistoryData { total: number; logs: CommandLog[]; }

// ── Student ───────────────────────────────────────────────────────────────────
export interface Student {
  _id:              string;
  studentId:        string;
  enrollmentNumber: string;
  name:             string;
  email:            string | null;
  phone:            string | null;
  batchId:          string;
  isActive:         boolean;
  tabAccessEnabled: boolean;
  deviceId:         string | null;
  deviceAssignedAt: string | null;
  lastSyncedAt:     string | null;
}
export interface StudentListData { total: number; page: number; limit: number; students: Student[]; }
export interface StudentViewData { student: Student; device: Device | null; }

// ── Batch ─────────────────────────────────────────────────────────────────────
export interface Batch {
  _id:       string;
  batchId:   string;
  batchName: string;
  isActive:  boolean;
}
export interface BatchListData { total: number; batches: Batch[]; }

// ── Policy ────────────────────────────────────────────────────────────────────
export interface PolicyCommand { type: string; payload: Record<string, unknown>; }
export interface PolicyGroup {
  _id:          string;
  policyId:     string;
  name:         string;
  description:  string;
  commands:     PolicyCommand[];
  batches:      string[];
  isActive:     boolean;
  lastAppliedAt: string | null;
  createdAt:    string;
}
export interface PolicyListData  { total: number; policies: PolicyGroup[]; }
export interface PolicyViewData  { policy: PolicyGroup; batches: Batch[]; }
export interface PolicyApplyResult {
  total: number; sent: number; offline: number;
  noDevice: number; errors: number;
  deviceDetails: { studentId: string; enrollmentNumber: string; name: string; deviceId?: string; status: string; }[];
}

// ── User ──────────────────────────────────────────────────────────────────────
export interface MdmUser {
  _id:       string;
  userId:    string;
  full_name: string;
  email:     string;
  phone:     string;
  role:      'admin' | 'operator';
  isActive:  boolean;
  createdAt: string;
}
export interface UserListData { total: number; users: MdmUser[]; }

// ── Commands list ─────────────────────────────────────────────────────────────
export const VALID_COMMANDS = [
  'ENABLE_WIFI','DISABLE_WIFI','CONNECT_WIFI',
  'ENABLE_MOBILE_DATA','DISABLE_MOBILE_DATA',
  'ENABLE_STATUS_BAR','DISABLE_STATUS_BAR',
  'LOCK_SCREEN',
  'SET_APP_ALLOWLIST','CLEAR_APP_ALLOWLIST',
  'ENABLE_APP','DISABLE_APP',
  'GET_DEVICE_INFO','REBOOT',
  'BLOCK_USB_DEBUGGING','ALLOW_USB_DEBUGGING',
  'BLOCK_FACTORY_RESET','ALLOW_FACTORY_RESET',
  'REMOVE_MDM','FACTORY_RESET',
  'HIDE_ALL_APPS','SHOW_ALL_APPS',
  'SET_APP_CONFIG','CLEAR_APP_DATA',
  'SET_LAUNCHER_APPS',
  'ENABLE_MDM_LAUNCHER','DISABLE_MDM_LAUNCHER',
  'DISABLE_RECENT_APPS','ENABLE_RECENT_APPS',
  'DISABLE_VOLUME_BUTTONS','ENABLE_VOLUME_BUTTONS',
  'SET_VOLUME','SET_BRIGHTNESS',
  'REQUEST_SCREENSHOT',
] as const;
export type CommandType = typeof VALID_COMMANDS[number];
