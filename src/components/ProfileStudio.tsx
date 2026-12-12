import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Eye,
  FileText,
  Mic,
  Palette,
  RefreshCw,
  ScanLine,
  Send,
  ShieldCheck,
  Square,
  Upload,
} from 'lucide-react';
import { COUNTRY_OPTIONS } from '../data/countries';
import { AVATAR_PRESETS, INTEREST_OPTIONS } from '../data/seedCatalog';
import { LANGUAGE_OPTIONS, type TranslationStrings } from '../i18n';
import {
  cloneVoiceWithElevenLabs,
  scanKycDocument,
  verifyKycSelfieMatch,
  type ScannedKycDocumentResult,
} from '../services/api';
import type {
  AppLanguage,
  ThemePreset,
  TimelinePost,
  UserPrivate,
  UserProfile,
  UserRole,
} from '../types';
import { EliteBadge, WealthPrestigePanel } from './EliteBadge';
import { VoiceTimelineCard } from './VoiceTimelineCard';

const THEME_PRESETS: Array<{ id: ThemePreset; label: string; swatch: string }> = [
  { id: 'dark-luxury-gold', label: 'Dark Luxury Gold', swatch: '#F5C542' },
  { id: 'obsidian-emerald', label: 'Obsidian Emerald', swatch: '#10B981' },
  { id: 'velvet-crimson', label: 'Velvet Crimson', swatch: '#F43F5E' },
  { id: 'pearl-ivory', label: 'Pearl Ivory Light', swatch: '#FAF8F5' },
];

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const size = 240;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas unavailable'));
        return;
      }
      const minSide = Math.min(img.width, img.height);
      const sx = (img.width - minSide) / 2;
      const sy = (img.height - minSide) / 2;
      ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
      let quality = 0.72;
      let dataUrl = canvas.toDataURL('image/jpeg', quality);
      while (dataUrl.length > 60000 && quality > 0.35) {
        quality -= 0.1;
        dataUrl = canvas.toDataURL('image/jpeg', quality);
      }
      resolve(dataUrl);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not load selected image file.'));
    };
    img.src = objectUrl;
  });
}

async function compressDocumentImageToDataUrl(file: File): Promise<{
  dataUrl: string;
  mimeType: string;
}> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1280;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * scale));
      const h = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0, w, h);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      resolve({ dataUrl, mimeType: 'image/jpeg' });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read document image.'));
    };
    img.src = objectUrl;
  });
}

interface ProfileStudioProps {
  profile: UserProfile;
  privateData: UserPrivate;
  isAdminUser: boolean;
  myTimelinePosts: TimelinePost[];
  t: TranslationStrings;
  onSaveProfile: (updates: Partial<UserProfile>) => Promise<void>;
  onCreateTimelinePost: (payload: {
    caption: string;
    audioUrl: string;
    durationSeconds: number;
  }) => Promise<void>;
  onDeleteTimelinePost: (post: TimelinePost) => Promise<void>;
  onLikeTimelinePost: (post: TimelinePost) => Promise<void>;
  onPreviewPublicProfile: () => void;
  onAiKycVerified: (payload: {
    fullName: string;
    documentType: string;
    documentRef: string;
    dateOfBirth: string;
    age: number;
    reason: string;
  }) => Promise<void>;
  onSubmitKyc: (payload: {
    fullName: string;
    documentType: string;
    documentRef: string;
    selfieNote: string;
  }) => Promise<void>;
}

export function ProfileStudio({
  profile,
  privateData,
  isAdminUser,
  myTimelinePosts,
  t,
  onSaveProfile,
  onCreateTimelinePost,
  onDeleteTimelinePost,
  onLikeTimelinePost,
  onPreviewPublicProfile,
  onAiKycVerified,
  onSubmitKyc,
}: ProfileStudioProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatarUrl);
  const [headline, setHeadline] = useState(profile.headline || '');
  const [bio, setBio] = useState(profile.bio);
  const [country, setCountry] = useState(profile.country || 'Bangladesh');
  const [interests, setInterests] = useState<string[]>(profile.interests || []);
  const [role, setRole] = useState<UserRole>(profile.role);
  const [spokenLanguage, setSpokenLanguage] = useState<AppLanguage>(profile.spokenLanguage);
  const [preferredTranslationLanguage, setPreferredTranslationLanguage] = useState<AppLanguage>(
    profile.preferredTranslationLanguage
  );
  const [ratePerMinuteCoins, setRatePerMinuteCoins] = useState(profile.ratePerMinuteCoins);
  const [themePreset, setThemePreset] = useState<ThemePreset>(profile.themePreset);
  const [uiLanguage, setUiLanguage] = useState<AppLanguage>(profile.uiLanguage);
  const [saving, setSaving] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Voice Timeline composer state
  const [timelineCaption, setTimelineCaption] = useState('');
  const [recordingTimeline, setRecordingTimeline] = useState(false);
  const [recordingSecs, setRecordingSecs] = useState(0);
  const [draftAudioUrl, setDraftAudioUrl] = useState('');
  const [draftDurationSecs, setDraftDurationSecs] = useState(0);
  const [postingTimeline, setPostingTimeline] = useState(false);
  const timelineRecorderRef = useRef<MediaRecorder | null>(null);
  const timelineChunksRef = useRef<Blob[]>([]);
  const timelineTimerRef = useRef<number | null>(null);
  const timelineSecsRef = useRef(0);

  // ElevenLabs voice cloning state
  const [recordingSample, setRecordingSample] = useState(false);
  const [cloningVoice, setCloningVoice] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  // AI ID Scan + Live Selfie KYC state
  const [documentType, setDocumentType] = useState('National ID');
  const [idDocDataUrl, setIdDocDataUrl] = useState('');
  const [scanningId, setScanningId] = useState(false);
  const [scannedDoc, setScannedDoc] = useState<ScannedKycDocumentResult | null>(null);
  const [selfieStreamActive, setSelfieStreamActive] = useState(false);
  const [selfieCameraError, setSelfieCameraError] = useState('');
  const [verifyingSelfie, setVerifyingSelfie] = useState(false);
  const [kycStatusMsg, setKycStatusMsg] = useState('');
  const [kycErrorMsg, setKycErrorMsg] = useState('');
  const selfieVideoRef = useRef<HTMLVideoElement | null>(null);
  const selfieStreamRef = useRef<MediaStream | null>(null);

  const stopSelfieCamera = () => {
    if (selfieStreamRef.current) {
      selfieStreamRef.current.getTracks().forEach((tr) => tr.stop());
      selfieStreamRef.current = null;
    }
    if (selfieVideoRef.current) {
      selfieVideoRef.current.srcObject = null;
    }
    setSelfieStreamActive(false);
  };

  const startSelfieCamera = async () => {
    stopSelfieCamera();
    setSelfieCameraError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      selfieStreamRef.current = stream;
      setSelfieStreamActive(true);
      window.setTimeout(() => {
        if (selfieVideoRef.current) {
          selfieVideoRef.current.srcObject = stream;
          void selfieVideoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setSelfieCameraError('Live camera access was blocked or unavailable.');
      setSelfieStreamActive(false);
    }
  };

  useEffect(() => {
    return () => {
      if (timelineTimerRef.current) window.clearInterval(timelineTimerRef.current);
      if (selfieStreamRef.current) {
        selfieStreamRef.current.getTracks().forEach((tr) => tr.stop());
      }
    };
  }, []);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarBusy(true);
    setErrorMsg('');
    setSavedNotice('');
    try {
      const compressed = await compressImageToDataUrl(file);
      setAvatarUrl(compressed);
      await onSaveProfile({ avatarUrl: compressed });
      setSavedNotice('Profile photo updated.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to process profile photo.');
    } finally {
      setAvatarBusy(false);
    }
  };

  const toggleInterest = (tag: string) => {
    setInterests((prev) => {
      if (prev.includes(tag)) return prev.filter((item) => item !== tag);
      if (prev.length >= 6) return prev;
      return [...prev, tag];
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    setSavedNotice('');
    try {
      const nextRole =
        isAdminUser && role === 'admin' ? 'admin' : role === 'female' ? 'female' : 'male';
      await onSaveProfile({
        displayName: displayName.trim().slice(0, 60),
        avatarUrl,
        headline: headline.trim().slice(0, 120),
        bio: bio.trim().slice(0, 280),
        country: country.trim().slice(0, 64),
        interests: interests.slice(0, 6),
        role: nextRole,
        gender: nextRole === 'female' ? 'female' : 'male',
        spokenLanguage,
        preferredTranslationLanguage,
        ratePerMinuteCoins: Math.min(5000, Math.max(0, Number(ratePerMinuteCoins) || 50)),
        themePreset,
        uiLanguage,
      });
      setSavedNotice('Profile, photo, language, and theme saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  // Record a Voice Note for User Timeline
  const stopTimelineRecording = () => {
    if (timelineTimerRef.current) {
      window.clearInterval(timelineTimerRef.current);
      timelineTimerRef.current = null;
    }
    timelineRecorderRef.current?.stop();
    setRecordingTimeline(false);
  };

  const toggleTimelineRecording = async () => {
    if (recordingTimeline) {
      stopTimelineRecording();
      return;
    }
    setErrorMsg('');
    setSavedNotice('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : undefined;
      const recorder = new MediaRecorder(stream, {
        ...(preferredMime ? { mimeType: preferredMime } : {}),
        audioBitsPerSecond: 24000,
      });
      timelineChunksRef.current = [];
      timelineSecsRef.current = 0;
      setRecordingSecs(0);

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) timelineChunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(timelineChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        const reader = new FileReader();
        reader.onloadend = () => {
          const dataUrl = String(reader.result || '');
          if (dataUrl.length > 350000) {
            setErrorMsg('Voice recording was too large. Keep timeline clips under 20 seconds.');
            return;
          }
          setDraftAudioUrl(dataUrl);
          setDraftDurationSecs(Math.max(1, timelineSecsRef.current));
        };
        reader.readAsDataURL(blob);
      };

      timelineRecorderRef.current = recorder;
      recorder.start();
      setRecordingTimeline(true);

      timelineTimerRef.current = window.setInterval(() => {
        timelineSecsRef.current += 1;
        setRecordingSecs(timelineSecsRef.current);
        if (timelineSecsRef.current >= 20) {
          stopTimelineRecording();
        }
      }, 1000);
    } catch {
      setErrorMsg('Microphone permission is required to record a timeline voice note.');
    }
  };

  const handleTimelineAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    if (file.size > 240000) {
      setErrorMsg('Audio file must be under 240 KB for fast timeline playback.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = String(reader.result || '');
      const audio = new Audio(dataUrl);
      audio.onloadedmetadata = () => {
        const dur = Number.isFinite(audio.duration) ? Math.min(60, Math.max(1, Math.round(audio.duration))) : 10;
        setDraftAudioUrl(dataUrl);
        setDraftDurationSecs(dur);
      };
      audio.onerror = () => {
        setDraftAudioUrl(dataUrl);
        setDraftDurationSecs(10);
      };
    };
    reader.readAsDataURL(file);
  };

  const handlePublishTimelinePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftAudioUrl) return;
    setPostingTimeline(true);
    setErrorMsg('');
    setSavedNotice('');
    try {
      await onCreateTimelinePost({
        caption: timelineCaption.trim().slice(0, 300),
        audioUrl: draftAudioUrl,
        durationSeconds: Math.max(1, Math.min(60, draftDurationSecs || 5)),
      });
      setTimelineCaption('');
      setDraftAudioUrl('');
      setDraftDurationSecs(0);
      setSavedNotice('Voice note published to your profile timeline.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to post voice timeline.');
    } finally {
      setPostingTimeline(false);
    }
  };

  const processVoiceSample = async (blob: Blob) => {
    setCloningVoice(true);
    setErrorMsg('');
    setSavedNotice('');
    try {
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve, reject) => {
        reader.onloadend = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read audio sample.'));
        reader.readAsDataURL(blob);
      });
      const result = await cloneVoiceWithElevenLabs({
        name: `${displayName.trim() || 'Aurelia'}_Clone`,
        audioBase64: base64,
        mimeType: blob.type || 'audio/webm',
        description: `Voice clone for ${profile.uid}`,
      });
      await onSaveProfile({ elevenLabsVoiceId: result.voiceId });
      setSavedNotice(`ElevenLabs Voice Clone ready (${result.voiceId}).`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Voice cloning failed.');
    } finally {
      setCloningVoice(false);
    }
  };

  const toggleVoiceSampleRecording = async () => {
    if (recordingSample) {
      mediaRecorderRef.current?.stop();
      setRecordingSample(false);
      return;
    }
    setErrorMsg('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        void processVoiceSample(blob);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordingSample(true);
    } catch {
      setErrorMsg('Microphone permission is required to record your voice sample.');
    }
  };

  const handleAudioFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void processVoiceSample(file);
    }
  };

  const handleIdDocumentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopSelfieCamera();
    setScannedDoc(null);
    setKycErrorMsg('');
    setKycStatusMsg('');
    setScanningId(true);
    try {
      const compressed = await compressDocumentImageToDataUrl(file);
      setIdDocDataUrl(compressed.dataUrl);
      const result = await scanKycDocument({
        imageBase64: compressed.dataUrl,
        mimeType: compressed.mimeType,
        declaredDocumentType: documentType,
      });

      if (!result.isValidGovId || !result.dateOfBirth || !result.hasFacePhoto) {
        setKycErrorMsg(result.summary || t.kycInvalidIdRetry);
        return;
      }
      if (result.calculatedAge !== null && result.calculatedAge < 18) {
        setKycErrorMsg('Users must be at least 18 years old to verify.');
        return;
      }
      setScannedDoc(result);
      setKycStatusMsg(t.kycIdVerifiedReady);
      // Automatically launch Live Selfie camera immediately after ID upload + scan succeeds
      await startSelfieCamera();
    } catch (err) {
      setKycErrorMsg(err instanceof Error ? err.message : t.kycInvalidIdRetry);
    } finally {
      setScanningId(false);
    }
  };

  const runSelfieVerification = async (selfieDataUrl: string, selfieMimeType: string) => {
    if (!idDocDataUrl || !scannedDoc) return;
    setVerifyingSelfie(true);
    setKycErrorMsg('');
    try {
      const match = await verifyKycSelfieMatch({
        idImageBase64: idDocDataUrl,
        idMimeType: 'image/jpeg',
        selfieImageBase64: selfieDataUrl,
        selfieMimeType,
      });
      if (!match.verified) {
        setKycErrorMsg(match.reason || t.kycSelfieMismatch);
        await startSelfieCamera();
        return;
      }
      stopSelfieCamera();
      const computedAge =
        scannedDoc.calculatedAge && scannedDoc.calculatedAge >= 18
          ? scannedDoc.calculatedAge
          : 18;
      await onAiKycVerified({
        fullName: (scannedDoc.fullName || displayName || profile.displayName).slice(0, 100),
        documentType: (scannedDoc.documentTypeDetected || documentType).slice(0, 40),
        documentRef: (scannedDoc.documentNumberMasked || 'AI-VERIFIED-ID').slice(0, 80),
        dateOfBirth: scannedDoc.dateOfBirth,
        age: computedAge,
        reason: match.reason,
      });
      setKycStatusMsg(t.kycSelfieMatched);
      setSavedNotice(t.kycSelfieMatched);
    } catch (err) {
      setKycErrorMsg(err instanceof Error ? err.message : t.kycSelfieMismatch);
      await startSelfieCamera();
    } finally {
      setVerifyingSelfie(false);
    }
  };

  const handleCaptureLiveSelfie = async () => {
    const video = selfieVideoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      setKycErrorMsg('Waiting for live camera frame. Please allow camera access.');
      return;
    }
    const canvas = document.createElement('canvas');
    const maxDim = 720;
    const scale = Math.min(1, maxDim / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const selfieDataUrl = canvas.toDataURL('image/jpeg', 0.88);
    stopSelfieCamera();
    await runSelfieVerification(selfieDataUrl, 'image/jpeg');
  };

  const handleFallbackSelfieUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const compressed = await compressDocumentImageToDataUrl(file);
    await runSelfieVerification(compressed.dataUrl, compressed.mimeType);
  };

  return (
    <div className="space-y-6">
      {savedNotice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Profile Photo, Bio, Interests & Theme Customization Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-7 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="relative shrink-0">
                <img
                  src={avatarUrl}
                  alt={displayName || profile.displayName}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-full object-cover border-2 border-[var(--accent)]"
                />
                <label
                  title={t.changeAvatar}
                  className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-[var(--accent)] text-[var(--accent-ink)] flex items-center justify-center cursor-pointer shadow-md hover:opacity-90"
                >
                  <Camera className="w-4 h-4" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAvatarUpload}
                    disabled={avatarBusy}
                  />
                </label>
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h2 className="font-display text-2xl font-semibold truncate">{profile.displayName}</h2>
                  {profile.isVerified && <ShieldCheck className="w-4 h-4 text-[var(--accent)] shrink-0" />}
                  <EliteBadge profile={profile} lang={profile.uiLanguage} size="xs" />
                </div>
                <p className="text-xs text-[var(--text-muted)] truncate">
                  {privateData.email} · {profile.isVerified ? t.verified : t.unverified}
                  {profile.age ? ` · ${profile.age} ${t.yearsOld}` : ''}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onPreviewPublicProfile}
              className="min-h-[44px] px-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:border-[var(--accent)] text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Eye className="w-4 h-4 text-[var(--accent)]" />
              <span>{t.previewMyProfile}</span>
            </button>
          </div>

          {/* Avatar Upload & Curated Portrait Presets */}
          <div className="space-y-2 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
              <span>{t.choosePortraitPreset}</span>
              <label className="text-[var(--accent)] font-medium cursor-pointer hover:underline inline-flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5" />
                <span>{avatarBusy ? 'Uploading...' : t.changeAvatar}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarUpload}
                  disabled={avatarBusy}
                />
              </label>
            </div>
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {AVATAR_PRESETS.map((presetUrl) => {
                const selected = avatarUrl === presetUrl;
                return (
                  <button
                    key={presetUrl}
                    type="button"
                    onClick={() => setAvatarUrl(presetUrl)}
                    className={`w-12 h-12 rounded-full overflow-hidden border-2 shrink-0 transition-transform ${
                      selected ? 'border-[var(--accent)] scale-105' : 'border-transparent opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={presetUrl}
                      alt="Studio Portrait Option"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5 text-xs text-[var(--text-muted)]">
              <span>Display Name</span>
              <input
                type="text"
                maxLength={60}
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm text-[var(--text-primary)]"
              />
            </label>

            <label className="space-y-1.5 text-xs text-[var(--text-muted)]">
              <span>Active Role Mode</span>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm text-[var(--text-primary)]"
              >
                <option value="male">{t.roleMale}</option>
                <option value="female">{t.roleFemale}</option>
                {isAdminUser && <option value="admin">{t.roleAdmin}</option>}
              </select>
            </label>

            <label className="space-y-1.5 text-xs text-[var(--text-muted)]">
              <span>{t.countryLabel}</span>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm text-[var(--text-primary)]"
              >
                {COUNTRY_OPTIONS.map((c) => (
                  <option key={c.code} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 text-xs text-[var(--text-muted)]">
              <span>Spoken Language</span>
              <select
                value={spokenLanguage}
                onChange={(e) => setSpokenLanguage(e.target.value as AppLanguage)}
                className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm text-[var(--text-primary)]"
              >
                {LANGUAGE_OPTIONS.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName} ({l.englishName})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 text-xs text-[var(--text-muted)]">
              <span>{t.languageTitle}</span>
              <select
                value={uiLanguage}
                onChange={(e) => setUiLanguage(e.target.value as AppLanguage)}
                className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm text-[var(--text-primary)]"
              >
                {LANGUAGE_OPTIONS.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName} ({l.englishName})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1.5 text-xs text-[var(--text-muted)]">
              <span>Preferred Partner Translation</span>
              <select
                value={preferredTranslationLanguage}
                onChange={(e) => setPreferredTranslationLanguage(e.target.value as AppLanguage)}
                className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm text-[var(--text-primary)]"
              >
                {LANGUAGE_OPTIONS.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName} ({l.englishName})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="sm:col-span-2 space-y-1.5 text-xs text-[var(--text-muted)]">
              <span>{t.headlineLabel}</span>
              <input
                type="text"
                maxLength={120}
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder={t.headlinePlaceholder}
                className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm text-[var(--text-primary)]"
              />
            </label>

            <label className="space-y-1.5 text-xs text-[var(--text-muted)]">
              <span>Host Rate ({t.coinsPerMin})</span>
              <input
                type="number"
                min={1}
                max={5000}
                value={ratePerMinuteCoins}
                onChange={(e) => setRatePerMinuteCoins(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm font-mono-num text-[var(--text-primary)]"
              />
            </label>
          </div>

          <label className="block space-y-1.5 text-xs text-[var(--text-muted)]">
            <span>Bio</span>
            <textarea
              maxLength={280}
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] p-3 text-sm text-[var(--text-primary)]"
            />
          </label>

          {/* Interactive Interests Selector */}
          <div className="space-y-2">
            <span className="text-xs text-[var(--text-muted)]">{t.interestsLabel}</span>
            <div className="flex flex-wrap gap-2">
              {INTEREST_OPTIONS.map((tag) => {
                const active = interests.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleInterest(tag)}
                    className={`min-h-[38px] px-3 rounded-xl border text-xs font-medium transition-colors ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Theme Preset Picker */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <Palette className="w-4 h-4 text-[var(--accent)]" />
              <span>{t.themeTitle}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {THEME_PRESETS.map((preset) => {
                const active = themePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setThemePreset(preset.id)}
                    className={`min-h-[48px] rounded-xl border p-2.5 text-left text-xs font-medium flex items-center gap-2 transition-colors ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full shrink-0 border border-white/20"
                      style={{ backgroundColor: preset.swatch }}
                    />
                    <span className="truncate">{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[48px] rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] font-semibold text-sm hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {saving ? 'Saving...' : t.saveProfile}
          </button>
        </form>

        {/* Right Column: Elite Wealth Status + Voice Timeline Studio + ElevenLabs + KYC */}
        <div className="lg:col-span-5 space-y-6">
          <WealthPrestigePanel
            profile={profile}
            lang={profile.uiLanguage}
            t={t}
          />

          {/* Voice Timeline Publisher */}
          <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4">
            <div>
              <h3 className="font-display text-xl font-semibold">{t.voiceTimelineTitle}</h3>
              <p className="text-xs text-[var(--text-muted)] mt-1">{t.voiceTimelineDesc}</p>
            </div>

            <form onSubmit={handlePublishTimelinePost} className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void toggleTimelineRecording()}
                  className={`flex-1 min-h-[44px] px-4 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 ${
                    recordingTimeline
                      ? 'bg-rose-600 text-white'
                      : 'bg-[var(--accent)] text-[var(--accent-ink)]'
                  }`}
                >
                  {recordingTimeline ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  <span>
                    {recordingTimeline
                      ? `${t.stopVoiceNote} (${recordingSecs}s)`
                      : t.recordVoiceNote}
                  </span>
                </button>

                <label className="min-h-[44px] px-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-xs font-medium inline-flex items-center gap-2 cursor-pointer">
                  <Upload className="w-4 h-4 text-[var(--accent)]" />
                  <span>{t.uploadVoiceNote}</span>
                  <input
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={handleTimelineAudioUpload}
                  />
                </label>
              </div>

              {draftAudioUrl && (
                <div className="space-y-2 pt-1">
                  <audio controls src={draftAudioUrl} className="w-full h-10" />
                  <input
                    type="text"
                    maxLength={300}
                    value={timelineCaption}
                    onChange={(e) => setTimelineCaption(e.target.value)}
                    placeholder={t.voiceCaptionPlaceholder}
                    className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={postingTimeline}
                    className="w-full min-h-[44px] rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    <span>{postingTimeline ? 'Posting...' : t.postToTimeline}</span>
                  </button>
                </div>
              )}
            </form>

            <div className="space-y-3 pt-2 border-t border-[var(--border-hairline)]">
              {myTimelinePosts.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">{t.noVoiceNotesYet}</p>
              ) : (
                myTimelinePosts.map((post) => (
                  <VoiceTimelineCard
                    key={post.id}
                    post={post}
                    canDelete
                    deleteLabel={t.deletePost}
                    onLike={(p) => void onLikeTimelinePost(p)}
                    onDelete={(p) => void onDeleteTimelinePost(p)}
                  />
                ))
              )}
            </div>
          </section>

          {/* ElevenLabs Voice Cloning Studio */}
          <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-xl font-semibold">{t.cloneVoiceTitle}</h3>
                <p className="text-xs text-[var(--text-muted)] mt-1">{t.cloneVoiceDesc}</p>
              </div>
              {profile.elevenLabsVoiceId && (
                <span className="text-xs font-medium text-emerald-400 shrink-0">
                  {t.voiceClonedBadge}
                </span>
              )}
            </div>

            {profile.elevenLabsVoiceId && (
              <p className="text-xs font-mono-num text-[var(--text-muted)] bg-[var(--bg-elevated)] rounded-xl px-3 py-2 border border-[var(--border-hairline)]">
                Voice ID: {profile.elevenLabsVoiceId}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void toggleVoiceSampleRecording()}
                disabled={cloningVoice}
                className={`flex-1 min-h-[44px] px-4 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-2 ${
                  recordingSample
                    ? 'bg-rose-600 text-white'
                    : 'bg-[var(--accent)] text-[var(--accent-ink)]'
                }`}
              >
                {recordingSample ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                <span>{recordingSample ? t.stopRecording : t.recordSample}</span>
              </button>

              <label className="min-h-[44px] px-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-xs font-medium inline-flex items-center gap-2 cursor-pointer">
                <Upload className="w-4 h-4 text-[var(--accent)]" />
                <span>{cloningVoice ? 'Cloning...' : 'Upload Audio'}</span>
                <input
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={handleAudioFileUpload}
                  disabled={cloningVoice}
                />
              </label>
            </div>
          </section>

          {/* AI ID Document Scan & Live Selfie Verification */}
          <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-xl font-semibold flex items-center gap-2">
                  <span>{t.kycTitle}</span>
                  {(profile.isVerified || privateData.kycStatus === 'approved') && (
                    <ShieldCheck className="w-4 h-4 text-[var(--accent)] shrink-0" />
                  )}
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-1">{t.kycDesc}</p>
              </div>
              <span className="text-xs font-semibold text-[var(--accent)] shrink-0">
                {profile.isVerified || privateData.kycStatus === 'approved'
                  ? t.kycApproved
                  : privateData.kycStatus === 'pending'
                    ? t.kycPending
                    : privateData.kycStatus === 'rejected'
                      ? t.kycRejected
                      : t.unverified}
              </span>
            </div>

            {/* Verified DOB & Age Summary */}
            {(profile.dateOfBirth || profile.age) && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 flex items-center justify-between gap-3 text-xs">
                <div>
                  <p className="text-[var(--text-muted)]">{t.kycDobDetected}</p>
                  <p className="font-mono-num font-semibold text-[var(--text-primary)] mt-0.5">
                    {profile.dateOfBirth}
                  </p>
                </div>
                {profile.age && (
                  <div className="text-right">
                    <p className="text-[var(--text-muted)]">{t.kycAgeLabel}</p>
                    <p className="font-mono-num font-semibold text-[var(--accent)] mt-0.5">
                      {profile.age} {t.yearsOld}
                    </p>
                  </div>
                )}
              </div>
            )}

            {kycStatusMsg && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                {kycStatusMsg}
              </div>
            )}
            {kycErrorMsg && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {kycErrorMsg}
              </div>
            )}

            {!profile.isVerified && privateData.kycStatus !== 'approved' && (
              <div className="space-y-4">
                {/* Step 1: Upload / Scan Gov ID Document */}
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3.5 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <FileText className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-[var(--text-primary)]">{t.kycUploadIdTitle}</p>
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5">{t.kycUploadIdDesc}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      value={documentType}
                      onChange={(e) => setDocumentType(e.target.value)}
                      disabled={scanningId || verifyingSelfie}
                      className="min-h-[44px] rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] px-3 text-xs text-[var(--text-primary)]"
                    >
                      <option value="National ID">National ID (NID)</option>
                      <option value="Passport">Passport</option>
                      <option value="Driver License">Driver License</option>
                      <option value="Government ID">Other Government ID</option>
                    </select>

                    <label className="min-h-[44px] px-3 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer hover:opacity-90">
                      <ScanLine className="w-4 h-4 shrink-0" />
                      <span className="truncate">
                        {scanningId ? t.kycScanningAi : t.kycChooseIdFile}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        disabled={scanningId || verifyingSelfie}
                        onChange={(e) => void handleIdDocumentUpload(e)}
                      />
                    </label>
                  </div>

                  {idDocDataUrl && (
                    <div className="flex items-center gap-3 pt-1">
                      <img
                        src={idDocDataUrl}
                        alt="Uploaded Government ID"
                        className="w-20 h-14 object-cover rounded-lg border border-[var(--border-hairline)] shrink-0"
                      />
                      {scannedDoc ? (
                        <div className="text-xs space-y-0.5 min-w-0">
                          <p className="font-semibold text-[var(--text-primary)] truncate">
                            {scannedDoc.fullName || displayName}
                          </p>
                          <p className="text-[var(--text-muted)] font-mono-num">
                            {scannedDoc.documentTypeDetected} · {scannedDoc.documentNumberMasked}
                          </p>
                          <p className="text-[var(--accent)] font-mono-num">
                            {t.kycDobDetected}: {scannedDoc.dateOfBirth} ({scannedDoc.calculatedAge} {t.yearsOld})
                          </p>
                        </div>
                      ) : scanningId ? (
                        <p className="text-xs text-[var(--accent)] animate-pulse">{t.kycScanningAi}</p>
                      ) : null}
                    </div>
                  )}
                </div>

                {/* Step 2: Auto-Launched Live Selfie Camera Face Match */}
                {scannedDoc && (
                  <div className="rounded-xl border border-[var(--accent)]/40 bg-[var(--bg-elevated)] p-3.5 space-y-3">
                    {selfieStreamActive ? (
                      <>
                        <div className="relative rounded-xl overflow-hidden bg-black aspect-[4/3]">
                          <video
                            ref={selfieVideoRef}
                            autoPlay
                            playsInline
                            muted
                            className="w-full h-full object-cover scale-x-[-1]"
                          />
                        </div>
                        <button
                          type="button"
                          disabled={verifyingSelfie}
                          onClick={() => void handleCaptureLiveSelfie()}
                          className="w-full min-h-[48px] rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                          <Camera className="w-4 h-4" />
                          <span>{verifyingSelfie ? t.kycVerifyingSelfie : t.kycCaptureAndVerify}</span>
                        </button>
                      </>
                    ) : (
                      <div className="space-y-2.5">
                        {selfieCameraError && (
                          <p className="text-xs text-rose-300">{selfieCameraError}</p>
                        )}
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={verifyingSelfie}
                            onClick={() => void startSelfieCamera()}
                            className="flex-1 min-h-[44px] px-3 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold inline-flex items-center justify-center gap-2"
                          >
                            <RefreshCw className="w-4 h-4" />
                            <span>{verifyingSelfie ? t.kycVerifyingSelfie : t.kycLaunchSelfie}</span>
                          </button>

                          {selfieCameraError && (
                            <label className="min-h-[44px] px-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-medium inline-flex items-center gap-2 cursor-pointer">
                              <Upload className="w-4 h-4 text-[var(--accent)]" />
                              <span>Upload Selfie</span>
                              <input
                                type="file"
                                accept="image/*"
                                capture="user"
                                className="hidden"
                                disabled={verifyingSelfie}
                                onChange={(e) => void handleFallbackSelfieUpload(e)}
                              />
                            </label>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Manual fallback request option if user prefers Admin review */}
                {!scannedDoc && !scanningId && (
                  <button
                    type="button"
                    onClick={() =>
                      void onSubmitKyc({
                        fullName: (displayName || profile.displayName).slice(0, 100),
                        documentType,
                        documentRef: 'PENDING-MANUAL',
                        selfieNote: 'Manual verification request',
                      })
                    }
                    className="w-full min-h-[40px] rounded-xl border border-[var(--border-hairline)] text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    {t.submitKyc}
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
