import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Ban,
  Check,
  Compass,
  Crown,
  Eye,
  LogOut,
  MessageCircle,
  Phone,
  Radio,
  Search,
  ShieldCheck,
  User as UserIcon,
  UserPlus,
  Video,
  Wallet,
} from 'lucide-react';
import { AdminConsole } from './components/AdminConsole';
import { AuthGate } from './components/AuthGate';
import { CallStudioModal } from './components/CallStudioModal';
import { ChatHub } from './components/ChatHub';
import { ErrorBoundary } from './components/ErrorBoundary';
import { IncomingCallBanner } from './components/IncomingCallBanner';
import { LiveStreamStage } from './components/LiveStreamStage';
import { OnboardingModal } from './components/OnboardingModal';
import { ProfileStudio } from './components/ProfileStudio';
import { UserProfileModal } from './components/UserProfileModal';
import { WalletSheet } from './components/WalletSheet';
import { detectCountryFromBrowser } from './data/countries';
import {
  DEFAULT_COIN_PACKAGES,
  DEFAULT_GIFTS,
  DEFAULT_PLATFORM_CONFIG,
  HERO_LOUNGE_IMAGE,
  SHOWCASE_HOSTS,
  SHOWCASE_STREAMS,
} from './data/seedCatalog';
import {
  ADMIN_EMAIL,
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { getDirection, getStrings, LANGUAGE_OPTIONS } from './i18n';
import { fetchIntegrationStatus, verifyCoinCheckoutOrder } from './services/api';
import type {
  AppLanguage,
  CallSession,
  ChatMessage,
  CoinPackage,
  FriendRequest,
  GiftItem,
  LedgerTransaction,
  LiveStream,
  PlatformConfig,
  ThemePreset,
  TimelinePost,
  UserPrivate,
  UserProfile,
  VerificationRequest,
} from './types';

type ActiveTab = 'discover' | 'live' | 'chat' | 'wallet' | 'profile' | 'admin';

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [privateData, setPrivateData] = useState<UserPrivate | null>(null);
  const [uiLanguage, setUiLanguage] = useState<AppLanguage>('bn');
  const [themePreset, setThemePreset] = useState<ThemePreset>('dark-luxury-gold');
  const [activeTab, setActiveTab] = useState<ActiveTab>('discover');
  const [languageFilter, setLanguageFilter] = useState<AppLanguage | 'all'>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | 'female' | 'male'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [minAge, setMinAge] = useState(18);
  const [maxAge, setMaxAge] = useState(60);
  const [showBlockedList, setShowBlockedList] = useState(false);

  const [platformConfig, setPlatformConfig] = useState<PlatformConfig>(DEFAULT_PLATFORM_CONFIG);
  const [hosts, setHosts] = useState<UserProfile[]>(SHOWCASE_HOSTS);
  const [streams, setStreams] = useState<LiveStream[]>(SHOWCASE_STREAMS);
  const [gifts, setGifts] = useState<GiftItem[]>(DEFAULT_GIFTS);
  const [packages, setPackages] = useState<CoinPackage[]>(DEFAULT_COIN_PACKAGES);
  const [transactions, setTransactions] = useState<LedgerTransaction[]>([]);
  const [verifications, setVerifications] = useState<VerificationRequest[]>([]);
  const [calls, setCalls] = useState<CallSession[]>([]);
  const [myTimelinePosts, setMyTimelinePosts] = useState<TimelinePost[]>([]);
  const [friendRequests, setFriendRequests] = useState<FriendRequest[]>([]);
  const [visitedProfile, setVisitedProfile] = useState<UserProfile | null>(null);

  const [chatMessages, setChatMessages] = useState<Record<string, ChatMessage[]>>({});
  const [selectedChatHost, setSelectedChatHost] = useState<UserProfile | null>(SHOWCASE_HOSTS[0]);
  const [incomingCallHost, setIncomingCallHost] = useState<UserProfile | null>(null);
  const [activeCall, setActiveCall] = useState<{
    callId: string;
    channelName: string;
    callType: 'video' | 'voice';
    partner: UserProfile;
    isFreeTrial?: boolean;
  } | null>(null);
  const [activeStream, setActiveStream] = useState<{ stream: LiveStream; isHost: boolean } | null>(null);
  const [liveRoomCounts, setLiveRoomCounts] = useState<Record<string, number>>({});
  const [liveTitleDraft, setLiveTitleDraft] = useState('');
  const [toastMsg, setToastMsg] = useState('');

  const wsRef = useRef<WebSocket | null>(null);
  const isAdminUser = Boolean(
    firebaseUser?.email && firebaseUser.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );
  const t = useMemo(() => getStrings(uiLanguage), [uiLanguage]);

  // Apply theme preset & RTL direction to <html>
  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute('data-theme', themePreset);
    if (themePreset === 'pearl-ivory') {
      html.classList.remove('dark');
    } else {
      html.classList.add('dark');
    }
    html.setAttribute('dir', getDirection(uiLanguage));
    html.setAttribute('lang', uiLanguage);
  }, [themePreset, uiLanguage]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3200);
  }, []);

  // Auth Readiness Gate
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Bootstrap or load user profile & private wallet in Firestore
  useEffect(() => {
    if (!authReady || !firebaseUser) {
      setProfile(null);
      setPrivateData(null);
      return;
    }

    const uid = firebaseUser.uid;

    async function loadOrCreateUser() {
      const userRef = doc(db, 'users', uid);
      const privRef = doc(db, 'user_private', uid);
      const detectedCountry = detectCountryFromBrowser();

      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const defaultProfile: UserProfile = {
            uid,
            displayName: (firebaseUser!.displayName || 'Guest Member').slice(0, 60),
            role: isAdminUser ? 'admin' : 'male',
            gender: 'male',
            country: detectedCountry.name,
            onboardingCompleted: isAdminUser,
            avatarUrl:
              firebaseUser!.photoURL ||
              '/src/assets/images/host_aria_portrait_1797090795562.jpg',
            bio: 'Aurelia Live member.',
            spokenLanguage: uiLanguage,
            preferredTranslationLanguage: uiLanguage === 'en' ? 'bn' : 'en',
            isVerified: isAdminUser,
            isOnline: true,
            ratePerMinuteCoins: 50,
            elevenLabsVoiceId: '',
            themePreset: 'dark-luxury-gold',
            uiLanguage,
          };
          await setDoc(userRef, {
            ...defaultProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setProfile(defaultProfile);
          setUiLanguage(defaultProfile.uiLanguage);
          setThemePreset(defaultProfile.themePreset);
        } else {
          const data = snap.data() as UserProfile;
          setProfile(data);
          setUiLanguage(data.uiLanguage || 'bn');
          setThemePreset(data.themePreset || 'dark-luxury-gold');
        }

        const privSnap = await getDoc(privRef);
        if (!privSnap.exists()) {
          const defaultPriv: UserPrivate = {
            uid,
            email: firebaseUser!.email || `${uid}@aurelia.local`,
            phoneNumber: firebaseUser!.phoneNumber || '',
            freeTrialUsed: false,
            coinBalance: 100,
            earningsCoins: 0,
            totalMinutesEarned: 0,
            kycStatus: isAdminUser ? 'approved' : 'none',
          };
          await setDoc(privRef, {
            ...defaultPriv,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setPrivateData(defaultPriv);
        } else {
          setPrivateData(privSnap.data() as UserPrivate);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
      }
    }

    void loadOrCreateUser();
  }, [authReady, firebaseUser, isAdminUser]);

  // Real-time WebSocket connection
  useEffect(() => {
    if (!authReady || !firebaseUser || !profile) return;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = new WebSocket(`${protocol}//${window.location.host}/ws`);
    wsRef.current = socket;

    socket.onopen = () => {
      socket.send(
        JSON.stringify({
          type: 'auth:hello',
          uid: firebaseUser.uid,
          displayName: profile.displayName,
        })
      );
    };

    socket.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data)) as {
          type: string;
          roomId?: string;
          count?: number;
          counts?: Record<string, number>;
          payload?: Record<string, unknown>;
        };
        if (msg.type === 'rooms:counts' && msg.counts) {
          setLiveRoomCounts(msg.counts);
          return;
        }
        if (msg.type === 'room:presence' && msg.roomId && typeof msg.count === 'number') {
          setLiveRoomCounts((prev) => ({ ...prev, [msg.roomId!]: msg.count! }));
          return;
        }
        if (msg.type === 'chat:message' && msg.roomId && msg.payload) {
          const roomId = msg.roomId;
          const p = msg.payload;
          if (p.senderUid === firebaseUser.uid) return;
          setChatMessages((prev) => {
            const list = prev[roomId] || [];
            const id = String(p.id || Date.now());
            if (list.some((item) => item.id === id)) return prev;
            return {
              ...prev,
              [roomId]: [
                ...list,
                {
                  id,
                  senderUid: String(p.senderUid || ''),
                  text: String(p.text || ''),
                  kind: (p.kind as 'text' | 'gift' | 'call_invite') || 'text',
                },
              ],
            };
          });
        }
      } catch {
        // ignore malformed packets
      }
    };

    return () => {
      socket.close();
      wsRef.current = null;
    };
  }, [authReady, firebaseUser, profile?.displayName]);

  // Handle return from external third-party coin checkout (?checkout_order=...)
  useEffect(() => {
    if (!authReady || !firebaseUser || !privateData) return;
    const params = new URLSearchParams(window.location.search);
    const checkoutToken = params.get('checkout_order');
    if (!checkoutToken) return;

    window.history.replaceState({}, document.title, window.location.pathname);
    void verifyCoinCheckoutOrder(checkoutToken)
      .then(async (res) => {
        if (!res.verified) return;
        await creditCoinsToWallet(res.totalCoinsCredited, `External Checkout (${res.orderId})`);
        showToast(`+${res.totalCoinsCredited} ${t.coins} credited.`);
      })
      .catch(() => {});
  }, [authReady, firebaseUser, privateData]);

  // Firestore Subscriptions (gated on authReady + firebaseUser)
  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    const uid = firebaseUser.uid;

    const unsubPriv = onSnapshot(
      doc(db, 'user_private', uid),
      (snap) => {
        if (snap.exists()) setPrivateData(snap.data() as UserPrivate);
      },
      (err) => handleFirestoreError(err, OperationType.GET, `user_private/${uid}`)
    );

    const unsubConfig = onSnapshot(
      doc(db, 'platform_config', 'global'),
      async (snap) => {
        let base = snap.exists() ? (snap.data() as PlatformConfig) : DEFAULT_PLATFORM_CONFIG;
        try {
          const status = await fetchIntegrationStatus();
          base = {
            ...base,
            agoraAppId: base.agoraAppId || status.agoraAppId,
            hasAgoraCertificate: status.hasAgoraCertificate,
            hasElevenLabsKey: status.hasElevenLabsKey,
          };
        } catch {
          // ignore status fetch error
        }
        setPlatformConfig(base);
      },
      (err) => handleFirestoreError(err, OperationType.GET, 'platform_config/global')
    );

    const unsubUsers = onSnapshot(
      query(collection(db, 'users'), where('role', 'in', ['male', 'female', 'admin']), limit(40)),
      (snap) => {
        const remote = snap.docs
          .map((d) => d.data() as UserProfile)
          .filter((u) => u.uid !== uid);
        setHosts([...remote, ...SHOWCASE_HOSTS.filter((s) => !remote.some((r) => r.uid === s.uid))]);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'users')
    );

    const unsubMyTimeline = onSnapshot(
      query(
        collection(db, 'timeline_posts'),
        where('uid', '==', uid),
        limit(20)
      ),
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as TimelinePost)
          .sort((a, b) => {
            const ta = (a.createdAt as { seconds?: number } | undefined)?.seconds || 0;
            const tb = (b.createdAt as { seconds?: number } | undefined)?.seconds || 0;
            return tb - ta;
          });
        setMyTimelinePosts(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'timeline_posts')
    );

    const unsubStreams = onSnapshot(
      query(collection(db, 'streams'), where('status', '==', 'live'), limit(20)),
      (snap) => {
        const remote = snap.docs.map((d) => d.data() as LiveStream);
        setStreams([...remote, ...SHOWCASE_STREAMS]);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'streams')
    );

    const unsubTx = onSnapshot(
      query(
        collection(db, 'transactions'),
        where('uid', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(30)
      ),
      (snap) => {
        setTransactions(snap.docs.map((d) => d.data() as LedgerTransaction));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'transactions')
    );

    const unsubFriendReqs = onSnapshot(
      query(
        collection(db, 'friend_requests'),
        where('participants', 'array-contains', uid),
        limit(100)
      ),
      (snap) => {
        setFriendRequests(snap.docs.map((d) => d.data() as FriendRequest));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'friend_requests')
    );

    return () => {
      unsubPriv();
      unsubConfig();
      unsubUsers();
      unsubMyTimeline();
      unsubStreams();
      unsubTx();
      unsubFriendReqs();
    };
  }, [authReady, firebaseUser]);

  // Load gifts, packages, and Admin datasets when authenticated
  useEffect(() => {
    if (!authReady || !firebaseUser) return;

    async function loadCatalog() {
      try {
        const giftSnap = await getDocs(query(collection(db, 'gifts'), where('active', 'in', [true, false]), limit(30)));
        if (!giftSnap.empty) {
          setGifts(giftSnap.docs.map((d) => d.data() as GiftItem));
        }
        const packSnap = await getDocs(
          query(collection(db, 'coin_packages'), where('active', 'in', [true, false]), limit(20))
        );
        if (!packSnap.empty) {
          setPackages(packSnap.docs.map((d) => d.data() as CoinPackage));
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'gifts');
      }
    }

    void loadCatalog();
  }, [authReady, firebaseUser]);

  // Admin-only listeners for KYC requests & call logs
  useEffect(() => {
    if (!authReady || !firebaseUser || !isAdminUser) return;

    const unsubKyc = onSnapshot(
      query(collection(db, 'verifications'), orderBy('createdAt', 'desc'), limit(40)),
      (snap) => setVerifications(snap.docs.map((d) => d.data() as VerificationRequest)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'verifications')
    );

    const unsubCalls = onSnapshot(
      query(collection(db, 'calls'), orderBy('createdAt', 'desc'), limit(40)),
      (snap) => setCalls(snap.docs.map((d) => d.data() as CallSession)),
      (err) => handleFirestoreError(err, OperationType.LIST, 'calls')
    );

    return () => {
      unsubKyc();
      unsubCalls();
    };
  }, [authReady, firebaseUser, isAdminUser]);

  const handleCompleteOnboarding = async (payload: {
    displayName: string;
    gender: 'male' | 'female';
    country: string;
  }) => {
    if (!firebaseUser || !profile) return;
    const uid = firebaseUser.uid;
    const updates: Partial<UserProfile> = {
      displayName: payload.displayName,
      gender: payload.gender,
      role: isAdminUser ? profile.role : payload.gender,
      country: payload.country,
      onboardingCompleted: true,
    };
    try {
      await updateDoc(doc(db, 'users', uid), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
      setProfile({ ...profile, ...updates });

      if (!privateData?.freeTrialUsed) {
        const femalePool = hosts.filter((h) => h.role === 'female');
        const pool = femalePool.length > 0 ? femalePool : SHOWCASE_HOSTS;
        const randomHost = pool[Math.floor(Math.random() * pool.length)];
        window.setTimeout(() => {
          setIncomingCallHost(randomHost);
        }, 600);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const handleAcceptIncomingCall = async () => {
    if (!firebaseUser || !privateData || !incomingCallHost) return;
    const partner = incomingCallHost;
    setIncomingCallHost(null);
    const callId = `welcome_${Date.now()}`;
    const channelName = `ch_free_${firebaseUser.uid.slice(0, 6)}_${partner.uid.slice(0, 6)}`;
    try {
      await setDoc(doc(db, 'calls', callId), {
        id: callId,
        callerUid: partner.uid,
        hostUid: firebaseUser.uid,
        channelName,
        callType: 'video',
        status: 'active',
        translationEnabledByUid: '',
        durationSeconds: 0,
        baseCoinsBilled: 0,
        translationCoinsBilled: 0,
        commissionCoinsEarned: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setActiveCall({
        callId,
        channelName,
        callType: 'video',
        partner,
        isFreeTrial: !privateData.freeTrialUsed,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `calls/${callId}`);
    }
  };

  const handleFreeTrialComplete = async () => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    try {
      await updateDoc(doc(db, 'user_private', uid), {
        freeTrialUsed: true,
        updatedAt: serverTimestamp(),
      });
      setPrivateData((prev) => (prev ? { ...prev, freeTrialUsed: true } : prev));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `user_private/${uid}`);
    }
  };

  const creditCoinsToWallet = async (coins: number, label: string) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const txId = `tx_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    try {
      await updateDoc(doc(db, 'user_private', uid), {
        coinBalance: increment(coins),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'transactions', txId), {
        id: txId,
        uid,
        type: 'coin_purchase',
        amountCoins: coins,
        description: `Purchased ${label}`,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `user_private/${uid}`);
    }
  };

  const handleSaveProfile = async (updates: Partial<UserProfile>) => {
    if (!firebaseUser || !profile) return;
    const uid = firebaseUser.uid;
    const merged: UserProfile = { ...profile, ...updates };
    try {
      await updateDoc(doc(db, 'users', uid), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
      setProfile(merged);
      if (updates.themePreset) setThemePreset(updates.themePreset);
      if (updates.uiLanguage) setUiLanguage(updates.uiLanguage);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const handleCreateTimelinePost = async (payload: {
    caption: string;
    audioUrl: string;
    durationSeconds: number;
  }) => {
    if (!firebaseUser || !profile) return;
    const uid = firebaseUser.uid;
    const postId = `post_${uid.slice(0, 6)}_${Date.now()}`;
    try {
      await setDoc(doc(db, 'timeline_posts', postId), {
        id: postId,
        uid,
        authorName: profile.displayName,
        authorAvatar: profile.avatarUrl,
        caption: payload.caption.slice(0, 300),
        audioUrl: payload.audioUrl,
        durationSeconds: Math.max(1, Math.min(60, Math.round(payload.durationSeconds))),
        likesCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `timeline_posts/${postId}`);
    }
  };

  const handleDeleteTimelinePost = async (post: TimelinePost) => {
    if (!firebaseUser || (post.uid !== firebaseUser.uid && !isAdminUser)) return;
    try {
      await deleteDoc(doc(db, 'timeline_posts', post.id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `timeline_posts/${post.id}`);
    }
  };

  const handleLikeTimelinePost = async (post: TimelinePost) => {
    if (!firebaseUser || post.id.startsWith('sample_')) return;
    try {
      await updateDoc(doc(db, 'timeline_posts', post.id), {
        likesCount: increment(1),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `timeline_posts/${post.id}`);
    }
  };

  const handleSubmitKyc = async (payload: {
    fullName: string;
    documentType: string;
    documentRef: string;
    selfieNote: string;
  }) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const verId = `ver_${uid}_${Date.now()}`;
    try {
      await setDoc(doc(db, 'verifications', verId), {
        id: verId,
        uid,
        ...payload,
        status: 'pending',
        reviewedBy: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'user_private', uid), {
        kycStatus: 'pending',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `verifications/${verId}`);
    }
  };

  const handleAiKycVerified = async (payload: {
    fullName: string;
    documentType: string;
    documentRef: string;
    dateOfBirth: string;
    age: number;
    reason: string;
  }) => {
    if (!firebaseUser || !profile) return;
    const uid = firebaseUser.uid;
    const verId = `ver_ai_${uid}_${Date.now()}`;
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'verifications', verId), {
        id: verId,
        uid,
        fullName: payload.fullName.slice(0, 100),
        documentType: payload.documentType.slice(0, 40),
        documentRef: payload.documentRef.slice(0, 80),
        selfieNote: `AI Face Match (${payload.dateOfBirth}): ${payload.reason}`.slice(0, 200),
        status: 'approved',
        reviewedBy: 'ai_vision_verifier',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'user_private', uid), {
        kycStatus: 'approved',
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'users', uid), {
        isVerified: true,
        dateOfBirth: payload.dateOfBirth,
        age: payload.age,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setProfile({
        ...profile,
        isVerified: true,
        dateOfBirth: payload.dateOfBirth,
        age: payload.age,
      });
      setPrivateData((prev) => (prev ? { ...prev, kycStatus: 'approved' } : prev));
      showToast(t.kycSelfieMatched);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `verifications/${verId}`);
    }
  };

  const getRelationship = useCallback(
    (partnerUid: string): FriendRequest | null => {
      if (!firebaseUser) return null;
      const pairId = [firebaseUser.uid, partnerUid].sort().join('__');
      return friendRequests.find((r) => r.id === pairId) || null;
    },
    [firebaseUser, friendRequests]
  );

  const handleSendFriendRequest = async (target: UserProfile) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const pairId = [uid, target.uid].sort().join('__');
    const existing = getRelationship(target.uid);
    if (existing) return;

    try {
      await setDoc(doc(db, 'friend_requests', pairId), {
        id: pairId,
        participants: [uid, target.uid].sort(),
        senderUid: uid,
        receiverUid: target.uid,
        status: 'pending',
        blockedByUid: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      showToast(`${t.friendRequestSent} · ${target.displayName}`);

      // Showcase hosts respond automatically after 1.2s so user can test full call flow
      if (target.uid.startsWith('host_')) {
        window.setTimeout(() => {
          void updateDoc(doc(db, 'friend_requests', pairId), {
            status: 'accepted',
            updatedAt: serverTimestamp(),
          })
            .then(() => {
              showToast(`${target.displayName} · ${t.friendsBadge}`);
            })
            .catch(() => {});
        }, 1200);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `friend_requests/${pairId}`);
    }
  };

  const handleAcceptFriendRequest = async (req: FriendRequest) => {
    if (!firebaseUser) return;
    try {
      await updateDoc(doc(db, 'friend_requests', req.id), {
        status: 'accepted',
        updatedAt: serverTimestamp(),
      });
      showToast(t.friendsBadge);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `friend_requests/${req.id}`);
    }
  };

  const handleRemoveFriendOrCancel = async (req: FriendRequest) => {
    if (!firebaseUser) return;
    try {
      await deleteDoc(doc(db, 'friend_requests', req.id));
      showToast(req.status === 'accepted' ? t.unfriendBtn : t.cancelRequest);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `friend_requests/${req.id}`);
    }
  };

  const handleBlockUser = async (target: UserProfile) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const pairId = [uid, target.uid].sort().join('__');
    const existing = getRelationship(target.uid);
    try {
      if (existing) {
        await updateDoc(doc(db, 'friend_requests', pairId), {
          status: 'blocked',
          blockedByUid: uid,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'friend_requests', pairId), {
          id: pairId,
          participants: [uid, target.uid].sort(),
          senderUid: uid,
          receiverUid: target.uid,
          status: 'blocked',
          blockedByUid: uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      if (selectedChatHost?.uid === target.uid) {
        setSelectedChatHost(null);
      }
      showToast(`${target.displayName} · ${t.blockedBadge}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `friend_requests/${pairId}`);
    }
  };

  const handleUnblockUser = async (req: FriendRequest) => {
    if (!firebaseUser) return;
    try {
      await deleteDoc(doc(db, 'friend_requests', req.id));
      showToast(t.unblockUserBtn);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `friend_requests/${req.id}`);
    }
  };

  const handleSendGift = async (
    gift: GiftItem,
    targetUid: string,
    targetName: string
  ): Promise<boolean> => {
    if (!firebaseUser || !privateData) return false;
    if (privateData.coinBalance < gift.coinCost) {
      showToast(t.insufficientCoinsGift);
      return false;
    }
    const uid = firebaseUser.uid;
    const txId = `tx_gift_${Date.now()}`;
    try {
      await updateDoc(doc(db, 'user_private', uid), {
        coinBalance: increment(-gift.coinCost),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'transactions', txId), {
        id: txId,
        uid,
        type: 'gift_sent',
        amountCoins: -gift.coinCost,
        description: `Sent ${gift.name} to ${targetName}`,
        counterpartyName: targetName,
        createdAt: serverTimestamp(),
      });
      if (profile?.role === 'female' || targetUid === uid) {
        const comm = Math.round((gift.coinCost * platformConfig.femaleCommissionPercent) / 100);
        await updateDoc(doc(db, 'user_private', uid), {
          earningsCoins: increment(comm),
          updatedAt: serverTimestamp(),
        });
      }
      showToast(`${gift.name} sent to ${targetName}!`);
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `transactions/${txId}`);
      return false;
    }
  };

  const handleStartCall = async (partner: UserProfile, callType: 'video' | 'voice') => {
    if (!firebaseUser || !privateData) return;
    const rel = getRelationship(partner.uid);
    if (rel?.status === 'blocked') {
      showToast(t.blockedBadge);
      return;
    }
    if (rel?.status !== 'accepted') {
      showToast(t.callRequiresFriendHint);
      setVisitedProfile(partner);
      return;
    }

    const minNeeded = callType === 'video' ? partner.ratePerMinuteCoins : platformConfig.baseVoiceCoinsPerMin;
    if (privateData.coinBalance < minNeeded) {
      showToast('Not enough coins to start call. Open Wallet to top up.');
      setActiveTab('wallet');
      return;
    }

    const callId = `call_${Date.now()}`;
    const channelName = `ch_${firebaseUser.uid.slice(0, 6)}_${partner.uid.slice(0, 6)}_${Date.now().toString().slice(-4)}`;
    try {
      await setDoc(doc(db, 'calls', callId), {
        id: callId,
        callerUid: firebaseUser.uid,
        hostUid: partner.uid,
        channelName,
        callType,
        status: 'ringing',
        translationEnabledByUid: '',
        durationSeconds: 0,
        baseCoinsBilled: 0,
        translationCoinsBilled: 0,
        commissionCoinsEarned: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setActiveCall({ callId, channelName, callType, partner });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `calls/${callId}`);
    }
  };

  const handleBillMinute = async (params: {
    baseCoins: number;
    translationCoins: number;
    commissionCoins: number;
    translationActive: boolean;
  }) => {
    if (!firebaseUser || !activeCall || !privateData) return;
    const uid = firebaseUser.uid;
    const totalCharge = params.baseCoins + params.translationCoins;
    try {
      if (totalCharge > 0 && privateData.coinBalance >= totalCharge) {
        await updateDoc(doc(db, 'user_private', uid), {
          coinBalance: increment(-totalCharge),
          updatedAt: serverTimestamp(),
        });
        const txId = `tx_call_${Date.now()}`;
        await setDoc(doc(db, 'transactions', txId), {
          id: txId,
          uid,
          type: params.translationCoins > 0 ? 'translation_charge' : 'call_charge',
          amountCoins: -totalCharge,
          description: `1 min ${activeCall.callType} call${params.translationCoins > 0 ? ' + Live Translation' : ''}`,
          counterpartyName: activeCall.partner.displayName,
          createdAt: serverTimestamp(),
        });
      }

      if (profile?.role === 'female' && params.commissionCoins > 0) {
        await updateDoc(doc(db, 'user_private', uid), {
          earningsCoins: increment(params.commissionCoins),
          totalMinutesEarned: increment(1),
          updatedAt: serverTimestamp(),
        });
      }

      await updateDoc(doc(db, 'calls', activeCall.callId), {
        status: 'active',
        translationEnabledByUid: params.translationActive ? uid : '',
        durationSeconds: increment(60),
        baseCoinsBilled: increment(params.baseCoins),
        translationCoinsBilled: increment(params.translationCoins),
        commissionCoinsEarned: increment(params.commissionCoins),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `calls/${activeCall.callId}`);
    }
  };

  const handleEndCall = async (summary: {
    durationSeconds: number;
    baseCoinsBilled: number;
    translationCoinsBilled: number;
  }) => {
    if (!activeCall) return;
    try {
      await updateDoc(doc(db, 'calls', activeCall.callId), {
        status: 'ended',
        durationSeconds: summary.durationSeconds,
        baseCoinsBilled: summary.baseCoinsBilled,
        translationCoinsBilled: summary.translationCoinsBilled,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `calls/${activeCall.callId}`);
    } finally {
      setActiveCall(null);
    }
  };

  const handleGoLive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !profile) return;
    const streamId = `stream_${firebaseUser.uid.slice(0, 6)}_${Date.now()}`;
    const newStream: LiveStream = {
      id: streamId,
      hostUid: firebaseUser.uid,
      hostName: profile.displayName,
      title: liveTitleDraft.trim().slice(0, 120) || `${profile.displayName}'s Live Lounge`,
      language: profile.spokenLanguage,
      channelName: `live_${firebaseUser.uid.slice(0, 8)}`,
      viewerCount: 1,
      status: 'live',
      avatarUrl: profile.avatarUrl,
    };
    try {
      await setDoc(doc(db, 'streams', streamId), {
        id: newStream.id,
        hostUid: newStream.hostUid,
        hostName: newStream.hostName,
        title: newStream.title,
        language: newStream.language,
        channelName: newStream.channelName,
        viewerCount: newStream.viewerCount,
        status: 'live',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setLiveTitleDraft('');
      setActiveStream({ stream: newStream, isHost: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `streams/${streamId}`);
    }
  };

  const handleSendChatMessage = async (host: UserProfile, text: string) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const chatId = [uid, host.uid].sort().join('__');
    const msgId = `msg_${Date.now()}`;
    const newMessage: ChatMessage = {
      id: msgId,
      senderUid: uid,
      text,
      kind: 'text',
    };
    setChatMessages((prev) => ({
      ...prev,
      [chatId]: [...(prev[chatId] || []), newMessage],
    }));

    // Persist thread & message in Firestore for real users
    if (!host.uid.startsWith('host_')) {
      try {
        const chatRef = doc(db, 'chats', chatId);
        const snap = await getDoc(chatRef);
        if (!snap.exists()) {
          await setDoc(chatRef, {
            id: chatId,
            participantIds: [uid, host.uid].sort(),
            lastMessage: text.slice(0, 400),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(chatRef, {
            lastMessage: text.slice(0, 400),
            updatedAt: serverTimestamp(),
          });
        }
        await setDoc(doc(db, 'chats', chatId, 'messages', msgId), {
          id: msgId,
          senderUid: uid,
          text: text.slice(0, 1000),
          kind: 'text',
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `chats/${chatId}`);
      }
    }
  };

  // Admin handlers
  const handleSaveAdminConfig = async (next: PlatformConfig) => {
    if (!isAdminUser) return;
    try {
      await setDoc(doc(db, 'platform_config', 'global'), {
        ...next,
        updatedAt: serverTimestamp(),
      });
      setPlatformConfig(next);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'platform_config/global');
    }
  };

  const handleReviewVerification = async (
    req: VerificationRequest,
    decision: 'approved' | 'rejected'
  ) => {
    if (!firebaseUser || !isAdminUser) return;
    try {
      await updateDoc(doc(db, 'verifications', req.id), {
        status: decision,
        reviewedBy: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'users', req.uid), {
        isVerified: decision === 'approved',
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'user_private', req.uid), {
        kycStatus: decision,
        updatedAt: serverTimestamp(),
      });
      showToast(`Verification ${decision}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `verifications/${req.id}`);
    }
  };

  const handleUpsertGift = async (gift: Omit<GiftItem, 'updatedAt'>) => {
    if (!isAdminUser) return;
    try {
      await setDoc(doc(db, 'gifts', gift.id), {
        ...gift,
        updatedAt: serverTimestamp(),
      });
      setGifts((prev) => [...prev.filter((g) => g.id !== gift.id), gift]);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `gifts/${gift.id}`);
    }
  };

  const handleUpsertPackage = async (pack: Omit<CoinPackage, 'updatedAt'>) => {
    if (!isAdminUser) return;
    try {
      await setDoc(doc(db, 'coin_packages', pack.id), {
        ...pack,
        updatedAt: serverTimestamp(),
      });
      setPackages((prev) => [...prev.filter((p) => p.id !== pack.id), pack]);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `coin_packages/${pack.id}`);
    }
  };

  const handleSeedDefaults = async () => {
    if (!isAdminUser) return;
    try {
      await setDoc(doc(db, 'platform_config', 'global'), {
        ...platformConfig,
        updatedAt: serverTimestamp(),
      });
      for (const g of DEFAULT_GIFTS) {
        await setDoc(doc(db, 'gifts', g.id), { ...g, updatedAt: serverTimestamp() });
      }
      for (const p of DEFAULT_COIN_PACKAGES) {
        await setDoc(doc(db, 'coin_packages', p.id), { ...p, updatedAt: serverTimestamp() });
      }
      setGifts(DEFAULT_GIFTS);
      setPackages(DEFAULT_COIN_PACKAGES);
      showToast('Default gifts, packages, and global config synced.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'platform_config/global');
    }
  };

  const filteredHosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const safeMin = Math.min(minAge, maxAge);
    const safeMax = Math.max(minAge, maxAge);
    const isFullAgeRange = safeMin <= 18 && safeMax >= 60;

    return hosts.filter((h) => {
      const rel = getRelationship(h.uid);
      if (rel?.status === 'blocked') return false;
      if (languageFilter !== 'all' && h.spokenLanguage !== languageFilter) return false;
      if (roleFilter === 'female' && h.role !== 'female') return false;
      if (roleFilter === 'male' && h.role !== 'male') return false;

      if (typeof h.age === 'number') {
        if (h.age < safeMin || h.age > safeMax) return false;
      } else if (!isFullAgeRange) {
        return false;
      }

      if (q) {
        const haystack = [
          h.displayName,
          h.country || '',
          h.headline || '',
          h.bio || '',
          ...(h.interests || []),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [hosts, getRelationship, languageFilter, roleFilter, searchQuery, minAge, maxAge]);

  const incomingPendingRequests = useMemo(() => {
    if (!firebaseUser) return [];
    return friendRequests.filter(
      (r) => r.status === 'pending' && r.receiverUid === firebaseUser.uid
    );
  }, [friendRequests, firebaseUser]);

  const blockedByMeRequests = useMemo(() => {
    if (!firebaseUser) return [];
    return friendRequests.filter(
      (r) => r.status === 'blocked' && r.blockedByUid === firebaseUser.uid
    );
  }, [friendRequests, firebaseUser]);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        <p className="text-sm text-[var(--text-muted)]">Loading Aurelia Live...</p>
      </div>
    );
  }

  // Signed-out Luxury Welcome Screen (Google, Apple & Location-Based Mobile OTP)
  if (!firebaseUser || !profile || !privateData) {
    return (
      <ErrorBoundary>
        <AuthGate uiLanguage={uiLanguage} onChangeLanguage={setUiLanguage} t={t} />
      </ErrorBoundary>
    );
  }

  const desktopNavLinks: Array<{ id: ActiveTab; label: string }> = [
    { id: 'discover', label: t.navDiscover },
    { id: 'live', label: t.navLive },
    { id: 'chat', label: t.navChat },
    { id: 'wallet', label: t.navWallet },
    ...(isAdminUser ? [{ id: 'admin' as const, label: t.navAdmin }] : []),
  ];

  const mobileNavItems: Array<{ id: ActiveTab; label: string; icon: typeof Compass }> = [
    { id: 'discover', label: t.navDiscover, icon: Compass },
    { id: 'live', label: t.navLive, icon: Radio },
    { id: 'chat', label: t.navChat, icon: MessageCircle },
    { id: 'wallet', label: t.navWallet, icon: Wallet },
    { id: isAdminUser ? 'admin' : 'profile', label: isAdminUser ? t.navAdmin : t.navProfile, icon: isAdminUser ? Crown : UserIcon },
  ];

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] pb-20 md:pb-8">
        {/* Top Bar Contract: 3 zones separated by gap-8 */}
        <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/90 backdrop-blur-md flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Title */}
          <button
            type="button"
            onClick={() => setActiveTab('discover')}
            className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[var(--accent)] whitespace-nowrap shrink-0"
          >
            {t.brandName}
          </button>

          {/* Zone 2: 4-5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[var(--text-muted)]">
            {desktopNavLinks.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => setActiveTab(link.id)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  activeTab === link.id
                    ? 'border-[var(--accent)] text-[var(--text-primary)]'
                    : 'border-transparent hover:text-[var(--text-primary)]'
                }`}
              >
                {link.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 Primary Action (Profile / Wallet & Sign Out) */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className="min-h-[38px] px-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 hover:border-[var(--accent)]"
            >
              <span className="font-mono-num text-[var(--accent)]">{privateData.coinBalance}</span>
              <span className="hidden sm:inline truncate max-w-[110px]">{profile.displayName}</span>
            </button>
            <button
              type="button"
              onClick={() => void signOut(auth)}
              className="min-h-[38px] min-w-[38px] rounded-xl border border-[var(--border-hairline)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              aria-label={t.signOut}
              title={t.signOut}
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Non-blocking Toast Notification */}
        {toastMsg && (
          <div className="fixed top-16 right-4 z-40 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] px-4 py-2.5 text-xs font-semibold shadow-xl">
            {toastMsg}
          </div>
        )}

        {/* Main Workspace Container */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-8">
          {activeTab === 'discover' && (
            <>
              {/* Hero Banner */}
              <section className="relative rounded-3xl overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-surface)] grid grid-cols-1 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
                  <div className="space-y-3">
                    <p className="text-xs text-[var(--accent)] font-medium">
                      {profile.role === 'female' ? t.roleFemale : t.roleMale} ·{' '}
                      {platformConfig.translationExtraCoinsPerMin} {t.coinsPerMin} {t.liveTranslation}
                    </p>
                    <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight [text-wrap:balance]">
                      {t.heroTitle}
                    </h1>
                    <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                      {t.heroSubtitle}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveTab('live')}
                      className="min-h-[44px] px-5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold whitespace-nowrap"
                    >
                      {t.liveStreamsTitle}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('wallet')}
                      className="min-h-[44px] px-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-xs font-semibold whitespace-nowrap hover:border-[var(--accent)]"
                    >
                      {t.buyCoins}
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-6 min-h-[220px] relative">
                  <img
                    src={HERO_LOUNGE_IMAGE}
                    alt="Aurelia Private Lounge"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent lg:bg-gradient-to-r lg:from-[var(--bg-surface)] lg:via-transparent lg:to-transparent" />
                </div>
              </section>

              {/* Search Bar, Age Range Filter, Role & Language Filters */}
              <section className="space-y-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <h2 className="font-display text-2xl sm:text-3xl font-semibold">
                    {t.featuredHostsTitle}
                  </h2>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] overflow-x-auto">
                      {(['all', 'female', 'male'] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setRoleFilter(r)}
                          className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                            roleFilter === r
                              ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {r === 'all'
                            ? t.allMembersFilter
                            : r === 'female'
                              ? t.femaleHostsFilter
                              : t.maleMembersFilter}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] overflow-x-auto">
                      <button
                        type="button"
                        onClick={() => setLanguageFilter('all')}
                        className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                          languageFilter === 'all'
                            ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {t.allLanguages}
                      </button>
                      {LANGUAGE_OPTIONS.map((lang) => (
                        <button
                          key={lang.code}
                          type="button"
                          onClick={() => setLanguageFilter(lang.code)}
                          className={`min-h-[36px] px-3 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                            languageFilter === lang.code
                              ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {lang.nativeName}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Search Input + Age Range Controls + Blocked List Toggle */}
                <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 flex flex-col md:flex-row md:items-center gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t.searchProfilesPlaceholder}
                      className="w-full min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] pl-9 pr-3 text-sm text-[var(--text-primary)]"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span className="text-xs text-[var(--text-muted)]">{t.ageRangeLabel}:</span>
                    <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                      <span>{t.minAgeLabel}</span>
                      <input
                        type="number"
                        min={18}
                        max={80}
                        value={minAge}
                        onChange={(e) => setMinAge(Math.max(18, Math.min(80, Number(e.target.value) || 18)))}
                        className="w-16 min-h-[42px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-2.5 text-sm font-mono-num text-[var(--text-primary)] text-center"
                      />
                    </label>
                    <span className="text-xs text-[var(--text-muted)]">—</span>
                    <label className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                      <span>{t.maxAgeLabel}</span>
                      <input
                        type="number"
                        min={18}
                        max={99}
                        value={maxAge}
                        onChange={(e) => setMaxAge(Math.max(18, Math.min(99, Number(e.target.value) || 60)))}
                        className="w-16 min-h-[42px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-2.5 text-sm font-mono-num text-[var(--text-primary)] text-center"
                      />
                    </label>

                    {blockedByMeRequests.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowBlockedList((prev) => !prev)}
                        className={`min-h-[42px] px-3 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 ${
                          showBlockedList
                            ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-muted)]'
                        }`}
                      >
                        <Ban className="w-3.5 h-3.5" />
                        <span>
                          {t.blockedListToggle} ({blockedByMeRequests.length})
                        </span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Incoming Friend Requests Inbox */}
                {incomingPendingRequests.length > 0 && (
                  <div className="rounded-2xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-4 space-y-3">
                    <p className="text-xs font-semibold text-[var(--accent)]">
                      {t.friendRequestsInbox} ({incomingPendingRequests.length})
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {incomingPendingRequests.map((req) => {
                        const sender = hosts.find((h) => h.uid === req.senderUid);
                        return (
                          <div
                            key={req.id}
                            className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3 flex items-center justify-between gap-3"
                          >
                            <button
                              type="button"
                              onClick={() => sender && setVisitedProfile(sender)}
                              className="flex items-center gap-2.5 min-w-0 text-left"
                            >
                              <img
                                src={
                                  sender?.avatarUrl ||
                                  '/src/assets/images/host_aria_portrait_1797090795562.jpg'
                                }
                                alt={sender?.displayName || req.senderUid}
                                referrerPolicy="no-referrer"
                                className="w-10 h-10 rounded-full object-cover shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="text-sm font-semibold truncate">
                                  {sender?.displayName || req.senderUid}
                                </p>
                                <p className="text-xs text-[var(--text-muted)]">
                                  {sender?.age ? `${sender.age} ${t.yearsOld} · ` : ''}
                                  {sender?.country || ''}
                                </p>
                              </div>
                            </button>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => void handleAcceptFriendRequest(req)}
                                className="min-h-[38px] px-3 rounded-lg bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold inline-flex items-center gap-1"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>{t.acceptFriendRequest}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleRemoveFriendOrCancel(req)}
                                className="min-h-[38px] px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-xs font-medium"
                              >
                                {t.declineFriendRequest}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Blocked Users List (Unblock option) */}
                {showBlockedList && blockedByMeRequests.length > 0 && (
                  <div className="rounded-2xl border border-rose-500/30 bg-[var(--bg-surface)] p-4 space-y-3">
                    <p className="text-xs font-semibold text-rose-300">{t.blockedListToggle}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {blockedByMeRequests.map((req) => {
                        const targetUid = req.participants.find((id) => id !== firebaseUser.uid) || '';
                        const member = hosts.find((h) => h.uid === targetUid);
                        return (
                          <div
                            key={req.id}
                            className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-3 flex items-center justify-between gap-3"
                          >
                            <span className="text-sm font-medium truncate">
                              {member?.displayName || targetUid}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleUnblockUser(req)}
                              className="min-h-[38px] px-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-[var(--accent)] text-xs font-semibold"
                            >
                              {t.unblockUserBtn}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {filteredHosts.length === 0 ? (
                  <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-muted)]">
                    {t.noMatchingProfiles}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {filteredHosts.map((host) => {
                      const rel = getRelationship(host.uid);
                      const isFriend = rel?.status === 'accepted';
                      const isIncoming =
                        rel?.status === 'pending' && rel.receiverUid === firebaseUser.uid;
                      const isOutgoing =
                        rel?.status === 'pending' && rel.senderUid === firebaseUser.uid;

                      return (
                        <article
                          key={host.uid}
                          className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden flex flex-col"
                        >
                          <button
                            type="button"
                            onClick={() => setVisitedProfile(host)}
                            className="relative aspect-[3/4] bg-[var(--bg-elevated)] text-left group overflow-hidden"
                          >
                            <img
                              src={host.avatarUrl}
                              alt={host.displayName}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                            <div className="absolute bottom-3 left-3 right-3 text-white">
                              <div className="flex items-center gap-1.5">
                                <h3 className="font-display text-xl font-semibold truncate">
                                  {host.displayName}
                                </h3>
                                {host.isVerified && (
                                  <ShieldCheck className="w-4 h-4 text-[var(--accent)] shrink-0" />
                                )}
                              </div>
                              <p className="text-xs text-white/75 font-mono-num truncate">
                                {host.age ? `${host.age} ${t.yearsOld} · ` : ''}
                                {host.country ? `${host.country} · ` : ''}
                                {host.spokenLanguage.toUpperCase()}
                                {host.role === 'female' ? ` · ${host.ratePerMinuteCoins} ${t.coinsPerMin}` : ''}
                              </p>
                            </div>
                          </button>

                          <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                            <p className="text-xs text-[var(--text-muted)] line-clamp-2">
                              {host.headline || host.bio}
                            </p>

                            {isFriend ? (
                              <div className="grid grid-cols-4 gap-2">
                                <button
                                  type="button"
                                  onClick={() => void handleStartCall(host, 'video')}
                                  className="col-span-2 min-h-[44px] rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                                >
                                  <Video className="w-4 h-4" />
                                  <span className="truncate">{t.videoCall}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleStartCall(host, 'voice')}
                                  className="min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--accent)] hover:border-[var(--accent)]"
                                  aria-label={t.voiceCall}
                                  title={t.voiceCall}
                                >
                                  <Phone className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setVisitedProfile(host)}
                                  className="min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--text-primary)] hover:border-[var(--accent)]"
                                  aria-label={t.viewProfile}
                                  title={t.viewProfile}
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                              </div>
                            ) : isIncoming && rel ? (
                              <div className="grid grid-cols-4 gap-2">
                                <button
                                  type="button"
                                  onClick={() => void handleAcceptFriendRequest(rel)}
                                  className="col-span-2 min-h-[44px] rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                                >
                                  <Check className="w-4 h-4" />
                                  <span className="truncate">{t.acceptFriendRequest}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleRemoveFriendOrCancel(rel)}
                                  className="min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[11px] font-medium"
                                >
                                  {t.declineFriendRequest}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setVisitedProfile(host)}
                                  className="min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--text-primary)] hover:border-[var(--accent)]"
                                  aria-label={t.viewProfile}
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                              </div>
                            ) : isOutgoing && rel ? (
                              <div className="grid grid-cols-4 gap-2">
                                <button
                                  type="button"
                                  onClick={() => void handleRemoveFriendOrCancel(rel)}
                                  className="col-span-3 min-h-[44px] rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)] text-xs font-semibold truncate px-2"
                                >
                                  {t.friendRequestSent} · {t.cancelRequest}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setVisitedProfile(host)}
                                  className="min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--text-primary)] hover:border-[var(--accent)]"
                                  aria-label={t.viewProfile}
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                              </div>
                            ) : (
                              <div className="grid grid-cols-4 gap-2">
                                <button
                                  type="button"
                                  onClick={() => void handleSendFriendRequest(host)}
                                  className="col-span-3 min-h-[44px] rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 px-2"
                                >
                                  <UserPlus className="w-4 h-4 shrink-0" />
                                  <span className="truncate">{t.sendFriendRequest}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setVisitedProfile(host)}
                                  className="min-h-[44px] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--text-primary)] hover:border-[var(--accent)]"
                                  aria-label={t.viewProfile}
                                  title={t.viewProfile}
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                              </div>
                            )}
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}

          {activeTab === 'live' && (
            <section className="space-y-6">
              <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold">{t.liveStreamsTitle}</h2>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Watch live creator lounges or broadcast your own stage with real-time gifts.
                  </p>
                </div>
                <form onSubmit={handleGoLive} className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    maxLength={120}
                    value={liveTitleDraft}
                    onChange={(e) => setLiveTitleDraft(e.target.value)}
                    placeholder="Stream title..."
                    className="min-h-[44px] rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] px-3 text-sm"
                  />
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold whitespace-nowrap inline-flex items-center gap-2"
                  >
                    <Radio className="w-4 h-4" />
                    <span>{t.goLive}</span>
                  </button>
                </form>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {streams.map((st) => {
                  const activeCount = liveRoomCounts[st.id] || 0;
                  const displayCount = st.hostUid.startsWith('host_')
                    ? st.viewerCount + activeCount
                    : Math.max(1, activeCount || st.viewerCount);
                  return (
                    <article
                      key={st.id}
                      className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden flex flex-col"
                    >
                      <div className="relative aspect-[4/3] bg-[var(--bg-elevated)]">
                        <img
                          src={st.avatarUrl || '/src/assets/images/host_aria_portrait_1797090795562.jpg'}
                          alt={st.hostName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                        <div className="absolute bottom-3 left-3 right-3 text-white">
                          <p className="text-xs text-[var(--accent)] font-mono-num flex items-center gap-1.5 flex-wrap">
                            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse shrink-0" />
                            <span>
                              LIVE · {displayCount} {t.watchingNowLabel} · {st.language.toUpperCase()}
                            </span>
                          </p>
                          <h3 className="font-display text-xl font-semibold mt-0.5">{st.title}</h3>
                          <p className="text-xs text-white/75">{st.hostName}</p>
                        </div>
                      </div>
                      <div className="p-4">
                        <button
                          type="button"
                          onClick={() =>
                            setActiveStream({ stream: st, isHost: st.hostUid === firebaseUser.uid })
                          }
                          className="w-full min-h-[44px] rounded-xl bg-[var(--accent)] text-[var(--accent-ink)] text-xs font-semibold"
                        >
                          {t.watchLive}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {activeTab === 'chat' && (
            <ChatHub
              currentUser={profile}
              hosts={hosts}
              friendRequests={friendRequests}
              selectedHost={selectedChatHost}
              onSelectHost={setSelectedChatHost}
              messages={chatMessages}
              gifts={gifts}
              ws={wsRef.current}
              t={t}
              onSendMessage={handleSendChatMessage}
              onSendGift={async (host, gift) => {
                await handleSendGift(gift, host.uid, host.displayName);
              }}
              onStartCall={(host, callType) => void handleStartCall(host, callType)}
              onSendFriendRequest={handleSendFriendRequest}
              onVisitProfile={(host) => setVisitedProfile(host)}
            />
          )}

          {activeTab === 'wallet' && (
            <WalletSheet
              profile={profile}
              privateData={privateData}
              packages={packages}
              transactions={transactions}
              platformConfig={platformConfig}
              t={t}
              onCreditCoins={creditCoinsToWallet}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileStudio
              profile={profile}
              privateData={privateData}
              isAdminUser={isAdminUser}
              myTimelinePosts={myTimelinePosts}
              t={t}
              onSaveProfile={handleSaveProfile}
              onCreateTimelinePost={handleCreateTimelinePost}
              onDeleteTimelinePost={handleDeleteTimelinePost}
              onLikeTimelinePost={handleLikeTimelinePost}
              onPreviewPublicProfile={() => setVisitedProfile(profile)}
              onAiKycVerified={handleAiKycVerified}
              onSubmitKyc={handleSubmitKyc}
            />
          )}

          {activeTab === 'admin' && isAdminUser && (
            <AdminConsole
              config={platformConfig}
              verifications={verifications}
              gifts={gifts}
              packages={packages}
              calls={calls}
              transactions={transactions}
              t={t}
              onSaveConfig={handleSaveAdminConfig}
              onReviewVerification={handleReviewVerification}
              onUpsertGift={handleUpsertGift}
              onUpsertPackage={handleUpsertPackage}
              onSeedDefaults={handleSeedDefaults}
            />
          )}
        </main>

        {/* Mobile Bottom Tab Navigation (<= 15% viewport height cap) */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe bg-[var(--bg-surface)]/95 backdrop-blur-md border-t border-[var(--border-hairline)] grid grid-cols-5 items-center">
          {mobileNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`h-full flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                  active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="truncate max-w-[68px]">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* First-time Onboarding Modal (Name, Gender & Location) */}
        {profile.onboardingCompleted === false && !isAdminUser && (
          <OnboardingModal
            initialName={profile.displayName}
            t={t}
            onComplete={handleCompleteOnboarding}
          />
        )}

        {/* Public User Profile & Voice Timeline Visitor Modal */}
        {visitedProfile && (
          <UserProfileModal
            member={visitedProfile}
            currentUser={profile}
            friendRequest={getRelationship(visitedProfile.uid)}
            t={t}
            onClose={() => setVisitedProfile(null)}
            onStartCall={(m, callType) => void handleStartCall(m, callType)}
            onOpenChat={(m) => {
              setSelectedChatHost(m);
              setActiveTab('chat');
            }}
            onSendFriendRequest={handleSendFriendRequest}
            onAcceptFriendRequest={handleAcceptFriendRequest}
            onRemoveFriendOrCancel={handleRemoveFriendOrCancel}
            onBlockUser={handleBlockUser}
            onUnblockUser={handleUnblockUser}
            onLikePost={handleLikeTimelinePost}
            onDeletePost={handleDeleteTimelinePost}
          />
        )}

        {/* Automatic Incoming Random Video Call from Opposite-Gender Host */}
        {incomingCallHost && !activeCall && (
          <IncomingCallBanner
            caller={incomingCallHost}
            t={t}
            onAccept={() => void handleAcceptIncomingCall()}
            onDecline={() => setIncomingCallHost(null)}
          />
        )}

        {/* Active Video/Voice Call & Live Translation Modal */}
        {activeCall && (
          <CallStudioModal
            callId={activeCall.callId}
            channelName={activeCall.channelName}
            callType={activeCall.callType}
            currentUser={profile}
            partner={activeCall.partner}
            coinBalance={privateData.coinBalance}
            platformConfig={platformConfig}
            gifts={gifts}
            t={t}
            ws={wsRef.current}
            isFreeTrial={activeCall.isFreeTrial}
            defaultRechargePackage={packages.find((p) => p.active)}
            onFreeTrialComplete={handleFreeTrialComplete}
            onBillMinute={handleBillMinute}
            onSendGift={async (gift) => {
              await handleSendGift(gift, activeCall.partner.uid, activeCall.partner.displayName);
            }}
            onEndCall={handleEndCall}
          />
        )}

        {/* Active Live Broadcast Stage */}
        {activeStream && (
          <LiveStreamStage
            stream={activeStream.stream}
            isHost={activeStream.isHost}
            currentUser={profile}
            gifts={gifts}
            coinBalance={privateData.coinBalance}
            initialLiveCount={liveRoomCounts[activeStream.stream.id]}
            ws={wsRef.current}
            t={t}
            onSendGift={handleSendGift}
            onOpenWallet={() => setActiveTab('wallet')}
            onClose={() => setActiveStream(null)}
            onEndBroadcast={
              activeStream.isHost
                ? async () => {
                    await updateDoc(doc(db, 'streams', activeStream.stream.id), {
                      status: 'ended',
                      updatedAt: serverTimestamp(),
                    });
                    setActiveStream(null);
                  }
                : undefined
            }
          />
        )}
      </div>
    </ErrorBoundary>
  );
}
