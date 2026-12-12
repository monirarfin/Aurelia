import { useEffect, useRef, useState } from 'react';
import {
  OAuthProvider,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  signInWithPopup,
  type ConfirmationResult,
} from 'firebase/auth';
import { LocateFixed, Phone, ShieldCheck, Smartphone } from 'lucide-react';
import { COUNTRY_OPTIONS, detectCountryFromBrowser, type CountryOption } from '../data/countries';
import { HERO_LOUNGE_IMAGE } from '../data/seedCatalog';
import { auth, googleProvider } from '../firebase';
import { LANGUAGE_OPTIONS, type TranslationStrings } from '../i18n';
import type { AppLanguage } from '../types';

interface AuthGateProps {
  uiLanguage: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  t: TranslationStrings;
}

export function AuthGate({ uiLanguage, onChangeLanguage, t }: AuthGateProps) {
  const [selectedCountry, setSelectedCountry] = useState<CountryOption>(() =>
    detectCountryFromBrowser()
  );
  const [phoneLocal, setPhoneLocal] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [confirmation, setConfirmation] = useState<ConfirmationResult | null>(null);
  const [showPhoneForm, setShowPhoneForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [detectingLoc, setDetectingLoc] = useState(false);
  const [authError, setAuthError] = useState('');

  const recaptchaRef = useRef<RecaptchaVerifier | null>(null);

  useEffect(() => {
    return () => {
      recaptchaRef.current?.clear();
      recaptchaRef.current = null;
    };
  }, []);

  const handleDetectLocation = () => {
    setDetectingLoc(true);
    const detected = detectCountryFromBrowser();
    setSelectedCountry(detected);
    onChangeLanguage(detected.defaultLang);

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        () => {
          setDetectingLoc(false);
        },
        () => {
          setDetectingLoc(false);
        },
        { timeout: 4000 }
      );
    } else {
      setDetectingLoc(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleAppleSignIn = async () => {
    setBusy(true);
    setAuthError('');
    try {
      const appleProvider = new OAuthProvider('apple.com');
      appleProvider.addScope('email');
      appleProvider.addScope('name');
      await signInWithPopup(auth, appleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Apple Sign-In failed.';
      if (msg.includes('operation-not-allowed')) {
        setAuthError(
          'Enable Apple provider in Firebase Console → Authentication → Sign-in method to use Apple Sign-In.'
        );
      } else {
        setAuthError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = phoneLocal.replace(/\D/g, '').replace(/^0+/, '');
    if (cleaned.length < 6) {
      setAuthError('Enter a valid mobile number.');
      return;
    }
    const fullPhone = `${selectedCountry.dialCode}${cleaned}`;
    setBusy(true);
    setAuthError('');
    try {
      if (!recaptchaRef.current) {
        recaptchaRef.current = new RecaptchaVerifier(auth, 'phone-recaptcha-container', {
          size: 'invisible',
        });
      }
      const result = await signInWithPhoneNumber(auth, fullPhone, recaptchaRef.current);
      setConfirmation(result);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to send SMS code.';
      if (msg.includes('operation-not-allowed')) {
        setAuthError(
          'Enable Phone provider in Firebase Console → Authentication → Sign-in method to use mobile OTP.'
        );
      } else {
        setAuthError(msg);
      }
      recaptchaRef.current?.clear();
      recaptchaRef.current = null;
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmation || otpCode.trim().length < 4) return;
    setBusy(true);
    setAuthError('');
    try {
      await confirmation.confirm(otpCode.trim());
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Invalid verification code.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col">
      <header className="flex items-center justify-between gap-8 px-6 py-4 border-b border-[var(--border-hairline)]">
        <span className="font-display text-2xl font-bold tracking-tight whitespace-nowrap shrink-0 text-[var(--accent)]">
          {t.brandName}
        </span>
        <div className="flex items-center gap-1.5 shrink-0 overflow-x-auto">
          {LANGUAGE_OPTIONS.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => onChangeLanguage(lang.code)}
              className={`min-h-[36px] px-2.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                uiLanguage === lang.code
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {lang.nativeName}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-6">
          <h1 className="font-display text-4xl sm:text-5xl font-bold leading-tight [text-wrap:balance]">
            {t.heroTitle}
          </h1>
          <p className="text-base text-[var(--text-muted)] leading-relaxed max-w-xl">
            {t.heroSubtitle}
          </p>

          {authError && (
            <div className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-xl px-4 py-3">
              {authError}
            </div>
          )}

          <div className="space-y-3 max-w-md">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleGoogleSignIn()}
              className="w-full min-h-[48px] px-6 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {t.signInGoogle}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => void handleAppleSignIn()}
              className="w-full min-h-[48px] px-6 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold text-sm hover:border-[var(--accent)] transition-colors disabled:opacity-50"
            >
              {t.signInApple}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => setShowPhoneForm((p) => !p)}
              className="w-full min-h-[48px] px-6 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)] font-medium text-sm inline-flex items-center justify-center gap-2 hover:border-[var(--accent)] transition-colors"
            >
              <Smartphone className="w-4 h-4 text-[var(--accent)]" />
              <span>{t.signInPhone}</span>
            </button>
          </div>

          {showPhoneForm && (
            <div className="max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-[var(--text-muted)]">
                  {selectedCountry.name} ({selectedCountry.dialCode})
                </span>
                <button
                  type="button"
                  onClick={handleDetectLocation}
                  disabled={detectingLoc}
                  className="text-xs text-[var(--accent)] inline-flex items-center gap-1 hover:underline"
                >
                  <LocateFixed className="w-3.5 h-3.5" />
                  <span>{t.detectLocation}</span>
                </button>
              </div>

              {!confirmation ? (
                <form onSubmit={handleSendOtp} className="space-y-3">
                  <div className="flex gap-2">
                    <select
                      value={selectedCountry.code}
                      onChange={(e) => {
                        const found = COUNTRY_OPTIONS.find((c) => c.code === e.target.value);
                        if (found) setSelectedCountry(found);
                      }}
                      className="min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-2.5 text-xs font-mono-num"
                    >
                      {COUNTRY_OPTIONS.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.code} {c.dialCode}
                        </option>
                      ))}
                    </select>
                    <input
                      type="tel"
                      required
                      value={phoneLocal}
                      onChange={(e) => setPhoneLocal(e.target.value)}
                      placeholder={t.phonePlaceholder}
                      className="flex-1 min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm font-mono-num"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full min-h-[44px] rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold inline-flex items-center justify-center gap-2"
                  >
                    <Phone className="w-4 h-4" />
                    <span>{t.sendOtp}</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-3">
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    maxLength={6}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    placeholder={t.otpPlaceholder}
                    className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm font-mono-num text-center tracking-widest"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full min-h-[44px] rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold inline-flex items-center justify-center gap-2"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{t.verifyOtp}</span>
                  </button>
                </form>
              )}
              <div id="phone-recaptcha-container" />
            </div>
          )}

          <div className="pt-2 border-t border-[var(--border-hairline)] flex flex-wrap gap-x-6 gap-y-2 text-xs text-[var(--text-muted)]">
            <span>Google · Apple · Country Mobile OTP</span>
            <span aria-hidden="true">·</span>
            <span>2-Minute Free Welcome Video Call</span>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="relative rounded-3xl overflow-hidden border border-[var(--border-hairline)] aspect-[16/10] bg-[var(--bg-surface)]">
            <img
              src={HERO_LOUNGE_IMAGE}
              alt="Aurelia Live Private Lounge"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4 text-white">
              <div>
                <p className="font-display text-2xl font-semibold">Aria · Layla · Meera · Zoya</p>
                <p className="text-xs text-white/75 mt-0.5">
                  Verified Creators · Live Translation Enabled
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
