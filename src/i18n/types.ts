import type {
  BulbColor,
  ChallengeId,
  DetectiveCardId,
  GuideStepId,
  PenguinActionId,
  ScavengerMissionId,
  SillyTreeItemId,
  ToyId,
  TreeColorId,
} from '../types/snowGlobe';

export type StudyLanguage = 'es' | 'pt' | 'en';

export type AppEdition = 'global' | 'single-language';

export interface EditionConfig {
  edition: AppEdition;
  lockedLanguage: StudyLanguage | null;
  initialLanguage: StudyLanguage;
  hasExplicitLanguageParam?: boolean;
  storageKey: string;
}

export interface LanguageOptionMeta {
  id: StudyLanguage;
  nativeName: string;
  regionLabel: string;
  tagline: string;
  flagCode: 'LATAM' | 'BR' | 'UK';
  bcp47: 'es-419' | 'pt-BR' | 'en-GB';
  accentColor: string;
}

export interface ChallengeLocaleCopy {
  id: ChallengeId;
  shortTitle: string;
  title: string;
  panelTitle: string;
  panelSubtitle: string;
  topic: string;
  brokenPrompt: string;
  spokenPhrase: string;
  fixCelebration: string;
  teacherCue: string;
  fixButtonLabel: string;
  zoomTip: string;
}

export interface DetectiveCardCopy {
  id: DetectiveCardId;
  prompt: string;
  correction: string;
  affirmation: string;
  answer: 'yes' | 'no';
}

export interface GuideStepCopy {
  id: GuideStepId;
  wrongPrompt: string;
  correctBodyPart: string;
  fixedFeedback: string;
}

export interface PenguinActionCopy {
  id: PenguinActionId;
  label: string;
  mimeCue: string;
  chant: (count: number) => string;
  summary: (count: number) => string;
}

export interface ScavengerMissionCopy {
  id: ScavengerMissionId;
  title: string;
  prompt: string;
  example: string;
}

export interface BlowRoundCopy {
  step: 1 | 2 | 3;
  label: string;
  prompt: string;
  chant: string;
}

export interface LightLevelCopy {
  level: 1 | 2 | 3 | 4;
  title: string;
  bossLabel: string;
  leadText: (pupilName: string, totalPupils: number) => string;
}

export interface CanonicalVoiceMap {
  greatJob: string;
  wrongTry: string;
  spin: string;
  freeze: string;
  closeEyes: string;
  openEyes: string;
  star: string;
  snow: string;
  fluffWrong: string;
  lightsFixed: string;
  treeFixed: string;
  snowmanFixed: string;
  penguinsFixed: string;
  cottageFixed: string;
  weatherFixed: string;
  welcomeStage: string;
  allFixed: string;
}

export interface LocaleBundle {
  lang: StudyLanguage;
  bcp47: 'es-419' | 'pt-BR' | 'en-GB';
  languageDisplayName: string;
  defaultStudentNames: [string, string, string, string];
  onboarding: {
    brandKicker: string;
    languageTitle: string;
    languageSubtitle: string;
    startLanguageCta: string;
    setupKicker: string;
    setupTitle: string;
    setupSubtitle: string;
    participantsLabel: string;
    participantSingular: string;
    participantPlural: string;
    namePlaceholder: (index: number) => string;
    callFluffCta: string;
    changeLanguageBack: string;
    englishEditionBadge: string;
    incomingCallBadge: string;
    incomingCallTitle: string;
    incomingCallSubtitle: string;
    incomingCallLine: string;
    answerCallCta: string;
    skipVideoLink: string;
    audioPreparingHint: string;
    videoTitle: string;
    videoSubtitle: string;
    videoReplayCta: string;
    videoEnterGlobeCta: string;
    videoTapAudioCta: string;
    videoSkipCta: string;
    videoBeats: [
      { atSec: number; caption: string; speech: string },
      { atSec: number; caption: string; speech: string },
      { atSec: number; caption: string; speech: string },
    ];
  };
  hud: {
    starsProgress: (fixed: number, total: number) => string;
    activeTurn: (name: string) => string;
    clickNextHint: string;
    clickFluffHint: string;
    allFixedBanner: string;
    fluffGreeting: string;
    fluffAllFixedSpeech: string;
    fluffIntroVideoDone: string;
    fluffFreezeSpeech: string;
    fluffDanceSpeech: string;
    fluffCheers: string[];
    fluffIdleName: string;
    fluffTapAria: string;
  };
  teacherBar: {
    challengePrefix: (n: number) => string;
    activeLabel: string;
    nextTurn: string;
    freezeBtn: string;
    danceBtn: string;
    diplomasBtn: string;
    medalsTitle: string;
    callBtn: string;
    videoBtn: string;
    guideBtn: string;
    musicOn: string;
    musicOff: string;
    voiceOn: string;
    voiceOff: string;
    resetBtn: string;
    resetDoneSpeech: string;
    challengeOpenSpeech: (title: string) => string;
    nextTurnSpeech: (name: string) => string;
  };
  shell: {
    phaseLabel: (phase: string) => string;
    pupilTurnLabel: string;
    nextPupilBtn: string;
    repeatVoiceBtn: string;
    closeBtn: string;
    fluffSays: string;
  };
  challenges: Record<ChallengeId, ChallengeLocaleCopy>;
  challenge1: {
    phaseATitle: string;
    phaseBTitle: string;
    phaseAInstruction: string;
    phaseBInstruction: string;
    removedCount: (done: number, total: number) => string;
    turnsCount: (done: number, total: number) => string;
    step1RollDice: string;
    step2PickColour: string;
    rollDiceBtn: string;
    rollingBtn: string;
    sayOrderLabel: string;
    placeBaublesBtn: (count: number) => string;
    waitingRollHint: string;
    byeSpeech: (label: string) => string;
    phaseADoneSpeech: string;
    baublesPlacedSpeech: (order: string) => string;
    starPrompt: string;
    starChant: string;
    starButton: string;
    sillyItems: Record<SillyTreeItemId, { label: string; countWord: string }>;
    colors: Record<TreeColorId, { name: string }>;
    formatTreeOrder: (count: number, colorId: TreeColorId) => string;
  };
  challenge2: {
    phaseATitle: string;
    phaseBTitle: string;
    phaseAInstruction: string;
    phaseBInstruction: string;
    cardProgress: (current: number, total: number) => string;
    yesBtn: string;
    noBtn: string;
    correctBadge: string;
    tryAgainBadge: string;
    correctionLabel: string;
    confirmationLabel: string;
    nextCardBtn: string;
    goToPhaseBBtn: string;
    cards: DetectiveCardCopy[];
    guideSteps: GuideStepCopy[];
    guideWrongSayNo: string;
    guidePointPrompt: (bodyPart: string) => string;
    guideFixBtn: (bodyPart: string) => string;
    phaseCompletePrompt: string;
    flyToSnowmanBtn: string;
    yesSpeech: string;
    noCorrectionSpeech: (correction: string) => string;
    tryAgainSpeech: string;
    phaseBDoneSpeech: string;
  };
  challenge3: {
    phaseATitle: string;
    phaseBTitle: string;
    phaseAInstruction: string;
    phaseBInstruction: string;
    warmUpProgress: (done: number, total: number) => string;
    startWheelBtn: string;
    spinsProgress: (done: number, total: number) => string;
    step1Spin: string;
    step2PickNumber: string;
    spinBtn: string;
    spinningBtn: string;
    freezeBtn: string;
    unfreezeBtn: string;
    frozenTitle: string;
    frozenSubtitle: string;
    roundDoneBtn: string;
    winterPrompt: string;
    winterChant: string;
    winterBtn: string;
    actions: Record<PenguinActionId, PenguinActionCopy>;
    freezeSpeech: string;
    unfreezeSpeech: string;
    phaseADoneSpeech: string;
  };
  challenge4: {
    phaseATitle: string;
    phaseBTitle: string;
    phaseAInstruction: string;
    phaseBInstruction: string;
    foundProgress: (found: number, total: number) => string;
    torchMoveHint: string;
    allFoundBanner: string;
    startMemoryBtn: string;
    roundProgress: (round: number, total: number) => string;
    closeEyesBtn: string;
    revealBtn: string;
    nextRoundBtn: string;
    askMissingPrompt: string;
    chooseMissingHint: string;
    correctMissingFeedback: (toyName: string) => string;
    wrongMissingFeedback: (toyName: string) => string;
    revealedMissingFeedback: (toyName: string) => string;
    cottageFlipPrompt: string;
    cottageFlipChant: string;
    cottageFlipBtn: string;
    foundSpeech: (toyName: string) => string;
    phaseADoneSpeech: string;
    closeEyesSpeech: string;
    openEyesSpeech: string;
    toys: Record<ToyId, string>;
  };
  challenge5: {
    phaseATitle: string;
    phaseBTitle: string;
    phaseAInstruction: string;
    phaseBInstruction: string;
    snowPowerLabel: string;
    missionProgress: (current: number, total: number) => string;
    exampleLabel: string;
    everyoneShowedBtn: string;
    goToBlowBtn: string;
    blowRoundProgress: (step: number, total: number) => string;
    holdToBlowBtn: string;
    blowingNowBtn: string;
    micEnableBtn: string;
    micActiveBtn: string;
    micUnavailableMsg: string;
    roundCompleteBtn: string;
    makeSnowBtn: string;
    snowReadyPrompt: string;
    missions: ScavengerMissionCopy[];
    blowRounds: BlowRoundCopy[];
    missionDoneSpeech: (power: number) => string;
    blowReadySpeech: string;
    blowStepDoneSpeech: string;
  };
  challenge6: {
    phaseATitle: string;
    phaseBTitle: string;
    phaseAInstruction: string;
    phaseBInstruction: string;
    checkedProgress: (done: number, total: number) => string;
    startSequencesBtn: string;
    levelProgress: (level: number, total: number) => string;
    watchSequenceBtn: string;
    watchingLabel: string;
    yourTurnLabel: string;
    fluffMistakeBanner: (wrongColorName: string) => string;
    fluffMistakeTip: string;
    clickedWrongFluffFeedback: (wrongColorName: string) => string;
    wrongBulbFeedback: string;
    levelClearBanner: string;
    nextLevelBtn: string;
    finalLightsPrompt: string;
    finalLightsBtn: string;
    bulbs: Record<BulbColor, string>;
    levels: LightLevelCopy[];
    bulbCheckSpeech: (colorName: string) => string;
    fluffMistakeSpeech: (wrongColorName: string) => string;
    levelClearSpeech: string;
  };
  diploma: {
    rosterModalTitle: string;
    rosterModalSubtitle: string;
    awardDiplomaBtn: string;
    awardedBadge: string;
    closeBtn: string;
    celebrationKicker: string;
    certificateTitle: string;
    certificateSubtitle: string;
    awardedToLabel: string;
    heroBadgeLabel: string;
    achievementLine: (languageDisplayName: string) => string;
    closingPhrasePrompt: string;
    closingPhrase: string;
    signatureLine: string;
    starsEarnedLabel: string;
    downloadPhotoBtn: string;
    downloadingBtn: string;
    downloadedToast: string;
    printBtn: string;
    nextStudentBtn: (name: string) => string;
    allAwardedDoneBtn: string;
    diplomaSpeech: (name: string) => string;
    dateLocale: string;
  };
  guideModal: {
    title: string;
    subtitle: string;
    closeBtn: string;
    sessionPlanTitle: string;
    blocks: Array<{ time: string; title: string; detail: string }>;
    challengesHeader: string;
    editionTipTitle: string;
    editionTipBody: string;
  };
  canonicalVoices: CanonicalVoiceMap;
}
