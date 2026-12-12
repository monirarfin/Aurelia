import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Cpu,
  Gift,
  ListChecks,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import type { TranslationStrings } from '../i18n';
import { listElevenLabsVoices, saveAdminIntegrations } from '../services/api';
import type {
  CallSession,
  CoinPackage,
  GiftItem,
  LedgerTransaction,
  PlatformConfig,
  VerificationRequest,
} from '../types';

type AdminTab = 'pricing' | 'engine' | 'kyc' | 'catalog' | 'logs';

interface AdminConsoleProps {
  config: PlatformConfig;
  verifications: VerificationRequest[];
  gifts: GiftItem[];
  packages: CoinPackage[];
  calls: CallSession[];
  transactions: LedgerTransaction[];
  t: TranslationStrings;
  onSaveConfig: (next: PlatformConfig) => Promise<void>;
  onReviewVerification: (req: VerificationRequest, decision: 'approved' | 'rejected') => Promise<void>;
  onUpsertGift: (gift: Omit<GiftItem, 'updatedAt'>) => Promise<void>;
  onUpsertPackage: (pack: Omit<CoinPackage, 'updatedAt'>) => Promise<void>;
  onSeedDefaults: () => Promise<void>;
}

export function AdminConsole({
  config,
  verifications,
  gifts,
  packages,
  calls,
  transactions,
  t,
  onSaveConfig,
  onReviewVerification,
  onUpsertGift,
  onUpsertPackage,
  onSeedDefaults,
}: AdminConsoleProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('pricing');
  const [draft, setDraft] = useState<PlatformConfig>(config);

  useEffect(() => {
    setDraft(config);
  }, [config]);
  const [agoraCertificateInput, setAgoraCertificateInput] = useState('');
  const [elevenLabsKeyInput, setElevenLabsKeyInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [voices, setVoices] = useState<Array<{ voiceId: string; name: string; category: string }>>([]);

  // New gift / package drafts
  const [newGiftName, setNewGiftName] = useState('');
  const [newGiftCoins, setNewGiftCoins] = useState(100);
  const [newGiftTier, setNewGiftTier] = useState<'rose' | 'crown' | 'diamond' | 'yacht'>('crown');
  const [newPackLabel, setNewPackLabel] = useState('');
  const [newPackCoins, setNewPackCoins] = useState(500);
  const [newPackBonus, setNewPackBonus] = useState(50);
  const [newPackUsd, setNewPackUsd] = useState(9.99);

  const handleSavePricing = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice('');
    setErrorMsg('');
    try {
      await onSaveConfig({
        ...draft,
        baseVideoCoinsPerMin: Math.max(1, Number(draft.baseVideoCoinsPerMin) || 50),
        baseVoiceCoinsPerMin: Math.max(1, Number(draft.baseVoiceCoinsPerMin) || 30),
        translationExtraCoinsPerMin: Math.max(0, Number(draft.translationExtraCoinsPerMin) || 20),
        femaleCommissionPercent: Math.min(100, Math.max(0, Number(draft.femaleCommissionPercent) || 60)),
      });
      setNotice('Pricing, live translation surcharge, and checkout settings saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save pricing.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEngines = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice('');
    setErrorMsg('');
    try {
      const status = await saveAdminIntegrations({
        agoraAppId: draft.agoraAppId,
        agoraAppCertificate: agoraCertificateInput || undefined,
        elevenLabsApiKey: elevenLabsKeyInput || undefined,
      });

      await onSaveConfig({
        ...draft,
        agoraAppId: status.agoraAppId || draft.agoraAppId,
        hasAgoraCertificate: status.hasAgoraCertificate,
        hasElevenLabsKey: status.hasElevenLabsKey,
      });

      setAgoraCertificateInput('');
      setElevenLabsKeyInput('');
      setNotice('Agora SDK & ElevenLabs engine configuration updated securely on server.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update engine config.');
    } finally {
      setSaving(false);
    }
  };

  const loadElevenVoices = async () => {
    const res = await listElevenLabsVoices();
    setVoices(res.voices);
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof Sliders }> = [
    { id: 'pricing', label: t.adminPricingTab, icon: Coins },
    { id: 'engine', label: t.adminEngineTab, icon: Cpu },
    { id: 'kyc', label: t.adminKycTab, icon: ShieldCheck },
    { id: 'catalog', label: t.adminCatalogTab, icon: Gift },
    { id: 'logs', label: t.adminLogsTab, icon: ListChecks },
  ];

  return (
    <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[600px]">
      {/* Sidebar */}
      <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-[var(--border-hairline)] p-4 space-y-2 bg-[var(--bg-elevated)]/40">
        <div className="px-2 pb-3 border-b border-[var(--border-hairline)]">
          <h2 className="font-display text-xl font-semibold">{t.adminConsoleTitle}</h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">Backend Governance & Economics</p>
        </div>
        <nav className="flex lg:flex-col gap-1 overflow-x-auto py-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center gap-2.5 whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="pt-3 border-t border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={() => void onSeedDefaults()}
            className="w-full min-h-[40px] rounded-xl border border-[var(--border-hairline)] hover:border-[var(--accent)] text-xs font-medium px-3 transition-colors"
          >
            Sync Default Catalog
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="lg:col-span-9 p-5 sm:p-6 space-y-5 overflow-x-auto">
        {notice && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}
        {errorMsg && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
            {errorMsg}
          </div>
        )}

        {activeTab === 'pricing' && (
          <form onSubmit={handleSavePricing} className="space-y-5 max-w-2xl">
            <div>
              <h3 className="font-display text-2xl font-semibold">Per-Minute Rates, Translation Surcharge & Checkout</h3>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Control base video/voice coin rates, extra coins/min billed when a user activates Live Translation, Female host commission %, and the external coin purchase portal.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1.5 text-xs text-[var(--text-muted)]">
                <span>Base Video Call (coins/min)</span>
                <input
                  type="number"
                  min={1}
                  max={5000}
                  value={draft.baseVideoCoinsPerMin}
                  onChange={(e) => setDraft({ ...draft, baseVideoCoinsPerMin: Number(e.target.value) })}
                  className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm font-mono-num text-[var(--text-primary)]"
                />
              </label>

              <label className="space-y-1.5 text-xs text-[var(--text-muted)]">
                <span>Base Voice Call (coins/min)</span>
                <input
                  type="number"
                  min={1}
                  max={5000}
                  value={draft.baseVoiceCoinsPerMin}
                  onChange={(e) => setDraft({ ...draft, baseVoiceCoinsPerMin: Number(e.target.value) })}
                  className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm font-mono-num text-[var(--text-primary)]"
                />
              </label>

              <label className="space-y-1.5 text-xs text-[var(--text-muted)]">
                <span>Live Translation Extra Surcharge (coins/min)</span>
                <input
                  type="number"
                  min={0}
                  max={5000}
                  value={draft.translationExtraCoinsPerMin}
                  onChange={(e) => setDraft({ ...draft, translationExtraCoinsPerMin: Number(e.target.value) })}
                  className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--accent)]/40 px-3 text-sm font-mono-num text-[var(--accent)]"
                />
              </label>

              <label className="space-y-1.5 text-xs text-[var(--text-muted)]">
                <span>Female Host Commission (%)</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={draft.femaleCommissionPercent}
                  onChange={(e) => setDraft({ ...draft, femaleCommissionPercent: Number(e.target.value) })}
                  className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm font-mono-num text-[var(--text-primary)]"
                />
              </label>
            </div>

            <label className="block space-y-1.5 text-xs text-[var(--text-muted)]">
              <span>Third-Party Coin Checkout Website URL</span>
              <input
                type="url"
                required
                value={draft.thirdPartyCheckoutUrl}
                onChange={(e) => setDraft({ ...draft, thirdPartyCheckoutUrl: e.target.value })}
                className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm font-mono-num text-[var(--text-primary)]"
              />
            </label>

            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-6 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold"
            >
              {saving ? 'Saving...' : t.saveSettings}
            </button>
          </form>
        )}

        {activeTab === 'engine' && (
          <form onSubmit={handleSaveEngines} className="space-y-6 max-w-2xl">
            <div>
              <h3 className="font-display text-2xl font-semibold">Agora SD-RTN & ElevenLabs Voice Engine</h3>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Configure high-concurrency Agora RTC scaling for millions of concurrent calls and ElevenLabs real-time voice cloning. Credentials remain write-only on the server.
              </p>
            </div>

            <div className="space-y-4 rounded-2xl border border-[var(--border-hairline)] p-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold">Agora RTC Backend Configuration</h4>
                <span className="text-xs font-mono-num text-[var(--accent)]">
                  Certificate: {config.hasAgoraCertificate ? 'Configured' : 'Not Set'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 text-xs text-[var(--text-muted)]">
                  <span>Agora App ID</span>
                  <input
                    type="text"
                    value={draft.agoraAppId}
                    onChange={(e) => setDraft({ ...draft, agoraAppId: e.target.value })}
                    placeholder="32-char Agora App ID"
                    className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm font-mono-num text-[var(--text-primary)]"
                  />
                </label>

                <label className="space-y-1 text-xs text-[var(--text-muted)]">
                  <span>Agora App Certificate (Write-Only)</span>
                  <input
                    type="password"
                    value={agoraCertificateInput}
                    onChange={(e) => setAgoraCertificateInput(e.target.value)}
                    placeholder={config.hasAgoraCertificate ? '•••••••• (saved on server)' : 'Paste App Certificate'}
                    className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm font-mono-num text-[var(--text-primary)]"
                  />
                </label>

                <label className="space-y-1 text-xs text-[var(--text-muted)]">
                  <span>Video Codec</span>
                  <select
                    value={draft.agoraCodec}
                    onChange={(e) => setDraft({ ...draft, agoraCodec: e.target.value as 'vp8' | 'h264' | 'vp9' })}
                    className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm text-[var(--text-primary)]"
                  >
                    <option value="vp8">VP8 (Adaptive P2P)</option>
                    <option value="h264">H.264 (Hardware Accelerated)</option>
                    <option value="vp9">VP9 (High Efficiency)</option>
                  </select>
                </label>

                <label className="space-y-1 text-xs text-[var(--text-muted)]">
                  <span>Edge Routing Region</span>
                  <select
                    value={draft.agoraRegion}
                    onChange={(e) => setDraft({ ...draft, agoraRegion: e.target.value })}
                    className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm text-[var(--text-primary)]"
                  >
                    <option value="GLOBAL">Global SD-RTN Auto-Mesh</option>
                    <option value="AP">Asia Pacific Priority</option>
                    <option value="EU">Europe Priority</option>
                    <option value="NA">North America Priority</option>
                  </select>
                </label>
              </div>

              <label className="flex items-center gap-3 text-xs cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={draft.agoraDualStream}
                  onChange={(e) => setDraft({ ...draft, agoraDualStream: e.target.checked })}
                  className="w-4 h-4 accent-[var(--accent)]"
                />
                <span>Enable Dual-Stream Adaptive Bitrate (anti-freeze scaling for millions of concurrent sessions)</span>
              </label>
            </div>

            <div className="space-y-4 rounded-2xl border border-[var(--border-hairline)] p-4">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold">ElevenLabs Voice Cloning Engine</h4>
                <span className="text-xs font-mono-num text-[var(--accent)]">
                  API Key: {config.hasElevenLabsKey ? 'Configured' : 'Not Set'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 text-xs text-[var(--text-muted)] sm:col-span-2">
                  <span>ElevenLabs API Key (Write-Only)</span>
                  <input
                    type="password"
                    value={elevenLabsKeyInput}
                    onChange={(e) => setElevenLabsKeyInput(e.target.value)}
                    placeholder={config.hasElevenLabsKey ? '•••••••• (saved on server)' : 'Paste xi-api-key'}
                    className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm font-mono-num text-[var(--text-primary)]"
                  />
                </label>

                <label className="space-y-1 text-xs text-[var(--text-muted)]">
                  <span>Synthesis Model</span>
                  <select
                    value={draft.elevenLabsModelId}
                    onChange={(e) => setDraft({ ...draft, elevenLabsModelId: e.target.value })}
                    className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm text-[var(--text-primary)]"
                  >
                    <option value="eleven_multilingual_v2">eleven_multilingual_v2 (High Realism)</option>
                    <option value="eleven_flash_v2_5">eleven_flash_v2_5 (Ultra-Low Latency)</option>
                  </select>
                </label>

                <label className="space-y-1 text-xs text-[var(--text-muted)]">
                  <span>Streaming Latency Tier (0–4)</span>
                  <input
                    type="number"
                    min={0}
                    max={4}
                    value={draft.elevenLabsLatencyTier}
                    onChange={(e) => setDraft({ ...draft, elevenLabsLatencyTier: Number(e.target.value) })}
                    className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm font-mono-num text-[var(--text-primary)]"
                  />
                </label>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => void loadElevenVoices()}
                  className="min-h-[40px] px-4 rounded-xl border border-[var(--border-hairline)] text-xs font-medium hover:border-[var(--accent)]"
                >
                  Inspect Cloned Voices
                </button>
                {voices.length > 0 && (
                  <span className="text-xs text-[var(--text-muted)] font-mono-num">
                    {voices.length} voices loaded
                  </span>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-6 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold"
            >
              {saving ? 'Saving...' : t.saveSettings}
            </button>
          </form>
        )}

        {activeTab === 'kyc' && (
          <div className="space-y-4">
            <h3 className="font-display text-2xl font-semibold">{t.adminKycTab}</h3>
            {verifications.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">{t.noDataYet}</p>
            ) : (
              <div className="divide-y divide-[var(--border-hairline)]">
                {verifications.map((req) => (
                  <div
                    key={req.id}
                    className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-semibold">{req.fullName}</p>
                      <p className="text-xs text-[var(--text-muted)] font-mono-num">
                        {req.documentType} · {req.documentRef} · Status: {req.status}
                      </p>
                      {req.selfieNote && <p className="text-xs text-[var(--text-muted)]">{req.selfieNote}</p>}
                    </div>

                    {req.status === 'pending' && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => void onReviewVerification(req, 'approved')}
                          className="min-h-[40px] px-4 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                        >
                          {t.approve}
                        </button>
                        <button
                          type="button"
                          onClick={() => void onReviewVerification(req, 'rejected')}
                          className="min-h-[40px] px-4 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                        >
                          {t.reject}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'catalog' && (
          <div className="space-y-6">
            <div className="space-y-3">
              <h3 className="font-display text-2xl font-semibold">Virtual Gifts</h3>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input
                  type="text"
                  placeholder="Gift Name"
                  value={newGiftName}
                  onChange={(e) => setNewGiftName(e.target.value)}
                  className="min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm"
                />
                <select
                  value={newGiftTier}
                  onChange={(e) => setNewGiftTier(e.target.value as 'rose' | 'crown' | 'diamond' | 'yacht')}
                  className="min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm"
                >
                  <option value="rose">Rose</option>
                  <option value="crown">Crown</option>
                  <option value="diamond">Diamond</option>
                  <option value="yacht">Yacht</option>
                </select>
                <input
                  type="number"
                  min={1}
                  value={newGiftCoins}
                  onChange={(e) => setNewGiftCoins(Number(e.target.value))}
                  className="min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm font-mono-num"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newGiftName.trim()) return;
                    void onUpsertGift({
                      id: `gift_${Date.now()}`,
                      name: newGiftName.trim().slice(0, 60),
                      tier: newGiftTier,
                      coinCost: Math.max(1, Number(newGiftCoins) || 50),
                      active: true,
                    });
                    setNewGiftName('');
                  }}
                  className="min-h-[44px] rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold"
                >
                  Add Gift
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {gifts.map((g) => (
                  <div
                    key={g.id}
                    className="rounded-xl border border-[var(--border-hairline)] p-3 text-xs space-y-1"
                  >
                    <p className="font-semibold">{g.name}</p>
                    <p className="font-mono-num text-[var(--accent)]">{g.coinCost} {t.coins}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-[var(--border-hairline)]">
              <h3 className="font-display text-2xl font-semibold">Coin Packages</h3>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                <input
                  type="text"
                  placeholder="Pack Label"
                  value={newPackLabel}
                  onChange={(e) => setNewPackLabel(e.target.value)}
                  className="min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm"
                />
                <input
                  type="number"
                  min={1}
                  value={newPackCoins}
                  onChange={(e) => setNewPackCoins(Number(e.target.value))}
                  className="min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm font-mono-num"
                />
                <input
                  type="number"
                  min={0}
                  value={newPackBonus}
                  onChange={(e) => setNewPackBonus(Number(e.target.value))}
                  className="min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm font-mono-num"
                />
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  value={newPackUsd}
                  onChange={(e) => setNewPackUsd(Number(e.target.value))}
                  className="min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm font-mono-num"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newPackLabel.trim()) return;
                    void onUpsertPackage({
                      id: `pack_${Date.now()}`,
                      label: newPackLabel.trim().slice(0, 60),
                      coins: Math.max(1, Number(newPackCoins) || 500),
                      bonusCoins: Math.max(0, Number(newPackBonus) || 0),
                      priceUsd: Math.max(0, Number(newPackUsd) || 9.99),
                      active: true,
                    });
                    setNewPackLabel('');
                  }}
                  className="min-h-[44px] rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold"
                >
                  Add Pack
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {packages.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl border border-[var(--border-hairline)] p-3 text-xs space-y-1"
                  >
                    <p className="font-semibold">{p.label}</p>
                    <p className="font-mono-num text-[var(--accent)]">
                      {p.coins}+{p.bonusCoins} · ${p.priceUsd.toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'logs' && (
          <div className="space-y-5">
            <h3 className="font-display text-2xl font-semibold">Call & Translation Billing Log</h3>
            {calls.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">{t.noDataYet}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-hairline)] text-[var(--text-muted)]">
                      <th className="py-2 pr-4">Channel</th>
                      <th className="py-2 pr-4">Type</th>
                      <th className="py-2 pr-4 text-right">Duration</th>
                      <th className="py-2 pr-4 text-right">Base Coins</th>
                      <th className="py-2 pr-4 text-right">Translation Coins</th>
                      <th className="py-2 text-right">Host Commission</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-hairline)] font-mono-num">
                    {calls.map((c) => (
                      <tr key={c.id}>
                        <td className="py-2.5 pr-4">{c.channelName}</td>
                        <td className="py-2.5 pr-4">{c.callType}</td>
                        <td className="py-2.5 pr-4 text-right">{c.durationSeconds}s</td>
                        <td className="py-2.5 pr-4 text-right">{c.baseCoinsBilled}</td>
                        <td className="py-2.5 pr-4 text-right text-[var(--accent)]">
                          {c.translationCoinsBilled}
                        </td>
                        <td className="py-2.5 text-right text-emerald-400">{c.commissionCoinsEarned}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <h4 className="font-display text-xl font-semibold pt-3">Recent Transactions</h4>
            <div className="divide-y divide-[var(--border-hairline)]">
              {transactions.slice(0, 12).map((tx) => (
                <div key={tx.id} className="py-2.5 flex items-center justify-between text-xs">
                  <span>{tx.description}</span>
                  <span className="font-mono-num font-semibold">{tx.amountCoins}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
