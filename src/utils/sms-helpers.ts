/**
 * Pure Demo SMS formatting helpers.
 * Structured so a real SMS provider (e.g. MSG91 / Twilio / SNS) can be plugged in later
 * without changing route handlers or UI components.
 */

export type SmsEventType =
  | 'booking_confirmed'
  | 'booking_cancelled'
  | 'booking_rescheduled'
  | 'earlier_slot_offer'
  | 'earlier_slot_accepted'
  | 'earlier_slot_declined'
  | 'booking_arrived'
  | 'ticket_verified'
  | 'crop_accepted'
  | 'crop_rejected'
  | 'payment_completed'
  | 'booking_completed'
  | 'procurement_reminder'
  | 'centre_update'
  | 'announcement';

export type SmsDeliveryStatus = 'sent_demo' | 'sent' | 'failed';

/**
 * Mask a phone number for safe display in SMS alerts and digital tickets.
 * Example: "+91 98480 00111" -> "+91 98****0111"
 */
export function maskMobile(raw: string | null | undefined): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '+91 ******0000';
  const last10 = digits.length >= 10 ? digits.slice(-10) : digits;
  if (last10.length < 6) {
    return `+91 ${'*'.repeat(Math.max(2, last10.length - 2))}${last10.slice(-2)}`;
  }
  const head = last10.slice(0, 2);
  const tail = last10.slice(-4);
  return `+91 ${head}****${tail}`;
}

/**
 * Determine whether live external SMS sending is configured.
 * Prototype mode always uses 'sent_demo' unless SMS_PROVIDER_API_KEY is explicitly set.
 */
export function getSmsDeliveryStatus(hasExternalProviderKey: boolean): SmsDeliveryStatus {
  return hasExternalProviderKey ? 'sent' : 'sent_demo';
}

export function buildDemoSmsNoticeText(isDemo: boolean): string {
  return isDemo
    ? 'Demo SMS sent successfully to your registered mobile number.'
    : 'SMS sent successfully to your registered mobile number.';
}
