export type AppLanguage = 'en' | 'bn' | 'hi' | 'ur' | 'ar';
export type ThemePreset = 'dark-luxury-gold' | 'obsidian-emerald' | 'velvet-crimson' | 'pearl-ivory';
export type UserRole = 'male' | 'female' | 'admin';
export type KycStatus = 'none' | 'pending' | 'approved' | 'rejected';

export interface UserProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  gender?: 'male' | 'female';
  country?: string;
  dateOfBirth?: string;
  age?: number;
  onboardingCompleted?: boolean;
  avatarUrl: string;
  headline?: string;
  bio: string;
  interests?: string[];
  spokenLanguage: AppLanguage;
  preferredTranslationLanguage: AppLanguage;
  isVerified: boolean;
  isOnline: boolean;
  ratePerMinuteCoins: number;
  elevenLabsVoiceId: string;
  themePreset: ThemePreset;
  uiLanguage: AppLanguage;
  totalCoinsPurchased?: number;
  totalCoinsSpent?: number;
  totalGiftsSentCoins?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type FriendRequestStatus = 'pending' | 'accepted' | 'blocked';

export interface FriendRequest {
  id: string;
  participants: [string, string];
  senderUid: string;
  receiverUid: string;
  status: FriendRequestStatus;
  blockedByUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TimelinePost {
  id: string;
  uid: string;
  authorName: string;
  authorAvatar: string;
  caption: string;
  audioUrl: string;
  durationSeconds: number;
  likesCount: number;
  createdAt?: unknown;
}

export interface UserPrivate {
  uid: string;
  email: string;
  phoneNumber?: string;
  freeTrialUsed?: boolean;
  coinBalance: number;
  earningsCoins: number;
  totalMinutesEarned: number;
  kycStatus: KycStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VerificationRequest {
  id: string;
  uid: string;
  fullName: string;
  documentType: string;
  documentRef: string;
  selfieNote: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PlatformConfig {
  baseVideoCoinsPerMin: number;
  baseVoiceCoinsPerMin: number;
  translationExtraCoinsPerMin: number;
  femaleCommissionPercent: number;
  thirdPartyCheckoutUrl: string;
  agoraAppId: string;
  agoraCodec: 'vp8' | 'h264' | 'vp9';
  agoraDualStream: boolean;
  agoraRegion: string;
  elevenLabsModelId: string;
  elevenLabsLatencyTier: number;
  hasAgoraCertificate: boolean;
  hasElevenLabsKey: boolean;
  updatedAt?: unknown;
}

export interface GiftItem {
  id: string;
  name: string;
  tier: 'rose' | 'crown' | 'diamond' | 'yacht';
  coinCost: number;
  active: boolean;
  updatedAt?: unknown;
}

export interface CoinPackage {
  id: string;
  label: string;
  coins: number;
  bonusCoins: number;
  priceUsd: number;
  active: boolean;
  updatedAt?: unknown;
}

export interface LiveStream {
  id: string;
  hostUid: string;
  hostName: string;
  title: string;
  language: AppLanguage;
  channelName: string;
  viewerCount: number;
  status: 'live' | 'ended';
  avatarUrl?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatThread {
  id: string;
  participantIds: [string, string];
  lastMessage: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessage {
  id: string;
  senderUid: string;
  text: string;
  kind: 'text' | 'gift' | 'call_invite';
  giftCoins?: number;
  createdAt?: unknown;
}

export interface CallSession {
  id: string;
  callerUid: string;
  hostUid: string;
  channelName: string;
  callType: 'video' | 'voice';
  status: 'ringing' | 'active' | 'ended';
  translationEnabledByUid: string;
  durationSeconds: number;
  baseCoinsBilled: number;
  translationCoinsBilled: number;
  commissionCoinsEarned: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LedgerTransaction {
  id: string;
  uid: string;
  type:
    | 'coin_purchase'
    | 'call_charge'
    | 'translation_charge'
    | 'gift_sent'
    | 'commission_earned'
    | 'gift_commission';
  amountCoins: number;
  description: string;
  counterpartyName?: string;
  createdAt?: unknown;
}

export interface StreamComment {
  id: string;
  streamId: string;
  senderUid: string;
  senderName: string;
  senderAvatar?: string;
  isHost: boolean;
  senderWealthCoins?: number;
  kind: 'text' | 'voice' | 'gift';
  text: string;
  audioUrl?: string;
  durationSeconds?: number;
  giftName?: string;
  giftCoins?: number;
  replyToId?: string;
  replyToSender?: string;
  replyToText?: string;
  createdAt?: unknown;
}

export type ReactionKind = 'love' | 'angry';

export interface StreamReaction {
  id: string;
  streamId: string;
  targetType: 'stream' | 'comment';
  targetId: string;
  uid: string;
  reaction: ReactionKind;
  createdAt?: unknown;
  updatedAt?: unknown;
}
