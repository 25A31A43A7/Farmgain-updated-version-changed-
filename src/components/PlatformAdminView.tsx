import { useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Activity, ShieldCheck } from 'lucide-react';
import type { AnalyticsResponse, AppLang, CropItem, UserProfile } from '../types';
import { getCropLabel, type Translations } from '../i18n/translations';
import { localizePlace } from '../i18n/localize';

interface PlatformAdminViewProps {
  lang: AppLang;
  t: Translations;
  user: UserProfile;
  crops: CropItem[];
  analytics: AnalyticsResponse | null;
  getToken: () => Promise<string | null>;
  onRefresh: () => Promise<void>;
}

export function PlatformAdminView({
  lang,
  t,
  user,
  crops,
  analytics,
  getToken,
  onRefresh,
}: PlatformAdminViewProps) {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [noticeMsg, setNoticeMsg] = useState('');

  const cropMap = new Map(crops.map((c) => [c.slug, c]));

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    const token = await getToken();
    const res = await fetch('/api/admin/announcements', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ title, body, severity: 'info' }),
    });
    if (res.ok) {
      setTitle('');
      setBody('');
      setNoticeMsg(t.admin.publishedMsg);
      await onRefresh();
    }
  };

  if (!analytics) {
    return (
      <div className="rounded-2xl border border-[#dce6de] bg-white p-8 text-center text-sm text-[#54685a]">
        {t.admin.loadingAnalytics}
      </div>
    );
  }

  const cropChartData = analytics.cropDemand.map((row) => {
    const c = cropMap.get(row.cropSlug);
    return {
      label: c ? getCropLabel(c, lang) : row.cropSlug,
      count: row.count,
    };
  });

  const districtChartData = analytics.districtDistribution.map((row) => ({
    label: localizePlace(row.district, lang),
    count: row.count,
  }));

  const secUnit = lang === 'te' ? 'సె.' : lang === 'hi' ? 'से.' : 's';
  const mbUnit = lang === 'te' ? 'ఎంబీ' : lang === 'hi' ? 'एमबी' : 'MB';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#16241b] flex items-center gap-2">
          <ShieldCheck className="w-6 h-6 text-[#1d6338]" />
          {t.admin.title}
        </h1>
        <p className="text-sm text-[#54685a] mt-1">{t.admin.subtitle}</p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#dce6de] bg-white p-5">
          <p className="text-xs text-[#54685a]">{t.admin.platformUsers}</p>
          <p className="text-3xl font-bold text-[#16241b] tabular-nums mt-1">
            {analytics.totals.users}
          </p>
        </div>
        <div className="rounded-2xl border border-[#dce6de] bg-white p-5">
          <p className="text-xs text-[#54685a]">{t.admin.totalCentres}</p>
          <p className="text-3xl font-bold text-[#16241b] tabular-nums mt-1">
            {analytics.totals.centres}
          </p>
        </div>
        <div className="rounded-2xl border border-[#dce6de] bg-white p-5">
          <p className="text-xs text-[#54685a]">{t.admin.totalBookings}</p>
          <p className="text-3xl font-bold text-[#16241b] tabular-nums mt-1">
            {analytics.totals.bookings}
          </p>
        </div>
        <div className="rounded-2xl border border-[#dce6de] bg-white p-5">
          <p className="text-xs text-[#54685a]">{t.admin.confirmedCancelled}</p>
          <p className="text-2xl font-bold text-[#16241b] tabular-nums mt-1">
            {analytics.totals.confirmedBookings} / {analytics.totals.cancelledBookings}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[#dce6de] bg-white p-5">
          <h2 className="text-sm font-bold text-[#16241b] mb-4">{t.admin.cropDemand}</h2>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cropChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4ece5" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#3f5445' }} />
                <YAxis tick={{ fontSize: 11, fill: '#3f5445' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#1d6338" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#dce6de] bg-white p-5">
          <h2 className="text-sm font-bold text-[#16241b] mb-4">{t.admin.districtCoverage}</h2>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={districtChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4ece5" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#3f5445' }} />
                <YAxis tick={{ fontSize: 11, fill: '#3f5445' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#4b7b59" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Runtime Health */}
      <section className="rounded-2xl border border-[#dce6de] bg-white p-5 space-y-4">
        <h2 className="text-base font-bold text-[#16241b] flex items-center gap-2">
          <Activity className="w-5 h-5 text-[#1d6338]" />
          {t.admin.runtimeHealth}
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl bg-[#f5f9f6] border border-[#e2ece4] p-3">
            <p className="text-[#596e5f]">{t.admin.database}</p>
            <p className="font-bold text-[#16241b] mt-0.5">
              {analytics.runtime.databaseConnected ? t.admin.connected : t.admin.disconnected}
            </p>
          </div>
          <div className="rounded-xl bg-[#f5f9f6] border border-[#e2ece4] p-3">
            <p className="text-[#596e5f]">{t.admin.uptime}</p>
            <p className="font-bold text-[#16241b] tabular-nums mt-0.5">
              {analytics.runtime.uptimeSeconds} {secUnit}
            </p>
          </div>
          <div className="rounded-xl bg-[#f5f9f6] border border-[#e2ece4] p-3">
            <p className="text-[#596e5f]">{t.admin.memory}</p>
            <p className="font-bold text-[#16241b] tabular-nums mt-0.5">
              {analytics.runtime.memoryRssMb} {mbUnit}
            </p>
          </div>
          <div className="rounded-xl bg-[#f5f9f6] border border-[#e2ece4] p-3">
            <p className="text-[#596e5f]">{t.admin.smsGateway}</p>
            <p className="font-bold text-[#16241b] mt-0.5">
              {analytics.runtime.smsConfigured ? t.admin.configured : t.admin.notConfigured}
            </p>
          </div>
          <div className="rounded-xl bg-[#f5f9f6] border border-[#e2ece4] p-3">
            <p className="text-[#596e5f]">{t.admin.mapsKey}</p>
            <p className="font-bold text-[#16241b] mt-0.5">
              {analytics.runtime.mapsKeyConfigured ? t.admin.configured : t.admin.notConfigured}
            </p>
          </div>
          <div className="rounded-xl bg-[#f5f9f6] border border-[#e2ece4] p-3">
            <p className="text-[#596e5f]">{t.admin.voiceApi}</p>
            <p className="font-bold text-[#16241b] mt-0.5">
              {analytics.runtime.liveVoiceConfigured ? t.admin.configured : t.admin.notConfigured}
            </p>
          </div>
        </div>
      </section>

      {/* Publish announcement */}
      {(user.role === 'platform_admin' || user.role === 'centre_admin') && (
        <form
          onSubmit={handlePublish}
          className="rounded-2xl border border-[#dce6de] bg-white p-5 space-y-3"
        >
          <h2 className="text-base font-bold text-[#16241b]">{t.admin.postAnnouncement}</h2>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t.admin.announcementTitle}
            className="w-full rounded-xl border border-[#cfdcd1] px-3 py-2 text-sm"
          />
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={t.admin.announcementBody}
            rows={3}
            className="w-full rounded-xl border border-[#cfdcd1] px-3 py-2 text-sm"
          />
          {noticeMsg && <p className="text-xs font-semibold text-[#1d6338]">{noticeMsg}</p>}
          <button
            type="submit"
            className="rounded-xl bg-[#1d6338] px-4 py-2 text-sm font-semibold text-white cursor-pointer"
          >
            {t.admin.publish}
          </button>
        </form>
      )}
    </div>
  );
}
