import { env } from '@/config/env';

export const retentionPolicy = {
  videoAssetDays: env.VIDEO_ASSET_RETENTION_DAYS || 365,
  webhookEventDays: env.WEBHOOK_EVENT_RETENTION_DAYS || 180,
  auditLogDays: env.AUDIT_LOG_RETENTION_DAYS || 730,
} as const;

export function retentionCutoffs(now = new Date()) {
  const cutoff = (days: number) =>
    new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  return {
    videoAssetBefore: cutoff(retentionPolicy.videoAssetDays),
    webhookEventBefore: cutoff(retentionPolicy.webhookEventDays),
    auditLogBefore: cutoff(retentionPolicy.auditLogDays),
  };
}

export const retentionRules = [
  'Do not delete synchronized orders or attribution snapshots as part of generic media retention.',
  'Delete video files only after confirming no active test run references the asset.',
  'Retain webhook hashes and processing outcomes long enough to investigate provider retries.',
  'Never include tokens, raw payloads, or customer-sensitive data in logs or retention reports.',
] as const;
