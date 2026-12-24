import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Camera, ChevronRight, PartyPopper, Snowflake, Sparkles, Users } from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { CabinBackdrop } from './components/CabinBackdrop';
import { FluffCharacter, type FluffReaction } from './components/FluffCharacter';
import { FlyingSwapProp, type FlightState } from './components/FlyingSwapProp';
import { FxCanvas, type FxCanvasHandle } from './components/FxCanvas';
import { IncomingCallOverlay } from './components/IncomingCallOverlay';
import { IntroVideoModal } from './components/IntroVideoModal';
import { MagicSnowGlobe } from './components/MagicSnowGlobe';
import { Challenge1TreeGame } from './components/minigames/Challenge1TreeGame';
import { Challenge2SwapGame } from './components/minigames/Challenge2SwapGame';
import { Challenge3PenguinsGame } from './components/minigames/Challenge3PenguinsGame';
import { Challenge4CottageGame } from './components/minigames/Challenge4CottageGame';
import { Challenge5SnowGame } from './components/minigames/Challenge5SnowGame';
import { Challenge6LightsGame } from './components/minigames/Challenge6LightsGame';
import type { MiniGameCommonProps } from './components/minigames/ChallengeOverlayShell';
import {
  LanguageSelectorScreen,
  ParticipantsSetupScreen,
} from './components/OnboardingScreens';
import {
  MedalCelebrationOverlay,
  StudentMedalsModal,
} from './components/StudentMedalsModal';
import { AccessCodeGate } from './components/AccessCodeGate';
import { CreatorKitHub } from './components/CreatorKitHub';
import { TeacherControlBar } from './components/TeacherControlBar';
import { TeacherHelpModal } from './components/TeacherHelpModal';
import {
  extractAccessCodeFromSearch,
  isCreatorKitMode,
  isValidAccessCode,
  parseAcceptedAccessCodes,
  readUnlockedFlag,
  shouldRequireAccessGate,
  stripAccessCodeFromUrl,
  writeUnlockedFlag,
} from './game/accessGate';
import {
  areAllItemsFixed,
  computeFluffMood,
  countFixedItems,
  createAllFixedMap,
  createInitialFixedMap,
  formatWinnerDisplayName,
  normalizeClassroomRoster,
  parseItemKey,
  setItemInMap,
  shouldAutostartFromSearch,
  toggleItemInMap,
} from './game/globeState';
import {
  clearSessionProgress,
  hasSavedProgress,
  readSessionProgress,
  writeSessionProgress,
} from './game/progressStorage';
import {
  advanceStudentTurn,
  getActiveStudentName,
  pickCanonicalMiniGameVoice,
} from './game/miniGames';
import { getLocale, resolveAppEdition, type StudyLanguage } from './i18n';
import type {
  AppScreen,
  ClassroomRoster,
  FixedMap,
  ItemId,
  ParticipantCount,
} from './types/snowGlobe';

function loadSavedRoster(
  storageKey: string,
  defaultNames: readonly string[]
): ClassroomRoster {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) {
      return { count: 4, names: [...defaultNames].slice(0, 4) };
    }
    return normalizeClassroomRoster(JSON.parse(raw), defaultNames);
  } catch {
    return { count: 4, names: [...defaultNames].slice(0, 4) };
  }
}

function persistRoster(storageKey: string, count: ParticipantCount, allNames: string[]) {
  try {
    window.localStorage.setItem(
      storageKey,
      JSON.stringify({ count, names: allNames.slice(0, 4) })
    );
  } catch {
    // Ignore storage quota issues
  }
}

export default function App() {
  const editionConfig = useMemo(() => {
    const search = typeof window !== 'undefined' ? window.location.search : '';
    const envEdition =
      typeof import.meta !== 'undefined'
        ? (import.meta.env?.VITE_APP_EDITION as string | undefined)
        : undefined;
    return resolveAppEdition(search, envEdition);
  }, []);

  const initialAutostart = useMemo(
    () => typeof window !== 'undefined' && shouldAutostartFromSearch(window.location.search),
    []
  );

  const acceptedAccessCodes = useMemo(() => {
    const raw =
      typeof import.meta !== 'undefined'
        ? (import.meta.env?.VITE_ACCESS_CODE as string | undefined)
        : undefined;
    return parseAcceptedAccessCodes(raw);
  }, []);

  const needsAccessGate = useMemo(() => {
    if (initialAutostart) return false;
    const envRequire =
      typeof import.meta !== 'undefined'
        ? (import.meta.env?.VITE_REQUIRE_ACCESS_CODE as string | undefined)
        : undefined;
    return shouldRequireAccessGate({
      isSingleLanguageEdition: editionConfig.edition === 'single-language',
      envRequire,
    });
  }, [editionConfig.edition, initialAutostart]);

  const [isAccessUnlocked, setIsAccessUnlocked] = useState<boolean>(() => {
    if (!needsAccessGate || typeof window === 'undefined') return true;
    if (readUnlockedFlag(window.localStorage)) return true;
    const qrCode = extractAccessCodeFromSearch(window.location.search);
    if (qrCode && isValidAccessCode(qrCode, acceptedAccessCodes)) {
      writeUnlockedFlag(window.localStorage);
      return true;
    }
    return false;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (extractAccessCodeFromSearch(window.location.search) && isAccessUnlocked) {
      const cleaned = stripAccessCodeFromUrl(window.location.href);
      window.history.replaceState({}, '', cleaned);
    }
  }, [isAccessUnlocked]);

  const handleSubmitAccessCode = useCallback(
    (input: string): boolean => {
      if (!isValidAccessCode(input, acceptedAccessCodes)) {
        return false;
      }
      if (typeof window !== 'undefined') {
        writeUnlockedFlag(window.localStorage);
      }
      soundEngine.ensure();
      soundEngine.playFix();
      setIsAccessUnlocked(true);
      return true;
    },
    [acceptedAccessCodes]
  );

  const [language, setLanguage] = useState<StudyLanguage>(editionConfig.initialLanguage);
  const locale = useMemo(() => getLocale(language), [language]);

  const [showCreatorKit, setShowCreatorKit] = useState<boolean>(
    () => typeof window !== 'undefined' && isCreatorKitMode(window.location.search)
  );

  const initialScreen: AppScreen = useMemo(() => {
    if (initialAutostart) return 'stage';
    if (editionConfig.edition === 'single-language' || editionConfig.hasExplicitLanguageParam) {
      return 'setup';
    }
    return 'language';
  }, [initialAutostart, editionConfig.edition, editionConfig.hasExplicitLanguageParam]);

  const initialSavedSession = useMemo(() => {
    if (typeof window === 'undefined') return null;
    return readSessionProgress(
      window.localStorage,
      editionConfig.storageKey,
      editionConfig.initialLanguage,
      getLocale(editionConfig.initialLanguage).defaultStudentNames
    );
  }, [editionConfig.storageKey, editionConfig.initialLanguage]);

  const [screen, setScreen] = useState<AppScreen>(initialScreen);
  const [fixed, setFixed] = useState<FixedMap>(() =>
    initialSavedSession ? initialSavedSession.fixed : createInitialFixedMap()
  );
  const [activeChallenge, setActiveChallenge] = useState<ItemId | null>(null);
  const [activeStudentIndex, setActiveStudentIndex] = useState(
    initialSavedSession ? initialSavedSession.activeStudentIndex : 0
  );

  // Dynamic 1–4 participants roster (kept cleanly separated between Global & English-Only editions)
  const initialRoster = useMemo(
    () => loadSavedRoster(editionConfig.storageKey, locale.defaultStudentNames),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [editionConfig.storageKey]
  );
  const [participantCount, setParticipantCount] = useState<ParticipantCount>(
    initialSavedSession ? initialSavedSession.participantCount : initialRoster.count
  );
  const [allStudentNames, setAllStudentNames] = useState<string[]>(() => {
    const base = [...locale.defaultStudentNames];
    const sourceNames = initialSavedSession ? initialSavedSession.names : initialRoster.names;
    sourceNames.forEach((n, idx) => {
      if (n.trim()) base[idx] = n;
    });
    return base;
  });

  const students = useMemo(
    () => allStudentNames.slice(0, participantCount),
    [allStudentNames, participantCount]
  );

  const [partyOn, setPartyOn] = useState(false);
  const [danceFrozen, setDanceFrozen] = useState(false);
  const [challengeFrozen, setChallengeFrozen] = useState(false);
  const [photoMode, setPhotoMode] = useState(false);

  const [shaking, setShaking] = useState(false);
  const [bouncing, setBouncing] = useState(false);
  const [reaction, setReaction] = useState<FluffReaction>('none');
  const [reactionKey, setReactionKey] = useState(0);
  const reactionTimerRef = useRef<number | null>(null);

  const [puppetHeld, setPuppetHeld] = useState(false);
  const [voiceSpeaking, setVoiceSpeaking] = useState(false);

  const [speechText, setSpeechText] = useState<string>(locale.hud.fluffGreeting);
  const [speechKey, setSpeechKey] = useState(0);

  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [muted, setMuted] = useState(false);

  const [medalsOpen, setMedalsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [awardIndex, setAwardIndex] = useState<number | null>(null);
  const [awardedIndices, setAwardedIndices] = useState<number[]>(
    initialSavedSession ? initialSavedSession.awardedIndices : []
  );

  const [flight, setFlight] = useState<FlightState | null>(null);

  const fxRef = useRef<FxCanvasHandle | null>(null);
  const sphereRef = useRef<HTMLDivElement | null>(null);
  const snowmanRef = useRef<SVGGElement | null>(null);
  const characterRef = useRef<HTMLDivElement | null>(null);
  const cheerIndexRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const fixedRef = useRef<FixedMap>(fixed);
  const partyOnRef = useRef<boolean>(partyOn);

  useEffect(() => {
    fixedRef.current = fixed;
  }, [fixed]);

  useEffect(() => {
    partyOnRef.current = partyOn;
  }, [partyOn]);

  // Keep soundEngine synced with active study language & keep document lang attribute accurate
  useEffect(() => {
    soundEngine.setLanguage(language);
    document.documentElement.lang = locale.bcp47;
    setSpeechText(locale.hud.fluffGreeting);
  }, [language, locale]);

  // Keep activeStudentIndex valid when participantCount shrinks
  useEffect(() => {
    setActiveStudentIndex((prev) => (prev >= participantCount ? 0 : prev));
  }, [participantCount]);

  // Automatically save progress after every star, turn, diploma, or roster update
  useEffect(() => {
    if (typeof window === 'undefined') return;
    writeSessionProgress(window.localStorage, editionConfig.storageKey, {
      version: 1,
      lang: language,
      fixed,
      activeStudentIndex,
      awardedIndices,
      participantCount,
      names: allStudentNames.slice(0, 4),
      updatedAt: Date.now(),
    });
  }, [
    editionConfig.storageKey,
    language,
    fixed,
    activeStudentIndex,
    awardedIndices,
    participantCount,
    allStudentNames,
  ]);

  const isTalking = puppetHeld || voiceSpeaking;
  const isFluffFrozen = danceFrozen || challengeFrozen;

  const mood = useMemo(
    () => computeFluffMood(fixed, isTalking, partyOn && !danceFrozen),
    [fixed, isTalking, partyOn, danceFrozen]
  );

  useEffect(() => {
    document.body.dataset.state = screen === 'stage' ? 'playing' : 'title';
    document.body.dataset.lang = language;
    document.body.dataset.edition = editionConfig.edition;
  }, [screen, language, editionConfig.edition]);

  useEffect(() => {
    return soundEngine.onSpeakingChange((speaking) => {
      setVoiceSpeaking(speaking);
    });
  }, []);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      if (reactionTimerRef.current !== null) {
        window.clearTimeout(reactionTimerRef.current);
      }
      soundEngine.stopRing();
      soundEngine.stopPartyMusic();
      soundEngine.stopFireplaceAmbience();
      soundEngine.stopSpeech();
    };
  }, []);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const say = useCallback(
    (text: string, speak = true) => {
      setSpeechText(text);
      setSpeechKey((k) => k + 1);
      if (speak) {
        void soundEngine.speak(text, { lang: language });
      }
    },
    [language]
  );

  const triggerBounce = useCallback(() => {
    setBouncing(false);
    window.requestAnimationFrame(() => {
      setBouncing(true);
      scheduleTimer(() => setBouncing(false), 580);
    });
  }, [scheduleTimer]);

  const triggerReaction = useCallback((next: FluffReaction, durationMs = 950) => {
    if (reactionTimerRef.current !== null) {
      window.clearTimeout(reactionTimerRef.current);
    }
    setReaction(next);
    setReactionKey((k) => k + 1);
    if (next !== 'none') {
      reactionTimerRef.current = window.setTimeout(() => {
        setReaction('none');
        reactionTimerRef.current = null;
      }, durationMs);
    }
  }, []);

  const handleFluffMiniGameSpeak = useCallback(
    (displayText: string, react: FluffReaction = 'none') => {
      if (react !== 'none') {
        triggerReaction(react, 1000);
        if (react === 'celebrate') triggerBounce();
      }
      setSpeechText(displayText);
      setSpeechKey((k) => k + 1);
      const canonicalVoice = pickCanonicalMiniGameVoice(locale, displayText, react);
      void soundEngine.speak(canonicalVoice, { lang: language });
    },
    [language, locale, triggerBounce, triggerReaction]
  );

  const setPartyState = useCallback(
    (next: boolean, announce = true) => {
      partyOnRef.current = next;
      setPartyOn(next);
      setDanceFrozen(false);
      if (next) {
        soundEngine.startPartyMusic();
        fxRef.current?.launchFireworks(5);
        fxRef.current?.spawnConfetti(95);
        if (announce) {
          say(locale.hud.fluffDanceSpeech);
        }
      } else {
        soundEngine.stopPartyMusic();
      }
    },
    [locale.hud.fluffDanceSpeech, say]
  );

  const handleToggleFreezeDance = useCallback(() => {
    soundEngine.ensure();
    setActiveChallenge(null);
    setChallengeFrozen(false);

    if (!partyOnRef.current) {
      setPartyState(true, false);
      say(locale.hud.fluffDanceSpeech);
      return;
    }

    setDanceFrozen((prev) => {
      const nextFrozen = !prev;
      if (nextFrozen) {
        soundEngine.stopPartyMusic();
        soundEngine.playFreeze();
        triggerReaction('oops', 1200);
        say(locale.hud.fluffFreezeSpeech);
      } else {
        soundEngine.startPartyMusic();
        soundEngine.playSparkle();
        triggerBounce();
        triggerReaction('celebrate', 900);
        say(locale.hud.fluffDanceSpeech);
      }
      return nextFrozen;
    });
  }, [locale.hud.fluffDanceSpeech, locale.hud.fluffFreezeSpeech, say, setPartyState, triggerBounce, triggerReaction]);

  const handleTogglePhotoMode = useCallback(() => {
    soundEngine.ensure();
    setActiveChallenge(null);
    setHelpOpen(false);
    setMedalsOpen(false);
    setAwardIndex(null);
    setDanceFrozen(false);
    setPhotoMode((prev) => {
      const next = !prev;
      if (next) {
        soundEngine.playSparkle();
        triggerBounce();
        triggerReaction('celebrate', 1600);
        fxRef.current?.spawnConfetti(48);
        say(locale.hud.fluffAllFixedSpeech);
      }
      return next;
    });
  }, [locale.hud.fluffAllFixedSpeech, say, triggerBounce, triggerReaction]);

  const launchCarrotHatFlight = useCallback(
    (toSnowman: boolean) => {
      const charEl = characterRef.current;
      const smEl = snowmanRef.current;
      if (!charEl || !smEl) return;

      const fluffRect = charEl.getBoundingClientRect();
      const smRect = smEl.getBoundingClientRect();

      const startX = toSnowman
        ? fluffRect.left + fluffRect.width * 0.44
        : smRect.left + smRect.width * 0.28;
      const startY = toSnowman ? fluffRect.top + fluffRect.height * 0.24 : smRect.top;
      const endX = toSnowman
        ? smRect.left + smRect.width * 0.28
        : fluffRect.left + fluffRect.width * 0.44;
      const endY = toSnowman ? smRect.top : fluffRect.top + fluffRect.height * 0.24;

      soundEngine.playWhoosh();
      setFlight({
        active: true,
        startX,
        startY,
        endX,
        endY,
        key: Date.now(),
      });
      scheduleTimer(() => {
        setFlight(null);
      }, 720);
    },
    [scheduleTimer]
  );

  const applyFixResult = useCallback(
    (id: ItemId, nowFixed: boolean, clientX?: number, clientY?: number) => {
      if (id === 2) {
        launchCarrotHatFlight(nowFixed);
      }

      if (nowFixed) {
        soundEngine.playFix();
        triggerBounce();
        triggerReaction('celebrate', 1000);
        if (typeof clientX === 'number' && typeof clientY === 'number') {
          fxRef.current?.spawnBurst(clientX, clientY, 26);
        } else if (sphereRef.current) {
          const rect = sphereRef.current.getBoundingClientRect();
          fxRef.current?.spawnBurst(
            rect.left + rect.width * 0.5,
            rect.top + rect.height * 0.5,
            28
          );
        }
        say(locale.challenges[id].fixCelebration);

        if (areAllItemsFixed(fixedRef.current)) {
          scheduleTimer(() => setPartyState(true), 600);
        }
      } else {
        soundEngine.playGiggle();
        triggerReaction('oops', 950);
        say(locale.challenges[id].brokenPrompt);
        if (partyOnRef.current) {
          setPartyState(false, false);
        }
      }
    },
    [launchCarrotHatFlight, locale.challenges, say, scheduleTimer, setPartyState, triggerBounce, triggerReaction]
  );

  const handleToggleItemDirect = useCallback(
    (id: ItemId, clientX?: number, clientY?: number) => {
      soundEngine.ensure();
      const nextMap = toggleItemInMap(fixedRef.current, id);
      fixedRef.current = nextMap;
      setFixed(nextMap);
      applyFixResult(id, nextMap[id], clientX, clientY);
    },
    [applyFixResult]
  );

  const handleOpenChallenge = useCallback(
    (id: ItemId) => {
      soundEngine.ensure();
      setPhotoMode(false);
      setDanceFrozen(false);
      setChallengeFrozen(false);
      setActiveChallenge((prev) => {
        if (prev === id) return null;
        soundEngine.playSparkle();
        if (!fixedRef.current[id]) {
          say(locale.challenges[id].brokenPrompt);
          triggerReaction('oops', 850);
        } else {
          say(locale.teacherBar.challengeOpenSpeech(locale.challenges[id].title));
        }
        return id;
      });
    },
    [locale.challenges, locale.teacherBar, say, triggerReaction]
  );

  const handleCompleteChallenge = useCallback(
    (id: ItemId) => {
      soundEngine.ensure();
      setChallengeFrozen(false);
      setActiveChallenge(null);
      const nextMap = setItemInMap(fixedRef.current, id, true);
      fixedRef.current = nextMap;
      setFixed(nextMap);
      applyFixResult(id, true);
    },
    [applyFixResult]
  );

  const handleMixUpAll = useCallback(() => {
    soundEngine.ensure();
    setActiveChallenge(null);
    setChallengeFrozen(false);
    setDanceFrozen(false);
    setPartyState(false, false);
    const resetMap = createInitialFixedMap();
    fixedRef.current = resetMap;
    setFixed(resetMap);
    setShaking(false);
    window.requestAnimationFrame(() => {
      setShaking(true);
      scheduleTimer(() => setShaking(false), 900);
    });
    soundEngine.playMixUp();
    triggerReaction('oops', 1100);
    say(locale.teacherBar.resetDoneSpeech);
  }, [locale.teacherBar.resetDoneSpeech, say, scheduleTimer, setPartyState, triggerReaction]);

  const handleFixAll = useCallback(() => {
    soundEngine.ensure();
    setActiveChallenge(null);
    setChallengeFrozen(false);
    const allMap = createAllFixedMap();
    fixedRef.current = allMap;
    setFixed(allMap);
    soundEngine.playFix();
    triggerBounce();
    triggerReaction('celebrate', 1100);
    if (sphereRef.current) {
      const rect = sphereRef.current.getBoundingClientRect();
      fxRef.current?.spawnBurst(
        rect.left + rect.width * 0.5,
        rect.top + rect.height * 0.45,
        36
      );
    }
    setPartyState(true);
  }, [setPartyState, triggerBounce, triggerReaction]);

  /* ==================== ONBOARDING HANDLERS ==================== */

  const handleSelectLanguage = useCallback(
    (nextLang: StudyLanguage) => {
      soundEngine.ensure();
      soundEngine.playSparkle();
      setLanguage(nextLang);
      const nextLocale = getLocale(nextLang);

      // Hydrate saved progress for the selected language if present
      const saved =
        typeof window !== 'undefined'
          ? readSessionProgress(
              window.localStorage,
              editionConfig.storageKey,
              nextLang,
              nextLocale.defaultStudentNames
            )
          : null;

      if (saved && hasSavedProgress(saved)) {
        setFixed(saved.fixed);
        setActiveStudentIndex(saved.activeStudentIndex);
        setAwardedIndices(saved.awardedIndices);
        setParticipantCount(saved.participantCount);
        setAllStudentNames(saved.names);
      } else {
        setFixed(createInitialFixedMap());
        setActiveStudentIndex(0);
        setAwardedIndices([]);
        // Pre-populate friendly default names if the user has not customized storage yet
        try {
          if (!window.localStorage.getItem(editionConfig.storageKey)) {
            setAllStudentNames([...nextLocale.defaultStudentNames]);
          }
        } catch {
          setAllStudentNames([...nextLocale.defaultStudentNames]);
        }
      }

      // Warm static studio intro narration WAV in browser cache (zero API quota)
      void fetch(`/assets/audio/intro-${nextLang}.wav`, { cache: 'force-cache' }).catch(() => {});
      setScreen('setup');
    },
    [editionConfig.storageKey]
  );

  const handleGoHome = useCallback(() => {
    soundEngine.stopRing();
    soundEngine.stopPartyMusic();
    soundEngine.stopIntroVideoScore();
    soundEngine.stopSpeech();
    setPartyOn(false);
    setDanceFrozen(false);
    setChallengeFrozen(false);
    setActiveChallenge(null);
    setMedalsOpen(false);
    setHelpOpen(false);
    setAwardIndex(null);
    setPhotoMode(false);
    setScreen('setup');
  }, []);

  const handleResumeAdventure = useCallback(() => {
    const ctx = soundEngine.ensure();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    soundEngine.setLanguage(language);
    soundEngine.playSparkle();
    soundEngine.startFireplaceAmbience();
    setScreen('stage');
    triggerBounce();
    say(locale.hud.fluffGreeting);
  }, [language, locale.hud.fluffGreeting, say, triggerBounce]);

  const handleResetSavedProgress = useCallback(() => {
    soundEngine.ensure();
    setFixed(createInitialFixedMap());
    setActiveStudentIndex(0);
    setAwardedIndices([]);
    setPartyState(false, false);
    if (typeof window !== 'undefined') {
      clearSessionProgress(window.localStorage, editionConfig.storageKey, language);
    }
    soundEngine.playMixUp();
  }, [editionConfig.storageKey, language, setPartyState]);

  const handleChangeCount = useCallback(
    (nextCount: ParticipantCount) => {
      setParticipantCount(nextCount);
      persistRoster(editionConfig.storageKey, nextCount, allStudentNames);
    },
    [allStudentNames, editionConfig.storageKey]
  );

  const handleChangeStudentName = useCallback(
    (index: number, value: string) => {
      setAllStudentNames((prev) => {
        const next = [...prev];
        next[index] = value.slice(0, 28);
        persistRoster(editionConfig.storageKey, participantCount, next);
        return next;
      });
    },
    [editionConfig.storageKey, participantCount]
  );

  const handleStartCallFromSetup = useCallback(() => {
    soundEngine.ensure();
    soundEngine.setLanguage(language);
    setScreen('call');
    soundEngine.startRing();
  }, [language]);

  const handleAnswerAutoVideo = useCallback(() => {
    soundEngine.ensure();
    soundEngine.stopRing();
    soundEngine.startFireplaceAmbience();
    setScreen('video');
  }, []);

  const handleSkipVideoToStage = useCallback(() => {
    soundEngine.ensure();
    soundEngine.stopRing();
    soundEngine.playFix();
    soundEngine.startFireplaceAmbience();
    setScreen('stage');
    triggerBounce();
    say(locale.onboarding.incomingCallLine);
  }, [locale.onboarding.incomingCallLine, say, triggerBounce]);

  const handleFinishVideo = useCallback(() => {
    setScreen('stage');
    triggerBounce();
    soundEngine.playFix();
    say(locale.hud.fluffIntroVideoDone);
  }, [locale.hud.fluffIntroVideoDone, say, triggerBounce]);

  const handleShowCall = useCallback(() => {
    soundEngine.ensure();
    soundEngine.stopSpeech();
    setActiveChallenge(null);
    setPhotoMode(false);
    setScreen('call');
    soundEngine.startRing();
  }, []);

  const handleTickleFluff = useCallback(
    (clientX: number, clientY: number) => {
      soundEngine.ensure();
      soundEngine.playGiggle();
      triggerReaction('giggle', 850);
      fxRef.current?.spawnBurst(clientX, clientY, 18);
      const cheers = locale.hud.fluffCheers;
      const line = cheers[cheerIndexRef.current % cheers.length];
      cheerIndexRef.current += 1;
      say(line);
    },
    [locale.hud.fluffCheers, say, triggerReaction]
  );

  /* ==================== DIPLOMA CEREMONY HANDLERS ==================== */

  const handleAwardStudentByIndex = useCallback(
    (idx: number) => {
      soundEngine.ensure();
      setMedalsOpen(false);
      setAwardIndex(idx);
      setAwardedIndices((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
      const winner = formatWinnerDisplayName(students[idx] ?? '');
      soundEngine.playFanfare();
      fxRef.current?.spawnConfetti(95);
      fxRef.current?.launchFireworks(4);
      void soundEngine.speak(locale.diploma.diplomaSpeech(winner), {
        lang: language,
        mood: 'celebrate',
      });
    },
    [language, locale.diploma, students]
  );

  const handleAwardNextPupil = useCallback(() => {
    if (awardIndex === null) return;
    const nextIdx = awardIndex + 1;
    if (nextIdx >= students.length) {
      setAwardIndex(null);
      return;
    }
    handleAwardStudentByIndex(nextIdx);
  }, [awardIndex, handleAwardStudentByIndex, students.length]);

  const awardWinnerName =
    awardIndex !== null && awardIndex < students.length
      ? formatWinnerDisplayName(students[awardIndex])
      : null;

  const nextMedalPupilName =
    awardIndex !== null && awardIndex + 1 < students.length
      ? formatWinnerDisplayName(students[awardIndex + 1])
      : null;

  const handleToggleParty = useCallback(() => {
    soundEngine.ensure();
    if (partyOn) {
      setPartyState(false, false);
      say(locale.hud.fluffAllFixedSpeech);
    } else {
      setPartyState(true);
    }
  }, [locale.hud.fluffAllFixedSpeech, partyOn, say, setPartyState]);

  const handleToggleVoice = useCallback(() => {
    setVoiceEnabled((prev) => {
      const next = !prev;
      soundEngine.setVoiceEnabled(next);
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleNextStudentTurn = useCallback(() => {
    setActiveStudentIndex((prev) => advanceStudentTurn(prev, students.length));
  }, [students.length]);

  // Unified keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      if (e.key === 'Escape') {
        setHelpOpen(false);
        setMedalsOpen(false);
        setAwardIndex(null);
        setActiveChallenge(null);
        setChallengeFrozen(false);
        setPhotoMode(false);
        if (screen === 'video') {
          handleFinishVideo();
        }
        return;
      }

      if (screen === 'call') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          handleAnswerAutoVideo();
        }
        return;
      }

      if (screen !== 'stage') return;

      if (e.code === 'Space' && activeChallenge === null) {
        e.preventDefault();
        setPuppetHeld(true);
        return;
      }

      const itemKey = parseItemKey(e.key);
      if (itemKey !== null) {
        handleToggleItemDirect(itemKey);
        return;
      }

      const lower = e.key.toLowerCase();
      if (lower === 'm') {
        handleMixUpAll();
      } else if (lower === 'p') {
        handleToggleParty();
      } else if (lower === 'f') {
        handleToggleFreezeDance();
      } else if (lower === 'c') {
        handleShowCall();
      } else if (lower === 'v') {
        setActiveChallenge(null);
        setScreen('video');
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setPuppetHeld(false);
    };

    const clearHeld = () => setPuppetHeld(false);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearHeld);
    document.addEventListener('visibilitychange', clearHeld);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearHeld);
      document.removeEventListener('visibilitychange', clearHeld);
    };
  }, [
    activeChallenge,
    handleAnswerAutoVideo,
    handleFinishVideo,
    handleMixUpAll,
    handleShowCall,
    handleToggleFreezeDance,
    handleToggleItemDirect,
    handleToggleParty,
    screen,
  ]);

  const miniGameCommonProps: MiniGameCommonProps = {
    locale,
    students,
    activeStudentIndex,
    onSelectStudent: setActiveStudentIndex,
    onNextStudent: handleNextStudentTurn,
    onFluffSpeak: handleFluffMiniGameSpeak,
    onCompleteChallenge: () => {
      if (activeChallenge !== null) {
        handleCompleteChallenge(activeChallenge);
      }
    },
    onClose: () => {
      setChallengeFrozen(false);
      setActiveChallenge(null);
    },
    onSetFreezeEffect: setChallengeFrozen,
  };

  const activePupilName = getActiveStudentName(
    students,
    activeStudentIndex,
    locale.onboarding.participantSingular
  );

  const partyBannerLabel =
    language === 'es'
      ? '¡FELIZ AÑO NUEVO!'
      : language === 'pt'
        ? 'FELIZ ANO NOVO!'
        : 'HAPPY NEW YEAR!';

  const exitPhotoLabel =
    language === 'es'
      ? 'Salir de Foto (Esc)'
      : language === 'pt'
        ? 'Sair da Foto (Esc)'
        : 'Exit Photo Mode (Esc)';

  return (
    <div
      className="relative h-full w-full overflow-hidden"
      onClick={(e) => {
        if (
          screen === 'stage' &&
          !medalsOpen &&
          !helpOpen &&
          awardIndex === null &&
          activeChallenge === null
        ) {
          fxRef.current?.spawnBurst(e.clientX, e.clientY, 10);
        }
      }}
    >
      <CabinBackdrop
        skyFixed={fixed[6]}
        partyOn={partyOn && !danceFrozen}
        onToggleSky={() => handleOpenChallenge(6)}
      />

      <FxCanvas ref={fxRef} />
      <FlyingSwapProp flight={flight} />

      {/* Frost Vignette Overlay during Closing Freeze Dance */}
      {danceFrozen && screen === 'stage' && (
        <div
          data-testid="freeze-dance-overlay"
          className="pointer-events-none fixed inset-0 z-[28] border-[8px] border-sky-200/80 shadow-[inset_0_0_90px_rgba(125,211,252,0.6)] print:hidden"
        >
          <div className="animate-bubble-pop pointer-events-auto fixed top-4 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-full border-[3px] border-white bg-sky-500/95 px-7 py-2 text-white shadow-[0_14px_34px_rgba(0,0,0,0.5),0_0_32px_rgba(56,189,248,0.75)]">
            <Snowflake className="h-6 w-6 animate-spin" aria-hidden="true" />
            <span className="font-display text-2xl font-bold tracking-wider">
              {locale.teacherBar.freezeBtn}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleToggleFreezeDance();
              }}
              className="font-display ml-2 min-h-[34px] cursor-pointer rounded-full bg-white px-4 py-1 text-sm font-bold text-sky-950 hover:bg-sky-100"
            >
              {locale.teacherBar.danceBtn}
            </button>
          </div>
        </div>
      )}

      {/* Compact Stage Participant Turn Indicator */}
      {screen === 'stage' && !photoMode && activeChallenge === null && (
        <div
          data-testid="stage-turn-pill"
          onClick={(e) => e.stopPropagation()}
          className="fixed top-3 left-3 z-[30] flex items-center gap-2 rounded-2xl border border-amber-200/25 bg-[#170e0a]/94 px-3 py-1.5 shadow-[0_10px_24px_rgba(0,0,0,0.5)] print:hidden"
        >
          <Users className="h-4 w-4 text-teal-300" aria-hidden="true" />
          <span className="text-[11px] font-bold tracking-wide text-amber-200/80 uppercase">
            {locale.teacherBar.activeLabel}:
          </span>
          <span
            data-testid="active-pupil-name"
            className="font-display text-sm font-bold text-teal-200"
          >
            {activePupilName}
          </span>
          {students.length > 1 && (
            <button
              type="button"
              onClick={handleNextStudentTurn}
              aria-label={locale.teacherBar.nextTurn}
              className="inline-flex h-7 cursor-pointer items-center gap-0.5 rounded-lg border border-amber-300/35 bg-amber-400/20 px-2 text-[11px] font-bold text-amber-200 transition-colors hover:bg-amber-400/35"
            >
              <span>{locale.teacherBar.nextTurn}</span>
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {/* Photo Mode Exit Button */}
      {photoMode && screen === 'stage' && (
        <button
          type="button"
          data-testid="exit-photo-mode-btn"
          onClick={(e) => {
            e.stopPropagation();
            handleTogglePhotoMode();
          }}
          className="fixed right-3 bottom-3 z-[36] inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-amber-200/30 bg-[#170e0a]/92 px-3.5 py-1.5 text-xs font-bold text-amber-100 hover:bg-[#170e0a] print:hidden"
        >
          <Camera className="h-3.5 w-3.5 text-pink-300" aria-hidden="true" />
          <span>{exitPhotoLabel}</span>
        </button>
      )}

      {/* Party Mode Celebration Banner */}
      {partyOn && !danceFrozen && screen === 'stage' && activeChallenge === null && (
        <button
          type="button"
          data-testid="party-banner"
          onClick={(e) => {
            e.stopPropagation();
            fxRef.current?.launchFireworks(3);
            fxRef.current?.spawnConfetti(60);
          }}
          className="animate-bubble-pop font-display fixed top-3.5 left-1/2 z-30 flex -translate-x-1/2 cursor-pointer items-center gap-3 rounded-full border-[3px] border-amber-100 bg-gradient-to-r from-amber-500 via-rose-500 to-amber-500 px-7 py-2 text-[clamp(1.1rem,2.3vw,1.8rem)] font-bold tracking-wide text-white shadow-[0_14px_34px_rgba(0,0,0,0.5),0_0_30px_rgba(251,191,36,0.55)] transition-transform hover:scale-105 print:hidden"
        >
          <PartyPopper className="h-6 w-6 shrink-0" aria-hidden="true" />
          <span>{partyBannerLabel}</span>
          <Sparkles className="h-6 w-6 shrink-0" aria-hidden="true" />
        </button>
      )}

      {/* Main Interactive Stage */}
      <main
        className={`pointer-events-none relative z-20 flex h-full w-full flex-col items-center justify-center gap-2 px-3 pt-[60px] pb-[66px] transition-all duration-300 md:flex-row md:gap-[clamp(18px,5vw,76px)] md:px-[3vw] md:pt-[3vh] md:pb-[9.5vh] print:hidden ${
          activeChallenge !== null ? 'md:justify-end md:pr-[1.2vw]' : 'md:justify-center'
        }`}
      >
        <div
          className={
            activeChallenge !== null
              ? 'pointer-events-none opacity-20 transition-opacity duration-300'
              : 'transition-opacity duration-300'
          }
        >
          <MagicSnowGlobe
            fixed={fixed}
            partyOn={partyOn && !danceFrozen}
            shaking={shaking}
            onToggleItem={(id) => handleOpenChallenge(id)}
            sphereRef={sphereRef}
            snowmanRef={snowmanRef}
          />
        </div>

        <div className={activeChallenge !== null ? 'hidden md:block' : 'block'}>
          <FluffCharacter
            speechText={speechText}
            speechKey={speechKey}
            mood={mood}
            reaction={reaction}
            reactionKey={reactionKey}
            hasCarrotAndHat={!fixed[2]}
            bouncing={bouncing}
            isTalking={isTalking}
            frozen={isFluffFrozen}
            compact={activeChallenge !== null}
            onTickleFluff={handleTickleFluff}
            onClickCarrotHat={() => handleOpenChallenge(2)}
            characterRef={characterRef}
          />
        </div>
      </main>

      {/* Active Mini-Game Overlays */}
      {screen === 'stage' && activeChallenge === 1 && (
        <Challenge1TreeGame {...miniGameCommonProps} />
      )}
      {screen === 'stage' && activeChallenge === 2 && (
        <Challenge2SwapGame {...miniGameCommonProps} />
      )}
      {screen === 'stage' && activeChallenge === 3 && (
        <Challenge3PenguinsGame {...miniGameCommonProps} />
      )}
      {screen === 'stage' && activeChallenge === 4 && (
        <Challenge4CottageGame {...miniGameCommonProps} />
      )}
      {screen === 'stage' && activeChallenge === 5 && (
        <Challenge5SnowGame {...miniGameCommonProps} />
      )}
      {screen === 'stage' && activeChallenge === 6 && (
        <Challenge6LightsGame {...miniGameCommonProps} />
      )}

      {/* Teacher Control Bar */}
      {screen === 'stage' && !photoMode && (
        <TeacherControlBar
          locale={locale}
          fixed={fixed}
          activeChallenge={activeChallenge}
          partyOn={partyOn}
          danceFrozen={danceFrozen}
          puppetActive={puppetHeld}
          voiceEnabled={voiceEnabled}
          muted={muted}
          onGoHome={handleGoHome}
          onShowCall={handleShowCall}
          onOpenVideo={() => {
            setActiveChallenge(null);
            setScreen('video');
          }}
          onMixUpAll={handleMixUpAll}
          onFixAll={handleFixAll}
          onOpenChallenge={handleOpenChallenge}
          onToggleItemDirect={handleToggleItemDirect}
          onPuppetStart={() => setPuppetHeld(true)}
          onPuppetEnd={() => setPuppetHeld(false)}
          onOpenMedals={() => setMedalsOpen(true)}
          onToggleParty={handleToggleParty}
          onToggleFreezeDance={handleToggleFreezeDance}
          onTogglePhotoMode={handleTogglePhotoMode}
          onToggleVoice={handleToggleVoice}
          onToggleMute={handleToggleMute}
          onOpenHelp={() => setHelpOpen(true)}
        />
      )}

      {/* Onboarding Step 1 (Global Trilingual Mode Only): Language Selector */}
      {screen === 'language' && editionConfig.edition === 'global' && (
        <LanguageSelectorScreen
          selectedLanguage={language}
          onSelectLanguage={handleSelectLanguage}
        />
      )}

      {/* Onboarding Step 2: 1–4 Participants & Names Setup (with Auto-Saved Resume!) */}
      {screen === 'setup' && (
        <ParticipantsSetupScreen
          locale={locale}
          isSingleLanguageEdition={editionConfig.edition === 'single-language'}
          count={participantCount}
          names={allStudentNames}
          savedStarsCount={countFixedItems(fixed)}
          onChangeCount={handleChangeCount}
          onChangeName={handleChangeStudentName}
          onBackToLanguage={
            editionConfig.edition === 'global' ? () => setScreen('language') : undefined
          }
          onStartCall={handleStartCallFromSetup}
          onResumeAdventure={handleResumeAdventure}
          onResetSavedProgress={handleResetSavedProgress}
        />
      )}

      {/* Onboarding Step 3: Incoming Call (Auto-Launches Video with Preloaded Dubbed Audio!) */}
      <IncomingCallOverlay
        visible={screen === 'call'}
        locale={locale}
        onAnswerAutoVideo={handleAnswerAutoVideo}
        onSkipToGlobe={handleSkipVideoToStage}
        onGoHome={handleGoHome}
      />

      {/* Onboarding Step 4: Dubbed Intro Story Video */}
      <IntroVideoModal
        open={screen === 'video'}
        locale={locale}
        onFinish={handleFinishVideo}
        onGoHome={handleGoHome}
      />

      {/* End-of-Game 1-Year Study Diplomas Roster & Printable/Downloadable Celebration */}
      <StudentMedalsModal
        open={medalsOpen}
        locale={locale}
        students={students}
        awardedIndices={awardedIndices}
        onChangeStudent={handleChangeStudentName}
        onAwardStudent={handleAwardStudentByIndex}
        onClose={() => setMedalsOpen(false)}
      />

      <MedalCelebrationOverlay
        winnerName={awardWinnerName}
        locale={locale}
        nextPupilName={nextMedalPupilName}
        onNextPupil={handleAwardNextPupil}
        onClose={() => setAwardIndex(null)}
      />

      {/* Localized 60-Minute Guide Modal */}
      <TeacherHelpModal open={helpOpen} locale={locale} onClose={() => setHelpOpen(false)} />

      {/* Digital Kit Access Gate (PDF Buyers only; bypassed on Wife's ?mode=english Edition) */}
      {!showCreatorKit && needsAccessGate && !isAccessUnlocked && (
        <AccessCodeGate onSubmitCode={handleSubmitAccessCode} />
      )}

      {/* Private Creator Publishing Kit Hub (?creator=kit) */}
      {showCreatorKit && (
        <div className="fixed inset-0 z-[100] overflow-y-auto bg-slate-950">
          <CreatorKitHub
            onBackToGame={() => {
              setShowCreatorKit(false);
              if (typeof window !== 'undefined') {
                const url = new URL(window.location.href);
                url.searchParams.delete('creator');
                window.history.replaceState({}, '', `${url.pathname}${url.search}`);
              }
            }}
          />
        </div>
      )}
    </div>
  );
}
