import { useEffect, useRef, useState } from 'react';
import AgoraRTC, {
  type IAgoraRTCClient,
  type ICameraVideoTrack,
  type IMicrophoneAudioTrack,
} from 'agora-rtc-sdk-ng';
import {
  Coins,
  ExternalLink,
  Gift,
  Languages,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  ShieldCheck,
  Video,
  VideoOff,
  Volume2,
} from 'lucide-react';
import { LANGUAGE_OPTIONS, type TranslationStrings } from '../i18n';
import { createCoinCheckoutOrder, requestAgoraToken, translateVoiceTurn } from '../services/api';
import type { AppLanguage, CoinPackage, GiftItem, PlatformConfig, UserProfile } from '../types';

interface SubtitleEntry {
  id: string;
  speaker: string;
  originalText: string;
  translatedText: string;
  sourceLang: AppLanguage;
  targetLang: AppLanguage;
  voiceEngine: string;
}

interface CallStudioModalProps {
  callId: string;
  channelName: string;
  callType: 'video' | 'voice';
  currentUser: UserProfile;
  partner: UserProfile;
  coinBalance: number;
  platformConfig: PlatformConfig;
  gifts: GiftItem[];
  t: TranslationStrings;
  ws: WebSocket | null;
  isFreeTrial?: boolean;
  defaultRechargePackage?: CoinPackage;
  onFreeTrialComplete?: () => Promise<void>;
  onBillMinute: (params: {
    baseCoins: number;
    translationCoins: number;
    commissionCoins: number;
    translationActive: boolean;
  }) => Promise<void>;
  onSendGift: (gift: GiftItem) => Promise<void>;
  onEndCall: (summary: {
    durationSeconds: number;
    baseCoinsBilled: number;
    translationCoinsBilled: number;
  }) => Promise<void>;
}

export function CallStudioModal({
  callId,
  channelName,
  callType,
  currentUser,
  partner,
  coinBalance,
  platformConfig,
  gifts,
  t,
  ws,
  isFreeTrial = false,
  defaultRechargePackage,
  onFreeTrialComplete,
  onBillMinute,
  onSendGift,
  onEndCall,
}: CallStudioModalProps) {
  const [micMuted, setMicMuted] = useState(false);
  const [camOff, setCamOff] = useState(callType === 'voice');
  const [translationOn, setTranslationOn] = useState(false);
  const [translationOwnerUid, setTranslationOwnerUid] = useState<string>('');
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [baseCoinsBilled, setBaseCoinsBilled] = useState(0);
  const [translationCoinsBilled, setTranslationCoinsBilled] = useState(0);
  const [agoraMode, setAgoraMode] = useState<'connecting' | 'agora-live' | 'webrtc-preview'>('connecting');
  const [agoraNotice, setAgoraNotice] = useState<string>('');
  const [subtitles, setSubtitles] = useState<SubtitleEntry[]>([]);
  const [speechText, setSpeechText] = useState('');
  const [translating, setTranslating] = useState(false);
  const [recordingSpeech, setRecordingSpeech] = useState(false);
  const [giftDrawerOpen, setGiftDrawerOpen] = useState(false);
  const [giftFlash, setGiftFlash] = useState<string>('');
  const [sourceLang, setSourceLang] = useState<AppLanguage>(currentUser.spokenLanguage || 'en');
  const [targetLang, setTargetLang] = useState<AppLanguage>(partner.spokenLanguage || 'bn');
  const [errorMsg, setErrorMsg] = useState('');
  const [freeTrialExpired, setFreeTrialExpired] = useState(false);
  const [rechargeUrl, setRechargeUrl] = useState('');

  const localVideoRef = useRef<HTMLDivElement>(null);
  const remoteVideoRef = useRef<HTMLDivElement>(null);
  const fallbackLocalVideoRef = useRef<HTMLVideoElement>(null);
  const agoraClientRef = useRef<IAgoraRTCClient | null>(null);
  const localTracksRef = useRef<{ mic?: IMicrophoneAudioTrack; cam?: ICameraVideoTrack }>({});
  const fallbackStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const freeTrialHandledRef = useRef(false);

  const baseRatePerMin =
    callType === 'video'
      ? partner.ratePerMinuteCoins || platformConfig.baseVideoCoinsPerMin
      : platformConfig.baseVoiceCoinsPerMin;
  const translationSurcharge = platformConfig.translationExtraCoinsPerMin;

  // Join Agora RTC channel (with graceful local WebRTC preview if Super Admin keys are not yet configured)
  useEffect(() => {
    let cancelled = false;

    async function initMedia() {
      try {
        const tokenResp = await requestAgoraToken({
          channelName,
          uid: 0,
          role: 'publisher',
          appIdOverride: platformConfig.agoraAppId,
        });

        if (cancelled) return;

        if (tokenResp.configured && tokenResp.appId && tokenResp.token) {
          const client = AgoraRTC.createClient({
            mode: 'rtc',
            codec: platformConfig.agoraCodec || 'vp8',
          });
          agoraClientRef.current = client;

          if (platformConfig.agoraDualStream) {
            await client.enableDualStream().catch(() => {});
          }

          client.on('user-published', async (user, mediaType) => {
            await client.subscribe(user, mediaType);
            if (mediaType === 'video' && remoteVideoRef.current) {
              user.videoTrack?.play(remoteVideoRef.current);
            }
            if (mediaType === 'audio') {
              user.audioTrack?.play();
            }
          });

          await client.join(tokenResp.appId, channelName, tokenResp.token, tokenResp.uid || null);
          const micTrack = await AgoraRTC.createMicrophoneAudioTrack();
          localTracksRef.current.mic = micTrack;

          if (callType === 'video') {
            const camTrack = await AgoraRTC.createCameraVideoTrack();
            localTracksRef.current.cam = camTrack;
            if (localVideoRef.current) {
              camTrack.play(localVideoRef.current);
            }
            await client.publish([micTrack, camTrack]);
          } else {
            await client.publish([micTrack]);
          }

          if (!cancelled) {
            setAgoraMode('agora-live');
          }
          return;
        }

        // Super Admin has not entered Agora certificate yet: start local camera/mic preview cleanly
        setAgoraNotice(
          tokenResp.message || 'Agora App ID & Certificate can be activated in Super Admin Console.'
        );
      } catch (err) {
        setAgoraNotice(err instanceof Error ? err.message : 'Using local media preview mode.');
      }

      try {
        if (navigator.mediaDevices?.getUserMedia) {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: true,
            video: callType === 'video',
          });
          if (cancelled) {
            stream.getTracks().forEach((tr) => tr.stop());
            return;
          }
          fallbackStreamRef.current = stream;
          if (fallbackLocalVideoRef.current && callType === 'video') {
            fallbackLocalVideoRef.current.srcObject = stream;
          }
        }
      } catch {
        // User may deny camera/mic permission in browser; audio text translation remains available
      }
      if (!cancelled) {
        setAgoraMode('webrtc-preview');
      }
    }

    void initMedia();

    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'room:join', roomId: callId }));
    }

    return () => {
      cancelled = true;
      localTracksRef.current.mic?.close();
      localTracksRef.current.cam?.close();
      void agoraClientRef.current?.leave();
      fallbackStreamRef.current?.getTracks().forEach((tr) => tr.stop());
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'room:leave', roomId: callId }));
      }
    };
  }, [callId, callType, channelName, platformConfig.agoraAppId, platformConfig.agoraCodec, platformConfig.agoraDualStream, ws]);

  // Listen to WebSocket call events (partner subtitles, cloned voice audio, translation toggle, gifts)
  useEffect(() => {
    if (!ws) return;
    const handleMessage = (event: MessageEvent) => {
      try {
        const msg = JSON.parse(String(event.data)) as {
          type: string;
          roomId?: string;
          payload?: Record<string, unknown>;
        };
        if (msg.roomId !== callId || !msg.payload) return;

        if (msg.type === 'call:translated_speech') {
          const p = msg.payload as {
            speaker: string;
            originalText: string;
            translatedText: string;
            sourceLang: AppLanguage;
            targetLang: AppLanguage;
            voiceEngine: string;
            audioBase64?: string;
            audioMimeType?: string;
          };
          setSubtitles((prev) => [
            ...prev.slice(-7),
            {
              id: `${Date.now()}_${Math.random()}`,
              speaker: p.speaker,
              originalText: p.originalText,
              translatedText: p.translatedText,
              sourceLang: p.sourceLang,
              targetLang: p.targetLang,
              voiceEngine: p.voiceEngine,
            },
          ]);
          if (p.audioBase64) {
            const audio = new Audio(`data:${p.audioMimeType || 'audio/mpeg'};base64,${p.audioBase64}`);
            void audio.play().catch(() => {});
          }
        } else if (msg.type === 'call:signal' && msg.payload.action === 'translation_toggle') {
          const enabled = Boolean(msg.payload.enabled);
          setTranslationOn(enabled);
          setTranslationOwnerUid(enabled ? String(msg.payload.byUid || '') : '');
        } else if (msg.type === 'gift:received') {
          setGiftFlash(String(msg.payload.giftName || 'Luxury Gift'));
          setTimeout(() => setGiftFlash(''), 2800);
        }
      } catch {
        // ignore invalid frames
      }
    };

    ws.addEventListener('message', handleMessage);
    return () => ws.removeEventListener('message', handleMessage);
  }, [callId, ws]);

  // Call duration timer & per-minute billing tick
  useEffect(() => {
    if (freeTrialExpired) return;
    const timer = window.setInterval(() => {
      setDurationSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [freeTrialExpired]);

  // Trigger localized coin recharge popup after 2-minute (120s) free welcome call
  useEffect(() => {
    if (!isFreeTrial || durationSeconds < 120 || freeTrialHandledRef.current) return;
    freeTrialHandledRef.current = true;
    setFreeTrialExpired(true);
    void onFreeTrialComplete?.();

    const pack = defaultRechargePackage || {
      id: 'pack_starter',
      label: 'Starter Pack',
      coins: 250,
      bonusCoins: 25,
      priceUsd: 4.99,
      active: true,
    };

    void createCoinCheckoutOrder({
      packageId: pack.id,
      coins: pack.coins,
      bonusCoins: pack.bonusCoins,
      priceUsd: pack.priceUsd,
      checkoutBaseUrl: platformConfig.thirdPartyCheckoutUrl,
    })
      .then((res) => setRechargeUrl(res.externalCheckoutUrl))
      .catch(() => setRechargeUrl(platformConfig.thirdPartyCheckoutUrl));
  }, [
    defaultRechargePackage,
    durationSeconds,
    isFreeTrial,
    onFreeTrialComplete,
    platformConfig.thirdPartyCheckoutUrl,
  ]);

  useEffect(() => {
    if (durationSeconds === 0 || durationSeconds % 60 !== 0) return;
    if (isFreeTrial && durationSeconds <= 120) return;
    const translationCharge =
      translationOn && translationOwnerUid === currentUser.uid ? translationSurcharge : 0;
    const baseCharge = currentUser.role === 'male' ? baseRatePerMin : 0;
    const totalCharged = baseCharge + translationCharge;
    const commissionEarned = Math.round(
      ((baseRatePerMin + (translationOn ? translationSurcharge : 0)) *
        platformConfig.femaleCommissionPercent) /
        100
    );

    setBaseCoinsBilled((prev) => prev + baseCharge);
    setTranslationCoinsBilled((prev) => prev + translationCharge);

    void onBillMinute({
      baseCoins: totalCharged > 0 ? baseCharge : 0,
      translationCoins: translationCharge,
      commissionCoins: commissionEarned,
      translationActive: translationOn,
    });
  }, [
    baseRatePerMin,
    currentUser.role,
    currentUser.uid,
    durationSeconds,
    isFreeTrial,
    onBillMinute,
    platformConfig.femaleCommissionPercent,
    translationOn,
    translationOwnerUid,
    translationSurcharge,
  ]);

  const toggleMic = async () => {
    const nextMuted = !micMuted;
    setMicMuted(nextMuted);
    if (localTracksRef.current.mic) {
      await localTracksRef.current.mic.setEnabled(!nextMuted);
    }
    fallbackStreamRef.current?.getAudioTracks().forEach((tr) => {
      tr.enabled = !nextMuted;
    });
  };

  const toggleCam = async () => {
    if (callType !== 'video') return;
    const nextOff = !camOff;
    setCamOff(nextOff);
    if (localTracksRef.current.cam) {
      await localTracksRef.current.cam.setEnabled(!nextOff);
    }
    fallbackStreamRef.current?.getVideoTracks().forEach((tr) => {
      tr.enabled = !nextOff;
    });
  };

  const handleToggleTranslation = () => {
    const next = !translationOn;
    if (!isFreeTrial && next && coinBalance < translationSurcharge) {
      setErrorMsg('Insufficient coin balance to activate Live Translation.');
      return;
    }
    setErrorMsg('');
    setTranslationOn(next);
    setTranslationOwnerUid(next ? currentUser.uid : '');

    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: 'call:signal',
          roomId: callId,
          payload: {
            action: 'translation_toggle',
            enabled: next,
            byUid: currentUser.uid,
          },
        })
      );
    }
  };

  const runVoiceTranslation = async (params: { text?: string; audioBase64?: string; mimeType?: string }) => {
    setTranslating(true);
    setErrorMsg('');
    try {
      const result = await translateVoiceTurn({
        ...params,
        sourceLang,
        targetLang,
        speakerVoiceId: currentUser.elevenLabsVoiceId,
        elevenLabsModelId: platformConfig.elevenLabsModelId,
        latencyTier: platformConfig.elevenLabsLatencyTier,
      });

      const entry: SubtitleEntry = {
        id: `${Date.now()}`,
        speaker: currentUser.displayName,
        originalText: result.originalText,
        translatedText: result.translatedText,
        sourceLang: result.sourceLang,
        targetLang: result.targetLang,
        voiceEngine: result.voiceEngine,
      };
      setSubtitles((prev) => [...prev.slice(-7), entry]);
      setSpeechText('');

      if (result.audioBase64) {
        const audio = new Audio(`data:${result.audioMimeType};base64,${result.audioBase64}`);
        void audio.play().catch(() => {});
      }

      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(
          JSON.stringify({
            type: 'call:translated_speech',
            roomId: callId,
            payload: {
              ...entry,
              audioBase64: result.audioBase64,
              audioMimeType: result.audioMimeType,
            },
          })
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Translation failed.');
    } finally {
      setTranslating(false);
    }
  };

  const startLiveSpeechCapture = async () => {
    setErrorMsg('');
    try {
      const stream =
        fallbackStreamRef.current ||
        (await navigator.mediaDevices.getUserMedia({ audio: true }));
      const recorder = new MediaRecorder(stream);
      recordedChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64 = String(reader.result || '');
          void runVoiceTranslation({ audioBase64: base64, mimeType: blob.type });
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordingSpeech(true);
    } catch {
      setErrorMsg('Microphone permission is required for live voice capture.');
    }
  };

  const stopLiveSpeechCapture = () => {
    mediaRecorderRef.current?.stop();
    setRecordingSpeech(false);
  };

  const formatDuration = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#07070A] text-[#F8F7F4] flex flex-col">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-white/10 bg-black/50 backdrop-blur-md">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={partner.avatarUrl}
            alt={partner.displayName}
            referrerPolicy="no-referrer"
            className="w-10 h-10 rounded-full object-cover border border-[var(--accent)]/50 shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-sm truncate">{partner.displayName}</span>
              {partner.isVerified && <ShieldCheck className="w-4 h-4 text-[var(--accent)] shrink-0" />}
            </div>
            <p className="text-xs text-white/60 font-mono-num">
              {callType === 'video' ? t.videoCall : t.voiceCall} · {formatDuration(durationSeconds)} ·{' '}
              {agoraMode === 'agora-live' ? 'Agora SD-RTN' : 'Local Studio'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {isFreeTrial && !freeTrialExpired && (
            <div className="text-right">
              <p className="text-[11px] text-emerald-400 font-medium">{t.freeTrialRemaining}</p>
              <p className="text-sm font-semibold font-mono-num text-emerald-300">
                {formatDuration(Math.max(0, 120 - durationSeconds))}
              </p>
            </div>
          )}
          <div className="text-right">
            <p className="text-xs text-white/60">{t.coins}</p>
            <p className="text-sm font-semibold font-mono-num text-[var(--accent)]">{coinBalance}</p>
          </div>
        </div>
      </div>

      {/* Main Stage */}
      <div className="relative flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Video / Avatar Canvas */}
        <div className="relative lg:col-span-8 bg-[#0D0E14] flex items-center justify-center overflow-hidden">
          {callType === 'video' ? (
            <>
              <div ref={remoteVideoRef} className="absolute inset-0 w-full h-full" />
              <img
                src={partner.avatarUrl}
                alt={partner.displayName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-80"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/40" />

              {/* Local PiP Camera */}
              <div className="absolute top-4 right-4 w-28 sm:w-36 aspect-[3/4] rounded-2xl overflow-hidden border border-white/20 bg-black shadow-2xl">
                <div ref={localVideoRef} className="w-full h-full" />
                <video
                  ref={fallbackLocalVideoRef}
                  autoPlay
                  muted
                  playsInline
                  className={`w-full h-full object-cover ${agoraMode === 'agora-live' ? 'hidden' : 'block'}`}
                />
                {camOff && (
                  <div className="absolute inset-0 bg-[#12131A] flex items-center justify-center text-xs text-white/60">
                    Cam Off
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center gap-5 p-6 text-center">
              <div className="relative">
                <img
                  src={partner.avatarUrl}
                  alt={partner.displayName}
                  referrerPolicy="no-referrer"
                  className="w-36 h-36 rounded-full object-cover border-2 border-[var(--accent)]"
                />
              </div>
              <div>
                <h3 className="font-display text-3xl font-semibold">{partner.displayName}</h3>
                <p className="text-sm text-white/60 mt-1 font-mono-num">
                  P2P Audio · {baseRatePerMin} {t.coinsPerMin}
                </p>
              </div>
            </div>
          )}

          {/* Gift Flash Banner */}
          {giftFlash && (
            <div className="absolute top-6 left-1/2 -translate-x-1/2 px-5 py-2.5 rounded-2xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-sm shadow-xl flex items-center gap-2">
              <Gift className="w-4 h-4" />
              <span>{giftFlash}</span>
            </div>
          )}

          {/* Subtitles Overlay on Mobile/Stage */}
          {subtitles.length > 0 && (
            <div className="absolute bottom-4 left-4 right-4 max-w-xl mx-auto space-y-2 pointer-events-none">
              {subtitles.slice(-2).map((sub) => (
                <div
                  key={sub.id}
                  className="rounded-2xl bg-black/75 backdrop-blur-md border border-white/10 px-4 py-2.5 text-sm"
                >
                  <div className="flex items-center justify-between text-xs text-[var(--accent)] mb-0.5">
                    <span>
                      {sub.speaker} ({sub.sourceLang.toUpperCase()} → {sub.targetLang.toUpperCase()})
                    </span>
                    <span className="text-white/50">{sub.voiceEngine === 'elevenlabs-clone' ? 'ElevenLabs Clone' : 'AI Voice'}</span>
                  </div>
                  <p className="font-medium text-white">{sub.translatedText}</p>
                  <p className="text-xs text-white/55 mt-0.5">{sub.originalText}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Live Translation Side Studio */}
        <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-white/10 bg-[#111219] flex flex-col p-4 gap-3 overflow-y-auto">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
            <div>
              <div className="flex items-center gap-2">
                <Languages className="w-4 h-4 text-[var(--accent)]" />
                <h4 className="text-sm font-semibold">{t.liveTranslation}</h4>
              </div>
              <p className="text-xs text-white/60 mt-0.5">
                +{translationSurcharge} {t.coinsPerMin} · {t.translationSurchargeNote}
              </p>
            </div>
            <button
              type="button"
              onClick={handleToggleTranslation}
              className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                translationOn
                  ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'bg-white/10 text-white hover:bg-white/15'
              }`}
            >
              {translationOn ? t.translationOn : t.translationOff}
            </button>
          </div>

          {agoraNotice && (
            <p className="text-xs text-amber-300/90 bg-amber-500/10 border border-amber-500/20 rounded-xl px-3 py-2">
              {agoraNotice}
            </p>
          )}

          {errorMsg && (
            <p className="text-xs text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-xl px-3 py-2">
              {errorMsg}
            </p>
          )}

          {/* Language Pair Selection */}
          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs text-white/60 space-y-1">
              <span>Speak</span>
              <select
                value={sourceLang}
                onChange={(e) => setSourceLang(e.target.value as AppLanguage)}
                className="w-full min-h-[44px] rounded-xl bg-black/40 border border-white/10 px-3 text-sm text-white"
              >
                {LANGUAGE_OPTIONS.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName} ({l.englishName})
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs text-white/60 space-y-1">
              <span>Translate To</span>
              <select
                value={targetLang}
                onChange={(e) => setTargetLang(e.target.value as AppLanguage)}
                className="w-full min-h-[44px] rounded-xl bg-black/40 border border-white/10 px-3 text-sm text-white"
              >
                {LANGUAGE_OPTIONS.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName} ({l.englishName})
                  </option>
                ))}
              </select>
            </label>
          </div>

          {translationOn ? (
            <div className="space-y-3 flex-1 flex flex-col">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={recordingSpeech ? stopLiveSpeechCapture : startLiveSpeechCapture}
                  disabled={translating}
                  className={`flex-1 min-h-[44px] rounded-xl px-4 text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                    recordingSpeech
                      ? 'bg-rose-600 text-white'
                      : 'bg-[var(--accent)] text-[var(--accent-ink)]'
                  }`}
                >
                  <Volume2 className="w-4 h-4" />
                  <span>{recordingSpeech ? t.stopAndTranslate : t.recordVoice}</span>
                </button>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (speechText.trim()) {
                    void runVoiceTranslation({ text: speechText.trim() });
                  }
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={speechText}
                  onChange={(e) => setSpeechText(e.target.value)}
                  placeholder={t.typeToTranslate}
                  className="flex-1 min-h-[44px] rounded-xl bg-black/40 border border-white/10 px-3 text-sm text-white placeholder:text-white/40"
                />
                <button
                  type="submit"
                  disabled={translating || !speechText.trim()}
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center disabled:opacity-40"
                  aria-label={t.sendSpeech}
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>

              <div className="flex-1 min-h-[120px] rounded-xl bg-black/30 border border-white/10 p-3 space-y-2 overflow-y-auto">
                {subtitles.length === 0 ? (
                  <p className="text-xs text-white/45">{t.speakToTranslate}</p>
                ) : (
                  subtitles.map((s) => (
                    <div key={s.id} className="text-xs border-b border-white/5 pb-2 last:border-0">
                      <span className="text-[var(--accent)] font-medium">{s.speaker}: </span>
                      <span className="text-white">{s.translatedText}</span>
                      <p className="text-white/45 mt-0.5">{s.originalText}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : (
            <div className="flex-1 rounded-xl border border-dashed border-white/10 p-4 flex flex-col items-center justify-center text-center gap-2 text-xs text-white/55">
              <Languages className="w-6 h-6 text-[var(--accent)]" />
              <p>
                Enable {t.liveTranslation} to speak naturally while ElevenLabs clones your voice into{' '}
                {LANGUAGE_OPTIONS.find((l) => l.code === targetLang)?.nativeName}.
              </p>
            </div>
          )}

          {/* Gift Drawer Inside Call */}
          {giftDrawerOpen && (
            <div className="rounded-2xl bg-black/50 border border-white/10 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">{t.sendGift}</span>
                <button
                  type="button"
                  onClick={() => setGiftDrawerOpen(false)}
                  className="text-xs text-white/50 hover:text-white"
                >
                  Close
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {gifts.filter((g) => g.active).map((gift) => (
                  <button
                    key={gift.id}
                    type="button"
                    onClick={() => {
                      void onSendGift(gift).then(() => {
                        setGiftFlash(`${gift.name} (-${gift.coinCost} ${t.coins})`);
                        setTimeout(() => setGiftFlash(''), 2500);
                        if (ws && ws.readyState === WebSocket.OPEN) {
                          ws.send(
                            JSON.stringify({
                              type: 'gift:send',
                              roomId: callId,
                              payload: { giftName: gift.name, coinCost: gift.coinCost, sender: currentUser.displayName },
                            })
                          );
                        }
                      });
                    }}
                    className="min-h-[44px] rounded-xl bg-white/5 hover:bg-[var(--accent)]/20 border border-white/10 px-3 py-2 text-left transition-colors"
                  >
                    <p className="text-xs font-semibold truncate">{gift.name}</p>
                    <p className="text-[11px] font-mono-num text-[var(--accent)]">{gift.coinCost} {t.coins}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Ergonomic Thumb Control Bar */}
      <div className="px-4 py-3 pb-safe border-t border-white/10 bg-black/80 backdrop-blur-md flex items-center justify-center gap-3 sm:gap-4">
        <button
          type="button"
          onClick={toggleMic}
          className={`min-h-[48px] min-w-[48px] px-4 rounded-2xl flex items-center justify-center gap-2 text-xs font-medium transition-colors ${
            micMuted ? 'bg-rose-600 text-white' : 'bg-white/10 text-white hover:bg-white/15'
          }`}
          aria-label={t.mute}
        >
          {micMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          <span className="hidden sm:inline">{t.mute}</span>
        </button>

        {callType === 'video' && (
          <button
            type="button"
            onClick={toggleCam}
            className={`min-h-[48px] min-w-[48px] px-4 rounded-2xl flex items-center justify-center gap-2 text-xs font-medium transition-colors ${
              camOff ? 'bg-rose-600 text-white' : 'bg-white/10 text-white hover:bg-white/15'
            }`}
            aria-label={t.camera}
          >
            {camOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
            <span className="hidden sm:inline">{t.camera}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setGiftDrawerOpen((prev) => !prev)}
          className="min-h-[48px] min-w-[48px] px-4 rounded-2xl bg-[var(--accent)]/15 border border-[var(--accent)]/40 text-[var(--accent)] flex items-center justify-center gap-2 text-xs font-semibold"
        >
          <Gift className="w-5 h-5" />
          <span className="hidden sm:inline">{t.sendGift}</span>
        </button>

        <button
          type="button"
          onClick={() =>
            void onEndCall({
              durationSeconds,
              baseCoinsBilled,
              translationCoinsBilled,
            })
          }
          className="min-h-[48px] px-6 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs flex items-center gap-2 transition-colors"
        >
          <PhoneOff className="w-5 h-5" />
          <span>{t.endCall}</span>
        </button>
      </div>

      {/* Localized Notification & Coin Recharge Popup after 2-Minute Free Call */}
      {freeTrialExpired && (
        <div className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-md flex flex-col items-center justify-center p-4 gap-4">
          {/* Top Localized Notification Alert */}
          <div
            role="alert"
            className="max-w-md w-full rounded-2xl border border-[var(--accent)]/50 bg-[#1B1810] px-4 py-3 flex items-center gap-3 shadow-xl"
          >
            <Coins className="w-5 h-5 text-[var(--accent)] shrink-0" />
            <p className="text-xs font-medium text-amber-100">{t.freeCallEndedTitle}</p>
          </div>

          {/* Recharge Coins Popup Dialog */}
          <div className="max-w-md w-full rounded-3xl border border-[var(--accent)]/40 bg-[#12131A] text-white p-6 space-y-5 shadow-2xl text-center">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--accent)]/15 border border-[var(--accent)]/40 flex items-center justify-center text-[var(--accent)]">
              <Coins className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h3 className="font-display text-2xl font-bold text-white">{t.freeCallEndedTitle}</h3>
              <p className="text-sm text-white/75 leading-relaxed">{t.freeCallEndedDesc}</p>
            </div>

            <div className="space-y-2.5 pt-1">
              <a
                href={rechargeUrl || platformConfig.thirdPartyCheckoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[48px] px-5 rounded-2xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-sm inline-flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
              >
                <span>{t.rechargeCoinsBtn}</span>
                <ExternalLink className="w-4 h-4" />
              </a>

              <button
                type="button"
                onClick={() =>
                  void onEndCall({
                    durationSeconds,
                    baseCoinsBilled,
                    translationCoinsBilled,
                  })
                }
                className="w-full min-h-[44px] rounded-2xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-medium text-white/80 transition-colors"
              >
                {t.endCall}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
