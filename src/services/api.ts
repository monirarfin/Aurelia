import { auth } from '../firebase';
import type { AppLanguage } from '../types';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const token = await auth.currentUser?.getIdToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export interface IntegrationStatus {
  agoraAppId: string;
  hasAgoraCertificate: boolean;
  hasElevenLabsKey: boolean;
  hasGeminiKey: boolean;
}

export async function fetchIntegrationStatus(): Promise<IntegrationStatus> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/integrations/status', { headers });
  if (!res.ok) {
    throw new Error('Failed to check integration status.');
  }
  return (await res.json()) as IntegrationStatus;
}

export async function saveAdminIntegrations(payload: {
  agoraAppId?: string;
  agoraAppCertificate?: string;
  elevenLabsApiKey?: string;
}): Promise<IntegrationStatus & { ok: boolean }> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/admin/integrations', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as IntegrationStatus & { ok: boolean; error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Failed to save integration secrets.');
  }
  return data;
}

export interface AgoraTokenResponse {
  configured: boolean;
  appId: string;
  token: string | null;
  channelName: string;
  uid: number;
  message?: string;
}

export async function requestAgoraToken(payload: {
  channelName: string;
  uid?: number;
  role?: 'publisher' | 'subscriber';
  appIdOverride?: string;
}): Promise<AgoraTokenResponse> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/agora/token', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as AgoraTokenResponse & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Failed to fetch Agora RTC token.');
  }
  return data;
}

export async function cloneVoiceWithElevenLabs(payload: {
  name: string;
  audioBase64: string;
  mimeType: string;
  description?: string;
}): Promise<{ voiceId: string; provider: string }> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/elevenlabs/clone-voice', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as { voiceId?: string; provider?: string; error?: string };
  if (!res.ok || !data.voiceId) {
    throw new Error(data.error || 'Voice cloning failed.');
  }
  return { voiceId: data.voiceId, provider: data.provider || 'elevenlabs' };
}

export async function listElevenLabsVoices(): Promise<{
  configured: boolean;
  voices: Array<{ voiceId: string; name: string; category: string }>;
}> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/elevenlabs/voices', { headers });
  if (!res.ok) {
    return { configured: false, voices: [] };
  }
  return (await res.json()) as {
    configured: boolean;
    voices: Array<{ voiceId: string; name: string; category: string }>;
  };
}

export interface TranslatedVoiceResponse {
  originalText: string;
  translatedText: string;
  sourceLang: AppLanguage;
  targetLang: AppLanguage;
  audioBase64: string;
  audioMimeType: string;
  voiceEngine: 'elevenlabs-clone' | 'gemini-tts-fallback';
}

export async function translateVoiceTurn(payload: {
  audioBase64?: string;
  mimeType?: string;
  text?: string;
  sourceLang: AppLanguage;
  targetLang: AppLanguage;
  speakerVoiceId?: string;
  elevenLabsModelId?: string;
  latencyTier?: number;
}): Promise<TranslatedVoiceResponse> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/translate-voice', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as TranslatedVoiceResponse & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Real-time voice translation failed.');
  }
  return data;
}

export async function createCoinCheckoutOrder(payload: {
  packageId: string;
  coins: number;
  bonusCoins: number;
  priceUsd: number;
  checkoutBaseUrl: string;
}): Promise<{
  orderId: string;
  orderToken: string;
  totalCoins: number;
  externalCheckoutUrl: string;
}> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/coins/create-order', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as {
    orderId: string;
    orderToken: string;
    totalCoins: number;
    externalCheckoutUrl: string;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Could not initialize third-party checkout.');
  }
  return data;
}

export async function verifyCoinCheckoutOrder(orderToken: string): Promise<{
  verified: boolean;
  orderId: string;
  packageId: string;
  totalCoinsCredited: number;
  priceUsd: number;
}> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/coins/verify-order', {
    method: 'POST',
    headers,
    body: JSON.stringify({ orderToken }),
  });
  const data = (await res.json()) as {
    verified: boolean;
    orderId: string;
    packageId: string;
    totalCoinsCredited: number;
    priceUsd: number;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Order verification failed.');
  }
  return data;
}

export interface ScannedKycDocumentResult {
  isValidGovId: boolean;
  documentTypeDetected: string;
  fullName: string;
  dateOfBirth: string;
  calculatedAge: number | null;
  documentNumberMasked: string;
  hasFacePhoto: boolean;
  summary: string;
}

export async function scanKycDocument(payload: {
  imageBase64: string;
  mimeType: string;
  declaredDocumentType: string;
}): Promise<ScannedKycDocumentResult> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/kyc/scan-document', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as ScannedKycDocumentResult & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'AI document scan failed.');
  }
  return data;
}

export interface SelfieMatchResult {
  faceMatch: boolean;
  livenessOk: boolean;
  confidencePercent: number;
  reason: string;
  verified: boolean;
}

export async function verifyKycSelfieMatch(payload: {
  idImageBase64: string;
  idMimeType: string;
  selfieImageBase64: string;
  selfieMimeType: string;
}): Promise<SelfieMatchResult> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/kyc/verify-selfie-match', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as SelfieMatchResult & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Selfie verification failed.');
  }
  return data;
}

export interface TranslatedCommentItem {
  id: string;
  translatedText: string;
  translatedReplyText: string;
  detectedLanguage: string;
  isSameLanguage: boolean;
}

export async function translateLiveComments(payload: {
  targetLanguage: string;
  viewerCountry?: string;
  items: Array<{ id: string; text: string; replyToText?: string }>;
}): Promise<TranslatedCommentItem[]> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/translate-comments', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const data = (await res.json()) as {
    translations?: TranslatedCommentItem[];
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'AI comment translation failed.');
  }
  return data.translations || [];
}

export async function transcribeVoiceComment(payload: {
  audioBase64: string;
  mimeType: string;
}): Promise<string> {
  const headers = await getAuthHeaders();
  const res = await fetch('/api/transcribe-voice-comment', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    return '';
  }
  const data = (await res.json()) as { transcript?: string };
  return (data.transcript || '').trim();
}
