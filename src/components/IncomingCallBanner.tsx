import { PhoneOff, ShieldCheck, Video } from 'lucide-react';
import type { TranslationStrings } from '../i18n';
import type { UserProfile } from '../types';

interface IncomingCallBannerProps {
  caller: UserProfile;
  t: TranslationStrings;
  onAccept: () => void;
  onDecline: () => void;
}

export function IncomingCallBanner({
  caller,
  t,
  onAccept,
  onDecline,
}: IncomingCallBannerProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="max-w-sm w-full rounded-3xl border border-[var(--accent)]/40 bg-[#12131A] text-white p-6 text-center space-y-6 shadow-2xl">
        <p className="text-xs font-semibold text-[var(--accent)]">{t.incomingCallBadge}</p>

        <div className="relative mx-auto w-32 h-32">
          <img
            src={caller.avatarUrl}
            alt={caller.displayName}
            referrerPolicy="no-referrer"
            className="w-32 h-32 rounded-full object-cover border-2 border-[var(--accent)]"
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-center gap-1.5">
            <h3 className="font-display text-3xl font-bold">{caller.displayName}</h3>
            {caller.isVerified && <ShieldCheck className="w-5 h-5 text-[var(--accent)]" />}
          </div>
          <p className="text-xs text-white/70">
            {caller.spokenLanguage.toUpperCase()} · {caller.bio}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            type="button"
            onClick={onDecline}
            className="min-h-[48px] rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <PhoneOff className="w-4 h-4" />
            <span>{t.declineCall}</span>
          </button>
          <button
            type="button"
            onClick={onAccept}
            className="min-h-[48px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Video className="w-4 h-4" />
            <span>{t.acceptCall}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
