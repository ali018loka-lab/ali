import type {
  CareerState,
  Club,
  ContinentId,
  FormationId,
  InboxMessage,
  League,
  LiveMatchState,
  MatchEvent,
  MatchResult,
  Player,
  PositionGroup,
  ScorerEntry,
  SponsorDeal,
  StandingRow,
  TacticalInstructions,
  TacticalMentality,
} from '../types/game';

export interface PitchSlot {
  label: string;
  group: PositionGroup;
  x: number; // percentage 0-100 (left to right)
  y: number; // percentage 0-100 (top=attack to bottom=GK)
}

export const FORMATIONS: Record<FormationId, PitchSlot[]> = {
  '4-3-3': [
    { label: 'GK', group: 'GK', x: 50, y: 89 },
    { label: 'LB', group: 'DEF', x: 16, y: 71 },
    { label: 'CB', group: 'DEF', x: 38, y: 74 },
    { label: 'CB', group: 'DEF', x: 62, y: 74 },
    { label: 'RB', group: 'DEF', x: 84, y: 71 },
    { label: 'CM', group: 'MID', x: 26, y: 49 },
    { label: 'CDM', group: 'MID', x: 50, y: 54 },
    { label: 'CM', group: 'MID', x: 74, y: 49 },
    { label: 'LW', group: 'FWD', x: 20, y: 23 },
    { label: 'ST', group: 'FWD', x: 50, y: 17 },
    { label: 'RW', group: 'FWD', x: 80, y: 23 },
  ],
  '4-4-2': [
    { label: 'GK', group: 'GK', x: 50, y: 89 },
    { label: 'LB', group: 'DEF', x: 16, y: 71 },
    { label: 'CB', group: 'DEF', x: 38, y: 74 },
    { label: 'CB', group: 'DEF', x: 62, y: 74 },
    { label: 'RB', group: 'DEF', x: 84, y: 71 },
    { label: 'LM', group: 'MID', x: 16, y: 46 },
    { label: 'CM', group: 'MID', x: 39, y: 50 },
    { label: 'CM', group: 'MID', x: 61, y: 50 },
    { label: 'RM', group: 'MID', x: 84, y: 46 },
    { label: 'ST', group: 'FWD', x: 36, y: 20 },
    { label: 'ST', group: 'FWD', x: 64, y: 20 },
  ],
  '4-2-3-1': [
    { label: 'GK', group: 'GK', x: 50, y: 89 },
    { label: 'LB', group: 'DEF', x: 16, y: 72 },
    { label: 'CB', group: 'DEF', x: 38, y: 75 },
    { label: 'CB', group: 'DEF', x: 62, y: 75 },
    { label: 'RB', group: 'DEF', x: 84, y: 72 },
    { label: 'CDM', group: 'MID', x: 36, y: 55 },
    { label: 'CDM', group: 'MID', x: 64, y: 55 },
    { label: 'LAM', group: 'MID', x: 22, y: 36 },
    { label: 'CAM', group: 'MID', x: 50, y: 35 },
    { label: 'RAM', group: 'MID', x: 78, y: 36 },
    { label: 'ST', group: 'FWD', x: 50, y: 17 },
  ],
  '3-5-2': [
    { label: 'GK', group: 'GK', x: 50, y: 89 },
    { label: 'CB', group: 'DEF', x: 26, y: 73 },
    { label: 'CB', group: 'DEF', x: 50, y: 75 },
    { label: 'CB', group: 'DEF', x: 74, y: 73 },
    { label: 'LM', group: 'MID', x: 14, y: 48 },
    { label: 'CDM', group: 'MID', x: 36, y: 54 },
    { label: 'CAM', group: 'MID', x: 50, y: 39 },
    { label: 'CDM', group: 'MID', x: 64, y: 54 },
    { label: 'RM', group: 'MID', x: 86, y: 48 },
    { label: 'ST', group: 'FWD', x: 36, y: 19 },
    { label: 'ST', group: 'FWD', x: 64, y: 19 },
  ],
  '5-3-2': [
    { label: 'GK', group: 'GK', x: 50, y: 89 },
    { label: 'LWB', group: 'DEF', x: 14, y: 65 },
    { label: 'CB', group: 'DEF', x: 32, y: 74 },
    { label: 'CB', group: 'DEF', x: 50, y: 76 },
    { label: 'CB', group: 'DEF', x: 68, y: 74 },
    { label: 'RWB', group: 'DEF', x: 86, y: 65 },
    { label: 'CM', group: 'MID', x: 29, y: 48 },
    { label: 'CM', group: 'MID', x: 50, y: 51 },
    { label: 'CM', group: 'MID', x: 71, y: 48 },
    { label: 'ST', group: 'FWD', x: 37, y: 20 },
    { label: 'ST', group: 'FWD', x: 63, y: 20 },
  ],
};

export const FORMATION_BONUSES: Record<FormationId, { att: number; mid: number; def: number }> = {
  '4-3-3': { att: 1.5, mid: 0.5, def: 0 },
  '4-4-2': { att: 1.0, mid: 0.8, def: 0.5 },
  '4-2-3-1': { att: 0.8, mid: 1.6, def: 0.4 },
  '3-5-2': { att: 0.8, mid: 2.0, def: -0.6 },
  '5-3-2': { att: -0.5, mid: 0, def: 2.2 },
};

export const MENTALITIES: {
  id: TacticalMentality;
  labelAr: string;
  descAr: string;
  attBonus: number;
  defBonus: number;
  possBonus: number;
}[] = [
  { id: 'defensive', labelAr: 'تكتل دفاعي', descAr: 'صلابة خلفية والاعتماد على المرتدات السريعة', attBonus: -1.8, defBonus: 2.8, possBonus: -5 },
  { id: 'balanced', labelAr: 'متوازن', descAr: 'توازن تكتيكي بين الخطوط الثلاثة', attBonus: 0, defBonus: 0, possBonus: 0 },
  { id: 'attacking', labelAr: 'هجومي كاسح', descAr: 'فتح اللعب والضغط المستمر على مرمى الخصم', attBonus: 2.8, defBonus: -1.6, possBonus: 4 },
  { id: 'gegenpress', labelAr: 'ضغط عالي (Gegenpress)', descAr: 'استخلاص فوري للكرة وإيقاع بدني مرتفع', attBonus: 3.3, defBonus: -1.2, possBonus: 7 },
];

export const SPONSOR_DEALS: SponsorDeal[] = [
  { id: 'sp-royal', nameAr: 'طيران القمة الملكي', bonusPerMatchM: 1.2, signingBonusM: 3.0, tierAr: 'راعٍ بلاتيني' },
  { id: 'sp-goldbank', nameAr: 'بنك النخبة الذهبي', bonusPerMatchM: 0.9, signingBonusM: 4.5, tierAr: 'راعٍ رئيسي' },
  { id: 'sp-energy', nameAr: 'تيتان للطاقة الرياضية', bonusPerMatchM: 1.5, signingBonusM: 1.5, tierAr: 'راعٍ هجومي' },
];

export const DEFAULT_INSTRUCTIONS: TacticalInstructions = {
  tempo: 'balanced',
  pressing: 'medium',
  width: 'balanced',
};

export function hydratePlayer(p: Player, idx = 0): Player {
  return {
    ...p,
    fitness: p.fitness ?? Math.max(82, 98 - (idx % 9)),
    morale: p.morale ?? Math.max(75, 92 - (idx % 12)),
    contractYears: p.contractYears ?? (1 + (idx % 4)),
    injuredRounds: p.injuredRounds ?? 0,
    transferStatus: p.transferStatus ?? 'none',
    goals: p.goals ?? 0,
    assists: p.assists ?? 0,
    potential: p.potential ?? Math.min(94, p.ovr + (p.age <= 22 ? 6 : 2)),
  };
}

export function selectBestXI(squad: Player[], formation: FormationId): string[] {
  const slots = FORMATIONS[formation];
  const healthy = squad.filter((p) => (p.injuredRounds ?? 0) === 0);
  const pool = healthy.length >= 11 ? healthy : squad;
  const sorted = [...pool].sort((a, b) => b.ovr - a.ovr);
  const picked = new Set<string>();
  const result: string[] = new Array(11).fill('');

  slots.forEach((slot, i) => {
    const candidate = sorted.find((p) => !picked.has(p.id) && p.posGroup === slot.group);
    if (candidate) {
      picked.add(candidate.id);
      result[i] = candidate.id;
    }
  });

  slots.forEach((_, i) => {
    if (!result[i]) {
      const candidate = sorted.find((p) => !picked.has(p.id));
      if (candidate) {
        picked.add(candidate.id);
        result[i] = candidate.id;
      }
    }
  });

  return result.filter(Boolean);
}

export function calcLineupRatings(squad: Player[], startingXIIds: string[]) {
  const xi = startingXIIds
    .map((id) => squad.find((p) => p.id === id))
    .filter((p): p is Player => Boolean(p));
  const pool = xi.length >= 11 ? xi : squad.slice(0, 11);
  if (!pool.length) return { ovr: 70, att: 70, mid: 70, def: 70 };

  const avg = (arr: Player[]) =>
    arr.length ? Math.round(arr.reduce((s, p) => s + p.ovr, 0) / arr.length) : 70;

  const ovr = avg(pool);
  const fwds = pool.filter((p) => p.posGroup === 'FWD');
  const mids = pool.filter((p) => p.posGroup === 'MID');
  const defs = pool.filter((p) => p.posGroup === 'DEF' || p.posGroup === 'GK');

  return {
    ovr,
    att: fwds.length ? avg(fwds) : ovr,
    mid: mids.length ? avg(mids) : ovr,
    def: defs.length ? avg(defs) : ovr,
  };
}

export function calcTeamChemistry(
  squad: Player[],
  startingXIIds: string[],
  formation: FormationId
): number {
  const slots = FORMATIONS[formation];
  let fitPoints = 0;
  let moraleSum = 0;
  let count = 0;

  slots.forEach((slot, idx) => {
    const player = squad.find((p) => p.id === startingXIIds[idx]);
    if (!player) return;
    count++;
    fitPoints += player.posGroup === slot.group ? 100 : 62;
    moraleSum += player.morale ?? 82;
  });

  if (!count) return 75;
  const posScore = fitPoints / count;
  const moraleScore = moraleSum / count;
  return Math.min(100, Math.max(45, Math.round(posScore * 0.65 + moraleScore * 0.35)));
}

export function generateYouthProspect(
  clubId: string,
  continent: ContinentId,
  seed: number
): Player {
  const namesByContinent: Record<ContinentId, string[]> = {
    europe: ['لوكاس مارتينيز', 'ماتيو فيراري', 'جوليان ويبر', 'أليكسندر نوفاك', 'ثيو لوران', 'هاري بنتلي'],
    africa: ['يوسف الشناوي', 'سفيان بن رحمة', 'أمين حارث', 'إسماعيل بن ناصر', 'كريم فؤاد', 'ياسين عياري'],
    asia: ['ريان القحطاني', 'سلطان الدوسري', 'فهد المولد', 'تاكومي ساتو', 'كيم مين-جاي', 'أكرم حسن'],
  };
  const natsByContinent: Record<ContinentId, string> = {
    europe: 'Spain',
    africa: 'Egypt',
    asia: 'Saudi Arabia',
  };
  const positions: { pos: string; group: PositionGroup }[] = [
    { pos: 'ST', group: 'FWD' },
    { pos: 'CAM', group: 'MID' },
    { pos: 'CM', group: 'MID' },
    { pos: 'RW', group: 'FWD' },
    { pos: 'CB', group: 'DEF' },
    { pos: 'GK', group: 'GK' },
  ];

  const pool = namesByContinent[continent];
  const pInfo = positions[seed % positions.length];
  const ovr = 64 + (seed % 9);
  const potential = Math.min(92, ovr + 12 + (seed % 8));
  const age = 16 + (seed % 3);

  return hydratePlayer({
    id: `youth-${clubId}-${seed}-${Date.now()}`,
    name: pool[seed % pool.length],
    ovr,
    pos: pInfo.pos,
    posGroup: pInfo.group,
    age,
    nat: natsByContinent[continent],
    pac: ovr + 6,
    sho: pInfo.group === 'FWD' ? ovr + 4 : ovr - 6,
    pas: pInfo.group === 'MID' ? ovr + 4 : ovr - 2,
    dri: ovr + 3,
    def: pInfo.group === 'DEF' ? ovr + 4 : 44,
    phy: ovr - 1,
    foot: seed % 3 === 0 ? 'Left' : 'Right',
    valueM: Math.round((1.5 + (ovr - 62) * 0.45) * 10) / 10,
    wageK: 4,
    potential,
  });
}

export function createInitialCareer(
  club: Club,
  league: League,
  managerName: string
): CareerState {
  const formation: FormationId = '4-3-3';
  const squad = club.players.map((p, idx) => hydratePlayer(p, idx));
  const startingXIIds = selectBestXI(squad, formation);
  const standings: StandingRow[] = league.clubs.map((c) => ({
    clubId: c.id,
    clubName: c.name,
    clubNameAr: c.nameAr,
    played: 0,
    won: 0,
    drawn: 0,
    lost: 0,
    gf: 0,
    ga: 0,
    points: 0,
  }));

  const initialYouth = [
    generateYouthProspect(club.id, league.continent, 11),
    generateYouthProspect(club.id, league.continent, 27),
    generateYouthProspect(club.id, league.continent, 43),
  ];

  const initialMessages: InboxMessage[] = [
    {
      id: 'msg-welcome',
      title: `مرحباً بك في ${club.nameAr}`,
      body: `مجلس الإدارة يضع ثقته في قيادتك الفنية لتحقيق مركز متقدم في ${league.nameAr}. الميزانية المرصودة للصفقات هي €${club.budgetM}M.`,
      round: 1,
      category: 'board',
      read: false,
    },
    {
      id: 'msg-academy',
      title: 'تقرير كشافي الأكاديمية',
      body: 'رصد الكشافون 3 مواهب واعدة في قطاع الناشئين جاهزة للمعاينة والتصعيد إلى الفريق الأول.',
      round: 1,
      category: 'academy',
      read: false,
    },
  ];

  return {
    clubId: club.id,
    leagueId: league.id,
    continent: league.continent,
    managerName: managerName.trim() || 'المدير الفني',
    budgetM: club.budgetM,
    formation,
    mentality: 'balanced',
    instructions: { ...DEFAULT_INSTRUCTIONS },
    startingXIIds,
    squad,
    round: 1,
    standings,
    history: [],
    lastRoundFixtures: [],
    boardConfidence: 78,
    fanConfidence: 80,
    stadiumLevel: 2,
    trainingLevel: 2,
    activeSponsorId: SPONSOR_DEALS[0].id,
    trainedRound: 0,
    scoutedYouth: initialYouth,
    messages: initialMessages,
    transferLog: [],
    financeLog: [
      {
        id: 'fin-init',
        labelAr: 'رصيد ميزانية الانتقالات الافتتاحي',
        amountM: club.budgetM,
        round: 1,
      },
    ],
    leagueScorers: [],
    preferredSpeed: 1,
    compactTables: false,
    lastUpdated: Date.now(),
  };
}

export function hydrateCareer(career: CareerState): CareerState {
  return {
    ...career,
    instructions: career.instructions ?? { ...DEFAULT_INSTRUCTIONS },
    squad: career.squad.map((p, idx) => hydratePlayer(p, idx)),
    boardConfidence: career.boardConfidence ?? 78,
    fanConfidence: career.fanConfidence ?? 80,
    stadiumLevel: career.stadiumLevel ?? 2,
    trainingLevel: career.trainingLevel ?? 2,
    activeSponsorId: career.activeSponsorId ?? SPONSOR_DEALS[0].id,
    trainedRound: career.trainedRound ?? 0,
    scoutedYouth:
      career.scoutedYouth ?? [
        generateYouthProspect(career.clubId, career.continent, 19),
        generateYouthProspect(career.clubId, career.continent, 31),
      ],
    messages: career.messages ?? [],
    transferLog: career.transferLog ?? [],
    financeLog: career.financeLog ?? [],
    leagueScorers: career.leagueScorers ?? [],
    preferredSpeed: career.preferredSpeed ?? 1,
    compactTables: career.compactTables ?? false,
  };
}

export function getNextOpponent(career: CareerState, league: League): Club {
  const rivals = league.clubs.filter((c) => c.id !== career.clubId);
  if (!rivals.length) return league.clubs[0];
  const idx = (career.round - 1) % rivals.length;
  return rivals[idx];
}

function sampleGoals(expected: number): number {
  let g = 0;
  const prob = Math.min(0.62, Math.max(0.08, expected / 5));
  for (let i = 0; i < 5; i++) {
    if (Math.random() < prob) g++;
  }
  return g;
}

export function createLiveMatch(career: CareerState, league: League): LiveMatchState {
  const userClub = league.clubs.find((c) => c.id === career.clubId) || league.clubs[0];
  const opponent = getNextOpponent(career, league);
  const isUserHome = career.round % 2 === 1;
  const ratings = calcLineupRatings(career.squad, career.startingXIIds);
  const ment = MENTALITIES.find((m) => m.id === career.mentality) || MENTALITIES[1];
  const fBonus = FORMATION_BONUSES[career.formation];

  const basePossDelta = Math.max(
    -16,
    Math.min(16, (ratings.mid + fBonus.mid - opponent.mid) * 1.4 + ment.possBonus)
  );
  const initialPossHome = isUserHome
    ? Math.round(50 + basePossDelta)
    : Math.round(50 - basePossDelta);

  return {
    round: career.round,
    userClubId: userClub.id,
    opponentId: opponent.id,
    homeClubId: isUserHome ? userClub.id : opponent.id,
    homeNameAr: isUserHome ? userClub.nameAr : opponent.nameAr,
    awayClubId: isUserHome ? opponent.id : userClub.id,
    awayNameAr: isUserHome ? opponent.nameAr : userClub.nameAr,
    isUserHome,
    minute: 1,
    homeGoals: 0,
    awayGoals: 0,
    shotsHome: 0,
    shotsAway: 0,
    shotsOnTargetHome: 0,
    shotsOnTargetAway: 0,
    possessionHome: initialPossHome,
    yellowHome: 0,
    yellowAway: 0,
    subsUsed: 0,
    maxSubs: 5,
    subbedInIds: [],
    events: [
      {
        minute: 1,
        type: 'tactic',
        teamSide: isUserHome ? 'home' : 'away',
        playerName: career.managerName,
        textAr: `صافرة البداية! انطلاق مباراة الجولة ${career.round} بين ${isUserHome ? userClub.nameAr : opponent.nameAr} و${isUserHome ? opponent.nameAr : userClub.nameAr}`,
      },
    ],
    status: 'running',
    speed: career.preferredSpeed ?? 1,
    committed: false,
  };
}

export function advanceLiveMatchMinute(
  live: LiveMatchState,
  career: CareerState,
  opponent: Club
): { nextLive: LiveMatchState; scored: boolean } {
  if (live.minute >= 90 || live.status !== 'running') {
    return { nextLive: { ...live, status: 'finished' }, scored: false };
  }

  const nextMinute = live.minute + 1;
  const ratings = calcLineupRatings(career.squad, career.startingXIIds);
  const ment = MENTALITIES.find((m) => m.id === career.mentality) || MENTALITIES[1];
  const fBonus = FORMATION_BONUSES[career.formation];
  const instr = career.instructions ?? DEFAULT_INSTRUCTIONS;
  const chemistry = calcTeamChemistry(career.squad, career.startingXIIds, career.formation);

  const chemBonus = (chemistry - 75) * 0.05;
  const tempoAtt = instr.tempo === 'fast' ? 1.1 : instr.tempo === 'slow' ? -0.6 : 0;
  const pressDef = instr.pressing === 'high' ? 0.9 : instr.pressing === 'low' ? 0.5 : 0;
  const subBoost = live.subbedInIds.length * 0.75;

  const userAttack = ratings.att + fBonus.att + ment.attBonus + tempoAtt + chemBonus + subBoost + (live.isUserHome ? 1.2 : 0);
  const userDef = ratings.def + fBonus.def + ment.defBonus + pressDef + chemBonus + (live.isUserHome ? 0.8 : 0);
  const userMid = ratings.mid + fBonus.mid + ment.possBonus * 0.4 + subBoost * 0.5;

  const oppAttack = opponent.att + (!live.isUserHome ? 1.0 : 0);
  const oppDef = opponent.def + (!live.isUserHome ? 0.6 : 0);
  const oppMid = opponent.mid;

  const targetUserPoss = Math.max(28, Math.min(72, Math.round(50 + (userMid - oppMid) * 1.35 + ment.possBonus)));
  const targetHomePoss = live.isUserHome ? targetUserPoss : 100 - targetUserPoss;
  const possessionHome = Math.round(live.possessionHome * 0.88 + targetHomePoss * 0.12);

  const userShotProb = Math.max(0.05, Math.min(0.25, 0.12 + (userAttack - oppDef) * 0.0055));
  const oppShotProb = Math.max(0.05, Math.min(0.24, 0.11 + (oppAttack - userDef) * 0.0055));

  const userSide: 'home' | 'away' = live.isUserHome ? 'home' : 'away';
  const oppSide: 'home' | 'away' = live.isUserHome ? 'away' : 'home';

  const userPool = career.startingXIIds
    .map((id) => career.squad.find((p) => p.id === id))
    .filter((p): p is Player => Boolean(p))
    .filter((p) => p.posGroup !== 'GK');
  const oppPool = opponent.players.filter((p) => p.posGroup === 'FWD' || p.posGroup === 'MID');

  const pickPlayer = (pool: Player[], fallback: string) => {
    if (!pool.length) return fallback;
    const weighted = pool.filter((p) => live.subbedInIds.includes(p.id) || p.posGroup === 'FWD');
    const source = weighted.length && Math.random() < 0.65 ? weighted : pool;
    return source[Math.floor(Math.random() * Math.min(6, source.length))].name;
  };

  const userGK =
    career.startingXIIds
      .map((id) => career.squad.find((p) => p.id === id))
      .find((p) => p?.posGroup === 'GK')?.name || 'حارس المرمى';
  const oppGK = opponent.players.find((p) => p.posGroup === 'GK')?.name || `حارس ${opponent.nameAr}`;

  const newEvents: MatchEvent[] = [];
  let homeGoals = live.homeGoals;
  let awayGoals = live.awayGoals;
  let shotsHome = live.shotsHome;
  let shotsAway = live.shotsAway;
  let shotsOnTargetHome = live.shotsOnTargetHome;
  let shotsOnTargetAway = live.shotsOnTargetAway;
  let yellowHome = live.yellowHome;
  let yellowAway = live.yellowAway;
  let scored = false;

  if (Math.random() < userShotProb) {
    if (live.isUserHome) shotsHome++;
    else shotsAway++;

    const shooter = pickPlayer(userPool, live.isUserHome ? live.homeNameAr : live.awayNameAr);
    const onTarget = Math.random() < 0.46;
    if (onTarget) {
      if (live.isUserHome) shotsOnTargetHome++;
      else shotsOnTargetAway++;

      const goalChance = Math.max(0.14, Math.min(0.42, 0.24 + (userAttack - oppDef) * 0.009));
      if (Math.random() < goalChance) {
        scored = true;
        if (live.isUserHome) homeGoals++;
        else awayGoals++;
        newEvents.push({
          minute: nextMinute,
          type: 'goal',
          teamSide: userSide,
          playerName: shooter,
          textAr: `هدف رائع! ${shooter} يودع الكرة في الشباك لصالح ${live.isUserHome ? live.homeNameAr : live.awayNameAr}`,
        });
      } else {
        newEvents.push({
          minute: nextMinute,
          type: 'save',
          teamSide: oppSide,
          playerName: oppGK,
          textAr: `فرصة خطيرة عبر ${shooter} يتصدى لها الحارس ${oppGK} ببراعة!`,
        });
      }
    } else if (Math.random() < 0.38) {
      newEvents.push({
        minute: nextMinute,
        type: 'chance',
        teamSide: userSide,
        playerName: shooter,
        textAr: `تسديدة قوية من ${shooter} تمر بجوار القائم بقليل`,
      });
    }
  }

  if (Math.random() < oppShotProb) {
    if (live.isUserHome) shotsAway++;
    else shotsHome++;

    const oppShooter = pickPlayer(oppPool, opponent.nameAr);
    const onTarget = Math.random() < 0.44;
    if (onTarget) {
      if (live.isUserHome) shotsOnTargetAway++;
      else shotsOnTargetHome++;

      const goalChance = Math.max(0.14, Math.min(0.40, 0.22 + (oppAttack - userDef) * 0.009));
      if (Math.random() < goalChance) {
        scored = true;
        if (live.isUserHome) awayGoals++;
        else homeGoals++;
        newEvents.push({
          minute: nextMinute,
          type: 'goal',
          teamSide: oppSide,
          playerName: oppShooter,
          textAr: `هدف للمنافس! ${oppShooter} يسجل لصالح ${opponent.nameAr}`,
        });
      } else {
        newEvents.push({
          minute: nextMinute,
          type: 'save',
          teamSide: userSide,
          playerName: userGK,
          textAr: `تصدٍّ حاسم من حارسك ${userGK} أمام تسديدة ${oppShooter}!`,
        });
      }
    } else if (Math.random() < 0.30) {
      newEvents.push({
        minute: nextMinute,
        type: 'chance',
        teamSide: oppSide,
        playerName: oppShooter,
        textAr: `محاولة خطيرة لـ ${opponent.nameAr} عبر ${oppShooter} تعلو العارضة`,
      });
    }
  }

  const cardProb = career.mentality === 'gegenpress' || instr.pressing === 'high' ? 0.026 : 0.017;
  if (Math.random() < cardProb) {
    const isUserCard = Math.random() < 0.52;
    if (isUserCard) {
      yellowHome += live.isUserHome ? 1 : 0;
      yellowAway += live.isUserHome ? 0 : 1;
      const offender = pickPlayer(userPool, 'لاعب الوسط');
      newEvents.push({
        minute: nextMinute,
        type: 'yellow',
        teamSide: userSide,
        playerName: offender,
        textAr: `بطاقة صفراء على ${offender} بعد تدخل تكتيكي في وسط الملعب`,
      });
    } else {
      yellowHome += live.isUserHome ? 0 : 1;
      yellowAway += live.isUserHome ? 1 : 0;
      const offender = pickPlayer(oppPool, `مدافع ${opponent.nameAr}`);
      newEvents.push({
        minute: nextMinute,
        type: 'yellow',
        teamSide: oppSide,
        playerName: offender,
        textAr: `إنذار أصفر لـ ${offender} لاعب ${opponent.nameAr}`,
      });
    }
  }

  const finished = nextMinute >= 90;
  if (finished) {
    newEvents.push({
      minute: 90,
      type: 'tactic',
      teamSide: userSide,
      playerName: career.managerName,
      textAr: `صافرة النهاية! ${live.homeNameAr} ${homeGoals} - ${awayGoals} ${live.awayNameAr}`,
    });
  }

  return {
    scored,
    nextLive: {
      ...live,
      minute: nextMinute,
      homeGoals,
      awayGoals,
      shotsHome,
      shotsAway,
      shotsOnTargetHome,
      shotsOnTargetAway,
      possessionHome,
      yellowHome,
      yellowAway,
      events: [...live.events, ...newEvents],
      status: finished ? 'finished' : 'running',
    },
  };
}

export function commitLiveMatchToCareer(
  live: LiveMatchState,
  career: CareerState,
  league: League
): CareerState {
  if (live.committed) return career;

  const userClub = league.clubs.find((c) => c.id === career.clubId) || league.clubs[0];
  const result: MatchResult = {
    id: `res-${live.round}-${Date.now()}`,
    round: live.round,
    homeClubId: live.homeClubId,
    homeNameAr: live.homeNameAr,
    awayClubId: live.awayClubId,
    awayNameAr: live.awayNameAr,
    homeGoals: live.homeGoals,
    awayGoals: live.awayGoals,
    events: live.events,
    possessionHome: live.possessionHome,
    shotsHome: live.shotsHome,
    shotsAway: live.shotsAway,
  };

  const standings = career.standings.map((row) => ({ ...row }));
  const applyMatch = (idA: string, idB: string, gA: number, gB: number) => {
    const rA = standings.find((r) => r.clubId === idA);
    const rB = standings.find((r) => r.clubId === idB);
    if (!rA || !rB) return;
    rA.played += 1;
    rB.played += 1;
    rA.gf += gA;
    rA.ga += gB;
    rB.gf += gB;
    rB.ga += gA;
    if (gA > gB) {
      rA.won += 1;
      rA.points += 3;
      rB.lost += 1;
    } else if (gB > gA) {
      rB.won += 1;
      rB.points += 3;
      rA.lost += 1;
    } else {
      rA.drawn += 1;
      rB.drawn += 1;
      rA.points += 1;
      rB.points += 1;
    }
  };

  applyMatch(result.homeClubId, result.awayClubId, live.homeGoals, live.awayGoals);

  const otherClubs = league.clubs.filter(
    (c) => c.id !== live.userClubId && c.id !== live.opponentId
  );
  const rotated = [...otherClubs];
  if (rotated.length > 2) {
    const shift = (live.round - 1) % rotated.length;
    const head = rotated.splice(0, shift);
    rotated.push(...head);
  }

  const scorersMap = new Map<string, ScorerEntry>(
    (career.leagueScorers ?? []).map((s) => [s.playerId, { ...s }])
  );

  // Attribute user goalscorers & assists from live events
  const userSide: 'home' | 'away' = live.isUserHome ? 'home' : 'away';
  const userGoalEvents = live.events.filter((e) => e.type === 'goal' && e.teamSide === userSide);
  const updatedSquad = career.squad.map((p) => {
    const scoredCount = userGoalEvents.filter((e) => e.playerName === p.name).length;
    const isStarter = career.startingXIIds.includes(p.id);
    const prevInj = p.injuredRounds ?? 0;
    const nextInj = prevInj > 0 ? prevInj - 1 : 0;
    const nextFit = isStarter
      ? Math.max(66, (p.fitness ?? 90) - (5 + Math.floor(Math.random() * 6)))
      : Math.min(100, (p.fitness ?? 88) + 8);
    const nextMorale = Math.min(
      100,
      Math.max(55, (p.morale ?? 82) + (live.homeGoals === live.awayGoals ? 0 : (live.isUserHome ? live.homeGoals > live.awayGoals : live.awayGoals > live.homeGoals) ? 3 : -2))
    );

    if (scoredCount > 0) {
      const existing = scorersMap.get(p.id);
      scorersMap.set(p.id, {
        playerId: p.id,
        playerName: p.name,
        clubNameAr: userClub.nameAr,
        goals: (existing?.goals ?? 0) + scoredCount,
        assists: existing?.assists ?? 0,
      });
    }

    return {
      ...p,
      goals: (p.goals ?? 0) + scoredCount,
      fitness: nextFit,
      morale: nextMorale,
      injuredRounds: nextInj,
    };
  });

  // Add realistic assists for user goals
  const assistCandidates = updatedSquad.filter((p) => career.startingXIIds.includes(p.id) && p.posGroup !== 'GK');
  for (let i = 0; i < userGoalEvents.length && assistCandidates.length > 0; i++) {
    const assister = assistCandidates[Math.floor(Math.random() * Math.min(5, assistCandidates.length))];
    assister.assists = (assister.assists ?? 0) + 1;
    const ex = scorersMap.get(assister.id);
    scorersMap.set(assister.id, {
      playerId: assister.id,
      playerName: assister.name,
      clubNameAr: userClub.nameAr,
      goals: ex?.goals ?? 0,
      assists: (ex?.assists ?? 0) + 1,
    });
  }

  const roundFixtures: MatchResult[] = [result];
  for (let i = 0; i + 1 < rotated.length; i += 2) {
    const c1 = rotated[i];
    const c2 = rotated[i + 1];
    const g1 = sampleGoals(Math.max(0.45, 1.3 + (c1.ovr - c2.ovr) * 0.065));
    const g2 = sampleGoals(Math.max(0.45, 1.2 + (c2.ovr - c1.ovr) * 0.065));
    applyMatch(c1.id, c2.id, g1, g2);

    // Track AI league top scorers
    const recordAIGoals = (club: Club, goals: number) => {
      const pool = club.players.filter((p) => p.posGroup === 'FWD' || p.posGroup === 'MID');
      for (let g = 0; g < goals && pool.length > 0; g++) {
        const sc = pool[Math.floor(Math.random() * Math.min(4, pool.length))];
        const ex = scorersMap.get(sc.id);
        scorersMap.set(sc.id, {
          playerId: sc.id,
          playerName: sc.name,
          clubNameAr: club.nameAr,
          goals: (ex?.goals ?? 0) + 1,
          assists: ex?.assists ?? 0,
        });
      }
    };
    recordAIGoals(c1, g1);
    recordAIGoals(c2, g2);

    roundFixtures.push({
      id: `res-${live.round}-${c1.id}-${c2.id}`,
      round: live.round,
      homeClubId: c1.id,
      homeNameAr: c1.nameAr,
      awayClubId: c2.id,
      awayNameAr: c2.nameAr,
      homeGoals: g1,
      awayGoals: g2,
      events: [],
      possessionHome: 50,
      shotsHome: g1 * 3 + 4,
      shotsAway: g2 * 3 + 4,
    });
  }

  standings.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const gdB = b.gf - b.ga;
    const gdA = a.gf - a.ga;
    if (gdB !== gdA) return gdB - gdA;
    return b.gf - a.gf;
  });

  const userGoals = live.isUserHome ? live.homeGoals : live.awayGoals;
  const oppGoals = live.isUserHome ? live.awayGoals : live.homeGoals;
  const userWon = userGoals > oppGoals;
  const userDrew = userGoals === oppGoals;

  const sponsor = SPONSOR_DEALS.find((s) => s.id === career.activeSponsorId) || SPONSOR_DEALS[0];
  const stadiumBonus = (career.stadiumLevel ?? 2) * 0.45;
  const prizeM = (userWon ? 1.5 : userDrew ? 0.6 : 0.2) + sponsor.bonusPerMatchM + stadiumBonus;
  const wageBillM = Math.round((updatedSquad.reduce((s, p) => s + p.wageK, 0) / 1000) * 10) / 10;
  const netMatchFinance = Math.round((prizeM - wageBillM) * 10) / 10;

  const nextBoard = Math.min(100, Math.max(25, (career.boardConfidence ?? 78) + (userWon ? 4 : userDrew ? 1 : -3)));
  const nextFans = Math.min(100, Math.max(25, (career.fanConfidence ?? 80) + (userWon ? 5 : userDrew ? 0 : -4)));

  const matchMsg: InboxMessage = {
    id: `msg-r${live.round}-${Date.now()}`,
    title: `تقرير الجولة ${live.round}: ${live.homeNameAr} ${live.homeGoals} - ${live.awayGoals} ${live.awayNameAr}`,
    body: `عوائد المباراة والرعاة: +€${prizeM.toFixed(1)}M · رواتب الأسبوع: -€${wageBillM.toFixed(1)}M`,
    round: live.round,
    category: 'match',
    read: false,
  };

  return {
    ...career,
    round: career.round + 1,
    squad: updatedSquad,
    budgetM: Math.max(0, Math.round((career.budgetM + netMatchFinance) * 10) / 10),
    standings,
    history: [result, ...career.history].slice(0, 25),
    lastRoundFixtures: roundFixtures,
    boardConfidence: nextBoard,
    fanConfidence: nextFans,
    messages: [matchMsg, ...(career.messages ?? [])].slice(0, 18),
    financeLog: [
      {
        id: `fin-r${live.round}-inc`,
        labelAr: `إيرادات الجولة ${live.round} (${sponsor.nameAr} + التذاكر)`,
        amountM: Math.round(prizeM * 10) / 10,
        round: live.round,
      },
      {
        id: `fin-r${live.round}-wage`,
        labelAr: `رواتب لاعبي الفريق — الجولة ${live.round}`,
        amountM: -wageBillM,
        round: live.round,
      },
      ...(career.financeLog ?? []),
    ].slice(0, 30),
    leagueScorers: Array.from(scorersMap.values())
      .sort((a, b) => b.goals - a.goals || b.assists - a.assists)
      .slice(0, 30),
    lastUpdated: Date.now(),
  };
}

export function getPosGroupLabelAr(group: PositionGroup): string {
  switch (group) {
    case 'GK':
      return 'حراسة المرمى';
    case 'DEF':
      return 'خط الدفاع';
    case 'MID':
      return 'خط الوسط';
    case 'FWD':
      return 'خط الهجوم';
  }
}
