import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import agoraToken from 'agora-token';
import { WebSocket, WebSocketServer } from 'ws';

const { RtcRole, RtcTokenBuilder } = agoraToken;

const PORT = Number(process.env.PORT || 3000);
const ADMIN_EMAIL = 'mdmonirahamedarfin@gmail.com';
const SIGNING_SECRET = process.env.ORDER_SIGNING_SECRET || crypto.randomBytes(32).toString('hex');

interface FirebaseAppletConfig {
  apiKey?: string;
  projectId?: string;
}

function loadFirebaseWebApiKey(): string {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const parsed = JSON.parse(fs.readFileSync(configPath, 'utf8')) as FirebaseAppletConfig;
      return parsed.apiKey || '';
    }
  } catch {
    // ignore missing config during early boot
  }
  return '';
}

const FIREBASE_WEB_API_KEY = loadFirebaseWebApiKey();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Server-side integration state (seeded from environment variables; secrets never sent to browsers)
const integrationSecrets = {
  agoraAppId: (process.env.AGORA_APP_ID || '').trim(),
  agoraAppCertificate: (process.env.AGORA_APP_CERTIFICATE || '').trim(),
  elevenLabsApiKey: (process.env.ELEVENLABS_API_KEY || '').trim(),
};

interface AuthUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

interface AuthedRequest extends Request {
  authUser?: AuthUser;
}

async function verifyFirebaseIdToken(idToken: string): Promise<AuthUser | null> {
  if (!idToken || !FIREBASE_WEB_API_KEY) return null;
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_WEB_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      users?: Array<{
        localId?: string;
        email?: string;
        emailVerified?: boolean;
        phoneNumber?: string;
        providerUserInfo?: Array<{ providerId?: string }>;
      }>;
    };
    const user = data.users?.[0];
    const hasApple = Boolean(user?.providerUserInfo?.some((p) => p.providerId === 'apple.com'));
    if (!user?.localId || (!user.emailVerified && !user.phoneNumber && !hasApple)) return null;
    return {
      uid: user.localId,
      email: user.email || '',
      emailVerified: Boolean(user.emailVerified),
    };
  } catch {
    return null;
  }
}

async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const authUser = await verifyFirebaseIdToken(token);
  if (!authUser) {
    res.status(401).json({ error: 'Invalid or unverified Firebase session.' });
    return;
  }
  req.authUser = authUser;
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (
    !req.authUser ||
    !req.authUser.emailVerified ||
    req.authUser.email.toLowerCase() !== ADMIN_EMAIL.toLowerCase()
  ) {
    res.status(403).json({ error: 'Super Admin access required.' });
    return;
  }
  next();
}

// Track redeemed checkout orders in memory to guarantee idempotency
const redeemedOrders = new Set<string>();

function signOrderPayload(payload: Record<string, string | number>): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SIGNING_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyOrderToken(token: string): Record<string, string | number> | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto.createHmac('sha256', SIGNING_SECRET).update(encoded).digest('base64url');
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    return JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as Record<string, string | number>;
  } catch {
    return null;
  }
}

const LANG_NAMES: Record<string, string> = {
  bn: 'Bengali (Bangla)',
  hi: 'Hindi',
  ur: 'Urdu',
  ar: 'Arabic',
  en: 'English',
};

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '15mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'aurelia-live' });
});

// Integration status (safe boolean flags + public Agora App ID only)
app.get('/api/integrations/status', requireAuth, (_req, res) => {
  res.json({
    agoraAppId: integrationSecrets.agoraAppId,
    hasAgoraCertificate: Boolean(integrationSecrets.agoraAppCertificate),
    hasElevenLabsKey: Boolean(integrationSecrets.elevenLabsApiKey),
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
  });
});

// Super Admin: save backend integration settings (write-only for secrets)
app.post('/api/admin/integrations', requireAuth, requireAdmin, (req: AuthedRequest, res: Response) => {
  const { agoraAppId, agoraAppCertificate, elevenLabsApiKey } = req.body as {
    agoraAppId?: string;
    agoraAppCertificate?: string;
    elevenLabsApiKey?: string;
  };

  if (typeof agoraAppId === 'string') {
    integrationSecrets.agoraAppId = agoraAppId.trim();
  }
  if (typeof agoraAppCertificate === 'string' && agoraAppCertificate.trim().length > 0) {
    integrationSecrets.agoraAppCertificate = agoraAppCertificate.trim();
  }
  if (typeof elevenLabsApiKey === 'string' && elevenLabsApiKey.trim().length > 0) {
    integrationSecrets.elevenLabsApiKey = elevenLabsApiKey.trim();
  }

  res.json({
    ok: true,
    agoraAppId: integrationSecrets.agoraAppId,
    hasAgoraCertificate: Boolean(integrationSecrets.agoraAppCertificate),
    hasElevenLabsKey: Boolean(integrationSecrets.elevenLabsApiKey),
  });
});

// Agora RTC Token Minting
app.post('/api/agora/token', requireAuth, (req: AuthedRequest, res: Response) => {
  const { channelName, uid = 0, role = 'publisher', expireSeconds = 7200, appIdOverride } = req.body as {
    channelName?: string;
    uid?: number;
    role?: 'publisher' | 'subscriber';
    expireSeconds?: number;
    appIdOverride?: string;
  };

  if (!channelName || !/^[a-zA-Z0-9_\-]{1,64}$/.test(channelName)) {
    res.status(400).json({ error: 'Valid channelName is required.' });
    return;
  }

  const appId = (appIdOverride && appIdOverride.trim()) || integrationSecrets.agoraAppId;
  const appCertificate = integrationSecrets.agoraAppCertificate;

  if (!appId || !appCertificate) {
    res.json({
      configured: false,
      appId: appId || '',
      token: null,
      channelName,
      uid: Number(uid) || 0,
      message: 'Agora App ID or App Certificate is not configured in Super Admin backend yet.',
    });
    return;
  }

  const ttl = Math.min(Math.max(Number(expireSeconds) || 3600, 60), 86400);
  const currentTs = Math.floor(Date.now() / 1000);
  const privilegeExpiredTs = currentTs + ttl;
  const rtcRole = role === 'subscriber' ? RtcRole.SUBSCRIBER : RtcRole.PUBLISHER;
  const numericUid = Number.isFinite(Number(uid)) ? Math.max(0, Math.floor(Number(uid))) : 0;

  try {
    const token = RtcTokenBuilder.buildTokenWithUid(
      appId,
      appCertificate,
      channelName,
      numericUid,
      rtcRole,
      privilegeExpiredTs,
      privilegeExpiredTs
    );
    res.json({
      configured: true,
      appId,
      token,
      channelName,
      uid: numericUid,
      expiresAt: privilegeExpiredTs,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to build Agora RTC token.',
    });
  }
});

// ElevenLabs Instant Voice Cloning
app.post('/api/elevenlabs/clone-voice', requireAuth, async (req: AuthedRequest, res: Response) => {
  const { name, audioBase64, mimeType = 'audio/webm', description } = req.body as {
    name?: string;
    audioBase64?: string;
    mimeType?: string;
    description?: string;
  };

  if (!audioBase64 || typeof audioBase64 !== 'string') {
    res.status(400).json({ error: 'Audio sample is required for voice cloning.' });
    return;
  }
  if (!integrationSecrets.elevenLabsApiKey) {
    res.status(400).json({
      errorCode: 'ELEVENLABS_KEY_MISSING',
      error: 'ElevenLabs API key must be configured in Super Admin > Engine Setup to clone voices.',
    });
    return;
  }

  try {
    const cleanBase64 = audioBase64.includes(',') ? audioBase64.split(',')[1] : audioBase64;
    const buffer = Buffer.from(cleanBase64, 'base64');
    if (buffer.byteLength < 1000) {
      res.status(400).json({ error: 'Audio recording is too short. Please record at least 4–6 seconds.' });
      return;
    }

    const ext = mimeType.includes('wav') ? 'wav' : mimeType.includes('mp3') || mimeType.includes('mpeg') ? 'mp3' : 'webm';
    const formData = new FormData();
    formData.append('name', (name || `Aurelia_${req.authUser!.uid.slice(0, 8)}`).slice(0, 50));
    formData.append('description', (description || 'Aurelia Live user voice clone').slice(0, 180));
    formData.append('files', new Blob([buffer], { type: mimeType }), `sample.${ext}`);

    const elevenResp = await fetch('https://api.elevenlabs.io/v1/voices/add', {
      method: 'POST',
      headers: {
        'xi-api-key': integrationSecrets.elevenLabsApiKey,
      },
      body: formData,
    });

    const data = (await elevenResp.json()) as { voice_id?: string; detail?: { message?: string } };
    if (!elevenResp.ok || !data.voice_id) {
      res.status(elevenResp.status || 502).json({
        error: data.detail?.message || 'ElevenLabs voice cloning request failed.',
      });
      return;
    }

    res.json({
      voiceId: data.voice_id,
      provider: 'elevenlabs',
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unexpected voice cloning failure.',
    });
  }
});

// List ElevenLabs voices (for Super Admin diagnostics)
app.get('/api/elevenlabs/voices', requireAuth, async (_req: AuthedRequest, res: Response) => {
  if (!integrationSecrets.elevenLabsApiKey) {
    res.json({ configured: false, voices: [] });
    return;
  }
  try {
    const resp = await fetch('https://api.elevenlabs.io/v1/voices', {
      headers: { 'xi-api-key': integrationSecrets.elevenLabsApiKey },
    });
    if (!resp.ok) {
      res.status(resp.status).json({ configured: true, voices: [], error: 'Failed to fetch ElevenLabs voices.' });
      return;
    }
    const data = (await resp.json()) as { voices?: Array<{ voice_id: string; name: string; category?: string }> };
    res.json({
      configured: true,
      voices: (data.voices || []).slice(0, 25).map((v) => ({
        voiceId: v.voice_id,
        name: v.name,
        category: v.category || 'cloned',
      })),
    });
  } catch {
    res.status(502).json({ configured: true, voices: [], error: 'ElevenLabs network error.' });
  }
});

// Real-Time Speech/Text Translation + ElevenLabs Cloned Voice Audio Synthesis
app.post('/api/translate-voice', requireAuth, async (req: AuthedRequest, res: Response) => {
  const {
    audioBase64,
    mimeType = 'audio/webm',
    text,
    sourceLang = 'en',
    targetLang = 'bn',
    speakerVoiceId,
    elevenLabsModelId = 'eleven_multilingual_v2',
    latencyTier = 3,
  } = req.body as {
    audioBase64?: string;
    mimeType?: string;
    text?: string;
    sourceLang?: string;
    targetLang?: string;
    speakerVoiceId?: string;
    elevenLabsModelId?: string;
    latencyTier?: number;
  };

  if (!process.env.GEMINI_API_KEY) {
    res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
    return;
  }

  const srcName = LANG_NAMES[sourceLang] || 'English';
  const tgtName = LANG_NAMES[targetLang] || 'Bengali (Bangla)';

  try {
    let originalText = (text || '').trim();

    if (!originalText && audioBase64) {
      const cleanBase64 = audioBase64.includes(',') ? audioBase64.split(',')[1] : audioBase64;
      const sttResponse = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            { inlineData: { mimeType, data: cleanBase64 } },
            { text: `Transcribe this spoken ${srcName} audio accurately into plain text.` },
          ],
        },
      });
      originalText = (sttResponse.text || '').trim();
    }

    if (!originalText) {
      res.status(400).json({ error: 'No speech or text detected to translate.' });
      return;
    }

    const translationResp = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Translate the following conversational message from ${srcName} into natural, spoken ${tgtName}. Return JSON with originalText and translatedText.\n\nMessage: "${originalText}"`,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            originalText: { type: Type.STRING },
            translatedText: { type: Type.STRING },
          },
          required: ['originalText', 'translatedText'],
        },
      },
    });

    const parsed = JSON.parse((translationResp.text || '{}').trim()) as {
      originalText?: string;
      translatedText?: string;
    };
    const translatedText = (parsed.translatedText || originalText).trim();

    // Synthesize audio with ElevenLabs cloned voice if configured, otherwise Gemini TTS fallback
    let outAudioBase64 = '';
    let outMimeType = 'audio/mpeg';
    let voiceEngine: 'elevenlabs-clone' | 'gemini-tts-fallback' = 'gemini-tts-fallback';

    const targetVoiceId = (speakerVoiceId || '').trim();
    if (integrationSecrets.elevenLabsApiKey && targetVoiceId) {
      const safeTier = Math.min(4, Math.max(0, Math.round(Number(latencyTier) || 3)));
      const elevenResp = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(targetVoiceId)}/stream?output_format=mp3_44100_128&optimize_streaming_latency=${safeTier}`,
        {
          method: 'POST',
          headers: {
            'xi-api-key': integrationSecrets.elevenLabsApiKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            text: translatedText,
            model_id: elevenLabsModelId || 'eleven_multilingual_v2',
          }),
        }
      );

      if (elevenResp.ok) {
        const arrBuf = await elevenResp.arrayBuffer();
        outAudioBase64 = Buffer.from(arrBuf).toString('base64');
        outMimeType = 'audio/mpeg';
        voiceEngine = 'elevenlabs-clone';
      }
    }

    if (!outAudioBase64) {
      const ttsResp = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: translatedText,
                speechMetadata: {
                  style: `Natural, warm conversational ${tgtName} speaker`,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });
      const wavData = ttsResp.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (wavData) {
        outAudioBase64 = wavData;
        outMimeType = 'audio/wav';
        voiceEngine = 'gemini-tts-fallback';
      }
    }

    res.json({
      originalText: parsed.originalText || originalText,
      translatedText,
      sourceLang,
      targetLang,
      audioBase64: outAudioBase64,
      audioMimeType: outMimeType,
      voiceEngine,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Live translation processing failed.',
    });
  }
});

interface CachedCommentTranslation {
  translatedText: string;
  translatedReplyText: string;
  detectedLanguage: string;
  isSameLanguage: boolean;
}

const commentTranslationCache = new Map<string, CachedCommentTranslation>();

// Automatic AI Idiomatic Translation for Live Stream Comments (Viewer Location Language)
app.post('/api/translate-comments', requireAuth, async (req: AuthedRequest, res: Response) => {
  const { targetLanguage, viewerCountry = '', items } = req.body as {
    targetLanguage?: string;
    viewerCountry?: string;
    items?: Array<{ id?: string; text?: string; replyToText?: string }>;
  };

  if (!process.env.GEMINI_API_KEY) {
    res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
    return;
  }
  if (!targetLanguage || typeof targetLanguage !== 'string' || !Array.isArray(items) || items.length === 0) {
    res.status(400).json({ error: 'targetLanguage and non-empty items array are required.' });
    return;
  }

  const safeTargetLang = targetLanguage.trim().slice(0, 120);
  const safeCountry = viewerCountry.trim().slice(0, 80);
  const sanitizedItems = items
    .slice(0, 25)
    .map((item) => ({
      id: String(item.id || '').slice(0, 128),
      text: String(item.text || '').trim().slice(0, 500),
      replyToText: String(item.replyToText || '').trim().slice(0, 180),
    }))
    .filter((item) => item.id && item.text);

  if (sanitizedItems.length === 0) {
    res.json({ translations: [] });
    return;
  }

  const results = new Map<string, CachedCommentTranslation>();
  const pendingItems: typeof sanitizedItems = [];

  for (const item of sanitizedItems) {
    const cacheKey = `${safeTargetLang.toLowerCase()}::${item.text}::${item.replyToText}`;
    const cached = commentTranslationCache.get(cacheKey);
    if (cached) {
      results.set(item.id, cached);
    } else {
      pendingItems.push(item);
    }
  }

  try {
    if (pendingItems.length > 0) {
      const resp = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: JSON.stringify(pendingItems),
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction: `You are an expert live-stream chat translator. Translate each item's "text" (and "replyToText" if non-empty) from ANY source language—including slang, idioms, colloquial speech, mixed scripts like Banglish/Hinglish/Arabizi, or regional expressions—into natural, idiomatic, fluent everyday ${safeTargetLang}${safeCountry ? ` as spoken by viewers in ${safeCountry}` : ''}.
Do NOT produce robotic literal word-for-word translations; make every sentence sound smooth, natural, and idiomatic in ${safeTargetLang}.
Preserve @mentions, user names, numbers, and emojis naturally.
For each item:
- Return the exact matching "id".
- Set "translatedText" to the fluent translation in ${safeTargetLang}.
- Set "translatedReplyText" to the fluent translation of "replyToText" (or "" if "replyToText" was empty).
- Set "detectedLanguage" to a short English language name (e.g. "English", "Bengali", "Hindi", "Arabic", "Urdu", "Spanish").
- Set "isSameLanguage" to true ONLY if the original "text" is already naturally written in ${safeTargetLang}.`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              translations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    translatedText: { type: Type.STRING },
                    translatedReplyText: { type: Type.STRING },
                    detectedLanguage: { type: Type.STRING },
                    isSameLanguage: { type: Type.BOOLEAN },
                  },
                  required: [
                    'id',
                    'translatedText',
                    'translatedReplyText',
                    'detectedLanguage',
                    'isSameLanguage',
                  ],
                },
              },
            },
            required: ['translations'],
          },
        },
      });

      const parsed = JSON.parse((resp.text || '{}').trim()) as {
        translations?: Array<{
          id: string;
          translatedText: string;
          translatedReplyText: string;
          detectedLanguage: string;
          isSameLanguage: boolean;
        }>;
      };

      for (const tr of parsed.translations || []) {
        const orig = pendingItems.find((p) => p.id === tr.id);
        if (!orig) continue;
        const entry: CachedCommentTranslation = {
          translatedText: (tr.translatedText || orig.text).trim(),
          translatedReplyText: orig.replyToText ? (tr.translatedReplyText || orig.replyToText).trim() : '',
          detectedLanguage: (tr.detectedLanguage || 'Unknown').trim(),
          isSameLanguage: Boolean(tr.isSameLanguage),
        };
        results.set(orig.id, entry);
        if (commentTranslationCache.size > 2000) {
          commentTranslationCache.clear();
        }
        commentTranslationCache.set(
          `${safeTargetLang.toLowerCase()}::${orig.text}::${orig.replyToText}`,
          entry
        );
      }
    }

    res.json({
      translations: sanitizedItems.map((item) => {
        const found = results.get(item.id);
        return {
          id: item.id,
          translatedText: found?.translatedText || item.text,
          translatedReplyText: found?.translatedReplyText || item.replyToText,
          detectedLanguage: found?.detectedLanguage || '',
          isSameLanguage: found?.isSameLanguage ?? false,
        };
      }),
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'AI comment translation failed.',
    });
  }
});

// Transcribe short live voice comments so viewers worldwide also receive fluent text translations
app.post('/api/transcribe-voice-comment', requireAuth, async (req: AuthedRequest, res: Response) => {
  const { audioBase64, mimeType = 'audio/webm' } = req.body as {
    audioBase64?: string;
    mimeType?: string;
  };

  if (!process.env.GEMINI_API_KEY) {
    res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
    return;
  }
  if (!audioBase64 || typeof audioBase64 !== 'string') {
    res.status(400).json({ error: 'Audio data is required.' });
    return;
  }

  try {
    const cleanBase64 = audioBase64.includes(',') ? audioBase64.split(',')[1] : audioBase64;
    const sttResp = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [
          { inlineData: { mimeType, data: cleanBase64 } },
          {
            text: 'Transcribe the spoken words in this short live-stream voice comment accurately in their original language. Return only the plain transcript text, or empty string if silent.',
          },
        ],
      },
    });
    res.json({ transcript: (sttResp.text || '').trim().slice(0, 400) });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Voice comment transcription failed.',
    });
  }
});

// AI ID Document Scanner: detects NID / Passport / Gov ID and extracts Date of Birth & Name
app.post('/api/kyc/scan-document', requireAuth, async (req: AuthedRequest, res: Response) => {
  const { imageBase64, mimeType = 'image/jpeg', declaredDocType = 'NID' } = req.body as {
    imageBase64?: string;
    mimeType?: string;
    declaredDocType?: string;
  };

  if (!process.env.GEMINI_API_KEY) {
    res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
    return;
  }
  if (!imageBase64 || typeof imageBase64 !== 'string') {
    res.status(400).json({ error: 'Government ID document image is required.' });
    return;
  }

  try {
    const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
    const scanResp = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          { inlineData: { mimeType, data: cleanBase64 } },
          {
            text: `Inspect this uploaded image carefully. The user declared it as a "${declaredDocType}" (National ID, Passport, Driver License, or Government ID).
Verify whether it shows an identity document with a readable date of birth and a portrait/face photo on the card.
Extract fullName, dateOfBirth in strict YYYY-MM-DD format if visible, documentNumberMasked (last 4 chars only, e.g. ****1234), documentTypeDetected, hasFacePhoto (true/false), isValidGovId (true/false), and a short clear summary.`,
          },
        ],
      },
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isValidGovId: { type: Type.BOOLEAN },
            documentTypeDetected: { type: Type.STRING },
            fullName: { type: Type.STRING },
            dateOfBirth: { type: Type.STRING },
            documentNumberMasked: { type: Type.STRING },
            hasFacePhoto: { type: Type.BOOLEAN },
            summary: { type: Type.STRING },
          },
          required: [
            'isValidGovId',
            'documentTypeDetected',
            'fullName',
            'dateOfBirth',
            'documentNumberMasked',
            'hasFacePhoto',
            'summary',
          ],
        },
      },
    });

    const parsed = JSON.parse((scanResp.text || '{}').trim()) as {
      isValidGovId: boolean;
      documentTypeDetected: string;
      fullName: string;
      dateOfBirth: string;
      documentNumberMasked: string;
      hasFacePhoto: boolean;
      summary: string;
    };

    let calculatedAge = 0;
    if (/^\d{4}-\d{2}-\d{2}$/.test(parsed.dateOfBirth || '')) {
      const dob = new Date(`${parsed.dateOfBirth}T00:00:00Z`);
      if (!Number.isNaN(dob.getTime())) {
        const now = new Date();
        calculatedAge = now.getUTCFullYear() - dob.getUTCFullYear();
        const m = now.getUTCMonth() - dob.getUTCMonth();
        if (m < 0 || (m === 0 && now.getUTCDate() < dob.getUTCDate())) {
          calculatedAge -= 1;
        }
      }
    }

    res.json({
      ...parsed,
      calculatedAge,
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'AI document scanning failed.',
    });
  }
});

// AI Live Selfie vs ID Photo Face Match Verification
app.post('/api/kyc/verify-selfie-match', requireAuth, async (req: AuthedRequest, res: Response) => {
  const {
    idImageBase64,
    idMimeType = 'image/jpeg',
    selfieImageBase64,
    selfieMimeType = 'image/jpeg',
  } = req.body as {
    idImageBase64?: string;
    idMimeType?: string;
    selfieImageBase64?: string;
    selfieMimeType?: string;
  };

  if (!process.env.GEMINI_API_KEY) {
    res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
    return;
  }
  if (!idImageBase64 || !selfieImageBase64) {
    res.status(400).json({ error: 'Both ID document image and live selfie image are required.' });
    return;
  }

  try {
    const cleanId = idImageBase64.includes(',') ? idImageBase64.split(',')[1] : idImageBase64;
    const cleanSelfie = selfieImageBase64.includes(',')
      ? selfieImageBase64.split(',')[1]
      : selfieImageBase64;

    const matchResp = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          { text: 'Image 1 is the uploaded Government ID document:' },
          { inlineData: { mimeType: idMimeType, data: cleanId } },
          { text: 'Image 2 is the live webcam selfie captured just now:' },
          { inlineData: { mimeType: selfieMimeType, data: cleanSelfie } },
          {
            text: `Compare the person in Image 2 (live selfie) against the portrait face printed on Image 1 (ID document).
Check:
1. Does Image 2 show a real live person looking at the camera (livenessOk)?
2. Do the facial features (eyes, nose, jawline, eyebrows, overall likeness) match the person on the ID document (faceMatch)?
3. Provide a realistic confidencePercent from 0 to 100 and a brief reason.`,
          },
        ],
      },
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            faceMatch: { type: Type.BOOLEAN },
            livenessOk: { type: Type.BOOLEAN },
            confidencePercent: { type: Type.NUMBER },
            reason: { type: Type.STRING },
          },
          required: ['faceMatch', 'livenessOk', 'confidencePercent', 'reason'],
        },
      },
    });

    const parsed = JSON.parse((matchResp.text || '{}').trim()) as {
      faceMatch: boolean;
      livenessOk: boolean;
      confidencePercent: number;
      reason: string;
    };

    const verified =
      Boolean(parsed.faceMatch) &&
      Boolean(parsed.livenessOk) &&
      Number(parsed.confidencePercent || 0) >= 60;

    res.json({
      verified,
      faceMatch: Boolean(parsed.faceMatch),
      livenessOk: Boolean(parsed.livenessOk),
      confidencePercent: Math.round(Number(parsed.confidencePercent || 0)),
      reason: parsed.reason || '',
    });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Live selfie verification failed.',
    });
  }
});

// Create signed third-party checkout order
app.post('/api/coins/create-order', requireAuth, (req: AuthedRequest, res: Response) => {
  const { packageId, coins, bonusCoins, priceUsd, checkoutBaseUrl } = req.body as {
    packageId?: string;
    coins?: number;
    bonusCoins?: number;
    priceUsd?: number;
    checkoutBaseUrl?: string;
  };

  const totalCoins = Math.max(1, Math.floor((Number(coins) || 0) + (Number(bonusCoins) || 0)));
  if (!packageId || totalCoins <= 0) {
    res.status(400).json({ error: 'Valid coin package is required.' });
    return;
  }

  let parsedCheckout: URL;
  try {
    parsedCheckout = new URL(checkoutBaseUrl || 'https://pay.aurelialive.example/checkout');
    if (parsedCheckout.protocol !== 'https:' && parsedCheckout.protocol !== 'http:') {
      throw new Error('Invalid checkout protocol');
    }
  } catch {
    res.status(400).json({ error: 'Invalid third-party checkout URL configured.' });
    return;
  }

  const orderId = `ord_${crypto.randomBytes(8).toString('hex')}`;
  const orderToken = signOrderPayload({
    orderId,
    uid: req.authUser!.uid,
    packageId,
    totalCoins,
    priceUsd: Number(priceUsd) || 0,
    iat: Math.floor(Date.now() / 1000),
  });

  const appOrigin = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
  parsedCheckout.searchParams.set('orderId', orderId);
  parsedCheckout.searchParams.set('uid', req.authUser!.uid);
  parsedCheckout.searchParams.set('coins', String(totalCoins));
  parsedCheckout.searchParams.set('amount', String(Number(priceUsd) || 0));
  parsedCheckout.searchParams.set('returnUrl', `${appOrigin}/?checkout_order=${encodeURIComponent(orderToken)}`);

  res.json({
    orderId,
    orderToken,
    totalCoins,
    externalCheckoutUrl: parsedCheckout.toString(),
  });
});

// Verify signed third-party checkout order return
app.post('/api/coins/verify-order', requireAuth, (req: AuthedRequest, res: Response) => {
  const { orderToken } = req.body as { orderToken?: string };
  if (!orderToken) {
    res.status(400).json({ error: 'Missing order token.' });
    return;
  }
  const payload = verifyOrderToken(orderToken);
  if (!payload || payload.uid !== req.authUser!.uid) {
    res.status(403).json({ error: 'Invalid or mismatched checkout receipt.' });
    return;
  }
  const orderId = String(payload.orderId);
  if (redeemedOrders.has(orderId)) {
    res.status(409).json({ error: 'Order already credited.' });
    return;
  }
  redeemedOrders.add(orderId);
  res.json({
    verified: true,
    orderId,
    packageId: String(payload.packageId),
    totalCoinsCredited: Number(payload.totalCoins),
    priceUsd: Number(payload.priceUsd),
  });
});

// Create HTTP server & mount WebSocket signaling hub
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

interface WsClientMeta {
  ws: WebSocket;
  uid?: string;
  displayName?: string;
  rooms: Set<string>;
}

const clients = new Map<WebSocket, WsClientMeta>();

function broadcastToRoom(roomId: string, payload: unknown, excludeWs?: WebSocket): void {
  const encoded = JSON.stringify(payload);
  for (const [clientWs, meta] of clients.entries()) {
    if (clientWs !== excludeWs && clientWs.readyState === WebSocket.OPEN && meta.rooms.has(roomId)) {
      clientWs.send(encoded);
    }
  }
}

function broadcastGlobal(payload: unknown): void {
  const encoded = JSON.stringify(payload);
  for (const [clientWs] of clients.entries()) {
    if (clientWs.readyState === WebSocket.OPEN) {
      clientWs.send(encoded);
    }
  }
}

function getRoomPresence(roomId: string): {
  count: number;
  viewers: Array<{ uid: string; displayName: string }>;
} {
  const unique = new Map<string, { uid: string; displayName: string }>();
  let anonCount = 0;
  for (const meta of clients.values()) {
    if (!meta.rooms.has(roomId)) continue;
    if (meta.uid) {
      if (!unique.has(meta.uid)) {
        unique.set(meta.uid, {
          uid: meta.uid,
          displayName: meta.displayName || 'Viewer',
        });
      }
    } else {
      anonCount += 1;
    }
  }
  const viewers = Array.from(unique.values());
  return { count: viewers.length + anonCount, viewers };
}

function getAllRoomCounts(): Record<string, number> {
  const roomIds = new Set<string>();
  for (const meta of clients.values()) {
    for (const r of meta.rooms) roomIds.add(r);
  }
  const counts: Record<string, number> = {};
  for (const roomId of roomIds) {
    counts[roomId] = getRoomPresence(roomId).count;
  }
  return counts;
}

wss.on('connection', (ws) => {
  const meta: WsClientMeta = { ws, rooms: new Set() };
  clients.set(ws, meta);

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString()) as {
        type: string;
        uid?: string;
        displayName?: string;
        roomId?: string;
        payload?: Record<string, unknown>;
      };

      switch (msg.type) {
        case 'auth:hello':
          meta.uid = msg.uid;
          meta.displayName = msg.displayName;
          broadcastGlobal({
            type: 'presence:update',
            onlineUids: Array.from(clients.values())
              .map((c) => c.uid)
              .filter(Boolean),
          });
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'rooms:counts', counts: getAllRoomCounts() }));
          }
          break;
        case 'room:join':
          if (msg.roomId) {
            meta.rooms.add(msg.roomId);
            const presence = getRoomPresence(msg.roomId);
            broadcastToRoom(msg.roomId, {
              type: 'room:presence',
              roomId: msg.roomId,
              count: presence.count,
              viewers: presence.viewers,
            });
            broadcastGlobal({
              type: 'rooms:counts',
              counts: getAllRoomCounts(),
            });
          }
          break;
        case 'room:leave':
          if (msg.roomId) {
            meta.rooms.delete(msg.roomId);
            const presence = getRoomPresence(msg.roomId);
            broadcastToRoom(msg.roomId, {
              type: 'room:presence',
              roomId: msg.roomId,
              count: presence.count,
              viewers: presence.viewers,
            });
            broadcastGlobal({
              type: 'rooms:counts',
              counts: getAllRoomCounts(),
            });
          }
          break;
        case 'chat:send':
          if (msg.roomId && msg.payload) {
            broadcastToRoom(msg.roomId, {
              type: 'chat:message',
              roomId: msg.roomId,
              payload: msg.payload,
            });
          }
          break;
        case 'gift:send':
          if (msg.roomId && msg.payload) {
            broadcastToRoom(msg.roomId, {
              type: 'gift:received',
              roomId: msg.roomId,
              payload: msg.payload,
            });
          }
          break;
        case 'stream:comment':
          if (msg.roomId && msg.payload) {
            broadcastToRoom(
              msg.roomId,
              {
                type: 'stream:comment',
                roomId: msg.roomId,
                payload: msg.payload,
              },
              ws
            );
          }
          break;
        case 'stream:react':
          if (msg.roomId && msg.payload) {
            broadcastToRoom(
              msg.roomId,
              {
                type: 'stream:react',
                roomId: msg.roomId,
                payload: msg.payload,
              },
              ws
            );
          }
          break;
        case 'call:signal':
          if (msg.roomId && msg.payload) {
            broadcastToRoom(
              msg.roomId,
              {
                type: 'call:signal',
                roomId: msg.roomId,
                payload: msg.payload,
              },
              ws
            );
          }
          break;
        case 'call:translated_speech':
          if (msg.roomId && msg.payload) {
            broadcastToRoom(
              msg.roomId,
              {
                type: 'call:translated_speech',
                roomId: msg.roomId,
                payload: msg.payload,
              },
              ws
            );
          }
          break;
        default:
          break;
      }
    } catch {
      // ignore malformed frames
    }
  });

  ws.on('close', () => {
    const leftRooms = Array.from(meta.rooms);
    clients.delete(ws);
    for (const roomId of leftRooms) {
      const presence = getRoomPresence(roomId);
      broadcastToRoom(roomId, {
        type: 'room:presence',
        roomId,
        count: presence.count,
        viewers: presence.viewers,
      });
    }
    if (leftRooms.length > 0) {
      broadcastGlobal({
        type: 'rooms:counts',
        counts: getAllRoomCounts(),
      });
    }
    broadcastGlobal({
      type: 'presence:update',
      onlineUids: Array.from(clients.values())
        .map((c) => c.uid)
        .filter(Boolean),
    });
  });
});

async function startServer(): Promise<void> {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Aurelia Live server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
