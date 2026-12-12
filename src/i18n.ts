import type { AppLanguage } from './types';

export const LANGUAGE_OPTIONS: Array<{
  code: AppLanguage;
  nativeName: string;
  englishName: string;
  dir: 'ltr' | 'rtl';
}> = [
  { code: 'bn', nativeName: 'বাংলা', englishName: 'Bangla', dir: 'ltr' },
  { code: 'en', nativeName: 'English', englishName: 'English', dir: 'ltr' },
  { code: 'hi', nativeName: 'हिन्दी', englishName: 'Hindi', dir: 'ltr' },
  { code: 'ur', nativeName: 'اردو', englishName: 'Urdu', dir: 'rtl' },
  { code: 'ar', nativeName: 'العربية', englishName: 'Arabic', dir: 'rtl' },
];

export interface TranslationStrings {
  brandName: string;
  heroTitle: string;
  heroSubtitle: string;
  signInGoogle: string;
  signInApple: string;
  signInPhone: string;
  phonePlaceholder: string;
  sendOtp: string;
  verifyOtp: string;
  otpPlaceholder: string;
  detectLocation: string;
  onboardingTitle: string;
  onboardingSubtitle: string;
  yourName: string;
  selectGender: string;
  genderMale: string;
  genderFemale: string;
  selectLocation: string;
  completeSetup: string;
  incomingCallBadge: string;
  acceptCall: string;
  declineCall: string;
  freeTrialRemaining: string;
  freeCallEndedTitle: string;
  freeCallEndedDesc: string;
  rechargeCoinsBtn: string;
  signOut: string;
  navDiscover: string;
  navLive: string;
  navChat: string;
  navWallet: string;
  navProfile: string;
  navAdmin: string;
  roleMale: string;
  roleFemale: string;
  roleAdmin: string;
  coins: string;
  coinsPerMin: string;
  verified: string;
  unverified: string;
  online: string;
  videoCall: string;
  voiceCall: string;
  liveStreamsTitle: string;
  goLive: string;
  endLive: string;
  watchLive: string;
  featuredHostsTitle: string;
  allLanguages: string;
  sendGift: string;
  buyCoins: string;
  buyCoinsExternalDesc: string;
  proceedCheckout: string;
  confirmPaymentReturn: string;
  creatorEarnings: string;
  commissionRate: string;
  minutesEarned: string;
  recentLedger: string;
  liveTranslation: string;
  translationOn: string;
  translationOff: string;
  translationSurchargeNote: string;
  speakToTranslate: string;
  typeToTranslate: string;
  sendSpeech: string;
  recordVoice: string;
  stopAndTranslate: string;
  cloneVoiceTitle: string;
  cloneVoiceDesc: string;
  recordSample: string;
  stopRecording: string;
  voiceClonedBadge: string;
  kycTitle: string;
  kycDesc: string;
  submitKyc: string;
  kycPending: string;
  kycApproved: string;
  kycRejected: string;
  themeTitle: string;
  languageTitle: string;
  saveProfile: string;
  adminConsoleTitle: string;
  adminPricingTab: string;
  adminEngineTab: string;
  adminKycTab: string;
  adminCatalogTab: string;
  adminLogsTab: string;
  saveSettings: string;
  approve: string;
  reject: string;
  chatPlaceholder: string;
  send: string;
  endCall: string;
  mute: string;
  camera: string;
  viewers: string;
  noDataYet: string;
  changeAvatar: string;
  choosePortraitPreset: string;
  headlineLabel: string;
  headlinePlaceholder: string;
  interestsLabel: string;
  countryLabel: string;
  voiceTimelineTitle: string;
  voiceTimelineDesc: string;
  recordVoiceNote: string;
  stopVoiceNote: string;
  uploadVoiceNote: string;
  voiceCaptionPlaceholder: string;
  postToTimeline: string;
  viewProfile: string;
  previewMyProfile: string;
  aboutMember: string;
  noVoiceNotesYet: string;
  allMembersFilter: string;
  femaleHostsFilter: string;
  maleMembersFilter: string;
  deletePost: string;
  kycUploadIdTitle: string;
  kycUploadIdDesc: string;
  kycChooseIdFile: string;
  kycScanningAi: string;
  kycDobDetected: string;
  kycAgeLabel: string;
  kycIdVerifiedReady: string;
  kycInvalidIdRetry: string;
  kycLaunchSelfie: string;
  kycCaptureAndVerify: string;
  kycVerifyingSelfie: string;
  kycSelfieMatched: string;
  kycSelfieMismatch: string;
  yearsOld: string;
  searchProfilesPlaceholder: string;
  ageRangeLabel: string;
  minAgeLabel: string;
  maxAgeLabel: string;
  sendFriendRequest: string;
  friendRequestSent: string;
  cancelRequest: string;
  acceptFriendRequest: string;
  declineFriendRequest: string;
  friendsBadge: string;
  unfriendBtn: string;
  blockUserBtn: string;
  unblockUserBtn: string;
  blockedBadge: string;
  blockedListToggle: string;
  callRequiresFriendHint: string;
  friendRequestsInbox: string;
  noMatchingProfiles: string;
  liveVoiceComment: string;
  stopVoiceComment: string;
  replyTo: string;
  replyingTo: string;
  cancelReply: string;
  loveReact: string;
  angryReact: string;
  hostLabel: string;
  hostReplyBadge: string;
  streamReactionPrompt: string;
  insufficientCoinsGift: string;
  watchingNowLabel: string;
  autoTranslateComments: string;
  translatingToLocation: string;
  showOriginalComment: string;
  showTranslatedComment: string;
  translatedFromLabel: string;
  translatingComment: string;
  eliteBadgeTitle: string;
  wealthRulesTitle: string;
  wealthLevelLabel: string;
  coinsSpentStat: string;
  giftsSentStat: string;
  coinsBoughtStat: string;
  nextBadgeLabel: string;
  coinsNeededLabel: string;
  maxTierReached: string;
  viewBadgeRules: string;
  wealthUnlockedToast: string;
  wealthRuleSummary: string;
  wealthStatusTitle: string;
  noEliteBadgeYet: string;
}

const EN: TranslationStrings = {
  brandName: 'Aurelia Live',
  heroTitle: 'Private video, live stages & natural-voice translation',
  heroSubtitle:
    'Connect face-to-face across Bangla, Hindi, Urdu, Arabic, and English while real-time voice cloning preserves every speaker’s authentic tone.',
  signInGoogle: 'Continue with Google',
  signInApple: 'Continue with Apple',
  signInPhone: 'Continue with Mobile Number',
  phonePlaceholder: 'Mobile number without dial code',
  sendOtp: 'Send Verification Code',
  verifyOtp: 'Verify & Sign In',
  otpPlaceholder: '6-digit SMS code',
  detectLocation: 'Detect My Location',
  onboardingTitle: 'Complete Your Profile',
  onboardingSubtitle: 'Set your name, gender, and country to connect instantly.',
  yourName: 'Your Full Name',
  selectGender: 'Your Gender',
  genderMale: 'Male',
  genderFemale: 'Female',
  selectLocation: 'Country & Location',
  completeSetup: 'Start & Connect Now',
  incomingCallBadge: 'Free 2-Minute Welcome Video Call',
  acceptCall: 'Answer Video Call',
  declineCall: 'Decline',
  freeTrialRemaining: 'Free Call Time',
  freeCallEndedTitle: '2-Minute Free Call Ended',
  freeCallEndedDesc: 'Your 2-minute free talk time is complete. Recharge coins to continue talking.',
  rechargeCoinsBtn: 'Recharge Coins Now',
  signOut: 'Sign Out',
  navDiscover: 'Discover',
  navLive: 'Live',
  navChat: 'Chat',
  navWallet: 'Wallet',
  navProfile: 'Profile',
  navAdmin: 'Admin',
  roleMale: 'Male Caller',
  roleFemale: 'Female Host',
  roleAdmin: 'Super Admin',
  coins: 'Coins',
  coinsPerMin: 'coins/min',
  verified: 'Verified',
  unverified: 'Standard',
  online: 'Online',
  videoCall: 'Video Call',
  voiceCall: 'Voice Call',
  liveStreamsTitle: 'Live Creator Stages',
  goLive: 'Go Live',
  endLive: 'End Broadcast',
  watchLive: 'Join Stage',
  featuredHostsTitle: 'Verified Hosts Ready Now',
  allLanguages: 'All',
  sendGift: 'Send Gift',
  buyCoins: 'Buy Coins',
  buyCoinsExternalDesc:
    'Male callers purchase coin bundles via the third-party checkout portal and receive instant balance credit on return.',
  proceedCheckout: 'Open Checkout Portal',
  confirmPaymentReturn: 'Verify & Credit Coins',
  creatorEarnings: 'Creator Commission Wallet',
  commissionRate: 'Commission Share',
  minutesEarned: 'Minutes Hosted',
  recentLedger: 'Coin & Commission Ledger',
  liveTranslation: 'Live Voice Translation',
  translationOn: 'Translation ON',
  translationOff: 'Translation OFF',
  translationSurchargeNote: 'Extra surcharge billed per minute to activator',
  speakToTranslate: 'Hold or tap mic to speak in your language',
  typeToTranslate: 'Speak or type phrase for instant cloned-voice translation...',
  sendSpeech: 'Translate & Speak',
  recordVoice: 'Record Live Voice',
  stopAndTranslate: 'Stop & Translate',
  cloneVoiceTitle: 'ElevenLabs Voice Cloning',
  cloneVoiceDesc:
    'Record a 6-second natural speech sample so translated calls sound like your real voice.',
  recordSample: 'Record Voice Sample',
  stopRecording: 'Stop & Clone Voice',
  voiceClonedBadge: 'Voice Clone Active',
  kycTitle: 'Account Verification',
  kycDesc: 'Verify your identity to unlock the Verified badge and host paid calls.',
  submitKyc: 'Submit Verification',
  kycPending: 'Pending Super Admin Review',
  kycApproved: 'Identity Verified',
  kycRejected: 'Resubmission Required',
  themeTitle: 'Personal App Theme',
  languageTitle: 'Interface Language',
  saveProfile: 'Save Profile & Preferences',
  adminConsoleTitle: 'Super Admin Control Console',
  adminPricingTab: 'Rates & Checkout',
  adminEngineTab: 'Agora & ElevenLabs',
  adminKycTab: 'KYC Approvals',
  adminCatalogTab: 'Gifts & Packages',
  adminLogsTab: 'Calls & Ledger',
  saveSettings: 'Save Configuration',
  approve: 'Approve',
  reject: 'Reject',
  chatPlaceholder: 'Write a private message...',
  send: 'Send',
  endCall: 'End Call',
  mute: 'Mic',
  camera: 'Camera',
  viewers: 'viewers',
  noDataYet: 'No records available yet.',
  changeAvatar: 'Upload Profile Photo',
  choosePortraitPreset: 'Or choose a studio portrait',
  headlineLabel: 'Profile Headline',
  headlinePlaceholder: 'e.g. Music lover, traveler & midnight storyteller',
  interestsLabel: 'Interests (Select up to 6)',
  countryLabel: 'Country / Location',
  voiceTimelineTitle: 'Voice Timeline',
  voiceTimelineDesc: 'Record or upload voice notes on your timeline so visitors get to know your real voice and personality.',
  recordVoiceNote: 'Record Voice Note',
  stopVoiceNote: 'Stop Recording',
  uploadVoiceNote: 'Upload Audio',
  voiceCaptionPlaceholder: 'Write a short caption for this voice note...',
  postToTimeline: 'Post to Timeline',
  viewProfile: 'Visit Profile',
  previewMyProfile: 'Preview My Public Profile',
  aboutMember: 'About & Interests',
  noVoiceNotesYet: 'No voice notes posted on timeline yet.',
  allMembersFilter: 'All Profiles',
  femaleHostsFilter: 'Female Hosts',
  maleMembersFilter: 'Male Users',
  deletePost: 'Delete',
  kycUploadIdTitle: '1. Scan NID, Passport, or Gov ID',
  kycUploadIdDesc: 'Upload a clear photo of your government ID. AI extracts your Date of Birth and verifies authenticity.',
  kycChooseIdFile: 'Upload / Scan ID Photo',
  kycScanningAi: 'AI scanning ID document...',
  kycDobDetected: 'Verified Date of Birth',
  kycAgeLabel: 'Age',
  kycIdVerifiedReady: 'ID scanned! Live selfie camera is ready below.',
  kycInvalidIdRetry: 'Could not verify a clear Government ID with photo & DOB. Please upload a clearer photo.',
  kycLaunchSelfie: 'Open Live Selfie Camera',
  kycCaptureAndVerify: 'Capture Selfie & Verify Match',
  kycVerifyingSelfie: 'Comparing live selfie with ID photo...',
  kycSelfieMatched: 'Face match confirmed! Verified badge unlocked.',
  kycSelfieMismatch: 'Selfie did not match ID photo clearly. Try good lighting and face the camera.',
  yearsOld: 'yrs',
  searchProfilesPlaceholder: 'Search by name, country, or interest...',
  ageRangeLabel: 'Age Range',
  minAgeLabel: 'Min',
  maxAgeLabel: 'Max',
  sendFriendRequest: 'Add Friend',
  friendRequestSent: 'Request Sent',
  cancelRequest: 'Cancel',
  acceptFriendRequest: 'Accept',
  declineFriendRequest: 'Decline',
  friendsBadge: 'Friends',
  unfriendBtn: 'Unfriend',
  blockUserBtn: 'Block',
  unblockUserBtn: 'Unblock',
  blockedBadge: 'Blocked',
  blockedListToggle: 'Blocked Users',
  callRequiresFriendHint: 'Accept friend request to unlock calls',
  friendRequestsInbox: 'Friend Requests',
  noMatchingProfiles: 'No profiles match your age range or search.',
  liveVoiceComment: 'Voice Comment',
  stopVoiceComment: 'Stop & Send',
  replyTo: 'Reply',
  replyingTo: 'Replying to',
  cancelReply: 'Cancel',
  loveReact: 'Love',
  angryReact: 'Angry',
  hostLabel: 'Host',
  hostReplyBadge: 'Host Reply',
  streamReactionPrompt: 'React to Live',
  insufficientCoinsGift: 'Not enough coins to send this gift. Recharge in Wallet.',
  watchingNowLabel: 'watching now',
  autoTranslateComments: 'AI Auto-Translate',
  translatingToLocation: 'Location Language',
  showOriginalComment: 'Original',
  showTranslatedComment: 'Translated',
  translatedFromLabel: 'Translated from',
  translatingComment: 'Translating...',
  eliteBadgeTitle: 'Elite Patronage Badge',
  wealthRulesTitle: 'How Elite Badges Work (8 Levels)',
  wealthLevelLabel: 'Elite Lv.',
  coinsSpentStat: 'Coins Spent',
  giftsSentStat: 'Gifts Sent',
  coinsBoughtStat: 'Coins Purchased',
  nextBadgeLabel: 'Next Badge',
  coinsNeededLabel: 'coins needed',
  maxTierReached: 'Apex Zirconium Achieved',
  viewBadgeRules: 'Rules & 8 Tiers',
  wealthUnlockedToast: 'New Elite Badge Unlocked',
  wealthRuleSummary:
    'Level 1 (500) unlocks on buying or spending coins. Levels 2–8 (2,000 up to Titanium 100,000 & Zirconium 200,000) unlock automatically as you spend coins on gifts, live translation & private calls.',
  wealthStatusTitle: 'Wealth & Patronage Status',
  noEliteBadgeYet: 'Buy or spend 500 coins to unlock Bronze Aureate',
};

const BN: TranslationStrings = {
  ...EN,
  brandName: 'অরেলিয়া লাইভ',
  heroTitle: 'প্রাইভেট ভিডিও কল, লাইভ স্ট্রিম ও আসল কণ্ঠে লাইভ ট্রান্সলেশন',
  heroSubtitle:
    'বাংলা, হিন্দি, উর্দু, আরবি এবং ইংরেজিতে কথা বলুন কোনো ভাষার বাধা ছাড়াই—ElevenLabs ভয়েস ক্লোনিং আপনার নিজের গলায় অনুবাদ করে শোনাবে।',
  signInGoogle: 'গুগল দিয়ে প্রবেশ করুন',
  signInApple: 'এপল একাউন্ট দিয়ে প্রবেশ করুন',
  signInPhone: 'মোবাইল নাম্বার দিয়ে প্রবেশ করুন',
  phonePlaceholder: 'আপনার মোবাইল নাম্বার লিখুন',
  sendOtp: 'ভেরিফিকেশন কোড পাঠান',
  verifyOtp: 'কোড যাচাই ও লগইন',
  otpPlaceholder: '৬ সংখ্যার OTP কোড',
  detectLocation: 'লোকেশন অটো-ডিটেক্ট করুন',
  onboardingTitle: 'প্রোফাইল সেটআপ করুন',
  onboardingSubtitle: 'শুরু করতে আপনার নাম, জেন্ডার এবং দেশের লোকেশন সেট করুন।',
  yourName: 'আপনার নাম',
  selectGender: 'জেন্ডার নির্বাচন করুন',
  genderMale: 'পুরুষ (Male)',
  genderFemale: 'নারী (Female)',
  selectLocation: 'দেশ ও লোকেশন',
  completeSetup: 'সেভ করে শুরু করুন',
  incomingCallBadge: '২ মিনিটের ফ্রি ওয়েলকাম ভিডিও কল',
  acceptCall: 'ভিডিও কল রিসিভ করুন',
  declineCall: 'কেটে দিন',
  freeTrialRemaining: 'ফ্রি সময় বাকি',
  freeCallEndedTitle: '২ মিনিট ফ্রি কথা শেষ হয়েছে',
  freeCallEndedDesc: 'আপনার ২ মিনিটের ফ্রি কল শেষ হয়েছে। আরও কথা বলতে কয়েন রিচার্জ করুন।',
  rechargeCoinsBtn: 'এখনই কয়েন রিচার্জ করুন',
  signOut: 'লগ আউট',
  navDiscover: 'ডিসকভার',
  navLive: 'লাইভ',
  navChat: 'চ্যাট',
  navWallet: 'ওয়ালেট',
  navProfile: 'প্রোফাইল',
  navAdmin: 'সুপার এডমিন',
  roleMale: 'Male কলার',
  roleFemale: 'Female হোস্ট',
  roleAdmin: 'সুপার এডমিন',
  coins: 'কয়েন',
  coinsPerMin: 'কয়েন/মিনিট',
  verified: 'ভেরিফায়েড',
  unverified: 'সাধারণ',
  online: 'অনলাইন',
  videoCall: 'ভিডিও কল',
  voiceCall: 'ভয়েস কল',
  liveStreamsTitle: 'চলমান লাইভ স্ট্রিম',
  goLive: 'লাইভ শুরু করুন',
  endLive: 'লাইভ শেষ করুন',
  watchLive: 'লাইভে যোগ দিন',
  featuredHostsTitle: 'অনলাইন ভেরিফায়েড হোস্ট',
  allLanguages: 'সব ভাষা',
  sendGift: 'গিফট পাঠান',
  buyCoins: 'কয়েন কিনুন',
  buyCoinsExternalDesc:
    'Male ইউজাররা থার্ডপার্টি চেকআউট ওয়েবসাইটে গিয়ে কয়েন কিনতে পারবেন এবং ফিরে এসেই কয়েন ব্যালেন্সে যোগ হবে।',
  proceedCheckout: 'থার্ডপার্টি পেমেন্ট সাইটে যান',
  confirmPaymentReturn: 'পেমেন্ট ভেরিফাই ও কয়েন যোগ করুন',
  creatorEarnings: 'ফিমেল হোস্ট কমিশন ওয়ালেট',
  commissionRate: 'কমিশন রেট',
  minutesEarned: 'মোট কল মিনিট',
  recentLedger: 'কয়েন ও কমিশন হিসাব',
  liveTranslation: 'লাইভ ভয়েস ট্রান্সলেশন',
  translationOn: 'ট্রান্সলেশন চালু',
  translationOff: 'ট্রান্সলেশন বন্ধ',
  translationSurchargeNote: 'যে ইউজার চালু করবেন তার থেকে অতিরিক্ত কয়েন/মিনিট কাটা হবে',
  speakToTranslate: 'নিজের ভাষায় কথা বলতে মাইক চাপুন',
  typeToTranslate: 'অনুবাদ ও ক্লোনড ভয়েসে শোনাতে লিখুন বা বলুন...',
  sendSpeech: 'অনুবাদ ও ভয়েস পাঠান',
  recordVoice: 'লাইভ ভয়েস রেকর্ড',
  stopAndTranslate: 'থামান ও অনুবাদ করুন',
  cloneVoiceTitle: 'ElevenLabs ভয়েস ক্লোনিং',
  cloneVoiceDesc: '৬ সেকেন্ডের একটি ভয়েস স্যাম্পল রেকর্ড করুন যেন অনুবাদ আপনার আসল গলায় শোনায়।',
  recordSample: 'ভয়েস স্যাম্পল রেকর্ড',
  stopRecording: 'থামান ও ক্লোন করুন',
  voiceClonedBadge: 'ভয়েস ক্লোন সক্রিয়',
  kycTitle: 'একাউন্ট ভেরিফিকেশন',
  kycDesc: 'ভেরিফায়েড ব্যাজ ও কল রিসিভ কমিশন পেতে আইডি ভেরিফাই করুন।',
  submitKyc: 'ভেরিফিকেশন জমা দিন',
  kycPending: 'সুপার এডমিনের অনুমোদনের অপেক্ষায়',
  kycApproved: 'ভেরিফায়েড একাউন্ট',
  kycRejected: 'পুনরায় জমা দিন',
  themeTitle: 'পছন্দের থিম সেট করুন',
  languageTitle: 'অ্যাপের ভাষা',
  saveProfile: 'প্রোফাইল ও থিম সেভ করুন',
  adminConsoleTitle: 'সুপার এডমিন কন্ট্রোল প্যানেল',
  adminPricingTab: 'কয়েন রেট ও চেকআউট',
  adminEngineTab: 'Agora ও ElevenLabs',
  adminKycTab: 'ভেরিফিকেশন অনুমোদন',
  adminCatalogTab: 'গিফট ও প্যাকেজ',
  adminLogsTab: 'কল ও লেনদেন লগ',
  saveSettings: 'সেটিংস সেভ করুন',
  approve: 'অনুমোদন',
  reject: 'বাতিল',
  chatPlaceholder: 'মেসেজ লিখুন...',
  send: 'পাঠান',
  endCall: 'কল কাটুন',
  mute: 'মাইক',
  camera: 'ক্যামেরা',
  viewers: 'দর্শক',
  noDataYet: 'এখনো কোনো তথ্য নেই।',
  changeAvatar: 'প্রোফাইল পিকচার আপলোড',
  choosePortraitPreset: 'অথবা পোর্ট্রেট বেছে নিন',
  headlineLabel: 'প্রোফাইল হেডলাইন',
  headlinePlaceholder: 'যেমন: গান, ভ্রমণ ও আড্ডা ভালোবাসি',
  interestsLabel: 'পছন্দ ও শখ (সর্বোচ্চ ৬টি)',
  countryLabel: 'দেশ ও লোকেশন',
  voiceTimelineTitle: 'ভয়েস টাইমলাইন',
  voiceTimelineDesc: 'নিজের টাইমলাইনে ভয়েস পোস্ট দিন যেন অন্য ইউজাররা আপনার প্রোফাইল ভিজিট করে কণ্ঠ শুনতে ও আপনাকে জানতে পারে।',
  recordVoiceNote: 'ভয়েস রেকর্ড করুন',
  stopVoiceNote: 'রেকর্ডিং থামান',
  uploadVoiceNote: 'অডিও আপলোড',
  voiceCaptionPlaceholder: 'ভয়েস নোটের সাথে কিছু লিখুন...',
  postToTimeline: 'টাইমলাইনে পোস্ট করুন',
  viewProfile: 'প্রোফাইল ভিজিট করুন',
  previewMyProfile: 'নিজের পাবলিক প্রোফাইল দেখুন',
  aboutMember: 'পরিচিতি ও পছন্দ',
  noVoiceNotesYet: 'টাইমলাইনে এখনো কোনো ভয়েস নোট নেই।',
  allMembersFilter: 'সব ইউজার',
  femaleHostsFilter: 'ফিমেল হোস্ট',
  maleMembersFilter: 'মেল ইউজার',
  deletePost: 'মুছে ফেলুন',
  kycUploadIdTitle: '১. এনআইডি / পাসপোর্ট বা সরকারি আইডি স্ক্যান করুন',
  kycUploadIdDesc: 'আপনার NID, পাসপোর্ট বা সরকারি ডকুমেন্টের স্পষ্ট ছবি আপলোড দিন। AI আপনার জন্ম তারিখ ও ছবি স্ক্যান করবে।',
  kycChooseIdFile: 'আইডি কার্ড আপলোড / স্ক্যান করুন',
  kycScanningAi: 'AI আপনার ডকুমেন্ট স্ক্যান করছে...',
  kycDobDetected: 'জন্ম তারিখ',
  kycAgeLabel: 'বয়স',
  kycIdVerifiedReady: 'ডকুমেন্ট স্ক্যান সফল! নিচে লাইভ সেলফি ক্যামেরা চালু হয়েছে।',
  kycInvalidIdRetry: 'সঠিক সরকারি আইডি বা জন্ম তারিখ শনাক্ত করা যায়নি। পরিষ্কার ছবি আপলোড করুন।',
  kycLaunchSelfie: 'লাইভ সেলফি ক্যামেরা চালু করুন',
  kycCaptureAndVerify: 'সেলফি তুলুন ও ম্যাচ যাচাই করুন',
  kycVerifyingSelfie: 'আইডির ছবির সাথে লাইভ সেলফি মেলানো হচ্ছে...',
  kycSelfieMatched: 'সেলফি মিলেছে! আপনি এখন ভেরিফায়েড রিয়েল ইউজার।',
  kycSelfieMismatch: 'লাইভ সেলফি আইডির ছবির সাথে মেলেনি। ভালো আলোতে ক্যামেরার দিকে তাকিয়ে আবার চেষ্টা করুন।',
  yearsOld: 'বছর',
  searchProfilesPlaceholder: 'নাম, দেশ বা পছন্দ দিয়ে খুঁজুন...',
  ageRangeLabel: 'বয়স সীমা',
  minAgeLabel: 'সর্বনিম্ন',
  maxAgeLabel: 'সর্বোচ্চ',
  sendFriendRequest: 'ফ্রেন্ড রিকু পাঠান',
  friendRequestSent: 'রিকুয়েস্ট পাঠানো হয়েছে',
  cancelRequest: 'বাতিল করুন',
  acceptFriendRequest: 'একসেপ্ট',
  declineFriendRequest: 'প্রত্যাখ্যান',
  friendsBadge: 'ফ্রেন্ড',
  unfriendBtn: 'আনফ্রেন্ড',
  blockUserBtn: 'ব্লক করুন',
  unblockUserBtn: 'আনব্লক করুন',
  blockedBadge: 'ব্লকড',
  blockedListToggle: 'ব্লক তালিকা',
  callRequiresFriendHint: 'কল করতে ফ্রেন্ড রিকুয়েস্ট একসেপ্ট হতে হবে',
  friendRequestsInbox: 'ফ্রেন্ড রিকুয়েস্ট',
  noMatchingProfiles: 'এই বয়স সীমা বা সার্চে কোনো প্রোফাইল পাওয়া যায়নি।',
  liveVoiceComment: 'ভয়েস কমেন্ট',
  stopVoiceComment: 'থামান ও পাঠান',
  replyTo: 'রিপ্লাই',
  replyingTo: 'রিপ্লাই দিচ্ছেন',
  cancelReply: 'বাতিল',
  loveReact: 'লাভ',
  angryReact: 'এংরি',
  hostLabel: 'হোস্ট',
  hostReplyBadge: 'হোস্ট রিপ্লাই',
  streamReactionPrompt: 'লাইভে রিএক্ট দিন',
  insufficientCoinsGift: 'গিফট পাঠাতে পর্যাপ্ত কয়েন নেই। ওয়ালেট থেকে কয়েন কিনুন।',
  watchingNowLabel: 'জন লাইভ দেখছেন',
  autoTranslateComments: 'AI অটো-অনুবাদ',
  translatingToLocation: 'লোকেশনের ভাষা',
  showOriginalComment: 'মূল কমেন্ট',
  showTranslatedComment: 'অনুবাদ দেখুন',
  translatedFromLabel: 'অনুবাদিত',
  translatingComment: 'অনুবাদ হচ্ছে...',
  eliteBadgeTitle: 'এলিট ওয়েলথ ব্যাজ',
  wealthRulesTitle: 'এলিট ব্যাজ পাওয়ার নিয়ম ও ৮টি লেভেল',
  wealthLevelLabel: 'এলিট লেভেল',
  coinsSpentStat: 'খরচ করা কয়েন',
  giftsSentStat: 'গিফট দেওয়া হয়েছে',
  coinsBoughtStat: 'কেনা কয়েন',
  nextBadgeLabel: 'পরবর্তী ব্যাজ',
  coinsNeededLabel: 'কয়েন বাকি',
  maxTierReached: 'সর্বোচ্চ জিরকোনিয়াম ব্যাজ অর্জিত!',
  viewBadgeRules: 'নিয়ম ও ৮টি লেভেল',
  wealthUnlockedToast: 'নতুন এলিট ব্যাজ আনলক হয়েছে',
  wealthRuleSummary:
    'লেভেল ১ (৫০০ কয়েন) কিনলেই বা খরচ করলেই আনলক হয়। লেভেল ২ থেকে ৮ (২,০০০ থেকে টাইটানিয়াম ১,০০,০০০ ও জিরকোনিয়াম ২,০০,০০০+) গিফট পাঠানো, লাইভ ট্রান্সলেশন ও কলে কয়েন খরচের সাথে সাথে অটোমেটিক প্রোফাইলে যুক্ত হয়!',
  wealthStatusTitle: 'সম্পদ ও এলিট মর্যাদা',
  noEliteBadgeYet: 'ব্রোঞ্জ ব্যাজ পেতে ৫০০ কয়েন কিনুন বা খরচ করুন',
};

const HI: TranslationStrings = {
  ...EN,
  brandName: 'ऑरेलिया लाइव',
  heroTitle: 'प्राइवेट वीडियो कॉल, लाइव स्ट्रीम और असली आवाज़ में ट्रांसलेशन',
  heroSubtitle:
    'बांग्ला, हिंदी, उर्दू, अरबी और अंग्रेज़ी में बिना भाषा की बाधा के बात करें—ElevenLabs वॉइस क्लोनिंग आपकी असली आवाज़ में अनुवाद सुनाती है।',
  signInGoogle: 'Google से साइन इन करें',
  signInApple: 'Apple अकाउंट से साइन इन करें',
  signInPhone: 'मोबाइल नंबर से साइन इन करें',
  phonePlaceholder: 'अपना मोबाइल नंबर दर्ज करें',
  sendOtp: 'OTP कोड भेजें',
  verifyOtp: 'कोड सत्यापित करें',
  otpPlaceholder: '6 अंकों का OTP कोड',
  detectLocation: 'लोकेशन ऑटो-डिटेक्ट करें',
  onboardingTitle: 'अपना प्रोफ़ाइल सेट करें',
  onboardingSubtitle: 'शुरू करने के लिए अपना नाम, लिंग और देश की लोकेशन चुनें।',
  yourName: 'आपका नाम',
  selectGender: 'लिंग चुनें',
  genderMale: 'पुरुष (Male)',
  genderFemale: 'महिला (Female)',
  selectLocation: 'देश और लोकेशन',
  completeSetup: 'सेव करें और शुरू करें',
  incomingCallBadge: '2 मिनट की फ्री वेलकम वीडियो कॉल',
  acceptCall: 'वीडियो कॉल रिसीव करें',
  declineCall: 'अस्वीकार करें',
  freeTrialRemaining: 'फ्री समय शेष',
  freeCallEndedTitle: '2 मिनट की फ्री कॉल समाप्त',
  freeCallEndedDesc: 'आपकी 2 मिनट की फ्री कॉल समाप्त हो गई है। आगे बात करने के लिए कॉइन रिचार्ज करें।',
  rechargeCoinsBtn: 'अभी कॉइन रिचार्ज करें',
  signOut: 'लॉग आउट',
  navDiscover: 'डिस्कवर',
  navLive: 'लाइव',
  navChat: 'चैट',
  navWallet: 'वॉलेट',
  navProfile: 'प्रोफ़ाइल',
  navAdmin: 'सुपर एडमिन',
  roleMale: 'Male कॉलर',
  roleFemale: 'Female होस्ट',
  roleAdmin: 'सुपर एडमिन',
  coins: 'कॉइन्स',
  coinsPerMin: 'कॉइन/मिनट',
  verified: 'वेरिफाइड',
  videoCall: 'वीडियो कॉल',
  voiceCall: 'वॉइस कॉल',
  liveStreamsTitle: 'लाइव क्रिएटर स्टेज',
  goLive: 'लाइव जाएं',
  endLive: 'लाइव बंद करें',
  watchLive: 'लाइव देखें',
  featuredHostsTitle: 'ऑनलाइन वेरिफाइड होस्ट',
  allLanguages: 'सभी',
  sendGift: 'गिफ्ट भेजें',
  buyCoins: 'कॉइन खरीदें',
  proceedCheckout: 'चेकआउट वेबसाइट खोलें',
  confirmPaymentReturn: 'पेमेंट वेरिफाई करें',
  creatorEarnings: 'फीमेल कमीशन वॉलेट',
  liveTranslation: 'लाइव वॉइस ट्रांसलेशन',
  translationOn: 'ट्रांसलेशन चालू',
  translationOff: 'ट्रांसलेशन बंद',
  themeTitle: 'पसंदीदा ऐप थीम',
  languageTitle: 'ऐप की भाषा',
  saveProfile: 'प्रोफ़ाइल सेव करें',
  adminConsoleTitle: 'सुपर एडमिन कंट्रोल कंसोल',
  saveSettings: 'कॉन्फ़िगरेशन सेव करें',
  approve: 'स्वीकृत करें',
  reject: 'अस्वीकार करें',
  endCall: 'कॉल समाप्त',
  changeAvatar: 'प्रोफ़ाइल फ़ोटो अपलोड करें',
  choosePortraitPreset: 'या पोर्ट्रेट चुनें',
  headlineLabel: 'प्रोफ़ाइल हेडलाइन',
  headlinePlaceholder: 'जैसे: संगीत, यात्रा और गपशप पसंद है',
  interestsLabel: 'रुचियाँ (अधिकतम 6 चुनें)',
  countryLabel: 'देश और लोकेशन',
  voiceTimelineTitle: 'वॉइस टाइमलाइन',
  voiceTimelineDesc: 'अपनी टाइमलाइन पर वॉइस नोट पोस्ट करें ताकि अन्य यूज़र आपकी आवाज़ सुनकर आपको जान सकें।',
  recordVoiceNote: 'वॉइस रिकॉर्ड करें',
  stopVoiceNote: 'रिकॉर्डिंग रोकें',
  uploadVoiceNote: 'ऑडियो अपलोड',
  voiceCaptionPlaceholder: 'इस वॉइस नोट के बारे में लिखें...',
  postToTimeline: 'टाइमलाइन पर पोस्ट करें',
  viewProfile: 'प्रोफ़ाइल देखें',
  previewMyProfile: 'मेरी पब्लिक प्रोफ़ाइल देखें',
  aboutMember: 'परिचय और रुचियाँ',
  noVoiceNotesYet: 'टाइमलाइन पर अभी कोई वॉइस नोट नहीं है।',
  allMembersFilter: 'सभी यूज़र',
  femaleHostsFilter: 'फीमेल होस्ट',
  maleMembersFilter: 'मेल यूज़र',
  deletePost: 'हटाएं',
  kycUploadIdTitle: '1. NID, पासपोर्ट या सरकारी ID स्कैन करें',
  kycUploadIdDesc: 'अपनी सरकारी ID की स्पष्ट फ़ोटो अपलोड करें। AI आपकी जन्म तिथि और पहचान स्कैन करेगा।',
  kycChooseIdFile: 'ID दस्तावेज़ अपलोड / स्कैन करें',
  kycScanningAi: 'AI दस्तावेज़ स्कैन कर रहा है...',
  kycDobDetected: 'जन्म तिथि',
  kycAgeLabel: 'उम्र',
  kycIdVerifiedReady: 'ID स्कैन पूरा! नीचे लाइव सेल्फी कैमरा तैयार है।',
  kycInvalidIdRetry: 'स्पष्ट सरकारी ID और जन्म तिथि नहीं मिली। कृपया साफ फ़ोटो अपलोड करें।',
  kycLaunchSelfie: 'लाइव सेल्फी कैमरा खोलें',
  kycCaptureAndVerify: 'सेल्फी लें और मिलान जांचें',
  kycVerifyingSelfie: 'ID फ़ोटो के साथ लाइव सेल्फी मिलाई जा रही है...',
  kycSelfieMatched: 'चेहरा मिल गया! वेरिफाइड बैज अनलॉक हो गया।',
  kycSelfieMismatch: 'सेल्फी ID फ़ोटो से मेल नहीं खाई। अच्छी रोशनी में फिर प्रयास करें।',
  yearsOld: 'वर्ष',
  searchProfilesPlaceholder: 'नाम, देश या रुचि से खोजें...',
  ageRangeLabel: 'उम्र सीमा',
  minAgeLabel: 'न्यूनतम',
  maxAgeLabel: 'अधिकतम',
  sendFriendRequest: 'फ्रेंड रिक्वेस्ट भेजें',
  friendRequestSent: 'रिक्वेस्ट भेजी गई',
  cancelRequest: 'रद्द करें',
  acceptFriendRequest: 'स्वीकार करें',
  declineFriendRequest: 'अस्वीकार',
  friendsBadge: 'मित्र',
  unfriendBtn: 'अनफ्रेंड',
  blockUserBtn: 'ब्लॉक करें',
  unblockUserBtn: 'अनब्लॉक करें',
  blockedBadge: 'ब्लॉक्ड',
  blockedListToggle: 'ब्लॉक सूची',
  callRequiresFriendHint: 'कॉल करने के लिए फ्रेंड रिक्वेस्ट स्वीकार होना जरूरी है',
  friendRequestsInbox: 'फ्रेंड रिक्वेस्ट',
  noMatchingProfiles: 'इस उम्र सीमा में कोई प्रोफ़ाइल नहीं मिली।',
  liveVoiceComment: 'वॉइस कमेंट',
  stopVoiceComment: 'रोकें और भेजें',
  replyTo: 'रिप्लाई',
  replyingTo: 'जवाब दे रहे हैं',
  cancelReply: 'रद्द',
  loveReact: 'लव',
  angryReact: 'एंग्री',
  hostLabel: 'होस्ट',
  hostReplyBadge: 'होस्ट रिप्लाई',
  streamReactionPrompt: 'लाइव पर रिएक्ट करें',
  insufficientCoinsGift: 'गिफ्ट भेजने के लिए पर्याप्त कॉइन नहीं हैं। वॉलेट में रिचार्ज करें।',
  watchingNowLabel: 'अभी देख रहे हैं',
  autoTranslateComments: 'AI ऑटो-अनुवाद',
  translatingToLocation: 'लोकेशन की भाषा',
  showOriginalComment: 'मूल पाठ',
  showTranslatedComment: 'अनुवाद देखें',
  translatedFromLabel: 'अनुवादित',
  translatingComment: 'अनुवाद हो रहा है...',
  eliteBadgeTitle: 'एलीट वेल्थ बैज',
  wealthRulesTitle: 'एलीट बैज नियम व 8 लेवल',
  wealthLevelLabel: 'एलीट लेवल',
  coinsSpentStat: 'खर्च किए कॉइन',
  giftsSentStat: 'गिफ्ट भेजे',
  coinsBoughtStat: 'खरीदे गए कॉइन',
  nextBadgeLabel: 'अगला बैज',
  coinsNeededLabel: 'कॉइन बाकी',
  maxTierReached: 'सर्वोच्च ज़िरकोनियम बैज प्राप्त!',
  viewBadgeRules: 'नियम व 8 लेवल',
  wealthUnlockedToast: 'नया एलीट बैज अनलॉक हुआ',
  wealthRuleSummary:
    'लेवल 1 (500) कॉइन खरीदने या खर्च करने पर खुलता है। लेवल 2–8 (2,000 से टाइटेनियम 1,00,000 और ज़िरकोनियम 2,00,000) गिफ्ट, कॉल व ट्रांसलेशन खर्च से स्वतः अनलॉक होते हैं।',
  wealthStatusTitle: 'वेल्थ और एलीट स्टेटस',
  noEliteBadgeYet: 'ब्रॉन्ज़ बैज के लिए 500 कॉइन खरीदें या खर्च करें',
};

const UR: TranslationStrings = {
  ...EN,
  brandName: 'اوریلیا لائیو',
  heroTitle: 'پرائیویٹ ویڈیو کال، لائیو سٹریم اور اصل آواز میں ترجمہ',
  heroSubtitle:
    'بنگالی، ہندی، اردو، عربی اور انگریزی میں بغیر کسی رکاوٹ کے بات کریں—ElevenLabs وائس کلوننگ آپ کی اپنی آواز میں ترجمہ سناتی ہے۔',
  signInGoogle: 'گوگل کے ساتھ سائن ان کریں',
  signInApple: 'ایپل اکاؤنٹ کے ساتھ سائن ان کریں',
  signInPhone: 'موبائل نمبر کے ساتھ سائن ان کریں',
  phonePlaceholder: 'اپنا موبائل نمبر درج کریں',
  sendOtp: 'OTP کوڈ بھیجیں',
  verifyOtp: 'تصدیق کریں اور لاگ ان ہوں',
  otpPlaceholder: '6 ہندسوں کا OTP کوڈ',
  detectLocation: 'لوکیشن خودکار طور پر تلاش کریں',
  onboardingTitle: 'اپنا پروفائل مکمل کریں',
  onboardingSubtitle: 'شروع کرنے کے لیے اپنا نام، جنس اور ملک کی لوکیشن سیٹ کریں۔',
  yourName: 'آپ کا نام',
  selectGender: 'جنس منتخب کریں',
  genderMale: 'مرد (Male)',
  genderFemale: 'خاتون (Female)',
  selectLocation: 'ملک اور لوکیشن',
  completeSetup: 'محفوظ کریں اور شروع کریں',
  incomingCallBadge: '2 منٹ کی مفت ویلکم ویڈیو کال',
  acceptCall: 'ویڈیو کال ریسیو کریں',
  declineCall: 'انکار کریں',
  freeTrialRemaining: 'مفت وقت باقی',
  freeCallEndedTitle: '2 منٹ کی مفت کال مکمل ہو گئی',
  freeCallEndedDesc: 'آپ کی 2 منٹ کی مفت بات چیت ختم ہو گئی ہے۔ مزید بات کرنے کے لیے کوائنز ریچارج کریں۔',
  rechargeCoinsBtn: 'ابھی کوائنز ریچارج کریں',
  signOut: 'سائن آؤٹ',
  navDiscover: 'دریافت کریں',
  navLive: 'لائیو',
  navChat: 'چیٹ',
  navWallet: 'والٹ',
  navProfile: 'پروفائل',
  navAdmin: 'سپر ایڈمن',
  roleMale: 'Male کالر',
  roleFemale: 'Female میزبان',
  roleAdmin: 'سپر ایڈمن',
  coins: 'کوائنز',
  coinsPerMin: 'کوائن/منٹ',
  verified: 'تصدیق شدہ',
  videoCall: 'ویڈیو کال',
  voiceCall: 'وائس کال',
  liveStreamsTitle: 'لائیو براڈکاسٹ',
  goLive: 'لائیو جائیں',
  endLive: 'لائیو ختم کریں',
  watchLive: 'لائیو دیکھیں',
  featuredHostsTitle: 'آن لائن تصدیق شدہ میزبان',
  allLanguages: 'تمام',
  sendGift: 'تحفہ بھیجیں',
  buyCoins: 'کوائنز خریدیں',
  proceedCheckout: 'تھرڈ پارٹی چیک آؤٹ کھولیں',
  confirmPaymentReturn: 'ادائیگی کی تصدیق کریں',
  creatorEarnings: 'میزبان کمیشن والٹ',
  liveTranslation: 'لائیو وائس ترجمہ',
  translationOn: 'ترجمہ آن ہے',
  translationOff: 'ترجمہ آف ہے',
  themeTitle: 'اپنی پسندیدہ تھیم منتخب کریں',
  languageTitle: 'ایپ کی زبان',
  saveProfile: 'پروفائل محفوظ کریں',
  adminConsoleTitle: 'سپر ایڈمن کنٹرول پینل',
  saveSettings: 'سیٹنگز محفوظ کریں',
  approve: 'منظور کریں',
  reject: 'مسترد کریں',
  endCall: 'کال ختم',
  changeAvatar: 'پروفائل تصویر اپ لوڈ کریں',
  choosePortraitPreset: 'یا پورٹریٹ منتخب کریں',
  headlineLabel: 'پروفائل ہیڈلائن',
  headlinePlaceholder: 'مثال: موسیقی، سفر اور گفتگو کا شوقین',
  interestsLabel: 'دلچسپیاں (زیادہ سے زیادہ 6)',
  countryLabel: 'ملک اور لوکیشن',
  voiceTimelineTitle: 'وائس ٹائم لائن',
  voiceTimelineDesc: 'اپنی ٹائم لائن پر وائس نوٹ پوسٹ کریں تاکہ دوسرے صارفین آپ کی آواز سن کر آپ کو جان سکیں۔',
  recordVoiceNote: 'وائس ریکارڈ کریں',
  stopVoiceNote: 'ریکارڈنگ روکیں',
  uploadVoiceNote: 'آڈیو اپ لوڈ',
  voiceCaptionPlaceholder: 'اس وائس نوٹ کے بارے میں لکھیں...',
  postToTimeline: 'ٹائم لائن پر پوسٹ کریں',
  viewProfile: 'پروفائل دیکھیں',
  previewMyProfile: 'میرا پبلک پروفائل دیکھیں',
  aboutMember: 'تعارف اور دلچسپیاں',
  noVoiceNotesYet: 'ٹائم لائن پر ابھی کوئی وائس نوٹ نہیں ہے۔',
  allMembersFilter: 'تمام صارفین',
  femaleHostsFilter: 'خواتین میزبان',
  maleMembersFilter: 'مرد صارفین',
  deletePost: 'حذف کریں',
  kycUploadIdTitle: '1. شناختی کارڈ، پاسپورٹ یا سرکاری ID اسکین کریں',
  kycUploadIdDesc: 'اپنی سرکاری دستاویز کی واضح تصویر اپ لوڈ کریں۔ AI آپ کی تاریخ پیدائش اور تصویر اسکین کرے گا۔',
  kycChooseIdFile: 'ID تصویر اپ لوڈ / اسکین کریں',
  kycScanningAi: 'AI دستاویز اسکین کر رہا ہے...',
  kycDobDetected: 'تاریخ پیدائش',
  kycAgeLabel: 'عمر',
  kycIdVerifiedReady: 'ID اسکین مکمل! لائیو سیلفی کیمرہ نیچے تیار ہے۔',
  kycInvalidIdRetry: 'واضح سرکاری ID نہیں ملی۔ براہ کرم صاف تصویر اپ لوڈ کریں۔',
  kycLaunchSelfie: 'لائیو سیلفی کیمرہ کھولیں',
  kycCaptureAndVerify: 'سیلفی لیں اور تصدیق کریں',
  kycVerifyingSelfie: 'ID تصویر کے ساتھ سیلفی کا موازنہ ہو رہا ہے...',
  kycSelfieMatched: 'چہرہ میچ ہو گیا! تصدیق شدہ بیج فعال ہو گیا۔',
  kycSelfieMismatch: 'سیلفی ID تصویر سے میل نہیں کھائی۔ بہتر روشنی میں دوبارہ کوشش کریں۔',
  yearsOld: 'سال',
  searchProfilesPlaceholder: 'نام، ملک یا دلچسپی سے تلاش کریں...',
  ageRangeLabel: 'عمر کی حد',
  minAgeLabel: 'کم از کم',
  maxAgeLabel: 'زیادہ سے زیادہ',
  sendFriendRequest: 'فرینڈ ریکویسٹ بھیجیں',
  friendRequestSent: 'درخواست بھیجی گئی',
  cancelRequest: 'منسوخ کریں',
  acceptFriendRequest: 'قبول کریں',
  declineFriendRequest: 'مسترد',
  friendsBadge: 'دوست',
  unfriendBtn: 'ان فرینڈ',
  blockUserBtn: 'بلاک کریں',
  unblockUserBtn: 'ان بلاک کریں',
  blockedBadge: 'بلاک',
  blockedListToggle: 'بلاک فہرست',
  callRequiresFriendHint: 'کال کرنے کے لیے فرینڈ ریکویسٹ قبول ہونا ضروری ہے',
  friendRequestsInbox: 'فرینڈ ریکویسٹس',
  noMatchingProfiles: 'اس عمر کی حد میں کوئی پروفائل نہیں ملا۔',
  liveVoiceComment: 'وائس کمنٹ',
  stopVoiceComment: 'روکیں اور بھیجیں',
  replyTo: 'جواب دیں',
  replyingTo: 'جواب دیا جا رہا ہے',
  cancelReply: 'منسوخ',
  loveReact: 'پسند',
  angryReact: 'غصہ',
  hostLabel: 'میزبان',
  hostReplyBadge: 'میزبان کا جواب',
  streamReactionPrompt: 'لائیو پر ری ایکٹ کریں',
  insufficientCoinsGift: 'تحفہ بھیجنے کے لیے کافی کوائنز نہیں ہیں۔ والٹ سے ریچارج کریں۔',
  watchingNowLabel: 'ابھی دیکھ رہے ہیں',
  autoTranslateComments: 'AI خودکار ترجمہ',
  translatingToLocation: 'لوکیشن کی زبان',
  showOriginalComment: 'اصل تحریر',
  showTranslatedComment: 'ترجمہ دیکھیں',
  translatedFromLabel: 'ترجمہ شدہ',
  translatingComment: 'ترجمہ ہو رہا ہے...',
  eliteBadgeTitle: 'ایلیٹ ویلتھ بیج',
  wealthRulesTitle: 'ایلیٹ بیج کے اصول اور 8 لیولز',
  wealthLevelLabel: 'ایلیٹ لیول',
  coinsSpentStat: 'خرچ کیے کوائنز',
  giftsSentStat: 'تحائف دیے',
  coinsBoughtStat: 'خریدے کوائنز',
  nextBadgeLabel: 'اگلا بیج',
  coinsNeededLabel: 'کوائنز باقی',
  maxTierReached: 'اعلیٰ ترین زرکونیم بیج حاصل!',
  viewBadgeRules: 'اصول اور 8 لیولز',
  wealthUnlockedToast: 'نیا ایلیٹ بیج ان لاک ہو گیا',
  wealthRuleSummary:
    'لیول 1 (500) کوائنز خریدنے یا خرچ کرنے پر کھلتا ہے۔ لیول 2 سے 8 (2,000 سے ٹائٹینیم 100,000 اور زرکونیم 200,000) تحائف اور کالز پر خرچ کرنے سے خودکار طور پر فعال ہوتے ہیں۔',
  wealthStatusTitle: 'دولت اور ایلیٹ مقام',
  noEliteBadgeYet: 'برونز بیج کے لیے 500 کوائنز خریدیں یا خرچ کریں',
};

const AR: TranslationStrings = {
  ...EN,
  brandName: 'أوريليا لايف',
  heroTitle: 'مكالمات فيديو خاصة، بث مباشر وترجمة فورية بصوتك الحقيقي',
  heroSubtitle:
    'تواصل بالبنغالية والهندية والأردية والعربية والإنجليزية دون حواجز لغوية مع تقنية استنساخ الصوت من ElevenLabs.',
  signInGoogle: 'المتابعة عبر Google',
  signInApple: 'المتابعة عبر حساب Apple',
  signInPhone: 'تسجيل الدخول برقم الجوال',
  phonePlaceholder: 'أدخل رقم هاتفك الجوال',
  sendOtp: 'إرسال رمز التحقق',
  verifyOtp: 'تحقق وسجّل الدخول',
  otpPlaceholder: 'رمز التحقق من 6 أرقام',
  detectLocation: 'تحديد موقعي تلقائياً',
  onboardingTitle: 'أكمل ملفك الشخصي',
  onboardingSubtitle: 'حدد اسمك وجنسك وبلدك للبدء والاتصال فوراً.',
  yourName: 'اسمك الكامل',
  selectGender: 'اختر الجنس',
  genderMale: 'ذكر (Male)',
  genderFemale: 'أنثى (Female)',
  selectLocation: 'الدولة والموقع',
  completeSetup: 'حفظ والبدء الآن',
  incomingCallBadge: 'مكالمة فيديو ترحيبية مجانية لمدة دقيقتين',
  acceptCall: 'الرد على مكالمة الفيديو',
  declineCall: 'رفض',
  freeTrialRemaining: 'الوقت المجاني المتبقي',
  freeCallEndedTitle: 'انتهت المكالمة المجانية (دقيقتان)',
  freeCallEndedDesc: 'لقد انتهى وقت المكالمة المجانية. يُرجى شحن العملات لمواصلة التحدث.',
  rechargeCoinsBtn: 'اشحن العملات الآن',
  signOut: 'تسجيل الخروج',
  navDiscover: 'استكشف',
  navLive: 'بث مباشر',
  navChat: 'الدردشة',
  navWallet: 'المحفظة',
  navProfile: 'الملف الشخصي',
  navAdmin: 'المشرف العام',
  roleMale: 'متصل (Male)',
  roleFemale: 'مضيفة (Female)',
  roleAdmin: 'المشرف العام',
  coins: 'عملات',
  coinsPerMin: 'عملة/دقيقة',
  verified: 'موثق',
  videoCall: 'مكالمة فيديو',
  voiceCall: 'مكالمة صوتية',
  liveStreamsTitle: 'غرف البث المباشر',
  goLive: 'ابدأ البث',
  endLive: 'إنهاء البث',
  watchLive: 'انضم للبث',
  featuredHostsTitle: 'مضيفون موثقون متصلون الآن',
  allLanguages: 'الكل',
  sendGift: 'إرسال هدية',
  buyCoins: 'شراء عملات',
  proceedCheckout: 'فتح بوابة الدفع الخارجية',
  confirmPaymentReturn: 'تأكيد الدفع وإضافة العملات',
  creatorEarnings: 'محفظة عمولة المضيف',
  liveTranslation: 'الترجمة الصوتية الفورية',
  translationOn: 'الترجمة مفعّلة',
  translationOff: 'الترجمة متوقفة',
  themeTitle: 'تخصيص مظهر التطبيق',
  languageTitle: 'لغة التطبيق',
  saveProfile: 'حفظ الملف والمظهر',
  adminConsoleTitle: 'لوحة تحكم المشرف العام',
  saveSettings: 'حفظ الإعدادات',
  approve: 'موافقة',
  reject: 'رفض',
  endCall: 'إنهاء المكالمة',
  changeAvatar: 'رفع صورة الملف الشخصي',
  choosePortraitPreset: 'أو اختر صورة جاهزة',
  headlineLabel: 'نبذة قصيرة',
  headlinePlaceholder: 'مثال: محب للموسيقى والسفر والقصص المسائية',
  interestsLabel: 'الاهتمامات (حتى 6)',
  countryLabel: 'الدولة والموقع',
  voiceTimelineTitle: 'الخط الزمني الصوتي',
  voiceTimelineDesc: 'انشر مقاطع صوتية على ملفك الشخصي ليتعرف عليك الآخرون ويسمعوا صوتك الحقيقي.',
  recordVoiceNote: 'تسجيل مقطع صوتي',
  stopVoiceNote: 'إيقاف التسجيل',
  uploadVoiceNote: 'رفع ملف صوتي',
  voiceCaptionPlaceholder: 'اكتب وصفاً قصيراً لصوتك...',
  postToTimeline: 'نشر في الملف الشخصي',
  viewProfile: 'زيارة الملف الشخصي',
  previewMyProfile: 'معاينة ملفي العام',
  aboutMember: 'نبذة واهتمامات',
  noVoiceNotesYet: 'لا توجد مقاطع صوتية منشورة بعد.',
  allMembersFilter: 'جميع الأعضاء',
  femaleHostsFilter: 'المضيفات',
  maleMembersFilter: 'الأعضاء الذكور',
  deletePost: 'حذف',
  kycUploadIdTitle: '١. مسح الهوية الوطنية أو جواز السفر',
  kycUploadIdDesc: 'ارفع صورة واضحة لهويتك الحكومية ليستخرج الذكاء الاصطناعي تاريخ ميلادك ويتحقق منها.',
  kycChooseIdFile: 'رفع / مسح صورة الهوية',
  kycScanningAi: 'جاري مسح الهوية بالذكاء الاصطناعي...',
  kycDobDetected: 'تاريخ الميلاد',
  kycAgeLabel: 'العمر',
  kycIdVerifiedReady: 'تم مسح الهوية! كاميرا السيلفي المباشرة جاهزة بالأسفل.',
  kycInvalidIdRetry: 'تعذر التحقق من هوية واضحة. يُرجى رفع صورة أوضح.',
  kycLaunchSelfie: 'تشغيل كاميرا السيلفي المباشرة',
  kycCaptureAndVerify: 'التقاط سيلفي ومطابقة الوجه',
  kycVerifyingSelfie: 'جاري مطابقة السيلفي مع صورة الهوية...',
  kycSelfieMatched: 'تمت مطابقة الوجه! تم تفعيل شارة التوثيق.',
  kycSelfieMismatch: 'لم يتطابق السيلفي مع صورة الهوية. حاول في إضاءة جيدة.',
  yearsOld: 'سنة',
  searchProfilesPlaceholder: 'ابحث بالاسم أو الدولة أو الاهتمامات...',
  ageRangeLabel: 'الفئة العمرية',
  minAgeLabel: 'من',
  maxAgeLabel: 'إلى',
  sendFriendRequest: 'إرسال طلب صداقة',
  friendRequestSent: 'تم إرسال الطلب',
  cancelRequest: 'إلغاء',
  acceptFriendRequest: 'قبول',
  declineFriendRequest: 'رفض',
  friendsBadge: 'أصدقاء',
  unfriendBtn: 'إلغاء الصداقة',
  blockUserBtn: 'حظر',
  unblockUserBtn: 'إلغاء الحظر',
  blockedBadge: 'محظور',
  blockedListToggle: 'قائمة المحظورين',
  callRequiresFriendHint: 'يجب قبول طلب الصداقة لإجراء المكالمات',
  friendRequestsInbox: 'طلبات الصداقة',
  noMatchingProfiles: 'لا توجد ملفات شخصية تطابق الفئة العمرية المحددة.',
  liveVoiceComment: 'تعليق صوتي',
  stopVoiceComment: 'إيقاف وإرسال',
  replyTo: 'رد',
  replyingTo: 'الرد على',
  cancelReply: 'إلغاء',
  loveReact: 'أحببته',
  angryReact: 'أغضبني',
  hostLabel: 'المضيف',
  hostReplyBadge: 'رد المضيف',
  streamReactionPrompt: 'تفاعل مع البث',
  insufficientCoinsGift: 'لا توجد عملات كافية لإرسال هذه الهدية. اشحن من المحفظة.',
  watchingNowLabel: 'يشاهدون الآن',
  autoTranslateComments: 'ترجمة AI التلقائية',
  translatingToLocation: 'لغة الموقع',
  showOriginalComment: 'النص الأصلي',
  showTranslatedComment: 'عرض الترجمة',
  translatedFromLabel: 'مترجم من',
  translatingComment: 'جاري الترجمة...',
  eliteBadgeTitle: 'وسام الثراء النخبوي',
  wealthRulesTitle: 'قواعد أوسمة النخبة والمستويات الـ 8',
  wealthLevelLabel: 'مستوى النخبة',
  coinsSpentStat: 'العملات المنفقة',
  giftsSentStat: 'الهدايا المرسلة',
  coinsBoughtStat: 'العملات المشتراة',
  nextBadgeLabel: 'الوسام التالي',
  coinsNeededLabel: 'عملة متبقية',
  maxTierReached: 'تم بلوغ أعلى وسام زركونيوم!',
  viewBadgeRules: 'القواعد والمستويات',
  wealthUnlockedToast: 'تم فتح وسام نخبة جديد',
  wealthRuleSummary:
    'يفتح المستوى 1 (500) عند شراء أو إنفاق العملات، بينما تفتح المستويات 2–8 (من 2,000 حتى التيتانيوم 100,000 والزركونيوم 200,000) تلقائياً مع إنفاق العملات على الهدايا والمكالمات.',
  wealthStatusTitle: 'حالة الثراء والنخبة',
  noEliteBadgeYet: 'اشترِ أو أنفق 500 عملة لفتح وسام البرونز',
};

const DICTIONARIES: Record<AppLanguage, TranslationStrings> = {
  en: EN,
  bn: BN,
  hi: HI,
  ur: UR,
  ar: AR,
};

export function getStrings(lang: AppLanguage): TranslationStrings {
  return DICTIONARIES[lang] || EN;
}

export function getDirection(lang: AppLanguage): 'ltr' | 'rtl' {
  return lang === 'ur' || lang === 'ar' ? 'rtl' : 'ltr';
}
