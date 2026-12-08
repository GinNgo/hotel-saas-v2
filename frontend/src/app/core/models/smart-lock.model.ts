/**
 * PROVISIONAL — PENDING WEEK 09 FOUNDATION (`SmartLockDevice` / `SmartLockAccessLog` Entities & `SmartLocksController`).
 * Verify provider enum values and endpoint payloads against official Foundation PR before wiring HTTP calls.
 */
export type SmartLockProvider = 'MockVirtual' | 'TTLock' | 'Yale' | 'GenericWebhook';

export type SmartLockAccessAction =
  | 'Issued'
  | 'Regenerated'
  | 'Revoked'
  | 'DoorUnlocked'
  | 'TestConnection';

export interface SmartLockDeviceDto {
  id?: string | null;
  roomId: string;
  roomNumber: string;
  deviceCode: string;
  deviceName?: string | null;
  provider: SmartLockProvider;
  batteryPercent: number;
  isOnline: boolean;
  firmwareVersion?: string | null;
  lastHeartbeatUtc?: string | null;
  activePinStatus?: 'None' | 'Active' | 'Revoked';
}

export interface UpsertSmartLockDeviceRequest {
  roomId: string;
  deviceCode: string;
  deviceName?: string | null;
  provider: SmartLockProvider;
  batteryPercent: number;
  isOnline: boolean;
}

export interface SmartLockAccessLogDto {
  id: string;
  roomId: string;
  reservationId?: string | null;
  action: SmartLockAccessAction;
  /** Masked PIN only (e.g. "****70" or "******"). Plaintext PIN is strictly forbidden. */
  maskedPin: string;
  actorName: string;
  reason?: string | null;
  createdAtUtc: string;
}

export interface SmartLockTestResultDto {
  roomId: string;
  deviceCode: string;
  isReachable: boolean;
  isSimulated: boolean;
  latencyMs: number;
  message: string;
  testedAtUtc: string;
}

export interface SmartLockDeviceListResponse {
  items: SmartLockDeviceDto[];
  totalCount: number;
}
