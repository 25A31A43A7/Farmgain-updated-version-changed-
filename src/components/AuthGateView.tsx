import { useEffect, useState } from 'react';
import {
  Phone,
  UserPlus,
  LogIn,
  ShieldCheck,
  CheckCircle2,
  Sprout,
  Compass,
  CalendarCheck2,
  ArrowLeft,
  RefreshCw,
  Clock,
} from 'lucide-react';
import type { AppLang, UserProfile } from '../types';
import { AgroImage } from './AgroImage';
import { setStoredToken } from '../lib/auth-client';
import { UPGRADE_COPY } from '../i18n/upgradeCopy';

interface AuthGateViewProps {
  lang: AppLang;
  onLanguageChange: (lang: AppLang) => void;
  onAuthenticated: (user: UserProfile, token: string) => void;
}

export function AuthGateView({ lang, onLanguageChange, onAuthenticated }: AuthGateViewProps) {
  const c = UPGRADE_COPY[lang].auth;
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [step, setStep] = useState<'mobile' | 'otp'>('mobile');
  const [mobile, setMobile] = useState('');

  // Demo OTP state
  const [demoOtp, setDemoOtp] = useState<string | null>(null);
  const [maskedMobile, setMaskedMobile] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [matchedAccountName, setMatchedAccountName] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Live expiry countdown timer
  useEffect(() => {
    if (step !== 'otp' || secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [step, secondsLeft]);

  const formatCountdown = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const resetToMobileStep = () => {
    setStep('mobile');
    setDemoOtp(null);
    setOtpInput('');
    setMatchedAccountName(null);
    setSecondsLeft(0);
    setError('');
  };

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    resetToMobileStep();
  };

  const handleRequestOtp = async (overrideMobile?: string, overrideMode?: 'login' | 'register') => {
    const targetMobile = (overrideMobile ?? mobile).trim();
    const targetMode = overrideMode ?? mode;
    if (overrideMobile) setMobile(overrideMobile);
    if (overrideMode) setMode(overrideMode);
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile: targetMobile, purpose: targetMode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not generate Demo OTP.');
      setDemoOtp(data.demoOtp);
      setMaskedMobile(data.maskedMobile || targetMobile);
      setMatchedAccountName(data.accountName || null);
      setOtpInput('');
      setSecondsLeft(Number(data.expiresInSeconds || 600));
      setStep('otp');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to generate OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleMobileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleRequestOtp();
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (secondsLeft <= 0) {
      setError(c.expiredMsg);
      return;
    }
    setError('');
    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'login'
          ? { mobile, otpCode: otpInput.trim() }
          : { mobile, otpCode: otpInput.trim(), preferredLanguage: lang };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Verification failed.');
      setStoredToken(data.token);
      onAuthenticated(data.user, data.token);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f8f4] flex flex-col">
      {/* Top Brand & Language Bar */}
      <header className="h-16 bg-white border-b border-[#dde7de] px-4 sm:px-8 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sprout className="w-6 h-6 text-[#1d6338]" />
          <span className="text-xl font-extrabold tracking-tight text-[#1d6338]">{c.brand}</span>
        </div>
        <select
          value={lang}
          onChange={(e) => onLanguageChange(e.target.value as AppLang)}
          aria-label={c.langAria}
          className="rounded-xl border border-[#c9d8cc] bg-white px-3 py-2 text-sm font-semibold text-[#1b3523]"
        >
          <option value="en">English</option>
          <option value="te">తెలుగు</option>
          <option value="hi">हिन्दी</option>
        </select>
      </header>

      {/* Main Split Card */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-5xl rounded-3xl overflow-hidden border border-[#d4e2d6] bg-white shadow-sm grid grid-cols-1 lg:grid-cols-12">
          {/* Left Hero Guide */}
          <div className="lg:col-span-5 relative bg-[#143721] text-white p-7 sm:p-9 flex flex-col justify-between min-h-[240px]">
            <AgroImage
              src="/src/assets/images/hero_farmland_1798553391593.jpg"
              alt="Green farmland fields in Andhra Pradesh"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0d2415]/95 via-[#13311e]/80 to-[#13311e]/60" />

            <div className="relative z-10 space-y-3">
              <h1 className="text-2xl sm:text-3xl font-bold leading-tight">{c.tagline}</h1>
              <p className="text-sm text-[#e1efe3] leading-relaxed">{c.subtitle}</p>
            </div>

            <div className="relative z-10 mt-8 space-y-3">
              <div className="flex items-center gap-3 text-sm text-white">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <span>1. {c.step1}</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-white">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <span>2. {c.step2}</span>
              </div>
              <div className="flex items-center gap-3 text-sm text-white">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                  <CalendarCheck2 className="w-4 h-4" />
                </div>
                <span>3. {c.step3}</span>
              </div>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="lg:col-span-7 p-6 sm:p-9 space-y-5 flex flex-col justify-center">
            {/* Simple Sign In / Register Tabs */}
            <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#eef4ef] p-1.5">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white text-[#1d6338] shadow-xs'
                    : 'text-[#48604f] hover:text-[#1d6338]'
                }`}
              >
                <LogIn className="w-4 h-4" />
                {c.signInTab}
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white text-[#1d6338] shadow-xs'
                    : 'text-[#48604f] hover:text-[#1d6338]'
                }`}
              >
                <UserPlus className="w-4 h-4" />
                {c.registerTab}
              </button>
            </div>

            {error && (
              <div
                data-testid="auth-error"
                className="rounded-xl bg-[#fee2e2] border border-[#f5c2c2] text-[#991b1b] px-4 py-3 text-sm"
              >
                {error}
              </div>
            )}

            {/* STEP 1: Enter Mobile Number ONLY (No Password / Email / Username) */}
            {step === 'mobile' && (
              <form onSubmit={handleMobileSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-[#2d4534] mb-1.5">
                    {c.mobileLabel}
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#6b8172] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      required
                      autoFocus
                      inputMode="numeric"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="9848000111"
                      data-testid="mobile-input"
                      className="w-full rounded-xl border border-[#c8d8cb] pl-10 pr-4 py-3.5 text-base font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1d6338]/30"
                    />
                  </div>
                  <p className="text-xs text-[#556b5c] mt-1.5 flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5 text-[#1d6338] shrink-0" />
                    {c.mobileHint}
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  data-testid="send-otp-btn"
                  className="w-full rounded-xl bg-[#1d6338] py-3.5 text-sm font-bold text-white hover:bg-[#17512d] disabled:opacity-60 transition cursor-pointer"
                >
                  {loading ? c.generatingOtp : c.getOtpBtn}
                </button>
              </form>
            )}

            {/* STEP 2: OTP Verification Screen */}
            {step === 'otp' && demoOtp && (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-[#16241b]">{c.otpScreenTitle}</h2>
                    <p className="text-xs text-[#54685a] mt-0.5 tabular-nums">
                      {c.otpSentTo} <strong>{maskedMobile}</strong>
                      {matchedAccountName ? ` · ${c.accountFound}: ${matchedAccountName}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={resetToMobileStep}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#cddccf] px-2.5 py-1.5 text-xs font-semibold text-[#1d6338] hover:bg-[#eef6f0] cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    {c.changeNumber}
                  </button>
                </div>

                {/* Clearly labeled Demo OTP box */}
                <div className="rounded-2xl border-2 border-dashed border-[#1d6338]/55 bg-[#eff7f1] p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      data-testid="demo-otp-label"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#1d6338] px-3 py-1 text-[11px] font-bold text-white"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {c.demoOtpBadge}
                    </span>
                    <span
                      data-testid="otp-countdown"
                      className={`inline-flex items-center gap-1 text-xs font-bold tabular-nums ${
                        secondsLeft <= 60 ? 'text-[#b91c1c]' : 'text-[#165b33]'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      {secondsLeft > 0 ? `${c.expiresIn} ${formatCountdown(secondsLeft)}` : c.expiredMsg}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div
                      data-testid="demo-otp-display"
                      className="text-3xl sm:text-4xl font-extrabold tracking-[0.26em] text-[#0f3d21] tabular-nums"
                    >
                      {demoOtp}
                    </div>
                    <button
                      type="button"
                      onClick={() => setOtpInput(demoOtp)}
                      data-testid="fill-otp-btn"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#1d6338] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#17512d] cursor-pointer shrink-0"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {c.autoFill}
                    </button>
                  </div>

                  <p className="text-[11px] text-[#3d5b46]">{c.demoOtpNote}</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2d4534] mb-1.5">
                    {c.enterOtpLabel}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    autoFocus
                    data-testid="otp-input"
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="w-full rounded-xl border border-[#1d6338] px-4 py-3 text-2xl font-extrabold tracking-[0.28em] text-center tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1d6338]/30"
                  />
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="submit"
                    disabled={loading || otpInput.length !== 6 || secondsLeft <= 0}
                    data-testid="verify-otp-btn"
                    className="flex-1 rounded-xl bg-[#1d6338] py-3.5 text-sm font-bold text-white hover:bg-[#17512d] disabled:opacity-60 transition cursor-pointer"
                  >
                    {loading
                      ? c.verifying
                      : mode === 'login'
                        ? c.verifyLoginBtn
                        : c.verifyRegisterBtn}
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleRequestOtp()}
                    data-testid="resend-otp-btn"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#c8d8cb] bg-white px-4 py-3 text-sm font-semibold text-[#1d6338] hover:bg-[#eef6f0] disabled:opacity-60 cursor-pointer shrink-0"
                  >
                    <RefreshCw className="w-4 h-4" />
                    {c.resendOtp}
                  </button>
                </div>
              </form>
            )}

            {/* Quick Demo Account Shortcuts */}
            {step === 'mobile' && mode === 'login' && (
              <div className="pt-4 border-t border-[#e7efe8] space-y-2">
                <p className="text-xs font-semibold text-[#4b6052]">{c.demoQuickTitle}</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleRequestOtp('9848000111', 'login')}
                    className="rounded-xl border border-[#cddccf] bg-[#f7faf7] px-3.5 py-2 text-xs font-semibold text-[#1d6338] hover:bg-[#e8f3ea] cursor-pointer"
                  >
                    {c.farmerBtn}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRequestOtp('9848000444', 'login')}
                    className="rounded-xl border border-[#cddccf] bg-[#f7faf7] px-3.5 py-2 text-xs font-semibold text-[#1d6338] hover:bg-[#e8f3ea] cursor-pointer"
                  >
                    {c.adminBtn}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
