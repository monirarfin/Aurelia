import { useEffect, useState } from 'react';
import { collection, limit, onSnapshot, query, where } from 'firebase/firestore';
import {
  Ban,
  Check,
  MessageCircle,
  Phone,
  ShieldCheck,
  UserCheck,
  UserMinus,
  UserPlus,
  Video,
  X,
} from 'lucide-react';
import { SHOWCASE_TIMELINE_POSTS } from '../data/seedCatalog';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { TranslationStrings } from '../i18n';
import type { FriendRequest, TimelinePost, UserProfile } from '../types';
import { EliteBadge, WealthPrestigePanel } from './EliteBadge';
import { VoiceTimelineCard } from './VoiceTimelineCard';

interface UserProfileModalProps {
  member: UserProfile;
  currentUser: UserProfile;
  friendRequest?: FriendRequest | null;
  t: TranslationStrings;
  onClose: () => void;
  onStartCall: (member: UserProfile, callType: 'video' | 'voice') => void;
  onOpenChat: (member: UserProfile) => void;
  onSendFriendRequest: (member: UserProfile) => Promise<void>;
  onAcceptFriendRequest: (req: FriendRequest) => Promise<void>;
  onRemoveFriendOrCancel: (req: FriendRequest) => Promise<void>;
  onBlockUser: (member: UserProfile) => Promise<void>;
  onUnblockUser: (req: FriendRequest) => Promise<void>;
  onLikePost: (post: TimelinePost) => Promise<void>;
  onDeletePost?: (post: TimelinePost) => Promise<void>;
}

export function UserProfileModal({
  member,
  currentUser,
  friendRequest,
  t,
  onClose,
  onStartCall,
  onOpenChat,
  onSendFriendRequest,
  onAcceptFriendRequest,
  onRemoveFriendOrCancel,
  onBlockUser,
  onUnblockUser,
  onLikePost,
  onDeletePost,
}: UserProfileModalProps) {
  const [posts, setPosts] = useState<TimelinePost[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [imgFailed, setImgFailed] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  const isOwnProfile = member.uid === currentUser.uid;
  const isBlockedByMe =
    friendRequest?.status === 'blocked' && friendRequest.blockedByUid === currentUser.uid;
  const isBlockedByThem =
    friendRequest?.status === 'blocked' && friendRequest.blockedByUid !== currentUser.uid;
  const isFriends = friendRequest?.status === 'accepted';
  const isIncomingPending =
    friendRequest?.status === 'pending' && friendRequest.receiverUid === currentUser.uid;
  const isOutgoingPending =
    friendRequest?.status === 'pending' && friendRequest.senderUid === currentUser.uid;

  useEffect(() => {
    setImgFailed(false);
    setLoadingPosts(true);

    if (member.uid.startsWith('host_')) {
      setPosts(SHOWCASE_TIMELINE_POSTS[member.uid] || []);
      setLoadingPosts(false);
      return;
    }

    const q = query(
      collection(db, 'timeline_posts'),
      where('uid', '==', member.uid),
      limit(20)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as TimelinePost)
          .sort((a, b) => {
            const ta = (a.createdAt as { seconds?: number } | undefined)?.seconds || 0;
            const tb = (b.createdAt as { seconds?: number } | undefined)?.seconds || 0;
            return tb - ta;
          });
        setPosts(list);
        setLoadingPosts(false);
      },
      (err) => {
        setLoadingPosts(false);
        handleFirestoreError(err, OperationType.LIST, 'timeline_posts');
      }
    );

    return () => unsub();
  }, [member.uid]);

  const runAction = async (fn: () => Promise<void>) => {
    setActionBusy(true);
    try {
      await fn();
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={member.displayName}
    >
      <div className="max-w-2xl w-full rounded-3xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] overflow-hidden shadow-2xl my-auto max-h-[92vh] flex flex-col">
        {/* Header Bar */}
        <div className="px-5 py-3.5 border-b border-[var(--border-hairline)] flex items-center justify-between gap-4 shrink-0">
          <p className="text-sm font-semibold truncate">{member.displayName}</p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile"
            className="min-h-[40px] min-w-[40px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] flex items-center justify-center hover:border-[var(--accent)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Profile & Voice Timeline Body */}
        <div className="overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* Identity & Portrait Section */}
          <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center">
            {imgFailed || !member.avatarUrl ? (
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--accent)]/40 flex items-center justify-center font-display text-3xl font-bold text-[var(--accent)] shrink-0">
                {member.displayName.slice(0, 1).toUpperCase()}
              </div>
            ) : (
              <img
                src={member.avatarUrl}
                alt={member.displayName}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl object-cover border border-[var(--accent)]/50 shrink-0"
              />
            )}

            <div className="space-y-2 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-3xl font-bold truncate">{member.displayName}</h2>
                {member.isVerified && <ShieldCheck className="w-5 h-5 text-[var(--accent)] shrink-0" />}
                <EliteBadge profile={member} lang={currentUser.uiLanguage} size="sm" showScore />
              </div>

              {member.headline && (
                <p className="text-sm font-medium text-[var(--accent)]">{member.headline}</p>
              )}

              {/* Unboxed Metadata (Zero-Pill Rule) */}
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)]">
                <span>{member.role === 'female' ? t.roleFemale : t.roleMale}</span>
                {member.age && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">
                      {member.age} {t.yearsOld}
                    </span>
                  </>
                )}
                {member.country && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{member.country}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>{member.spokenLanguage.toUpperCase()}</span>
                {member.role === 'female' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">
                      {member.ratePerMinuteCoins} {t.coinsPerMin}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Elite Wealth & Patronage Status */}
          <WealthPrestigePanel
            profile={member}
            lang={currentUser.uiLanguage}
            t={t}
            compact
          />

          {/* Friend Request, Call Gate, Unfriend & Block Actions */}
          {!isOwnProfile && (
            <div className="space-y-3">
              {isBlockedByMe ? (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs font-medium text-rose-300">{t.blockedBadge}</span>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => friendRequest && void runAction(() => onUnblockUser(friendRequest))}
                    className="min-h-[44px] px-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] hover:border-[var(--accent)] text-xs font-semibold"
                  >
                    {t.unblockUserBtn}
                  </button>
                </div>
              ) : isBlockedByThem ? (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-300">
                  {t.blockedBadge}
                </div>
              ) : isFriends ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onStartCall(member, 'video');
                      }}
                      className="min-h-[46px] px-4 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
                    >
                      <Video className="w-4 h-4" />
                      <span>{t.videoCall}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onStartCall(member, 'voice');
                      }}
                      className="min-h-[46px] px-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-[var(--accent)] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <Phone className="w-4 h-4 text-[var(--accent)]" />
                      <span>{t.voiceCall}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenChat(member);
                      }}
                      className="min-h-[46px] px-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-[var(--accent)] text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4 text-[var(--accent)]" />
                      <span>{t.navChat}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
                      <UserCheck className="w-4 h-4" />
                      <span>{t.friendsBadge}</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() =>
                          friendRequest && void runAction(() => onRemoveFriendOrCancel(friendRequest))
                        }
                        className="min-h-[40px] px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-xs font-medium inline-flex items-center gap-1.5 hover:border-rose-400 hover:text-rose-300"
                      >
                        <UserMinus className="w-3.5 h-3.5" />
                        <span>{t.unfriendBtn}</span>
                      </button>
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => void runAction(() => onBlockUser(member))}
                        className="min-h-[40px] px-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-rose-500/20"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>{t.blockUserBtn}</span>
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap gap-2.5">
                    {isIncomingPending && friendRequest ? (
                      <>
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => void runAction(() => onAcceptFriendRequest(friendRequest))}
                          className="flex-1 min-h-[46px] px-4 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold inline-flex items-center justify-center gap-2"
                        >
                          <Check className="w-4 h-4" />
                          <span>{t.acceptFriendRequest}</span>
                        </button>
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => void runAction(() => onRemoveFriendOrCancel(friendRequest))}
                          className="min-h-[46px] px-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-xs font-semibold"
                        >
                          {t.declineFriendRequest}
                        </button>
                      </>
                    ) : isOutgoingPending && friendRequest ? (
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => void runAction(() => onRemoveFriendOrCancel(friendRequest))}
                        className="flex-1 min-h-[46px] px-4 rounded-xl border border-[var(--accent)]/50 bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold inline-flex items-center justify-center gap-2"
                      >
                        <span>
                          {t.friendRequestSent} · {t.cancelRequest}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => void runAction(() => onSendFriendRequest(member))}
                        className="flex-1 min-h-[46px] px-4 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold inline-flex items-center justify-center gap-2"
                      >
                        <UserPlus className="w-4 h-4" />
                        <span>{t.sendFriendRequest}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => void runAction(() => onBlockUser(member))}
                      className="min-h-[46px] px-4 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:bg-rose-500/20"
                    >
                      <Ban className="w-4 h-4" />
                      <span>{t.blockUserBtn}</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)]">{t.callRequiresFriendHint}</p>
                </div>
              )}
            </div>
          )}

          {/* About & Interests */}
          <div className="pt-4 border-t border-[var(--border-hairline)] space-y-2.5">
            <h3 className="text-xs font-semibold text-[var(--text-muted)]">{t.aboutMember}</h3>
            <p className="text-sm text-[var(--text-primary)] leading-relaxed">
              {member.bio || 'Aurelia Live community member.'}
            </p>
            {member.interests && member.interests.length > 0 && (
              <p className="text-xs text-[var(--accent)]">
                {member.interests.join(' · ')}
              </p>
            )}
          </div>

          {/* Voice Timeline Section */}
          <div className="pt-4 border-t border-[var(--border-hairline)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-xl font-semibold">{t.voiceTimelineTitle}</h3>
              <span className="text-xs font-mono-num text-[var(--text-muted)]">
                {posts.length}
              </span>
            </div>

            {loadingPosts ? (
              <p className="text-xs text-[var(--text-muted)] py-4">Loading timeline...</p>
            ) : posts.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-4">{t.noVoiceNotesYet}</p>
            ) : (
              <div className="space-y-3">
                {posts.map((post) => (
                  <VoiceTimelineCard
                    key={post.id}
                    post={post}
                    canDelete={isOwnProfile && !post.id.startsWith('sample_')}
                    deleteLabel={t.deletePost}
                    onLike={(p) => void onLikePost(p)}
                    onDelete={onDeletePost ? (p) => void onDeletePost(p) : undefined}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
