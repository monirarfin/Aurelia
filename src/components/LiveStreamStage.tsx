import { useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  Angry,
  Gift,
  Heart,
  Languages,
  Mic,
  Pause,
  Play,
  Radio,
  Reply,
  Send,
  Sparkles,
  Square,
  Users,
  X,
} from 'lucide-react';
import { resolveLocationLanguage } from '../data/countries';
import { getUserWealthStatus } from '../data/wealthTiers';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { EliteBadge } from './EliteBadge';
import type { TranslationStrings } from '../i18n';
import {
  transcribeVoiceComment,
  translateLiveComments,
  type TranslatedCommentItem,
} from '../services/api';
import type {
  GiftItem,
  LiveStream,
  ReactionKind,
  StreamComment,
  StreamReaction,
  UserProfile,
} from '../types';

interface FloatingBurst {
  id: string;
  kind: ReactionKind;
  leftPercent: number;
}

interface LiveStreamStageProps {
  stream: LiveStream;
  isHost: boolean;
  currentUser: UserProfile;
  gifts: GiftItem[];
  coinBalance: number;
  initialLiveCount?: number;
  ws: WebSocket | null;
  t: TranslationStrings;
  onSendGift: (gift: GiftItem, hostUid: string, hostName: string) => Promise<boolean>;
  onOpenWallet?: () => void;
  onClose: () => void;
  onEndBroadcast?: () => Promise<void>;
}

function makeReactionDocId(streamId: string, targetId: string, uid: string): string {
  const safeStream = streamId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 36);
  const safeTarget = targetId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 36);
  const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 36);
  return `${safeStream}__${safeTarget}__${safeUid}`;
}

export function LiveStreamStage({
  stream,
  isHost,
  currentUser,
  gifts,
  coinBalance,
  initialLiveCount,
  ws,
  t,
  onSendGift,
  onOpenWallet,
  onClose,
  onEndBroadcast,
}: LiveStreamStageProps) {
  const isShowcaseStream = stream.hostUid.startsWith('host_');
  const [comments, setComments] = useState<StreamComment[]>([]);
  const [reactions, setReactions] = useState<StreamReaction[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [activeRoomCount, setActiveRoomCount] = useState<number>(() =>
    Math.max(1, initialLiveCount ?? 1)
  );
  const [liveViewers, setLiveViewers] = useState<Array<{ uid: string; displayName: string }>>([]);
  const [showViewersPopover, setShowViewersPopover] = useState(false);
  const [giftBanner, setGiftBanner] = useState('');
  const [stageError, setStageError] = useState('');
  const [replyTarget, setReplyTarget] = useState<StreamComment | null>(null);
  const [bursts, setBursts] = useState<FloatingBurst[]>([]);

  const displayedViewerCount = isShowcaseStream
    ? stream.viewerCount + activeRoomCount
    : Math.max(1, activeRoomCount);

  // Voice comment recorder state
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [voiceSecs, setVoiceSecs] = useState(0);
  const [sendingComment, setSendingComment] = useState(false);
  const [playingCommentId, setPlayingCommentId] = useState<string | null>(null);

  // Automatic AI Location-Language Comment Translation state
  const viewerLocationLang = useMemo(
    () => resolveLocationLanguage(currentUser.country, currentUser.uiLanguage),
    [currentUser.country, currentUser.uiLanguage]
  );
  const [autoTranslateEnabled, setAutoTranslateEnabled] = useState(true);
  const [translationsById, setTranslationsById] = useState<Record<string, TranslatedCommentItem>>(
    {}
  );
  const [showingOriginalIds, setShowingOriginalIds] = useState<Record<string, boolean>>({});
  const [isTranslatingComments, setIsTranslatingComments] = useState(false);

  const localPreviewRef = useRef<HTMLVideoElement>(null);
  const commentsEndRef = useRef<HTMLDivElement>(null);
  const voiceRecorderRef = useRef<MediaRecorder | null>(null);
  const voiceChunksRef = useRef<Blob[]>([]);
  const voiceTimerRef = useRef<number | null>(null);
  const voiceSecsRef = useRef(0);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const lastSyncedCountRef = useRef<number>(-1);
  const translationInFlightRef = useRef<Set<string>>(new Set());

  const spawnBurst = (kind: ReactionKind) => {
    const id = `burst_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const leftPercent = 18 + Math.round(Math.random() * 64);
    setBursts((prev) => [...prev.slice(-14), { id, kind, leftPercent }]);
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== id));
    }, 1500);
  };

  // Camera/mic preview for host + WebSocket room join
  useEffect(() => {
    let mediaStream: MediaStream | null = null;
    if (isHost && navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ video: true, audio: true })
        .then((s) => {
          mediaStream = s;
          if (localPreviewRef.current) {
            localPreviewRef.current.srcObject = s;
          }
        })
        .catch(() => {});
    }

    const sendJoin = () => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'room:join', roomId: stream.id }));
      }
    };

    if (ws) {
      if (ws.readyState === WebSocket.OPEN) {
        sendJoin();
      } else if (ws.readyState === WebSocket.CONNECTING) {
        ws.addEventListener('open', sendJoin);
      }
    }

    return () => {
      mediaStream?.getTracks().forEach((tr) => tr.stop());
      if (voiceTimerRef.current) window.clearInterval(voiceTimerRef.current);
      audioPlayerRef.current?.pause();
      if (ws) {
        ws.removeEventListener('open', sendJoin);
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'room:leave', roomId: stream.id }));
        }
      }
    };
  }, [isHost, stream.id, ws]);

  // Sync live viewer count for real user broadcasts to Firestore
  useEffect(() => {
    if (!isHost || isShowcaseStream || stream.status !== 'live') return;
    if (displayedViewerCount === lastSyncedCountRef.current) return;
    lastSyncedCountRef.current = displayedViewerCount;
    updateDoc(doc(db, 'streams', stream.id), {
      viewerCount: displayedViewerCount,
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  }, [displayedViewerCount, isHost, isShowcaseStream, stream.id, stream.status]);

  // Firestore live comments & reactions subscriptions
  useEffect(() => {
    const qComments = query(
      collection(db, 'stream_comments'),
      where('streamId', '==', stream.id),
      limit(100)
    );
    const unsubComments = onSnapshot(
      qComments,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as StreamComment)
          .sort((a, b) => {
            const ta = (a.createdAt as { seconds?: number } | undefined)?.seconds || 0;
            const tb = (b.createdAt as { seconds?: number } | undefined)?.seconds || 0;
            return ta - tb;
          });
        setComments(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'stream_comments')
    );

    const qReactions = query(
      collection(db, 'stream_reactions'),
      where('streamId', '==', stream.id),
      limit(250)
    );
    const unsubReactions = onSnapshot(
      qReactions,
      (snap) => {
        setReactions(snap.docs.map((d) => d.data() as StreamReaction));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'stream_reactions')
    );

    return () => {
      unsubComments();
      unsubReactions();
    };
  }, [stream.id]);

  // Auto-scroll comments when new comments arrive
  useEffect(() => {
    commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [comments.length]);

  // Real-time WebSocket relay listener
  useEffect(() => {
    if (!ws) return;
    const onMessage = (event: MessageEvent) => {
      try {
        const msg = JSON.parse(String(event.data)) as {
          type: string;
          roomId?: string;
          count?: number;
          counts?: Record<string, number>;
          viewers?: Array<{ uid: string; displayName: string }>;
          payload?: Record<string, unknown>;
        };

        if (msg.type === 'rooms:counts' && msg.counts) {
          const next = msg.counts[stream.id];
          if (typeof next === 'number') {
            setActiveRoomCount(Math.max(1, next));
          }
          return;
        }

        if (msg.roomId !== stream.id) return;

        if (msg.type === 'room:presence' && typeof msg.count === 'number') {
          setActiveRoomCount(Math.max(1, msg.count));
          if (Array.isArray(msg.viewers)) {
            setLiveViewers(msg.viewers);
          }
        } else if (msg.type === 'stream:comment' && msg.payload) {
          const incoming = msg.payload as unknown as StreamComment;
          setComments((prev) =>
            prev.some((c) => c.id === incoming.id) ? prev : [...prev.slice(-99), incoming]
          );
        } else if (msg.type === 'gift:received' && msg.payload) {
          const text = `${String(msg.payload.sender)} sent ${String(msg.payload.giftName)}`;
          setGiftBanner(text);
          window.setTimeout(() => setGiftBanner(''), 3000);
        } else if (msg.type === 'stream:react' && msg.payload) {
          const kind = msg.payload.reaction === 'angry' ? 'angry' : 'love';
          spawnBurst(kind);
        }
      } catch {
        // ignore malformed packets
      }
    };
    ws.addEventListener('message', onMessage);
    return () => ws.removeEventListener('message', onMessage);
  }, [stream.id, ws]);

  // Reset cached translations if viewer's location language changes
  useEffect(() => {
    setTranslationsById({});
    translationInFlightRef.current.clear();
  }, [viewerLocationLang.languageName]);

  // Automatically translate incoming & existing comments via AI into the viewer's location language
  useEffect(() => {
    if (!autoTranslateEnabled || comments.length === 0) return;

    const pending = comments.filter((c) => {
      if (c.kind === 'gift') return false;
      if (!c.text || !c.text.trim()) return false;
      if (c.kind === 'voice' && c.text.startsWith(t.liveVoiceComment)) return false;
      const cacheKey = `${viewerLocationLang.languageName}::${c.id}`;
      if (translationsById[c.id] || translationInFlightRef.current.has(cacheKey)) {
        return false;
      }
      return true;
    });

    if (pending.length === 0) return;

    const batch = pending.slice(-15);
    for (const item of batch) {
      translationInFlightRef.current.add(`${viewerLocationLang.languageName}::${item.id}`);
    }

    let cancelled = false;
    setIsTranslatingComments(true);

    void translateLiveComments({
      targetLanguage: viewerLocationLang.languageName,
      viewerCountry: viewerLocationLang.countryLabel,
      items: batch.map((c) => ({
        id: c.id,
        text: c.text,
        replyToText: c.replyToText || '',
      })),
    })
      .then((results) => {
        if (cancelled) return;
        setTranslationsById((prev) => {
          const next = { ...prev };
          for (const r of results) {
            next[r.id] = r;
          }
          return next;
        });
      })
      .catch(() => {
        for (const item of batch) {
          translationInFlightRef.current.delete(`${viewerLocationLang.languageName}::${item.id}`);
        }
      })
      .finally(() => {
        if (!cancelled) setIsTranslatingComments(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    autoTranslateEnabled,
    comments,
    t.liveVoiceComment,
    translationsById,
    viewerLocationLang.countryLabel,
    viewerLocationLang.languageName,
  ]);

  // Aggregated Love & Angry counts for stream and per comment
  const streamReactionStats = useMemo(() => {
    let love = 0;
    let angry = 0;
    let mine: ReactionKind | null = null;
    for (const r of reactions) {
      if (r.targetType === 'stream') {
        if (r.reaction === 'love') love += 1;
        if (r.reaction === 'angry') angry += 1;
        if (r.uid === currentUser.uid) mine = r.reaction;
      }
    }
    return { love, angry, mine };
  }, [reactions, currentUser.uid]);

  const commentReactionsMap = useMemo(() => {
    const map = new Map<
      string,
      { love: number; angry: number; mine: ReactionKind | null; hostReaction: ReactionKind | null }
    >();
    for (const r of reactions) {
      if (r.targetType !== 'comment') continue;
      const entry = map.get(r.targetId) || {
        love: 0,
        angry: 0,
        mine: null,
        hostReaction: null,
      };
      if (r.reaction === 'love') entry.love += 1;
      if (r.reaction === 'angry') entry.angry += 1;
      if (r.uid === currentUser.uid) entry.mine = r.reaction;
      if (r.uid === stream.hostUid) entry.hostReaction = r.reaction;
      map.set(r.targetId, entry);
    }
    return map;
  }, [reactions, currentUser.uid, stream.hostUid]);

  const publishComment = async (payload: {
    kind: 'text' | 'voice' | 'gift';
    text: string;
    audioUrl?: string;
    durationSeconds?: number;
    giftName?: string;
    giftCoins?: number;
  }) => {
    const commentId = `cmt_${currentUser.uid.slice(0, 6)}_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2, 5)}`;
    const activeReply = replyTarget;
    const commentDoc: StreamComment = {
      id: commentId,
      streamId: stream.id,
      senderUid: currentUser.uid,
      senderName: currentUser.displayName.slice(0, 60),
      ...(currentUser.avatarUrl && currentUser.avatarUrl.length <= 65000
        ? { senderAvatar: currentUser.avatarUrl }
        : {}),
      isHost,
      senderWealthCoins: getUserWealthStatus(currentUser).wealthScore,
      kind: payload.kind,
      text: payload.text.slice(0, 500),
      ...(payload.audioUrl ? { audioUrl: payload.audioUrl } : {}),
      ...(payload.durationSeconds
        ? { durationSeconds: Math.max(1, Math.min(30, Math.round(payload.durationSeconds))) }
        : {}),
      ...(payload.giftName ? { giftName: payload.giftName.slice(0, 60) } : {}),
      ...(typeof payload.giftCoins === 'number' ? { giftCoins: payload.giftCoins } : {}),
      ...(activeReply
        ? {
            replyToId: activeReply.id.slice(0, 128),
            replyToSender: activeReply.senderName.slice(0, 60),
            replyToText: (
              activeReply.kind === 'voice'
                ? `${t.liveVoiceComment} (${activeReply.durationSeconds || 3}s)`
                : activeReply.text
            ).slice(0, 160),
          }
        : {}),
    };

    setReplyTarget(null);
    setComments((prev) =>
      prev.some((c) => c.id === commentId) ? prev : [...prev.slice(-99), commentDoc]
    );

    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: 'stream:comment',
          roomId: stream.id,
          payload: commentDoc,
        })
      );
    }

    try {
      await setDoc(doc(db, 'stream_comments', commentId), {
        ...commentDoc,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `stream_comments/${commentId}`);
    }
  };

  const handleTextSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = messageInput.trim();
    if (!clean || sendingComment) return;
    setMessageInput('');
    setStageError('');
    setSendingComment(true);
    try {
      await publishComment({ kind: 'text', text: clean });
    } finally {
      setSendingComment(false);
    }
  };

  const stopVoiceComment = () => {
    if (voiceTimerRef.current) {
      window.clearInterval(voiceTimerRef.current);
      voiceTimerRef.current = null;
    }
    voiceRecorderRef.current?.stop();
    setRecordingVoice(false);
  };

  const toggleVoiceComment = async () => {
    if (recordingVoice) {
      stopVoiceComment();
      return;
    }
    setStageError('');
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : undefined;
      const recorder = new MediaRecorder(mediaStream, {
        ...(preferredMime ? { mimeType: preferredMime } : {}),
        audioBitsPerSecond: 20000,
      });
      voiceChunksRef.current = [];
      voiceSecsRef.current = 0;
      setVoiceSecs(0);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) voiceChunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        mediaStream.getTracks().forEach((tr) => tr.stop());
        const mimeType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(voiceChunksRef.current, { type: mimeType });
        const reader = new FileReader();
        reader.onloadend = async () => {
          const dataUrl = String(reader.result || '');
          if (!dataUrl || dataUrl.length > 350000) {
            setStageError('Voice comment was too long. Keep clips under 15 seconds.');
            return;
          }
          const duration = Math.max(1, voiceSecsRef.current);
          const typedCaption = messageInput.trim();
          setMessageInput('');

          let voiceText = typedCaption;
          if (!voiceText) {
            const transcript = await transcribeVoiceComment({
              audioBase64: dataUrl,
              mimeType,
            }).catch(() => '');
            voiceText = transcript || `${t.liveVoiceComment} (${duration}s)`;
          }

          await publishComment({
            kind: 'voice',
            text: voiceText,
            audioUrl: dataUrl,
            durationSeconds: duration,
          });
        };
        reader.readAsDataURL(blob);
      };

      voiceRecorderRef.current = recorder;
      recorder.start();
      setRecordingVoice(true);

      voiceTimerRef.current = window.setInterval(() => {
        voiceSecsRef.current += 1;
        setVoiceSecs(voiceSecsRef.current);
        if (voiceSecsRef.current >= 15) {
          stopVoiceComment();
        }
      }, 1000);
    } catch {
      setStageError('Microphone permission is required for voice comments.');
    }
  };

  const handleToggleAudioComment = (comment: StreamComment) => {
    if (!comment.audioUrl) return;
    if (playingCommentId === comment.id && audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      setPlayingCommentId(null);
      return;
    }
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
    }
    const audio = new Audio(comment.audioUrl);
    audioPlayerRef.current = audio;
    setPlayingCommentId(comment.id);
    audio.onended = () => setPlayingCommentId(null);
    audio.onerror = () => setPlayingCommentId(null);
    void audio.play().catch(() => setPlayingCommentId(null));
  };

  const handleToggleReaction = async (
    targetType: 'stream' | 'comment',
    targetId: string,
    kind: ReactionKind
  ) => {
    const reactionId = makeReactionDocId(stream.id, targetId, currentUser.uid);
    const existing = reactions.find((r) => r.id === reactionId);

    if (targetType === 'stream' && (!existing || existing.reaction !== kind)) {
      spawnBurst(kind);
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(
          JSON.stringify({
            type: 'stream:react',
            roomId: stream.id,
            payload: { targetType, targetId, reaction: kind },
          })
        );
      }
    }

    try {
      if (existing && existing.reaction === kind) {
        await deleteDoc(doc(db, 'stream_reactions', reactionId));
      } else if (existing) {
        await updateDoc(doc(db, 'stream_reactions', reactionId), {
          reaction: kind,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'stream_reactions', reactionId), {
          id: reactionId,
          streamId: stream.id,
          targetType,
          targetId,
          uid: currentUser.uid,
          reaction: kind,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `stream_reactions/${reactionId}`);
    }
  };

  const handleGiftClick = async (gift: GiftItem) => {
    setStageError('');
    if (coinBalance < gift.coinCost) {
      setStageError(t.insufficientCoinsGift);
      return;
    }
    const ok = await onSendGift(gift, stream.hostUid, stream.hostName);
    if (!ok) {
      setStageError(t.insufficientCoinsGift);
      return;
    }
    const msgText = `${currentUser.displayName} sent ${gift.name}`;
    setGiftBanner(msgText);
    window.setTimeout(() => setGiftBanner(''), 3000);
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: 'gift:send',
          roomId: stream.id,
          payload: {
            sender: currentUser.displayName,
            giftName: gift.name,
            coinCost: gift.coinCost,
          },
        })
      );
    }
    await publishComment({
      kind: 'gift',
      text: `${gift.name} (${gift.coinCost} ${t.coins})`,
      giftName: gift.name,
      giftCoins: gift.coinCost,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#08080C] text-white flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-white/10 bg-black/60 backdrop-blur-md">
        <div className="flex items-center gap-3 min-w-0">
          <Radio className="w-4 h-4 text-rose-500 shrink-0" />
          <div className="min-w-0">
            <h3 className="text-sm font-semibold truncate">{stream.title}</h3>
            <p className="text-xs text-white/60 truncate flex items-center gap-1.5">
              <span className="truncate">{stream.hostName}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1.5 font-mono-num text-white/90 shrink-0">
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                <span>
                  {displayedViewerCount} {t.watchingNowLabel}
                </span>
              </span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {isHost && onEndBroadcast && (
            <button
              type="button"
              onClick={() => void onEndBroadcast()}
              className="min-h-[40px] px-4 rounded-xl bg-rose-600 text-white text-xs font-semibold whitespace-nowrap"
            >
              {t.endLive}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center"
            aria-label="Close live stage"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Stage Body */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* Video Stage + Live Stream Love / Angry Reactions */}
        <div className="relative lg:col-span-8 bg-[#0E1016] flex items-center justify-center overflow-hidden min-h-[220px]">
          {isHost ? (
            <video
              ref={localPreviewRef}
              autoPlay
              muted
              playsInline
              className="w-full h-full object-cover"
            />
          ) : (
            <img
              src={stream.avatarUrl || '/src/assets/images/host_aria_portrait_1797090795562.jpg'}
              alt={stream.hostName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30 pointer-events-none" />

          <div className="absolute top-4 left-4 z-20">
            <button
              type="button"
              onClick={() => setShowViewersPopover((prev) => !prev)}
              className="min-h-[40px] flex items-center gap-2 text-xs bg-black/65 hover:bg-black/80 backdrop-blur-md px-3.5 py-1.5 rounded-xl border border-white/15 transition-colors"
              aria-label={t.watchingNowLabel}
            >
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              <Users className="w-3.5 h-3.5 text-[var(--accent)]" />
              <span className="font-mono-num font-semibold text-white">{displayedViewerCount}</span>
              <span className="text-white/80 hidden sm:inline">{t.watchingNowLabel}</span>
            </button>

            {showViewersPopover && (
              <div className="mt-2 w-60 rounded-xl bg-[#12131A]/95 backdrop-blur-md border border-white/15 p-3 shadow-2xl space-y-2">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="text-xs font-semibold text-white">
                    {t.watchingNowLabel} (<span className="font-mono-num">{displayedViewerCount}</span>)
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowViewersPopover(false)}
                    className="min-h-[32px] min-w-[32px] rounded-lg hover:bg-white/10 flex items-center justify-center text-white/70"
                    aria-label="Close viewers list"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="max-h-44 overflow-y-auto space-y-1.5">
                  {liveViewers.length > 0 ? (
                    liveViewers.map((v) => (
                      <div key={v.uid} className="flex items-center gap-2 text-xs text-white/85 py-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                        <span className="truncate">{v.displayName}</span>
                      </div>
                    ))
                  ) : (
                    <div className="flex items-center gap-2 text-xs text-white/85 py-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                      <span className="truncate">{currentUser.displayName}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Floating Love / Angry Reaction Bursts */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
            {bursts.map((b) => (
              <div
                key={b.id}
                className="absolute bottom-20 animate-bounce text-3xl select-none"
                style={{ left: `${b.leftPercent}%` }}
              >
                {b.kind === 'love' ? '❤️' : '😡'}
              </div>
            ))}
          </div>

          {/* Live Stream Reaction Controls (Love & Angry on the stream itself) */}
          <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-white/75 bg-black/50 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/10">
              {t.streamReactionPrompt}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleToggleReaction('stream', 'stream', 'love')}
                className={`min-h-[44px] px-4 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 backdrop-blur-md transition-colors ${
                  streamReactionStats.mine === 'love'
                    ? 'bg-rose-500/30 border-rose-400 text-rose-200'
                    : 'bg-black/60 border-white/15 text-white hover:border-rose-400'
                }`}
              >
                <Heart
                  className={`w-4 h-4 ${
                    streamReactionStats.mine === 'love' ? 'fill-rose-400 text-rose-400' : 'text-rose-400'
                  }`}
                />
                <span>{t.loveReact}</span>
                <span className="font-mono-num">{streamReactionStats.love}</span>
              </button>

              <button
                type="button"
                onClick={() => void handleToggleReaction('stream', 'stream', 'angry')}
                className={`min-h-[44px] px-4 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 backdrop-blur-md transition-colors ${
                  streamReactionStats.mine === 'angry'
                    ? 'bg-amber-500/30 border-amber-400 text-amber-200'
                    : 'bg-black/60 border-white/15 text-white hover:border-amber-400'
                }`}
              >
                <Angry className="w-4 h-4 text-amber-400" />
                <span>{t.angryReact}</span>
                <span className="font-mono-num">{streamReactionStats.angry}</span>
              </button>
            </div>
          </div>

          {giftBanner && (
            <div className="absolute top-16 left-1/2 -translate-x-1/2 px-5 py-2.5 rounded-2xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-sm shadow-2xl flex items-center gap-2">
              <Gift className="w-4 h-4" />
              <span>{giftBanner}</span>
            </div>
          )}
        </div>

        {/* Live Comments, Voice Comments, Host Replies, Gifts & Reactions Panel */}
        <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-white/10 bg-[#12131A] flex flex-col p-3.5 sm:p-4 gap-3 overflow-hidden">
          {/* AI Location-Based Auto-Translation Bar */}
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
            <div className="flex items-center gap-2 min-w-0">
              <Languages className="w-4 h-4 text-[var(--accent)] shrink-0" />
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-white truncate flex items-center gap-1.5">
                  <span>{viewerLocationLang.countryLabel}</span>
                  <span className="text-white/40">·</span>
                  <span className="text-[var(--accent)]">{viewerLocationLang.nativeLabel}</span>
                </p>
                <p className="text-[10px] text-white/55 truncate">
                  {isTranslatingComments ? t.translatingComment : t.translatingToLocation}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAutoTranslateEnabled((prev) => !prev)}
              className={`min-h-[34px] px-3 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                autoTranslateEnabled
                  ? 'bg-[var(--accent)]/15 border-[var(--accent)]/50 text-[var(--accent)]'
                  : 'bg-white/5 border-white/10 text-white/60 hover:text-white'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>{t.autoTranslateComments}</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
            {comments.length === 0 ? (
              <div className="rounded-xl px-3 py-2.5 text-xs bg-white/5 text-white/75">
                <span className="font-semibold text-[var(--accent)]">{stream.hostName}: </span>
                <span>Welcome to the live lounge. Say hello, send a voice comment or gift!</span>
              </div>
            ) : (
              comments.map((c) => {
                const reactInfo = commentReactionsMap.get(c.id) || {
                  love: 0,
                  angry: 0,
                  mine: null,
                  hostReaction: null,
                };
                const isPlaying = playingCommentId === c.id;
                const tr = translationsById[c.id];
                const showingOriginal = Boolean(showingOriginalIds[c.id]);
                const hasDistinctTranslation = Boolean(
                  autoTranslateEnabled &&
                    tr &&
                    !tr.isSameLanguage &&
                    tr.translatedText &&
                    tr.translatedText !== c.text
                );
                const renderedText =
                  autoTranslateEnabled && tr && !showingOriginal ? tr.translatedText : c.text;
                const renderedReplyText =
                  autoTranslateEnabled && tr && !showingOriginal && tr.translatedReplyText
                    ? tr.translatedReplyText
                    : c.replyToText;

                const isTopPatron = (c.senderWealthCoins || 0) >= 100000;
                return (
                  <div
                    key={c.id}
                    className={`rounded-xl px-3 py-2.5 text-xs space-y-1.5 border ${
                      c.kind === 'gift'
                        ? 'bg-[var(--accent)]/15 border-[var(--accent)]/40 text-[var(--accent)]'
                        : isTopPatron
                          ? 'bg-gradient-to-r from-indigo-950/60 via-cyan-950/40 to-black/40 border-cyan-300/60 text-white shadow-sm'
                          : c.isHost
                            ? 'bg-emerald-500/10 border-emerald-400/30 text-white'
                            : 'bg-white/5 border-white/10 text-white/90'
                    }`}
                  >
                    {/* Quoted Reply Preview */}
                    {c.replyToSender && (
                      <div className="text-[11px] text-white/65 bg-black/30 rounded-lg px-2 py-1 truncate">
                        <span className="text-[var(--accent)] font-medium">
                          {c.isHost ? `${t.hostReplyBadge} → ` : `${t.replyTo} `}@{c.replyToSender}:{' '}
                        </span>
                        <span>{renderedReplyText}</span>
                      </div>
                    )}

                    {/* Sender Header */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                        <span className="font-semibold text-white truncate">{c.senderName}</span>
                        <EliteBadge
                          wealthCoins={c.senderWealthCoins}
                          lang={currentUser.uiLanguage}
                          size="xs"
                        />
                        {c.isHost && (
                          <span className="text-[10px] font-semibold text-emerald-300">
                            · {t.hostLabel}
                          </span>
                        )}
                      </div>

                      {reactInfo.hostReaction && (
                        <span className="text-[10px] text-[var(--accent)] font-medium shrink-0">
                          {t.hostLabel} {reactInfo.hostReaction === 'love' ? '❤️' : '😡'}
                        </span>
                      )}
                    </div>

                    {/* Body: Gift, Voice Comment Audio Player, or AI Translated Text */}
                    {c.kind === 'gift' ? (
                      <div className="flex items-center gap-1.5 font-medium text-[var(--accent)]">
                        <Gift className="w-3.5 h-3.5 shrink-0" />
                        <span>{c.text}</span>
                      </div>
                    ) : c.kind === 'voice' && c.audioUrl ? (
                      <div className="space-y-1.5 pt-0.5">
                        <button
                          type="button"
                          onClick={() => handleToggleAudioComment(c)}
                          className="min-h-[36px] px-3 rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] text-[11px] font-semibold inline-flex items-center gap-1.5"
                        >
                          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                          <span>{t.liveVoiceComment}</span>
                          <span className="font-mono-num">{c.durationSeconds || 3}s</span>
                        </button>
                        {renderedText && !renderedText.startsWith(t.liveVoiceComment) && (
                          <p className="text-white/90 leading-relaxed break-words">{renderedText}</p>
                        )}
                      </div>
                    ) : (
                      <p className="text-white/90 leading-relaxed break-words">{renderedText}</p>
                    )}

                    {/* Translation Source Hint & Original/Translated Toggle */}
                    {hasDistinctTranslation && tr && (
                      <div className="flex items-center gap-2 text-[10px] text-white/50">
                        <span className="inline-flex items-center gap-1 truncate">
                          <Sparkles className="w-2.5 h-2.5 text-[var(--accent)] shrink-0" />
                          <span>
                            {t.translatedFromLabel}: {tr.detectedLanguage}
                          </span>
                        </span>
                        <span>·</span>
                        <button
                          type="button"
                          onClick={() =>
                            setShowingOriginalIds((prev) => ({
                              ...prev,
                              [c.id]: !prev[c.id],
                            }))
                          }
                          className="text-[var(--accent)] hover:underline shrink-0"
                        >
                          {showingOriginal ? t.showTranslatedComment : t.showOriginalComment}
                        </button>
                      </div>
                    )}

                    {/* Per-Comment Love, Angry & Reply Action Row */}
                    <div className="flex items-center gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => void handleToggleReaction('comment', c.id, 'love')}
                        className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] inline-flex items-center gap-1 transition-colors ${
                          reactInfo.mine === 'love'
                            ? 'bg-rose-500/25 border-rose-400 text-rose-200'
                            : 'bg-black/30 border-white/10 text-white/70 hover:text-white'
                        }`}
                      >
                        <Heart
                          className={`w-3 h-3 ${
                            reactInfo.mine === 'love' ? 'fill-rose-400 text-rose-400' : 'text-rose-400'
                          }`}
                        />
                        <span className="font-mono-num">{reactInfo.love}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleToggleReaction('comment', c.id, 'angry')}
                        className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] inline-flex items-center gap-1 transition-colors ${
                          reactInfo.mine === 'angry'
                            ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                            : 'bg-black/30 border-white/10 text-white/70 hover:text-white'
                        }`}
                      >
                        <Angry className="w-3 h-3 text-amber-400" />
                        <span className="font-mono-num">{reactInfo.angry}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setReplyTarget(c)}
                        className="min-h-[32px] px-2.5 rounded-lg border border-white/10 bg-black/30 text-[11px] text-white/75 hover:text-[var(--accent)] hover:border-[var(--accent)]/50 inline-flex items-center gap-1 ml-auto"
                      >
                        <Reply className="w-3 h-3" />
                        <span>{t.replyTo}</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={commentsEndRef} />
          </div>

          {stageError && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-2 text-xs text-rose-200 flex items-center justify-between gap-2">
              <span>{stageError}</span>
              {onOpenWallet && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenWallet();
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] text-[11px] font-semibold shrink-0"
                >
                  {t.buyCoins}
                </button>
              )}
            </div>
          )}

          {/* Coin-Purchased Gift Bar */}
          <div className="border-t border-white/10 pt-2.5 space-y-2">
            <div className="flex items-center justify-between text-xs text-white/60">
              <span>{t.sendGift}</span>
              <span className="font-mono-num text-[var(--accent)]">
                {coinBalance} {t.coins}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-1.5">
              {gifts
                .filter((g) => g.active)
                .map((gift) => (
                  <button
                    key={gift.id}
                    type="button"
                    onClick={() => void handleGiftClick(gift)}
                    className="min-h-[42px] rounded-xl bg-white/5 hover:bg-[var(--accent)]/20 border border-white/10 px-3 py-1.5 text-left transition-colors"
                  >
                    <p className="text-xs font-semibold truncate">{gift.name}</p>
                    <p className="text-[11px] font-mono-num text-[var(--accent)]">
                      {gift.coinCost} {t.coins}
                    </p>
                  </button>
                ))}
            </div>
          </div>

          {/* Active Reply Banner */}
          {replyTarget && (
            <div className="rounded-xl bg-[var(--accent)]/15 border border-[var(--accent)]/40 px-3 py-2 text-xs flex items-center justify-between gap-2">
              <div className="min-w-0 truncate">
                <span className="text-[var(--accent)] font-semibold">
                  {t.replyingTo} @{replyTarget.senderName}:{' '}
                </span>
                <span className="text-white/80">
                  {replyTarget.kind === 'voice' ? t.liveVoiceComment : replyTarget.text}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setReplyTarget(null)}
                className="text-white/70 hover:text-white shrink-0"
                aria-label={t.cancelReply}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Comment Composer: Text Input + Voice Comment Button + Send */}
          <form onSubmit={(e) => void handleTextSubmit(e)} className="flex gap-2 items-center">
            <button
              type="button"
              onClick={() => void toggleVoiceComment()}
              title={recordingVoice ? t.stopVoiceComment : t.liveVoiceComment}
              className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                recordingVoice
                  ? 'bg-rose-600 border-rose-500 text-white'
                  : 'bg-black/40 border-white/15 text-[var(--accent)] hover:border-[var(--accent)]'
              }`}
            >
              {recordingVoice ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              {recordingVoice && <span className="font-mono-num">{voiceSecs}s</span>}
            </button>

            <input
              type="text"
              value={messageInput}
              onChange={(e) => setMessageInput(e.target.value)}
              placeholder={
                replyTarget ? `${t.replyingTo} @${replyTarget.senderName}...` : t.chatPlaceholder
              }
              className="flex-1 min-h-[44px] rounded-xl bg-black/40 border border-white/10 px-3 text-sm text-white placeholder:text-white/40"
            />

            <button
              type="submit"
              disabled={sendingComment || !messageInput.trim()}
              className="min-h-[44px] min-w-[44px] rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] flex items-center justify-center disabled:opacity-50"
              aria-label={t.send}
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
