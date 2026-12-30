import {
  Sprout,
  Landmark,
  Store,
  BarChart3,
  Compass,
  CalendarCheck2,
  Mic,
  ArrowRight,
  Bell,
  User,
  Ticket,
  Smartphone,
  CalendarClock,
  Receipt,
} from 'lucide-react';
import type {
  AppLang,
  ViewId,
  CropItem,
  CentreItem,
  AnnouncementItem,
  BookingItem,
  NotificationItem,
  UserProfile,
} from '../types';
import { getCropLabel, type Translations } from '../i18n/translations';
import { UPGRADE_COPY } from '../i18n/upgradeCopy';
import { getMasterCopy } from '../i18n/masterCopy';
import {
  formatSlotDate,
  formatTimeWindow,
  getCentreName,
  localizeAnnouncement,
  localizeInspectionStatus,
  localizePaymentStatus,
  localizePlace,
  localizeStatus,
  localizeUnit,
  localizeUserName,
} from '../i18n/localize';
import { AgroImage } from './AgroImage';

interface HomeDashboardProps {
  lang: AppLang;
  t: Translations;
  user: UserProfile;
  centres: CentreItem[];
  procurementCount: number;
  marketplaceCount: number;
  crops: CropItem[];
  myBookings: BookingItem[];
  notifications: NotificationItem[];
  unreadCount: number;
  announcements: AnnouncementItem[];
  onNavigate: (view: ViewId) => void;
  onSelectCropAdvice: (slug: string) => void;
  onOpenVoice: () => void;
  onOpenTicketByCode: (bookingCode: string) => void;
}

const POPULAR_SLUGS = ['paddy', 'curry-leaves', 'gongura', 'tomato', 'mango', 'sugarcane'];

export function HomeDashboard({
  lang,
  t,
  user,
  centres,
  procurementCount,
  marketplaceCount,
  crops,
  myBookings,
  notifications,
  unreadCount,
  announcements,
  onNavigate,
  onSelectCropAdvice,
  onOpenVoice,
  onOpenTicketByCode,
}: HomeDashboardProps) {
  const tc = UPGRADE_COPY[lang].ticket;
  const sc = UPGRADE_COPY[lang].sms;
  const mc = getMasterCopy(lang);
  const upcomingBooking = myBookings.find((b) => b.status === 'confirmed' || b.status === 'arrived') || null;
  const latestSms = notifications.find((n) => n.userId === user.id) || notifications[0] || null;
  const popularCrops = POPULAR_SLUGS.map((slug) => crops.find((c) => c.slug === slug)).filter(
    Boolean
  ) as CropItem[];

  const centreMap = new Map(centres.map((c) => [c.id, c]));

  const primaryActions: {
    id: ViewId;
    title: string;
    desc: string;
    icon: typeof Compass;
    bg: string;
    iconBg: string;
  }[] = [
    {
      id: 'advice',
      title: t.home.cards.adviceTitle,
      desc: t.home.cards.adviceDesc,
      icon: Compass,
      bg: 'bg-[#f2f8f3] border-[#b7d4bd]',
      iconBg: 'bg-[#1d6338] text-white',
    },
    {
      id: 'bookings',
      title: t.home.cards.bookTitle,
      desc: t.home.cards.bookDesc,
      icon: CalendarCheck2,
      bg: 'bg-white border-[#d6e2d8]',
      iconBg: 'bg-[#e6f2e8] text-[#1d6338]',
    },
    {
      id: 'prices',
      title: t.home.cards.pricesTitle,
      desc: t.home.cards.pricesDesc,
      icon: BarChart3,
      bg: 'bg-white border-[#d6e2d8]',
      iconBg: 'bg-[#fef3c7] text-[#92400e]',
    },
    {
      id: 'crops',
      title: t.home.cards.cropsTitle,
      desc: t.home.cards.cropsDesc,
      icon: Sprout,
      bg: 'bg-white border-[#d6e2d8]',
      iconBg: 'bg-[#e6f2e8] text-[#1d6338]',
    },
  ];

  const secondaryTools: { id: ViewId; label: string; sub: string; icon: typeof Landmark }[] = [
    {
      id: 'procurement',
      label: t.nav.procurement,
      sub: t.home.centresCount.replace('{count}', String(procurementCount)),
      icon: Landmark,
    },
    {
      id: 'marketplace',
      label: t.nav.marketplace,
      sub: t.home.buyersCount.replace('{count}', String(marketplaceCount)),
      icon: Store,
    },
    {
      id: 'payments',
      label: mc.paymentsNav,
      sub: `${myBookings.filter((b) => b.paymentStatus === 'paid').length} ${mc.payments.completedCount}`,
      icon: Receipt,
    },
    {
      id: 'alerts',
      label: t.nav.alerts,
      sub: t.home.noticesCount.replace('{count}', String(announcements.length)),
      icon: Bell,
    },
    {
      id: 'profile',
      label: t.nav.profile,
      sub: localizePlace(user.village || user.district, lang),
      icon: User,
    },
  ];

  const displayName = user.fullName
    ? localizeUserName(user.fullName, lang)
    : localizeStatus(user.role, lang);
  const heroAlt =
    lang === 'te'
      ? 'గోదావరి పచ్చని వరి పొలాలు'
      : lang === 'hi'
        ? 'गोदावरी के हरे धान के खेत'
        : 'Godavari delta paddy fields at sunrise';

  return (
    <div className="space-y-6">
      {/* Warm Personal Greeting Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#d4e2d6] bg-[#163621] p-6 sm:p-8">
        <AgroImage
          src="/src/assets/images/hero_farmland_1798553391593.jpg"
          alt={heroAlt}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0e2616]/90 via-[#122e1b]/75 to-[#122e1b]/35" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2 max-w-xl">
            <h1 className="text-2xl sm:text-3xl font-bold text-white">
              {t.home.welcome}, {displayName}!
            </h1>
            <p className="text-sm text-[#e1efe3]">
              {user.village ? `${localizePlace(user.village, lang)}, ` : ''}
              {localizePlace(user.district, lang)} · {t.home.whatToDo}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenVoice}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#1d6338] hover:bg-[#eff6f0] transition cursor-pointer shrink-0"
          >
            <Mic className="w-4 h-4" />
            {t.voiceHelp}
          </button>
        </div>
      </section>

      {/* Upcoming Booking & Latest Demo SMS Alert Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div
          data-testid="dashboard-upcoming-booking"
          className="rounded-2xl border border-[#b9d6be] bg-[#f4faf5] p-5 flex flex-col justify-between gap-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-bold uppercase tracking-wide text-[#1d6338] flex items-center gap-1.5">
                <CalendarClock className="w-4 h-4" />
                {tc.upcomingTitle}
              </p>
              {upcomingBooking ? (
                <>
                  <p className="text-lg font-extrabold text-[#0f3d21] tabular-nums">
                    {upcomingBooking.bookingCode}
                  </p>
                  <p className="text-xs text-[#385341]">
                    {centreMap.get(upcomingBooking.centreId)
                      ? getCentreName(centreMap.get(upcomingBooking.centreId)!, lang)
                      : upcomingBooking.centreName}
                  </p>
                  <p className="text-xs text-[#4f6456] tabular-nums">
                    {upcomingBooking.slotDate
                      ? formatSlotDate(upcomingBooking.slotDate, lang).fullLabel
                      : ''}{' '}
                    · {formatTimeWindow(upcomingBooking.timeWindow || '', lang)} ·{' '}
                    {upcomingBooking.quantityQtl.toFixed(2)} {localizeUnit('qtl', lang)}
                  </p>
                </>
              ) : (
                <p className="text-sm text-[#4f6456] pt-1">{tc.noUpcoming}</p>
              )}
            </div>
            {upcomingBooking && (
              <span className="rounded-full bg-[#e0f2e4] px-2.5 py-1 text-[11px] font-bold text-[#14532d] shrink-0">
                {localizeStatus(upcomingBooking.status, lang)}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {upcomingBooking ? (
              <button
                type="button"
                data-testid="dashboard-view-ticket-btn"
                onClick={() => onOpenTicketByCode(upcomingBooking.bookingCode)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1d6338] px-4 py-2 text-xs font-bold text-white hover:bg-[#17512d] cursor-pointer"
              >
                <Ticket className="w-4 h-4" />
                {tc.viewBtn}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('bookings')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1d6338] px-4 py-2 text-xs font-bold text-white hover:bg-[#17512d] cursor-pointer"
              >
                <CalendarCheck2 className="w-4 h-4" />
                {t.home.bookNow}
              </button>
            )}
          </div>
        </div>

        <div
          data-testid="dashboard-latest-sms"
          className="rounded-2xl border border-[#dce6de] bg-white p-5 flex flex-col justify-between gap-3"
        >
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wide text-[#1d6338] flex items-center gap-1.5">
                <Smartphone className="w-4 h-4" />
                {sc.latestAlertLabel}
              </p>
              <span className="rounded-full bg-[#dbeafe] px-2.5 py-0.5 text-[10px] font-bold text-[#1e40af]">
                {sc.statusDemo}
              </span>
            </div>
            {latestSms ? (
              <>
                <p className="text-sm font-bold text-[#16241b]">{latestSms.title}</p>
                <p className="text-xs text-[#4b6052] line-clamp-2">{latestSms.message}</p>
                {latestSms.recipientMobileMasked && (
                  <p className="text-[11px] text-[#5e7364] tabular-nums">
                    {sc.recipientLabel}: <strong>{latestSms.recipientMobileMasked}</strong>
                  </p>
                )}
              </>
            ) : (
              <p className="text-xs text-[#596e5f]">{sc.noHistory}</p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('alerts')}
            className="self-start inline-flex items-center gap-1.5 rounded-xl border border-[#cddccf] px-3.5 py-1.5 text-xs font-bold text-[#1d6338] hover:bg-[#eef6f0] cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5" />
            {t.nav.alerts}
            {unreadCount > 0 && (
              <span className="ml-1 rounded-full bg-[#b91c1c] px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>
        </div>
      </section>

      {/* 4 Primary Action Cards */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[#16241b]">{t.home.whatToDo}</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {primaryActions.map((act) => {
            const Icon = act.icon;
            return (
              <button
                key={act.id}
                type="button"
                onClick={() => onNavigate(act.id)}
                className={`group text-left rounded-2xl border p-6 flex items-start gap-4 hover:border-[#1d6338] hover:shadow-sm transition cursor-pointer ${act.bg}`}
              >
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${act.iconBg}`}
                >
                  <Icon className="w-6 h-6" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-[#16241b]">{act.title}</h3>
                    <ArrowRight className="w-5 h-5 text-[#1d6338] shrink-0 group-hover:translate-x-1 transition" />
                  </div>
                  <p className="text-sm text-[#475d4e] mt-1 leading-relaxed">{act.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Popular Crops One-Tap Shortcuts */}
      {popularCrops.length > 0 && (
        <section className="rounded-2xl border border-[#dce6de] bg-white p-5 space-y-3">
          <p className="text-sm font-bold text-[#16241b]">{t.home.tapCrop}</p>
          <div className="flex flex-wrap gap-2">
            {popularCrops.map((crop) => (
              <button
                key={crop.slug}
                type="button"
                onClick={() => onSelectCropAdvice(crop.slug)}
                className="rounded-xl border border-[#cddccf] bg-[#f6faf7] px-4 py-2 text-sm font-semibold text-[#1b3a24] hover:border-[#1d6338] hover:bg-[#e5f2e7] transition cursor-pointer"
              >
                {getCropLabel(crop, lang)} →
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Simple 3-Step Guide */}
      <section className="rounded-2xl border border-[#d6e2d8] bg-[#f2f7f3] p-5 space-y-4">
        <h2 className="text-base font-bold text-[#16241b]">{t.home.stepTitle}</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {t.home.steps.map((st) => (
            <div key={st.n} className="rounded-xl bg-white border border-[#e0ebe2] p-4 flex gap-3">
              <div className="w-8 h-8 rounded-full bg-[#1d6338] text-white font-bold text-sm flex items-center justify-center shrink-0">
                {st.n}
              </div>
              <div>
                <p className="text-sm font-bold text-[#16241b]">{st.title}</p>
                <p className="text-xs text-[#4f6456] mt-0.5 leading-relaxed">{st.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Secondary Helpful Tools */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-[#16241b]">{t.home.moreTools}</h2>
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          {secondaryTools.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onNavigate(tool.id)}
                className="text-left rounded-2xl border border-[#dce6de] bg-white p-4 hover:border-[#1d6338] transition cursor-pointer"
              >
                <Icon className="w-5 h-5 text-[#1d6338]" />
                <p className="text-sm font-bold text-[#16241b] mt-2">{tool.label}</p>
                <p className="text-xs text-[#5b7061] mt-0.5">{tool.sub}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* My Bookings & Latest Notices */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[#dce6de] bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#16241b]">{t.home.myBookings}</h2>
            <button
              type="button"
              onClick={() => onNavigate('bookings')}
              className="text-xs font-semibold text-[#1d6338] hover:underline cursor-pointer"
            >
              {t.home.bookNow}
            </button>
          </div>
          {myBookings.length === 0 ? (
            <p className="text-sm text-[#596e5f]">{t.bookings.noBookings}</p>
          ) : (
            <div className="space-y-2">
              {myBookings.slice(0, 3).map((b) => {
                const matchedCentre = centreMap.get(b.centreId);
                const cName = matchedCentre
                  ? getCentreName(matchedCentre, lang)
                  : b.centreName || '';
                return (
                  <div
                    key={b.id}
                    className="flex items-center justify-between rounded-xl border border-[#e4ede6] p-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#16241b] tabular-nums">
                        {b.bookingCode}
                      </p>
                      <p className="text-xs text-[#596e5f]">
                        {cName} · {b.quantityQtl.toFixed(2)} {localizeUnit('qtl', lang)}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      {b.inspectionStatus && b.status !== 'cancelled' && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            b.inspectionStatus === 'accepted'
                              ? 'bg-[#dcfce7] text-[#14532d]'
                              : b.inspectionStatus === 'rejected'
                                ? 'bg-[#fee2e2] text-[#991b1b]'
                                : 'bg-[#fef3c7] text-[#92400e]'
                          }`}
                        >
                          {localizeInspectionStatus(b.inspectionStatus, lang)}
                        </span>
                      )}
                      {b.paymentStatus && b.paymentStatus !== 'unpaid' && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            b.paymentStatus === 'paid'
                              ? 'bg-[#dbeafe] text-[#1e40af]'
                              : 'bg-[#fef3c7] text-[#92400e]'
                          }`}
                        >
                          {localizePaymentStatus(b.paymentStatus, lang)}
                        </span>
                      )}
                      {b.status !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={() => onOpenTicketByCode(b.bookingCode)}
                          className="rounded-lg border border-[#cddccf] bg-[#f4faf5] px-2.5 py-1 text-[11px] font-bold text-[#1d6338] hover:bg-[#e5f2e7] cursor-pointer"
                        >
                          {tc.viewBtn}
                        </button>
                      )}
                      <span className="text-xs font-semibold text-[#1d6338]">
                        {localizeStatus(b.status, lang)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#dce6de] bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#16241b]">{t.home.announcements}</h2>
            <button
              type="button"
              onClick={() => onNavigate('alerts')}
              className="text-xs font-semibold text-[#1d6338] hover:underline cursor-pointer"
            >
              {t.nav.alerts}
            </button>
          </div>
          <div className="space-y-2.5">
            {announcements.slice(0, 2).map((ann) => {
              const loc = localizeAnnouncement(ann, lang);
              return (
                <div key={ann.id} className="rounded-xl bg-[#f7faf7] border border-[#e3ece5] p-3.5">
                  <p className="text-sm font-semibold text-[#16241b]">{loc.title}</p>
                  <p className="text-xs text-[#526658] mt-1">{loc.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
