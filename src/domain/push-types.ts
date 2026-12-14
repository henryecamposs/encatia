// Fecha y hora: 2026-12-09 17:27:00-04:00 (America/Caracas)
import type { NearbyRadarOffer } from './types';

export interface PushEngineSettings {
  gps_interval_minutes: number;
  max_daily_per_business: number;
  business_cooldown_hours: number;
  max_daily_global_per_device: number;
  quiet_hours_enabled: boolean;
  quiet_start_hour: number;
  quiet_start_minute: number;
  quiet_end_hour: number;
  quiet_end_minute: number;
  default_radius_m: number;
  zone_rate_limit_per_min: number;
  updated_at?: string;
}

export interface PushPublicConfig {
  ok: boolean;
  gps_interval_minutes: number;
  default_radius_m: number;
  quiet_hours_enabled: boolean;
  vapid_public_key: string | null;
  vapid_configured?: boolean;
}

export interface SignPushContractResponse {
  ok: boolean;
  canonical_device_id: string;
  merged_from: string | null;
  contract_id: string;
  unread_count: number;
}

export interface LocationPingResponse {
  ok: boolean;
  has_contract: boolean;
  block: {
    id: string;
    code: string;
    label: string;
    zone_id?: string | null;
    sector_slug?: string | null;
  } | null;
  nearest_anchor: { name: string; distance_m: number } | null;
  offers: NearbyRadarOffer[];
  checked_at: string;
  enqueued_count: number;
  deferred_count: number;
  gps_interval_minutes?: number;
}

export interface DeviceInboxItem {
  id: string;
  queue_id: string | null;
  canonical_device_id: string;
  business_id: string | null;
  offer_id: string | null;
  zone_id: string | null;
  sector_slug: string | null;
  block_label: string | null;
  source: string;
  title: string;
  body: string;
  target_url: string;
  delivery_status: 'sent' | 'received' | 'failed';
  is_read: boolean;
  received_at: string | null;
  read_at: string | null;
  clicked_at: string | null;
  created_at: string;
}

export interface PushMonitorZoneSummary {
  zone_id: string;
  zone_name: string;
  zone_short_name: string;
  is_paused: boolean;
  rate_limit_per_min: number;
  active_devices: number;
  queued_count: number;
  deferred_count: number;
  sent_count: number;
  received_count: number;
  read_count: number;
  failed_count: number;
}

export interface PushMonitorSectorSummary {
  zone_id: string;
  sector_slug: string;
  queued_count: number;
  deferred_count: number;
  sent_count: number;
  failed_count: number;
}

export interface PushMonitorDeviceItem {
  id: string;
  subscriber_role: 'visitor' | 'merchant' | 'admin';
  device_label: string | null;
  os_name: string | null;
  browser: string | null;
  preferred_zone_id: string | null;
  preferred_sector_slug: string | null;
  last_zone_id: string | null;
  last_sector_slug: string | null;
  last_block_id: string | null;
  last_block_label: string | null;
  last_lat: number | null;
  last_lng: number | null;
  last_gps_at: string | null;
  last_seen_at: string;
  is_online: boolean;
  contract_status: 'active' | 'expired' | 'revoked' | null;
  contract_origin: string | null;
  favorites_count: number;
  pending_queue_count: number;
  sent_count: number;
  received_count: number;
  read_count: number;
  created_at: string;
}

export type PushQueueStatus =
  | 'queued'
  | 'processing'
  | 'deferred_quiet_hours'
  | 'deferred_business_cap'
  | 'deferred_business_cooldown'
  | 'deferred_daily_cap'
  | 'sent'
  | 'received'
  | 'read'
  | 'failed'
  | 'expired'
  | 'cancelled';

export interface PushMonitorQueueItem {
  id: string;
  canonical_device_id: string;
  device_label?: string | null;
  device_online?: boolean;
  zone_id: string;
  sector_slug: string | null;
  block_id: string | null;
  block_label: string | null;
  business_id: string | null;
  business_name?: string | null;
  business_slug?: string | null;
  offer_id: string | null;
  offer_title?: string | null;
  discount_label?: string | null;
  source: string;
  priority: number;
  title: string;
  body: string;
  target_url: string;
  status: PushQueueStatus;
  reason: string | null;
  scheduled_after: string;
  attempts: number;
  last_error: string | null;
  sent_at: string | null;
  received_at: string | null;
  read_at: string | null;
  clicked_at: string | null;
  created_at: string;
}

export interface PushMonitorSnapshot {
  ok: boolean;
  vapid_configured?: boolean;
  settings: PushEngineSettings;
  kpis: {
    active_contracts: number;
    unique_devices: number;
    online_devices: number;
    queued_count: number;
    deferred_count: number;
    sent_count: number;
    received_count: number;
    read_count: number;
    failed_count: number;
    expired_count: number;
  };
  zones: PushMonitorZoneSummary[];
  sectors: PushMonitorSectorSummary[];
  online_device_ids: string[];
}
