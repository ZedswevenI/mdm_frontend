export interface Device {
  _id: string;
  deviceId: string;
  deviceName: string;
  manufacturer: string;
  model: string;
  androidVersion: string;
  sdkVersion: string;
  serialNumber: string;
  batteryLevel: number | null;
  connected: boolean;
  lastSeen: string;
  registeredAt: string;
}

export interface DeviceListResponse {
  total: number;
  connected: number;
  devices: Device[];
}

export interface CommandLog {
  _id: string;
  commandId: string;
  deviceId: string;
  type: string;
  payload: Record<string, unknown>;
  status: 'SENT' | 'SUCCESS' | 'FAILURE' | 'DEVICE_OFFLINE';
  resultMsg: string;
  sentAt: string;
  resolvedAt: string | null;
}

export interface CommandRequest {
  type: string;
  payload?: Record<string, unknown>;
}

export interface CommandResponse {
  success: boolean;
  commandId: string;
  error?: string;
}

export interface BroadcastResponse {
  success: boolean;
  commandId: string;
  sentTo: string[];
  count: number;
}

export const VALID_COMMANDS = [
  'ENABLE_WIFI', 'DISABLE_WIFI', 'CONNECT_WIFI',
  'ENABLE_MOBILE_DATA', 'DISABLE_MOBILE_DATA',
  'ENABLE_STATUS_BAR', 'DISABLE_STATUS_BAR',
  'LOCK_SCREEN',
  'SET_APP_ALLOWLIST', 'CLEAR_APP_ALLOWLIST',
  'ENABLE_APP', 'DISABLE_APP',
  'GET_DEVICE_INFO',
  'REBOOT',
  'BLOCK_USB_DEBUGGING', 'ALLOW_USB_DEBUGGING',
  'BLOCK_FACTORY_RESET', 'ALLOW_FACTORY_RESET',
  'REMOVE_MDM', 'FACTORY_RESET',
  'HIDE_ALL_APPS', 'SHOW_ALL_APPS',
  'SET_APP_CONFIG', 'CLEAR_APP_DATA',
  'SET_LAUNCHER_APPS',
  'ENABLE_MDM_LAUNCHER', 'DISABLE_MDM_LAUNCHER',
  'DISABLE_RECENT_APPS', 'ENABLE_RECENT_APPS',
  'DISABLE_VOLUME_BUTTONS', 'ENABLE_VOLUME_BUTTONS',
  'SET_VOLUME', 'SET_BRIGHTNESS',
] as const;

export type CommandType = typeof VALID_COMMANDS[number];
