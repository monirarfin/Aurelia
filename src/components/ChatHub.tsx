import { useEffect, useState } from 'react';
import { Gift, Phone, Send, ShieldCheck, UserPlus, Video } from 'lucide-react';
import type { TranslationStrings } from '../i18n';
import type { ChatMessage, FriendRequest, GiftItem, UserProfile } from '../types';
import { EliteBadge } from './EliteBadge';

interface ChatHubProps {
  currentUser: UserProfile;
  hosts: UserProfile[];
  friendRequests: FriendRequest[];
  selectedHost: UserProfile | null;
  onSelectHost: (host: UserProfile) => void;
  messages: Record<string, ChatMessage[]>;
  gifts: GiftItem[];
  ws: WebSocket | null;
  t: TranslationStrings;
  onSendMessage: (host: UserProfile, text: string) => Promise<void>;
  onSendGift: (host: UserProfile, gift: GiftItem) => Promise<void>;
  onStartCall: (host: UserProfile, callType: 'video' | 'voice') => void;
  onSendFriendRequest?: (host: UserProfile) => Promise<void>;
  onVisitProfile?: (host: UserProfile) => void;
}

export function ChatHub({
  currentUser,
  hosts,
  friendRequests,
  selectedHost,
  onSelectHost,
  messages,
  gifts,
  ws,
  t,
  onSendMessage,
  onSendGift,
  onStartCall,
  onSendFriendRequest,
  onVisitProfile,
}: ChatHubProps) {
  const [draft, setDraft] = useState('');
  const [showGifts, setShowGifts] = useState(false);

  const visibleHosts = hosts.filter((h) => {
    const pairId = [currentUser.uid, h.uid].sort().join('__');
    const rel = friendRequests.find((r) => r.id === pairId);
    return rel?.status !== 'blocked';
  });

  const activeHost =
    (selectedHost && visibleHosts.some((h) => h.uid === selectedHost.uid)
      ? selectedHost
      : visibleHosts[0]) || null;
  const threadId = activeHost ? [currentUser.uid, activeHost.uid].sort().join('__') : '';
  const activeRel = threadId ? friendRequests.find((r) => r.id === threadId) : undefined;
  const isFriend = activeRel?.status === 'accepted';
  const threadMessages = threadId ? messages[threadId] || [] : [];

  useEffect(() => {
    if (!ws || !threadId || ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify({ type: 'room:join', roomId: threadId }));
    return () => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'room:leave', roomId: threadId }));
      }
    };
  }, [threadId, ws]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeHost || !draft.trim()) return;
    const text = draft.trim();
    setDraft('');
    await onSendMessage(activeHost, text);
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: 'chat:send',
          roomId: threadId,
          payload: {
            id: `${Date.now()}`,
            senderUid: currentUser.uid,
            text,
            kind: 'text',
          },
        })
      );
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden min-h-[540px]">
      {/* Thread List */}
      <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
        {visibleHosts.map((host) => {
          const isActive = activeHost?.uid === host.uid;
          return (
            <button
              key={host.uid}
              type="button"
              onClick={() => onSelectHost(host)}
              className={`w-full p-4 flex items-center gap-3 text-left transition-colors min-h-[68px] ${
                isActive ? 'bg-[var(--accent-soft)]' : 'hover:bg-[var(--bg-elevated)]'
              }`}
            >
              <img
                src={host.avatarUrl}
                alt={host.displayName}
                referrerPolicy="no-referrer"
                className="w-11 h-11 rounded-full object-cover shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-semibold text-sm truncate">{host.displayName}</span>
                  {host.isVerified && <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />}
                  <EliteBadge profile={host} lang={currentUser.uiLanguage} size="xs" />
                </div>
                <p className="text-xs text-[var(--text-muted)] truncate">
                  {host.age ? `${host.age} ${t.yearsOld} · ` : ''}
                  {host.spokenLanguage.toUpperCase()} · {host.ratePerMinuteCoins} {t.coinsPerMin}
                </p>
              </div>
            </button>
          );
        })}
      </aside>

      {/* Active Conversation */}
      <div className="lg:col-span-8 flex flex-col">
        {activeHost ? (
          <>
            <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onVisitProfile?.(activeHost)}
                className="flex items-center gap-3 min-w-0 text-left hover:opacity-80 transition-opacity"
              >
                <img
                  src={activeHost.avatarUrl}
                  alt={activeHost.displayName}
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-full object-cover shrink-0 border border-[var(--border-hairline)]"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="text-sm font-semibold truncate">{activeHost.displayName}</p>
                    <EliteBadge profile={activeHost} lang={currentUser.uiLanguage} size="xs" />
                  </div>
                  <p className="text-xs text-[var(--text-muted)]">
                    {activeHost.country ? `${activeHost.country} · ` : ''}{t.viewProfile}
                  </p>
                </div>
              </button>

              <div className="flex items-center gap-2 shrink-0">
                {isFriend ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onStartCall(activeHost, 'voice')}
                      className="min-h-[40px] px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-xs font-medium inline-flex items-center gap-1.5 hover:border-[var(--accent)]"
                    >
                      <Phone className="w-4 h-4 text-[var(--accent)]" />
                      <span className="hidden sm:inline">{t.voiceCall}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartCall(activeHost, 'video')}
                      className="min-h-[40px] px-3 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <Video className="w-4 h-4" />
                      <span className="hidden sm:inline">{t.videoCall}</span>
                    </button>
                  </>
                ) : activeRel?.status === 'pending' ? (
                  <button
                    type="button"
                    onClick={() => onVisitProfile?.(activeHost)}
                    className="min-h-[40px] px-3 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-medium"
                  >
                    {t.friendRequestSent}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void onSendFriendRequest?.(activeHost)}
                    className="min-h-[40px] px-3 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>{t.sendFriendRequest}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 p-4 space-y-3 overflow-y-auto max-h-[380px]">
              {threadMessages.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] text-center py-10">
                  Say hello to {activeHost.displayName} or start a live call.
                </p>
              ) : (
                threadMessages.map((m) => {
                  const mine = m.senderUid === currentUser.uid;
                  return (
                    <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm ${
                          m.kind === 'gift'
                            ? 'bg-[var(--accent-soft)] border border-[var(--accent)]/40 text-[var(--accent)] font-medium'
                            : mine
                              ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                              : 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                        }`}
                      >
                        {m.text}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {showGifts && (
              <div className="px-4 py-2.5 border-t border-[var(--border-hairline)] bg-[var(--bg-elevated)] flex flex-wrap gap-2">
                {gifts.filter((g) => g.active).map((gift) => (
                  <button
                    key={gift.id}
                    type="button"
                    onClick={() => {
                      void onSendGift(activeHost, gift);
                      setShowGifts(false);
                    }}
                    className="min-h-[38px] px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--accent)] text-xs flex items-center gap-1.5"
                  >
                    <Gift className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>{gift.name}</span>
                    <span className="font-mono-num text-[var(--accent)]">{gift.coinCost}</span>
                  </button>
                ))}
              </div>
            )}

            <form onSubmit={handleSubmit} className="p-3 border-t border-[var(--border-hairline)] flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowGifts((p) => !p)}
                className="min-h-[44px] min-w-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--accent)]"
                aria-label={t.sendGift}
              >
                <Gift className="w-4 h-4" />
              </button>
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={t.chatPlaceholder}
                className="flex-1 min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm"
              />
              <button
                type="submit"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] flex items-center justify-center"
                aria-label={t.send}
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        ) : (
          <div className="p-8 text-sm text-[var(--text-muted)]">{t.noDataYet}</div>
        )}
      </div>
    </div>
  );
}
