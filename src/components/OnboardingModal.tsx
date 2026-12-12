import { useState } from 'react';
import { LocateFixed, Sparkles } from 'lucide-react';
import { COUNTRY_OPTIONS, detectCountryFromBrowser } from '../data/countries';
import type { TranslationStrings } from '../i18n';

interface OnboardingModalProps {
  initialName: string;
  t: TranslationStrings;
  onComplete: (payload: {
    displayName: string;
    gender: 'male' | 'female';
    country: string;
  }) => Promise<void>;
}

export function OnboardingModal({ initialName, t, onComplete }: OnboardingModalProps) {
  const [displayName, setDisplayName] = useState(initialName === 'Guest Member' ? '' : initialName);
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [country, setCountry] = useState(() => detectCountryFromBrowser().name);
  const [detecting, setDetecting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleDetectCountry = () => {
    setDetecting(true);
    const detected = detectCountryFromBrowser();
    setCountry(detected.name);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        () => setDetecting(false),
        () => setDetecting(false),
        { timeout: 3500 }
      );
    } else {
      setDetecting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      setErrorMsg('Please enter your name.');
      return;
    }
    setSaving(true);
    setErrorMsg('');
    try {
      await onComplete({
        displayName: displayName.trim().slice(0, 60),
        gender,
        country,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save setup.');
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="max-w-md w-full rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-5 shadow-2xl"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-[var(--accent)] font-semibold">
            <Sparkles className="w-4 h-4" />
            <span>{t.incomingCallBadge}</span>
          </div>
          <h2 className="font-display text-3xl font-bold">{t.onboardingTitle}</h2>
          <p className="text-xs text-[var(--text-muted)]">{t.onboardingSubtitle}</p>
        </div>

        {errorMsg && (
          <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3 py-2">
            {errorMsg}
          </p>
        )}

        <label className="block space-y-1.5 text-xs text-[var(--text-muted)]">
          <span>{t.yourName}</span>
          <input
            type="text"
            required
            maxLength={60}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder={t.yourName}
            className="w-full min-h-[46px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3.5 text-sm text-[var(--text-primary)]"
          />
        </label>

        <div className="space-y-1.5 text-xs text-[var(--text-muted)]">
          <span>{t.selectGender}</span>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setGender('male')}
              className={`min-h-[46px] rounded-xl border text-xs font-semibold transition-colors ${
                gender === 'male'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
              }`}
            >
              {t.genderMale}
            </button>
            <button
              type="button"
              onClick={() => setGender('female')}
              className={`min-h-[46px] rounded-xl border text-xs font-semibold transition-colors ${
                gender === 'female'
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
              }`}
            >
              {t.genderFemale}
            </button>
          </div>
        </div>

        <div className="space-y-1.5 text-xs text-[var(--text-muted)]">
          <div className="flex items-center justify-between">
            <span>{t.selectLocation}</span>
            <button
              type="button"
              onClick={handleDetectCountry}
              disabled={detecting}
              className="text-[var(--accent)] inline-flex items-center gap-1 hover:underline"
            >
              <LocateFixed className="w-3.5 h-3.5" />
              <span>{t.detectLocation}</span>
            </button>
          </div>
          <select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="w-full min-h-[46px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3.5 text-sm text-[var(--text-primary)]"
          >
            {COUNTRY_OPTIONS.map((c) => (
              <option key={c.code} value={c.name}>
                {c.name} ({c.dialCode})
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full min-h-[48px] rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
        >
          {saving ? 'Connecting...' : t.completeSetup}
        </button>
      </form>
    </div>
  );
}
