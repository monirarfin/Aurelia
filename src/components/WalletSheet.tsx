import { useState } from 'react';
import { ArrowUpRight, CheckCircle2, Coins, TrendingUp } from 'lucide-react';
import type { TranslationStrings } from '../i18n';
import { createCoinCheckoutOrder, verifyCoinCheckoutOrder } from '../services/api';
import type { CoinPackage, LedgerTransaction, PlatformConfig, UserPrivate, UserProfile } from '../types';
import { WealthPrestigePanel } from './EliteBadge';

interface WalletSheetProps {
  profile: UserProfile;
  privateData: UserPrivate;
  packages: CoinPackage[];
  transactions: LedgerTransaction[];
  platformConfig: PlatformConfig;
  t: TranslationStrings;
  onCreditCoins: (coins: number, packageLabel: string) => Promise<void>;
}

export function WalletSheet({
  profile,
  privateData,
  packages,
  transactions,
  platformConfig,
  t,
  onCreditCoins,
}: WalletSheetProps) {
  const [selectedPack, setSelectedPack] = useState<CoinPackage | null>(null);
  const [pendingOrder, setPendingOrder] = useState<{
    orderId: string;
    orderToken: string;
    totalCoins: number;
    externalCheckoutUrl: string;
    label: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handlePrepareExternalCheckout = async (pack: CoinPackage) => {
    setSelectedPack(pack);
    setLoading(true);
    setErrorMsg('');
    setStatusMessage('');
    try {
      const order = await createCoinCheckoutOrder({
        packageId: pack.id,
        coins: pack.coins,
        bonusCoins: pack.bonusCoins,
        priceUsd: pack.priceUsd,
        checkoutBaseUrl: platformConfig.thirdPartyCheckoutUrl,
      });
      setPendingOrder({ ...order, label: pack.label });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to start checkout.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyReturn = async () => {
    if (!pendingOrder) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const verified = await verifyCoinCheckoutOrder(pendingOrder.orderToken);
      if (verified.verified) {
        await onCreditCoins(verified.totalCoinsCredited, pendingOrder.label);
        setStatusMessage(`+${verified.totalCoinsCredited} ${t.coins} credited to your wallet.`);
        setPendingOrder(null);
        setSelectedPack(null);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Wallet KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>{t.coins}</span>
            <Coins className="w-4 h-4 text-[var(--accent)]" />
          </div>
          <p className="text-3xl font-bold font-mono-num mt-2 text-[var(--accent)]">
            {privateData.coinBalance}
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            {profile.role === 'male' ? 'Caller Balance' : 'Available Wallet'}
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>{t.creatorEarnings}</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-3xl font-bold font-mono-num mt-2">{privateData.earningsCoins}</p>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            {t.commissionRate}: {platformConfig.femaleCommissionPercent}%
          </p>
        </div>

        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>{t.minutesEarned}</span>
          </div>
          <p className="text-3xl font-bold font-mono-num mt-2">{privateData.totalMinutesEarned}</p>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Video {platformConfig.baseVideoCoinsPerMin} · Voice {platformConfig.baseVoiceCoinsPerMin} {t.coinsPerMin}
          </p>
        </div>
      </div>

      {statusMessage && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {errorMsg}
        </div>
      )}

      <WealthPrestigePanel
        profile={profile}
        lang={profile.uiLanguage}
        t={t}
        compact
      />

      {/* Third-Party Coin Purchase Packages */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h3 className="font-display text-2xl font-semibold">{t.buyCoins}</h3>
            <p className="text-xs text-[var(--text-muted)] mt-1">{t.buyCoinsExternalDesc}</p>
          </div>
          <span className="text-xs font-mono-num text-[var(--text-muted)] truncate max-w-xs">
            {platformConfig.thirdPartyCheckoutUrl}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {packages.filter((p) => p.active).map((pack) => {
            const isSelected = selectedPack?.id === pack.id;
            return (
              <button
                key={pack.id}
                type="button"
                onClick={() => void handlePrepareExternalCheckout(pack)}
                disabled={loading}
                className={`text-left rounded-2xl border p-4 transition-colors min-h-[112px] flex flex-col justify-between ${
                  isSelected
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-[var(--accent)]/50'
                }`}
              >
                <div>
                  <p className="text-xs text-[var(--text-muted)]">{pack.label}</p>
                  <p className="text-xl font-bold font-mono-num mt-1">
                    {pack.coins}
                    {pack.bonusCoins > 0 && (
                      <span className="text-xs text-[var(--accent)] ml-1">+{pack.bonusCoins}</span>
                    )}
                  </p>
                </div>
                <p className="text-sm font-semibold font-mono-num text-[var(--accent)] mt-3">
                  ${pack.priceUsd.toFixed(2)}
                </p>
              </button>
            );
          })}
        </div>

        {pendingOrder && (
          <div className="rounded-2xl border border-[var(--accent)]/40 bg-[var(--bg-elevated)] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="text-xs space-y-1">
              <p className="font-semibold text-sm">
                Order {pendingOrder.orderId} · {pendingOrder.totalCoins} {t.coins}
              </p>
              <p className="text-[var(--text-muted)]">
                Complete checkout on the external site, then confirm payment return below.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={pendingOrder.externalCheckoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 rounded-xl border border-[var(--accent)] text-[var(--accent)] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <span>{t.proceedCheckout}</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={() => void handleVerifyReturn()}
                disabled={loading}
                className="min-h-[44px] px-4 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold whitespace-nowrap"
              >
                {t.confirmPaymentReturn}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Recent Ledger */}
      <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-3">
        <h3 className="font-display text-xl font-semibold">{t.recentLedger}</h3>
        {transactions.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)] py-4">{t.noDataYet}</p>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)]">
            {transactions.map((tx) => (
              <div key={tx.id} className="py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{tx.description}</p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {tx.type.replace('_', ' ')}
                    {tx.counterpartyName ? ` · ${tx.counterpartyName}` : ''}
                  </p>
                </div>
                <span
                  className={`text-sm font-mono-num font-semibold shrink-0 ${
                    tx.amountCoins >= 0 ? 'text-emerald-400' : 'text-[var(--text-primary)]'
                  }`}
                >
                  {tx.amountCoins >= 0 ? `+${tx.amountCoins}` : tx.amountCoins}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
