import { useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Crown,
  Flame,
  Gem,
  Hexagon,
  Info,
  Shield,
  Sparkles,
} from 'lucide-react';
import {
  computeWealthFromNumbers,
  getUserWealthStatus,
  WEALTH_TIERS,
  type WealthTier,
} from '../data/wealthTiers';
import type { TranslationStrings } from '../i18n';
import type { AppLanguage, UserProfile } from '../types';

function formatCompactCoins(n: number): string {
  if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
  if (n >= 1000) return `${Math.round(n / 100) / 10}K`;
  return String(n);
}

function TierIcon({ level, className }: { level: number; className: string }) {
  switch (level) {
    case 1:
      return <Award className={className} />;
    case 2:
      return <Shield className={className} />;
    case 3:
      return <Crown className={className} />;
    case 4:
      return <Gem className={className} />;
    case 5:
      return <Sparkles className={className} />;
    case 6:
      return <Flame className={className} />;
    case 7:
      return <Hexagon className={className} />;
    case 8:
    default:
      return <Crown className={className} />;
  }
}

interface EliteBadgeProps {
  profile?: Pick<
    UserProfile,
    'totalCoinsSpent' | 'totalCoinsPurchased' | 'totalGiftsSentCoins'
  > | null;
  wealthCoins?: number;
  lang: AppLanguage;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showScore?: boolean;
}

export function EliteBadge({
  profile,
  wealthCoins,
  lang,
  size = 'sm',
  showScore = false,
}: EliteBadgeProps) {
  const status =
    typeof wealthCoins === 'number'
      ? computeWealthFromNumbers(wealthCoins, wealthCoins, 0)
      : profile
        ? getUserWealthStatus(profile)
        : null;

  const tier: WealthTier | null = status?.currentTier || null;
  if (!tier || !status) return null;

  const sizeClasses =
    size === 'xs'
      ? 'px-1.5 py-0.5 text-[10px] gap-1 rounded-md'
      : size === 'sm'
        ? 'px-2 py-0.5 text-[11px] gap-1 rounded-lg'
        : size === 'md'
          ? 'px-2.5 py-1 text-xs gap-1.5 rounded-lg'
          : 'px-3.5 py-1.5 text-sm gap-2 rounded-xl';

  const iconSize =
    size === 'xs'
      ? 'w-2.5 h-2.5'
      : size === 'sm'
        ? 'w-3 h-3'
        : size === 'md'
          ? 'w-3.5 h-3.5'
          : 'w-4 h-4';

  return (
    <span
      title={`${tier.names[lang]} (${tier.perks[lang]})`}
      className={`inline-flex items-center font-semibold border shadow-sm whitespace-nowrap shrink-0 ${sizeClasses} ${tier.badgeBgClass} ${tier.badgeTextClass} ${tier.badgeBorderClass} ${
        tier.level >= 7 ? tier.ringClass : ''
      }`}
    >
      <TierIcon level={tier.level} className={`${iconSize} shrink-0`} />
      <span>
        Lv.{tier.level} · {tier.names[lang]}
      </span>
      {showScore && status.wealthScore > 0 && (
        <span className="font-mono-num opacity-85">
          · {formatCompactCoins(status.wealthScore)}
        </span>
      )}
    </span>
  );
}

interface WealthPrestigePanelProps {
  profile: Pick<
    UserProfile,
    'totalCoinsSpent' | 'totalCoinsPurchased' | 'totalGiftsSentCoins'
  >;
  lang: AppLanguage;
  t: TranslationStrings;
  compact?: boolean;
  defaultShowRules?: boolean;
}

export function WealthPrestigePanel({
  profile,
  lang,
  t,
  compact = false,
  defaultShowRules = false,
}: WealthPrestigePanelProps) {
  const [showRules, setShowRules] = useState(defaultShowRules);
  const status = getUserWealthStatus(profile);
  const current = status.currentTier;
  const isMaxed = current?.level === WEALTH_TIERS[WEALTH_TIERS.length - 1].level;

  return (
    <div
      className={`rounded-2xl border bg-[var(--bg-elevated)]/80 ${
        current && current.level >= 7
          ? `${current.badgeBorderClass} ${current.ringClass}`
          : 'border-[var(--border-hairline)]'
      } ${compact ? 'p-4 space-y-3' : 'p-5 space-y-4'}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-1 min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {t.wealthStatusTitle}
          </p>
          {current ? (
            <div className="flex flex-wrap items-center gap-2">
              <EliteBadge profile={profile} lang={lang} size={compact ? 'sm' : 'md'} />
              <span className="text-xs text-[var(--text-muted)]">{current.perks[lang]}</span>
            </div>
          ) : (
            <p className="text-xs text-[var(--text-muted)]">{t.noEliteBadgeYet}</p>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowRules((prev) => !prev)}
          className="min-h-[40px] px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--accent)] text-xs font-medium inline-flex items-center gap-1.5 shrink-0"
        >
          <Info className="w-3.5 h-3.5 text-[var(--accent)]" />
          <span>{t.viewBadgeRules}</span>
          {showRules ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* 3-Stat Wealth Ledger */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-2.5">
          <p className="text-[11px] text-[var(--text-muted)] truncate">{t.coinsSpentStat}</p>
          <p className="text-sm sm:text-base font-bold font-mono-num text-[var(--accent)] mt-0.5">
            {status.totalSpent.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-2.5">
          <p className="text-[11px] text-[var(--text-muted)] truncate">{t.giftsSentStat}</p>
          <p className="text-sm sm:text-base font-bold font-mono-num text-[var(--text-primary)] mt-0.5">
            {status.totalGifted.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-2.5">
          <p className="text-[11px] text-[var(--text-muted)] truncate">{t.coinsBoughtStat}</p>
          <p className="text-sm sm:text-base font-bold font-mono-num text-[var(--text-primary)] mt-0.5">
            {status.totalPurchased.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Progress Bar Toward Next Elite Tier */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          {isMaxed ? (
            <span className="font-semibold text-cyan-300">{t.maxTierReached}</span>
          ) : (
            <span className="text-[var(--text-muted)]">
              {t.nextBadgeLabel}:{' '}
              <strong className="text-[var(--text-primary)]">
                Lv.{status.nextTier.level} {status.nextTier.names[lang]}
              </strong>
            </span>
          )}
          <span className="font-mono-num text-[var(--accent)]">
            {isMaxed
              ? '100%'
              : `${status.coinsToNext.toLocaleString()} ${t.coinsNeededLabel}`}
          </span>
        </div>

        <div className="h-2 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${status.progressPercent}%`,
              background: isMaxed
                ? 'linear-gradient(90deg, #22D3EE, #E879F9, #F5C542)'
                : current?.accentHex || '#F5C542',
            }}
          />
        </div>
      </div>

      {/* Expandable Rules & All 8 Elite Tiers */}
      {showRules && (
        <div className="pt-3 border-t border-[var(--border-hairline)] space-y-3">
          <div>
            <h4 className="text-xs font-semibold text-[var(--text-primary)]">
              {t.wealthRulesTitle}
            </h4>
            <p className="text-xs text-[var(--text-muted)] mt-1 leading-relaxed">
              {t.wealthRuleSummary}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {WEALTH_TIERS.map((tier) => {
              const unlocked = tier.requireSpend
                ? status.totalSpent >= tier.minCoins
                : status.totalSpent >= tier.minCoins ||
                  status.totalPurchased >= tier.minCoins;
              const isCurrent = current?.id === tier.id;
              return (
                <div
                  key={tier.id}
                  className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 text-xs ${
                    isCurrent
                      ? `${tier.badgeBorderClass} bg-[var(--bg-surface)] ${tier.ringClass}`
                      : unlocked
                        ? 'border-emerald-500/35 bg-[var(--bg-surface)]/80'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]/40 opacity-80'
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          unlocked ? tier.badgeTextClass : 'text-[var(--text-primary)]'
                        }`}
                      >
                        <TierIcon level={tier.level} className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          Lv.{tier.level} · {tier.names[lang]}
                        </span>
                      </span>
                      {unlocked && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      )}
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] truncate">
                      {tier.perks[lang]}
                    </p>
                  </div>
                  <span className="font-mono-num font-bold text-[11px] text-[var(--accent)] shrink-0">
                    {tier.minCoins.toLocaleString()}+
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
