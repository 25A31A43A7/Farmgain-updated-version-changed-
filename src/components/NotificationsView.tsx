import { Bell, CheckCheck, MessageSquare, ShieldCheck, Smartphone } from 'lucide-react';
import type { AppLang, AnnouncementItem, NotificationItem, UserProfile } from '../types';
import type { Translations } from '../i18n/translations';
import { UPGRADE_COPY } from '../i18n/upgradeCopy';
import { localizeAnnouncement, localizeSmsEventType, localizeStatus } from '../i18n/localize';

interface NotificationsViewProps {
  lang: AppLang;
  t: Translations;
  user: UserProfile | null;
  notifications: NotificationItem[];
  announcements: AnnouncementItem[];
  getToken: () => Promise<string | null>;
  onRefresh: () => Promise<void>;
}

export function NotificationsView({
  lang,
  t,
  user,
  notifications,
  announcements,
  getToken,
  onRefresh,
}: NotificationsViewProps) {
  const sc = UPGRADE_COPY[lang].sms;
  const unreadCount = notifications.filter((n) => !n.isRead && n.userId === user?.id).length;

  const markRead = async (id: number) => {
    if (!user) return;
    const token = await getToken();
    await fetch(`/api/notifications/${id}/read`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    await onRefresh();
  };

  const markAllRead = async () => {
    if (!user) return;
    const token = await getToken();
    await fetch('/api/notifications/read-all', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    await onRefresh();
  };

  const locale = lang === 'te' ? 'te-IN' : lang === 'hi' ? 'hi-IN' : 'en-IN';
  const formatTime = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(locale, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#16241b]">{t.alerts.title}</h1>
          <p className="text-sm text-[#54685a] mt-1">{t.alerts.subtitle}</p>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#1d6338] bg-white px-3.5 py-2 text-xs font-bold text-[#1d6338] hover:bg-[#eef6f0] cursor-pointer shrink-0"
          >
            <CheckCheck className="w-4 h-4" />
            {sc.markAllRead} ({unreadCount})
          </button>
        )}
      </div>

      {/* Honest Demo SMS Simulation Banner */}
      <div
        data-testid="demo-sms-banner"
        className="rounded-2xl border border-[#b9d6be] bg-[#eef7f0] p-4 flex items-start gap-3"
      >
        <Smartphone className="w-5 h-5 text-[#1d6338] shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="text-sm font-bold text-[#14532d]">{sc.sentAlertTitle}</p>
          <p className="text-xs text-[#2d4534] leading-relaxed">{sc.sentAlertBanner}</p>
        </div>
      </div>

      {/* SMS Notification History */}
      <section className="rounded-2xl border border-[#dce6de] bg-white p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#16241b] flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-[#1d6338]" />
            {sc.historyTitle}
          </h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#eef7f0] px-3 py-1 text-[11px] font-bold text-[#1d6338]">
            <ShieldCheck className="w-3.5 h-3.5" />
            {sc.statusDemo}
          </span>
        </div>

        {notifications.length === 0 ? (
          <p className="text-sm text-[#596e5f]">{sc.noHistory}</p>
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => {
              const eventKey = n.eventType || n.kind || 'booking';
              const eventLabel = localizeSmsEventType(eventKey, lang) || sc.eventLabels[eventKey] || localizeStatus(eventKey, lang);
              const statusLabel =
                n.deliveryStatus === 'sent'
                  ? sc.statusSent
                  : n.deliveryStatus === 'failed'
                    ? sc.statusFailed
                    : sc.statusDemo;

              return (
                <div
                  key={n.id}
                  data-testid="sms-history-item"
                  className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${
                    n.isRead ? 'border-[#e8efe9] bg-white' : 'border-[#8ec298] bg-[#f2f8f3]'
                  }`}
                >
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#e4f1e6] px-2.5 py-0.5 text-[11px] font-bold text-[#165b33]">
                        {eventLabel}
                      </span>
                      <span className="rounded-full bg-[#dbeafe] px-2.5 py-0.5 text-[11px] font-bold text-[#1e40af]">
                        {statusLabel}
                      </span>
                      {n.bookingCode && (
                        <span className="text-[11px] font-bold text-[#0f3d21] tabular-nums">
                          #{n.bookingCode}
                        </span>
                      )}
                    </div>

                    <p className="text-sm font-bold text-[#16241b]">{n.title}</p>
                    <p className="text-xs text-[#3f5445] leading-relaxed">{n.message}</p>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#5e7364] pt-0.5 tabular-nums">
                      {n.recipientMobileMasked && (
                        <span>
                          {sc.recipientLabel}: <strong>{n.recipientMobileMasked}</strong>
                        </span>
                      )}
                      <span>{formatTime(n.createdAt)}</span>
                    </div>
                  </div>

                  {user && !n.isRead && n.userId === user.id && (
                    <button
                      type="button"
                      onClick={() => markRead(n.id)}
                      className="rounded-lg border border-[#cfdcd1] bg-white px-3 py-1.5 text-xs font-semibold text-[#1d6338] hover:bg-[#edf5ee] cursor-pointer shrink-0"
                    >
                      {t.alerts.markRead}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Announcements */}
      <section className="rounded-2xl border border-[#dce6de] bg-white p-5 space-y-3">
        <h2 className="text-base font-bold text-[#16241b] flex items-center gap-2">
          <Bell className="w-4 h-4 text-[#1d6338]" />
          {t.alerts.announcementsTitle}
        </h2>
        <div className="space-y-3">
          {announcements.map((ann) => {
            const loc = localizeAnnouncement(ann, lang);
            return (
              <div key={ann.id} className="rounded-xl border border-[#e3ece5] bg-[#fafcfa] p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-[#16241b]">{loc.title}</p>
                  <span className="text-xs font-medium text-[#5d7163]">
                    {localizeStatus(ann.severity, lang)}
                  </span>
                </div>
                <p className="text-xs text-[#4b6052] mt-1">{loc.body}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
