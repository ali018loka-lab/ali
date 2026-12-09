export type ContinentId = 'europe' | 'africa' | 'asia';

export type PositionGroup = 'GK' | 'DEF' | 'MID' | 'FWD';

export interface Player {
  id: string;
  name: string;
  ovr: number;
  pos: string;
  posGroup: PositionGroup;
  age: number;
  nat: string;
  pac: number;
  sho: number;
  pas: number;
  dri: number;
  def: number;
  phy: number;
  foot?: string;
  valueM: number; // Market value in € Millions
  wageK: number;  // Weekly wage in € Thousands
  // Dynamic career simulation attributes (optional on static DB, hydrated in career)
  fitness?: number;       // 0-100
  morale?: number;        // 0-100
  contractYears?: number; // 1-5
  injuredRounds?: number; // 0 if healthy
  transferStatus?: 'none' | 'sell' | 'loan';
  goals?: number;
  assists?: number;
  potential?: number;
}

export interface Club {
  id: string;
  name: string;
  nameAr: string;
  shortName: string;
  leagueId: string;
  continent: ContinentId;
  ovr: number;
  att: number;
  mid: number;
  def: number;
  budgetM: number; // Transfer budget in € Millions
  primaryColor: string;
  secondaryColor: string;
  players: Player[];
}

export interface League {
  id: string;
  name: string;
  nameAr: string;
  countryAr: string;
  continent: ContinentId;
  tier: number;
  clubs: Club[];
}

export interface DatabasePayload {
  leagues: League[];
  freeAgents: Player[];
}

export type FormationId = '4-3-3' | '4-4-2' | '4-2-3-1' | '3-5-2' | '5-3-2';
export type TacticalMentality = 'defensive' | 'balanced' | 'attacking' | 'gegenpress';
export type TacticalTempo = 'slow' | 'balanced' | 'fast';
export type TacticalPressing = 'low' | 'medium' | 'high';
export type TacticalWidth = 'narrow' | 'balanced' | 'wide';

export interface TacticalInstructions {
  tempo: TacticalTempo;
  pressing: TacticalPressing;
  width: TacticalWidth;
}

export interface StandingRow {
  clubId: string;
  clubName: string;
  clubNameAr: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  points: number;
}

export interface MatchEvent {
  minute: number;
  type: 'goal' | 'yellow' | 'save' | 'chance' | 'sub' | 'tactic';
  teamSide: 'home' | 'away';
  playerName: string;
  textAr: string;
}

export interface MatchResult {
  id: string;
  round: number;
  homeClubId: string;
  homeNameAr: string;
  awayClubId: string;
  awayNameAr: string;
  homeGoals: number;
  awayGoals: number;
  events: MatchEvent[];
  possessionHome: number;
  shotsHome: number;
  shotsAway: number;
}

export interface LiveMatchState {
  round: number;
  userClubId: string;
  opponentId: string;
  homeClubId: string;
  homeNameAr: string;
  awayClubId: string;
  awayNameAr: string;
  isUserHome: boolean;
  minute: number;
  homeGoals: number;
  awayGoals: number;
  shotsHome: number;
  shotsAway: number;
  shotsOnTargetHome: number;
  shotsOnTargetAway: number;
  possessionHome: number;
  yellowHome: number;
  yellowAway: number;
  subsUsed: number;
  maxSubs: number;
  subbedInIds: string[];
  events: MatchEvent[];
  status: 'running' | 'paused' | 'finished';
  speed: 1 | 2 | 4;
  committed: boolean;
}

export interface InboxMessage {
  id: string;
  title: string;
  body: string;
  round: number;
  category: 'board' | 'match' | 'transfer' | 'academy' | 'medical';
  read: boolean;
}

export interface TransferRecord {
  id: string;
  playerName: string;
  pos: string;
  ovr: number;
  type: 'in' | 'out' | 'loan';
  feeM: number;
  round: number;
  otherClubAr: string;
}

export interface FinanceRecord {
  id: string;
  labelAr: string;
  amountM: number; // positive = income, negative = expense
  round: number;
}

export interface SponsorDeal {
  id: string;
  nameAr: string;
  bonusPerMatchM: number;
  signingBonusM: number;
  tierAr: string;
}

export interface ScorerEntry {
  playerId: string;
  playerName: string;
  clubNameAr: string;
  goals: number;
  assists: number;
}

export interface CareerState {
  clubId: string;
  leagueId: string;
  continent: ContinentId;
  managerName: string;
  budgetM: number;
  formation: FormationId;
  mentality: TacticalMentality;
  instructions?: TacticalInstructions;
  startingXIIds: string[]; // 11 player IDs
  squad: Player[];
  round: number;
  standings: StandingRow[];
  history: MatchResult[];
  lastRoundFixtures?: MatchResult[];
  boardConfidence?: number; // 0-100
  fanConfidence?: number;   // 0-100
  stadiumLevel?: number;    // 1-5
  trainingLevel?: number;   // 1-5
  activeSponsorId?: string;
  trainedRound?: number;
  scoutedYouth?: Player[];
  messages?: InboxMessage[];
  transferLog?: TransferRecord[];
  financeLog?: FinanceRecord[];
  leagueScorers?: ScorerEntry[];
  preferredSpeed?: 1 | 2 | 4;
  compactTables?: boolean;
  lastUpdated: number;
}

export interface CupParticipant {
  clientId: string;
  managerName: string;
  clubId: string;
  clubNameAr: string;
  clubOvr: number;
  primaryColor: string;
  secondaryColor: string;
  ready: boolean;
  isHost: boolean;
}

export interface CupMatch {
  id: string;
  roundNameAr: string;
  roundIndex: number;
  homeClientId: string;
  homeManager: string;
  homeClubAr: string;
  homeOvr: number;
  awayClientId: string;
  awayManager: string;
  awayClubAr: string;
  awayOvr: number;
  homeGoals?: number;
  awayGoals?: number;
  winnerClientId?: string;
  events?: MatchEvent[];
  status: 'pending' | 'finished';
}

export interface OnlineRoom {
  code: string;
  secretPin: string;
  hostClientId: string;
  status: 'lobby' | 'playing' | 'finished';
  participants: CupParticipant[];
  matches: CupMatch[];
  championManager?: string;
  championClubAr?: string;
  createdAt: number;
}
