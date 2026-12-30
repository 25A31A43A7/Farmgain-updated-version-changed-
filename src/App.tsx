import { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Sprout,
  Landmark,
  Store,
  BarChart3,
  Compass,
  CalendarCheck2,
  Bell,
  User,
  ShieldCheck,
  ClipboardList,
  Mic,
  Menu,
  X,
  AlertTriangle,
  ArrowLeft,
  LogOut,
  ReceiptIndianRupee,
} from 'lucide-react';
import type {
  AnalyticsResponse,
  AnnouncementItem,
  AppLang,
  BookingItem,
  BookingTicket,
  CentreItem,
  CropCategory,
  CropItem,
  MarketPriceItem,
  NotificationItem,
  PaymentReceipt,
  UserProfile,
  ViewId,
} from './types';
import { TRANSLATIONS } from './i18n/translations';
import { UPGRADE_COPY } from './i18n/upgradeCopy';
import { localizeUserName } from './i18n/localize';
import {
  apiFetch,
  getAuthTokenOrNull,
  getStoredToken,
  setStoredToken,
} from './lib/auth-client';
import { AuthGateView } from './components/AuthGateView';
import { HomeDashboard } from './components/HomeDashboard';
import { CropCatalogueView } from './components/CropCatalogueView';
import { CentresDiscoveryView } from './components/CentresDiscoveryView';
import { PricesAndConverterView } from './components/PricesAndConverterView';
import { RecommendationView } from './components/RecommendationView';
import { BookingView } from './components/BookingView';
import { NotificationsView } from './components/NotificationsView';
import { ProfileView } from './components/ProfileView';
import { CentreAdminView } from './components/CentreAdminView';
import { PlatformAdminView } from './components/PlatformAdminView';
import { VoiceAssistantModal } from './components/VoiceAssistantModal';
import { BookingTicketModal } from './components/BookingTicketModal';
import { PaymentReceiptModal } from './components/PaymentReceiptModal';
import { PaymentsView } from './components/PaymentsView';
import { getMasterCopy } from './i18n/masterCopy';

export default function App() {
  const [lang, setLang] = useState<AppLang>(() => {
    try {
      const saved = localStorage.getItem('farmgain_lang');
      return saved === 'te' || saved === 'hi' ? saved : 'en';
    } catch {
      return 'en';
    }
  });
  const [view, setView] = useState<ViewId>('dashboard');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [mapsFailed, setMapsFailed] = useState(Boolean(window.__farmgainMapsFailed));

  const [authChecking, setAuthChecking] = useState(true);
  const [user, setUser] = useState<UserProfile | null>(null);

  const [categories, setCategories] = useState<CropCategory[]>([]);
  const [crops, setCrops] = useState<CropItem[]>([]);
  const [centres, setCentres] = useState<CentreItem[]>([]);
  const [prices, setPrices] = useState<MarketPriceItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [payments, setPayments] = useState<PaymentReceipt[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);

  const [adviceCropSlug, setAdviceCropSlug] = useState('curry-leaves');
  const [bookingCentreId, setBookingCentreId] = useState<number | null>(null);
  const [bookingCropSlug, setBookingCropSlug] = useState('');
  const [activeTicket, setActiveTicket] = useState<BookingTicket | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<PaymentReceipt | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  const t = TRANSLATIONS[lang];
  const mc = getMasterCopy(lang);
  const sc = UPGRADE_COPY[lang].sms;

  const handleLanguageChange = useCallback((nextLang: AppLang, persistRemote = true) => {
    setLang(nextLang);
    try {
      localStorage.setItem('farmgain_lang', nextLang);
    } catch {}
    if (persistRemote && getStoredToken()) {
      apiFetch('/api/me', {
        method: 'PUT',
        body: JSON.stringify({ preferredLanguage: nextLang }),
      }).catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onMapsError = () => setMapsFailed(true);
    window.addEventListener('farmgain:maps-error', onMapsError);
    return () => window.removeEventListener('farmgain:maps-error', onMapsError);
  }, []);

  const loadPortalData = useCallback(async () => {
    try {
      const [catRes, cenRes, priRes, notifRes, bookRes, payRes, anaRes] = await Promise.all([
        apiFetch('/api/catalogue').then((r) => r.json()),
        apiFetch('/api/centres').then((r) => r.json()),
        apiFetch('/api/prices').then((r) => r.json()),
        apiFetch('/api/notifications').then((r) => r.json()),
        apiFetch('/api/bookings').then((r) => r.json()),
        apiFetch('/api/payments').then((r) => r.json()),
        apiFetch('/api/analytics').then((r) => r.json()),
      ]);
      setCategories(catRes.categories || []);
      setCrops(catRes.crops || []);
      setCentres(cenRes.centres || []);
      setPrices(priRes.prices || []);
      setNotifications(notifRes.notifications || []);
      setUnreadCount(Number(notifRes.unreadCount || 0));
      setAnnouncements(notifRes.announcements || []);
      setBookings(bookRes.bookings || []);
      setPayments(payRes.payments || []);
      setAnalytics(anaRes);
    } catch {}
  }, []);

  const refreshBookingsAndAlerts = useCallback(async () => {
    try {
      const [bRes, nRes, pRes] = await Promise.all([
        apiFetch('/api/bookings').then((r) => r.json()),
        apiFetch('/api/notifications').then((r) => r.json()),
        apiFetch('/api/payments').then((r) => r.json()),
      ]);
      setBookings(bRes.bookings || []);
      setNotifications(nRes.notifications || []);
      setUnreadCount(Number(nRes.unreadCount || 0));
      setAnnouncements(nRes.announcements || []);
      setPayments(pRes.payments || []);
    } catch {}
  }, []);

  const handleOpenTicketByCode = useCallback(async (bookingCode: string) => {
    try {
      const res = await apiFetch(`/api/bookings/${encodeURIComponent(bookingCode)}/ticket`);
      const data = await res.json();
      if (res.ok && data.ticket) {
        setActiveTicket(data.ticket);
      }
    } catch {}
  }, []);

  const handleOpenReceiptByCode = useCallback(async (paymentCode: string) => {
    try {
      const res = await apiFetch(`/api/payments/${encodeURIComponent(paymentCode)}`);
      const data = await res.json();
      if (res.ok && data.receipt) {
        setActiveReceipt(data.receipt);
      }
    } catch {}
  }, []);

  // Restore manual session on page load (strict auth gate!)
  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setAuthChecking(false);
      return;
    }
    apiFetch('/api/me')
      .then(async (res) => {
        if (!res.ok) {
          setStoredToken(null);
          setUser(null);
          return;
        }
        const data = await res.json();
        if (data.user) {
          setUser(data.user);
          if (data.user.role === 'centre_admin') setView('centre_admin');
          else if (data.user.role === 'platform_admin') setView('platform_admin');
          else setView('dashboard');
          if (data.user.preferredLanguage === 'te' || data.user.preferredLanguage === 'hi') {
            handleLanguageChange(data.user.preferredLanguage, false);
          }
          await loadPortalData();
        }
      })
      .catch(() => {
        setStoredToken(null);
      })
      .finally(() => setAuthChecking(false));
  }, [loadPortalData, handleLanguageChange]);

  const handleAuthenticated = async (loggedUser: UserProfile, _token: string) => {
    setUser(loggedUser);
    if (loggedUser.role === 'centre_admin') setView('centre_admin');
    else if (loggedUser.role === 'platform_admin') setView('platform_admin');
    else setView('dashboard');
    if (loggedUser.preferredLanguage === 'te' || loggedUser.preferredLanguage === 'hi') {
      handleLanguageChange(loggedUser.preferredLanguage, false);
    }
    await loadPortalData();
  };

  const handleSignOut = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {}
    setStoredToken(null);
    setUser(null);
    setBookings([]);
    setPayments([]);
    setNotifications([]);
    setView('dashboard');
  };

  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f4f8f4]">
        <div className="text-center space-y-2">
          <p className="text-xl font-extrabold text-[#1d6338]">{t.appName}</p>
          <p className="text-xs text-[#54685a]">{t.loadingAccount}</p>
        </div>
      </div>
    );
  }

  // STRICT SIGN-IN GATE: Users must sign in or register manually with Demo OTP first
  if (!user) {
    return (
      <AuthGateView
        lang={lang}
        onLanguageChange={handleLanguageChange}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  const navigate = (next: ViewId) => {
    setView(next);
    setDrawerOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCropAdvice = (slug: string) => {
    setAdviceCropSlug(slug);
    apiFetch('/api/events', {
      method: 'POST',
      body: JSON.stringify({ eventType: 'crop_view', entitySlug: slug }),
    }).catch(() => {});
    navigate('advice');
  };

  const handleBookCentre = (centreId: number, cropSlug?: string) => {
    setBookingCentreId(centreId);
    if (cropSlug) setBookingCropSlug(cropSlug);
    navigate('bookings');
  };

  const homeView: ViewId =
    user.role === 'centre_admin'
      ? 'centre_admin'
      : user.role === 'platform_admin'
        ? 'platform_admin'
        : 'dashboard';

  // Strict role-based navigation separation: Farmers vs Depot Managers vs Platform Admins
  const navItems: { id: ViewId; label: string; icon: typeof LayoutDashboard }[] =
    user.role === 'centre_admin'
      ? [
          { id: 'centre_admin', label: mc.depotNav, icon: ClipboardList },
          { id: 'alerts', label: t.nav.alerts, icon: Bell },
          { id: 'profile', label: t.nav.profile, icon: User },
        ]
      : user.role === 'platform_admin'
        ? [
            { id: 'platform_admin', label: t.nav.admin, icon: ShieldCheck },
            { id: 'centre_admin', label: mc.depotNav, icon: ClipboardList },
            { id: 'alerts', label: t.nav.alerts, icon: Bell },
            { id: 'profile', label: t.nav.profile, icon: User },
          ]
        : [
            { id: 'dashboard', label: t.nav.dashboard, icon: LayoutDashboard },
            { id: 'advice', label: t.nav.advice, icon: Compass },
            { id: 'bookings', label: t.nav.bookings, icon: CalendarCheck2 },
            { id: 'payments', label: mc.paymentsNav, icon: ReceiptIndianRupee },
            { id: 'prices', label: t.nav.prices, icon: BarChart3 },
            { id: 'crops', label: t.nav.crops, icon: Sprout },
            { id: 'procurement', label: t.nav.procurement, icon: Landmark },
            { id: 'marketplace', label: t.nav.marketplace, icon: Store },
            { id: 'alerts', label: t.nav.alerts, icon: Bell },
            { id: 'profile', label: t.nav.profile, icon: User },
          ];

  const procurementCount = centres.filter((c) => c.channelKind === 'procurement').length;
  const marketplaceCount = centres.filter((c) => c.channelKind === 'marketplace').length;

  return (
    <div className="min-h-screen flex flex-col bg-[#f8faf8] text-[#16241b]">
      {mapsFailed && (
        <div className="bg-[#fef3c7] border-b border-[#f0d07a] px-4 py-2 text-xs text-[#92400e] flex items-center justify-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{t.mapsQuotaBanner}</span>
        </div>
      )}

      {/* Calm, Simple Single-Row Header */}
      <header className="sticky top-0 z-30 h-16 border-b border-[#dfe8e0] bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-[1440px] h-full px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              aria-label="Open menu"
              className="lg:hidden p-1.5 sm:p-2 rounded-lg text-[#2d4534] hover:bg-[#eff5f0] shrink-0"
            >
              {drawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={() => navigate(homeView)}
              className="flex items-center gap-1.5 sm:gap-2 text-lg sm:text-xl font-extrabold tracking-tight text-[#1d6338] cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Sprout className="w-5 h-5 shrink-0" />
              <span>{t.appName}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            <span className="hidden md:inline text-xs font-medium text-[#465c4d] truncate max-w-[180px]">
              {localizeUserName(user.fullName, lang)}
            </span>
            <button
              type="button"
              onClick={() => navigate('alerts')}
              aria-label={sc.bellAria}
              data-testid="header-bell-btn"
              className="relative p-2 rounded-lg border border-[#cfdcd1] bg-white text-[#1d6338] hover:bg-[#eef6f0] cursor-pointer shrink-0"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span
                  data-testid="header-unread-badge"
                  className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] rounded-full bg-[#b91c1c] px-1 text-[10px] font-bold text-white flex items-center justify-center tabular-nums"
                >
                  {unreadCount}
                </span>
              )}
            </button>
            <select
              value={lang}
              onChange={(e) => handleLanguageChange(e.target.value as AppLang)}
              aria-label="Select language"
              className="rounded-lg border border-[#cfdcd1] bg-white px-2 sm:px-2.5 py-1.5 text-xs font-semibold text-[#1e3525] max-w-[92px] sm:max-w-none shrink-0"
            >
              <option value="en">English</option>
              <option value="te">తెలుగు</option>
              <option value="hi">हिन्दी</option>
            </select>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label={t.signOut}
              title={t.signOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#cfdcd1] bg-white px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-[#2d4534] hover:bg-[#fef2f2] hover:text-[#991b1b] hover:border-[#f0c9c9] whitespace-nowrap cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.signOut}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-black/30" onClick={() => setDrawerOpen(false)} />
          <div className="relative z-50 w-72 max-w-[85vw] bg-white h-full border-r border-[#dce6de] p-4 flex flex-col gap-1 overflow-y-auto">
            <div className="flex items-center justify-between pb-3 mb-2 border-b border-[#e5ede6]">
              <div>
                <span className="text-lg font-extrabold text-[#1d6338]">{t.appName}</span>
                <p className="text-xs text-[#54685a]">{localizeUserName(user.fullName, lang)}</p>
              </div>
              <button type="button" onClick={() => setDrawerOpen(false)} className="p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition text-left ${
                    view === item.id
                      ? 'bg-[#e7f2e9] text-[#1d6338] font-bold'
                      : 'text-[#314738] hover:bg-[#f2f7f3]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </button>
              );
            })}
            {user.role === 'farmer' && (
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setVoiceOpen(true);
                }}
                className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-[#1d6338] px-3 py-3 text-sm font-semibold text-[#1d6338]"
              >
                <Mic className="w-4 h-4" />
                {t.voiceHelp}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Body Layout */}
      <div className="mx-auto w-full max-w-[1440px] flex-1 flex">
        <aside className="hidden lg:flex w-60 shrink-0 flex-col gap-1 p-4 border-r border-[#e4ece5] bg-[#fafcfa]">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition text-left cursor-pointer ${
                  view === item.id
                    ? 'bg-[#e6f2e8] text-[#1d6338] font-bold'
                    : 'text-[#334a3a] hover:bg-[#eff5f0]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
          {user.role === 'farmer' && (
            <button
              type="button"
              onClick={() => setVoiceOpen(true)}
              className="mt-4 flex items-center justify-center gap-2 rounded-xl border border-[#1d6338] bg-white px-3 py-2.5 text-sm font-semibold text-[#1d6338] hover:bg-[#f0f7f1] transition cursor-pointer"
            >
              <Mic className="w-4 h-4" />
              {t.voiceHelp}
            </button>
          )}
        </aside>

        <main className="flex-1 min-w-0 p-4 sm:p-6 space-y-5">
          {/* Clear Back-to-Home button on every sub-page */}
          {view !== homeView && (
            <button
              type="button"
              onClick={() => navigate(homeView)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#cddccf] bg-white px-3.5 py-2 text-xs font-bold text-[#1d6338] hover:bg-[#eef6f0] transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              {t.backToHome}
            </button>
          )}

          {/* Subtle DEMO DATA note */}
          <div className="rounded-xl border border-[#e2e9e3] bg-[#f1f5f1] px-4 py-2 text-xs text-[#43594a]">
            {t.demoBanner}
          </div>

          {view === 'dashboard' && (
            <HomeDashboard
              lang={lang}
              t={t}
              user={user}
              centres={centres}
              procurementCount={procurementCount}
              marketplaceCount={marketplaceCount}
              crops={crops}
              myBookings={bookings}
              notifications={notifications}
              unreadCount={unreadCount}
              announcements={announcements}
              onNavigate={navigate}
              onSelectCropAdvice={handleSelectCropAdvice}
              onOpenVoice={() => setVoiceOpen(true)}
              onOpenTicketByCode={handleOpenTicketByCode}
            />
          )}

          {view === 'crops' && (
            <CropCatalogueView
              lang={lang}
              t={t}
              categories={categories}
              crops={crops}
              onCheckAdvice={handleSelectCropAdvice}
            />
          )}

          {view === 'procurement' && (
            <CentresDiscoveryView
              mode="procurement"
              lang={lang}
              t={t}
              centres={centres}
              crops={crops}
              mapsFailed={mapsFailed}
              onBookCentre={handleBookCentre}
            />
          )}

          {view === 'marketplace' && (
            <CentresDiscoveryView
              mode="marketplace"
              lang={lang}
              t={t}
              centres={centres}
              crops={crops}
              mapsFailed={mapsFailed}
              onBookCentre={handleBookCentre}
            />
          )}

          {view === 'prices' && (
            <PricesAndConverterView lang={lang} t={t} prices={prices} crops={crops} />
          )}

          {view === 'advice' && (
            <RecommendationView
              lang={lang}
              t={t}
              crops={crops}
              centres={centres}
              initialCropSlug={adviceCropSlug}
              onBookCentre={handleBookCentre}
            />
          )}

          {view === 'bookings' && user.role === 'farmer' && (
            <BookingView
              lang={lang}
              t={t}
              user={user}
              centres={centres}
              crops={crops}
              bookings={bookings}
              initialCentreId={bookingCentreId}
              initialCropSlug={bookingCropSlug}
              getToken={getAuthTokenOrNull}
              onRefreshBookings={async () => {
                await refreshBookingsAndAlerts();
                await loadPortalData();
              }}
              onSignIn={handleSignOut}
              onOpenTicket={(ticket) => setActiveTicket(ticket)}
              onOpenTicketByCode={handleOpenTicketByCode}
              onOpenReceiptByCode={handleOpenReceiptByCode}
            />
          )}

          {view === 'payments' && user.role === 'farmer' && (
            <PaymentsView
              payments={payments}
              bookings={bookings}
              lang={lang}
              onRefresh={refreshBookingsAndAlerts}
            />
          )}

          {view === 'alerts' && (
            <NotificationsView
              lang={lang}
              t={t}
              user={user}
              notifications={notifications}
              announcements={announcements}
              getToken={getAuthTokenOrNull}
              onRefresh={refreshBookingsAndAlerts}
            />
          )}

          {view === 'profile' && (
            <ProfileView
              lang={lang}
              t={t}
              user={user}
              getToken={getAuthTokenOrNull}
              onUpdated={(updated) => setUser(updated)}
              onLanguageChange={handleLanguageChange}
            />
          )}

          {view === 'centre_admin' && (user.role === 'centre_admin' || user.role === 'platform_admin') && (
            <CentreAdminView
              lang={lang}
              t={t}
              user={user}
              centres={centres}
              crops={crops}
              getToken={getAuthTokenOrNull}
              onDataChanged={loadPortalData}
            />
          )}

          {view === 'platform_admin' && user.role === 'platform_admin' && (
            <PlatformAdminView
              lang={lang}
              t={t}
              user={user}
              crops={crops}
              analytics={analytics}
              getToken={getAuthTokenOrNull}
              onRefresh={loadPortalData}
            />
          )}
        </main>
      </div>

      <footer className="border-t border-[#e1eae2] bg-white py-5 px-4 sm:px-6">
        <div className="mx-auto max-w-[1440px] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#54685a]">
          <p className="font-bold text-[#1d6338]">{t.appName}</p>
          <p>{t.footer.tagline}</p>
        </div>
      </footer>

      {user.role === 'farmer' && (
        <VoiceAssistantModal
          open={voiceOpen}
          onClose={() => setVoiceOpen(false)}
          lang={lang}
          onOpenTicket={(ticket) => {
            setVoiceOpen(false);
            setActiveTicket(ticket);
          }}
          onOpenReceipt={(receipt) => {
            setVoiceOpen(false);
            setActiveReceipt(receipt);
          }}
          onBookingCreated={async () => {
            await refreshBookingsAndAlerts();
            await loadPortalData();
          }}
        />
      )}

      <BookingTicketModal
        ticket={activeTicket}
        lang={lang}
        onClose={() => setActiveTicket(null)}
        onOpenReceipt={(code) => {
          setActiveTicket(null);
          handleOpenReceiptByCode(code);
        }}
      />

      {activeReceipt && (
        <PaymentReceiptModal
          receipt={activeReceipt}
          lang={lang}
          onClose={() => setActiveReceipt(null)}
        />
      )}
    </div>
  );
}
