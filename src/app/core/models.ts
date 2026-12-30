// ── API wrapper ───────────────────────────────────────────────────────────────
export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  errors?: { field: string; message: string }[];
}

// ── Auth ──────────────────────────────────────────────────────────────────────
export interface LoginRequest  { email: string; password: string; code?: string; }
export interface AuthUser {
  adminId?: string;
  userId?:  string;
  full_name: string;
  email:     string;
  role:      'super_admin' | 'admin' | 'operator';
}
/** With codeNeeded nothing else is set: the password was right, and the code from the phone is asked for next. */
export interface LoginResponse { accessToken: string; admin: AuthUser; codeNeeded?: boolean; codeSetupNeeded?: boolean; }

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
  mdmVersion:     string;
  connected:      boolean;
  lastSeen:       string;
  registeredAt:   string;
  updatedAt?:     string;
  location?:      DeviceLocation;
  lockStatus?:    'UNLOCKED' | 'SOFT_LOCK' | 'HARD_LOCK';
  lockReason?:    string | null;
  lockedAt?:      string | null;
  lockedBy?:      string | null;
  isVerified?:    boolean;
  verifiedAt?:    string | null;
  /** Only tablets with the new app have one. */
  keyThumbprint?: string | null;
  /** null: nobody has it. Only in the list of all tablets. */
  student?:       Pick<Student, 'studentId' | 'name' | 'enrollmentNumber' | 'tabAccessEnabled'> | null;
}
export interface DeviceListData { total: number; connected: number; devices: Device[]; }

// ── Device Policy ─────────────────────────────────────────────────────────────
export interface DevicePolicy {
  devicePolicyId: string;
  deviceId:       string;
  studentId:      string;
  policyGroupId:  string;
  commands:       PolicyCommand[];
  applyStatus:    'PENDING' | 'APPLIED' | 'PARTIAL' | 'FAILED';
  lastAppliedAt:  string | null;
  appliedBy:      string;
  results?:       { commandId: string; type: string; status: 'SENT' | 'SUCCESS' | 'FAILURE'; message?: string }[];
}
export interface DevicePolicyData { device: Device; policy: DevicePolicy | null; }

// ── Activity Log ──────────────────────────────────────────────────────────────
export interface ActivityLog {
  logId:        string;
  deviceId:     string;
  studentId:    string | null;
  activityType: string;
  meta:         Record<string, unknown>;
  source:       'system' | 'mobile' | 'external' | 'websocket';
  createdAt:    string;
}
export interface ActivityLogData { total: number; page: number; limit: number; logs: ActivityLog[]; }
export interface ActivitySummaryItem { _id: string; count: number; lastOccurred: string; }
export interface ActivitySummaryData { deviceId: string; total: number; summary: ActivitySummaryItem[]; }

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
export interface CommandRequest        { type: string; payload?: Record<string, unknown>; }
export interface SendCommandRequest    { deviceId: string; type: string; payload?: Record<string, unknown>; }
/** waitsMinutes: the tablet is offline and does it only if it connects within this time */
export interface CommandData           { commandId: string; image?: string; waitsMinutes?: number; }
export interface BroadcastData         { commandId: string; sentTo: string[]; sentCount: number; offlineQueued: number; }
export interface CommandHistoryData    { total: number; logs: CommandLog[]; }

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
  batchId: string;
  batchCode:   string;
  batchName: string;
  isActive:  boolean;
}
export interface BatchListData { total: number; batches: Batch[]; }

// ── Policy ────────────────────────────────────────────────────────────────────
export interface PolicyCommand { type: string; payload: Record<string, unknown>; }
export interface PolicyGroup {
  _id:           string;
  policyId:      string;
  name:          string;
  description:   string;
  commands:      PolicyCommand[];
  batches:       string[];
  isActive:      boolean;
  isDefault:     boolean;
  lastAppliedAt: string | null;
  createdAt:     string;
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
  mfaEnabledAt?: string | null;
  createdAt: string;
}
export interface UserListData { total: number; users: MdmUser[]; }

// ── App Catalog ───────────────────────────────────────────────────────────────
export interface CatalogApp {
  _id:         string;
  appId:       string;
  appName:     string;
  packageName: string;
  appUrl:      string;
  createdAt:   string;
}
export interface CatalogAppListData { total: number; apps: CatalogApp[]; }

// ── Commands ──────────────────────────────────────────────────────────────────
export const POLICY_COMMANDS = [
  'ENABLE_WIFI','DISABLE_WIFI','CONNECT_WIFI',
  'ENABLE_MOBILE_DATA','DISABLE_MOBILE_DATA',
  'ENABLE_STATUS_BAR','DISABLE_STATUS_BAR',
  'ENABLE_MDM_LAUNCHER','DISABLE_MDM_LAUNCHER',
  'SET_LAUNCHER_APPS','DISABLE_RECENT_APPS','ENABLE_RECENT_APPS',
  'SET_APP_ALLOWLIST','CLEAR_APP_ALLOWLIST',
  'ENABLE_APP','DISABLE_APP','HIDE_ALL_APPS','SHOW_ALL_APPS',
  'SET_APP_CONFIG','CLEAR_APP_DATA',
  'DISABLE_VOLUME_BUTTONS','ENABLE_VOLUME_BUTTONS',
  'SET_VOLUME','SET_BRIGHTNESS','LOCK_SCREEN',
  'BLOCK_USB_DEBUGGING','ALLOW_USB_DEBUGGING',
  'BLOCK_FACTORY_RESET','ALLOW_FACTORY_RESET',
  'BLOCK_SAFE_BOOT','ALLOW_SAFE_BOOT',
  'BLOCK_APP_STORES','ALLOW_APP_STORES',
  'SET_WALLPAPER',
] as const;

export const DEVICE_ONLY_COMMANDS = [
  'REMOVE_MDM','FACTORY_RESET','REBOOT',
  'GET_DEVICE_INFO','REQUEST_SCREENSHOT','GET_LOCATION',
] as const;

export const VALID_COMMANDS = [...POLICY_COMMANDS, ...DEVICE_ONLY_COMMANDS] as const;
export type CommandType = typeof VALID_COMMANDS[number];