import { useEffect, useState } from 'react';
import { UserCheck } from 'lucide-react';
import type { AppLang, UserProfile } from '../types';
import type { Translations } from '../i18n/translations';
import { localizeStatus } from '../i18n/localize';

interface ProfileViewProps {
  lang: AppLang;
  t: Translations;
  user: UserProfile;
  getToken: () => Promise<string | null>;
  onUpdated: (user: UserProfile) => void;
  onLanguageChange: (lang: AppLang) => void;
}

export function ProfileView({
  lang,
  t,
  user,
  getToken,
  onUpdated,
  onLanguageChange,
}: ProfileViewProps) {
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [village, setVillage] = useState('');
  const [district, setDistrict] = useState('East Godavari');
  const [stateName, setStateName] = useState('Andhra Pradesh');
  const [preferredLanguage, setPreferredLanguage] = useState<AppLang>('en');
  const [landAreaAcres, setLandAreaAcres] = useState('0');
  const [optInEarlierSlots, setOptInEarlierSlots] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    setFullName(user.fullName || '');
    setMobile(user.mobile || '');
    setVillage(user.village || '');
    setDistrict(user.district || 'East Godavari');
    setStateName(user.state || 'Andhra Pradesh');
    setPreferredLanguage((user.preferredLanguage as AppLang) || 'en');
    setLandAreaAcres(String(user.landAreaAcres ?? 0));
    setOptInEarlierSlots(user.optInEarlierSlots);
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      const token = await getToken();
      const res = await fetch('/api/me', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName,
          mobile,
          village,
          district,
          state: stateName,
          preferredLanguage,
          landAreaAcres: Number(landAreaAcres) || 0,
          optInEarlierSlots,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error');
      onUpdated(data.user);
      onLanguageChange(preferredLanguage);
      setMsg(t.profile.saved);
    } catch (err: unknown) {
      setMsg(err instanceof Error ? err.message : 'Error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-[#16241b]">{t.profile.title}</h1>
        <p className="text-sm text-[#54685a] mt-1">{t.profile.subtitle}</p>
      </div>

      <form onSubmit={handleSave} className="rounded-2xl border border-[#dce6de] bg-white p-6 space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-[#e8f0e9]">
          <div className="w-10 h-10 rounded-xl bg-[#ebf3ec] flex items-center justify-center text-[#1d6338]">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#16241b]">{user.mobile || user.email}</p>
            <p className="text-xs text-[#54685a]">
              {t.profile.role}:{' '}
              <span className="font-semibold">{localizeStatus(user.role, lang)}</span>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#3f5445] mb-1">
              {t.profile.fullName}
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-[#cfdcd1] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#3f5445] mb-1">
              {t.profile.mobile}
            </label>
            <input
              type="text"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              className="w-full rounded-xl border border-[#cfdcd1] px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#3f5445] mb-1">
              {t.profile.village}
            </label>
            <input
              type="text"
              value={village}
              onChange={(e) => setVillage(e.target.value)}
              className="w-full rounded-xl border border-[#cfdcd1] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#3f5445] mb-1">
              {t.profile.district}
            </label>
            <input
              type="text"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="w-full rounded-xl border border-[#cfdcd1] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#3f5445] mb-1">
              {t.profile.state}
            </label>
            <input
              type="text"
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              className="w-full rounded-xl border border-[#cfdcd1] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#3f5445] mb-1">
              {t.profile.language}
            </label>
            <select
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value as AppLang)}
              className="w-full rounded-xl border border-[#cfdcd1] bg-white px-3 py-2 text-sm"
            >
              <option value="en">English</option>
              <option value="te">తెలుగు</option>
              <option value="hi">हिन्दी</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#3f5445] mb-1">
              {t.profile.landArea}
            </label>
            <input
              type="number"
              min="0"
              step="0.1"
              value={landAreaAcres}
              onChange={(e) => setLandAreaAcres(e.target.value)}
              className="w-full rounded-xl border border-[#cfdcd1] px-3 py-2 text-sm tabular-nums"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-[#314738] cursor-pointer">
          <input
            type="checkbox"
            checked={optInEarlierSlots}
            onChange={(e) => setOptInEarlierSlots(e.target.checked)}
          />
          {t.profile.optInEarlier}
        </label>

        {msg && <p className="text-xs font-semibold text-[#1d6338]">{msg}</p>}

        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-[#1d6338] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#17512d] disabled:opacity-60 cursor-pointer"
        >
          {saving ? t.profile.saving : t.profile.save}
        </button>
      </form>
    </div>
  );
}
