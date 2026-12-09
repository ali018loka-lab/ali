import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  Home,
  Users,
  Shirt,
  Trophy,
  Globe2,
  ShoppingBag,
  Building2,
  GraduationCap,
  LogOut,
  Settings,
  Play,
  Pause,
  FastForward,
  Search,
  ArrowLeftRight,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Bell,
  HeartPulse,
  FileSignature,
  Handshake,
} from 'lucide-react';
import type {
  CareerState,
  Club,
  FormationId,
  League,
  LiveMatchState,
  Player,
  PositionGroup,
  TacticalMentality,
  TacticalPressing,
  TacticalTempo,
  TacticalWidth,
} from '../types/game';
import {
  DEFAULT_INSTRUCTIONS,
  FORMATIONS,
  MENTALITIES,
  advanceLiveMatchMinute,
  calcLineupRatings,
  calcTeamChemistry,
  commitLiveMatchToCareer,
  createLiveMatch,
  getNextOpponent,
  selectBestXI,
} from '../utils/engine';
import { ClubCrest } from './ClubCrest';
import { PlayerCardModal } from './PlayerCardModal';
import {
  AcademySection,
  ClubManagementSection,
  SettingsSection,
  WorldSection,
} from './hub/WorldAndClubSections';
import { playClickSound, playGoalSound } from '../utils/sound';

interface CareerHubProps {
  career: CareerState;
  league: League;
  allLeagues: League[];
  allPlayersPool: Player[];
  muted: boolean;
  onToggleMute: () => void;
  onUpdateCareer: (next: CareerState) => void;
  onResetCareer: () => void;
  onBackToMenu: () => void;
}

type SidebarSection =
  | 'home'
  | 'squad'
  | 'tactics'
  | 'matches'
  | 'world'
  | 'market'
  | 'club'
  | 'academy'
  | 'settings';

export const CareerHub: React.FC<CareerHubProps> = ({
  career,
  league,
  allLeagues,
  allPlayersPool,
  muted,
  onToggleMute,
  onUpdateCareer,
  onResetCareer,
  onBackToMenu,
}) => {
  const [activeSection, setActiveSection] = useState<SidebarSection>('home');

  // Sub-tabs inside main sections
  const [squadSubTab, setSquadSubTab] = useState<'roster' | 'contracts' | 'fitness'>('roster');
  const [matchesSubTab, setMatchesSubTab] = useState<'live' | 'fixtures' | 'table'>('live');
  const [marketSubTab, setMarketSubTab] = useState<'search' | 'negotiate' | 'listed' | 'history'>('search');

  // Filters & interactive selections
  const [posFilter, setPosFilter] = useState<'ALL' | PositionGroup>('ALL');
  const [marketSearch, setMarketSearch] = useState('');
  const [marketPos, setMarketPos] = useState<'ALL' | PositionGroup>('ALL');
  const [marketMaxPrice, setMarketMaxPrice] = useState<number>(250);
  const [selectedPlayer, setSelectedPlayer] = useState<Player | null>(null);
  const [swapSlotIndex, setSwapSlotIndex] = useState<number | null>(null);
  const [notice, setNotice] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);

  // Negotiation state
  const [negTargetId, setNegTargetId] = useState<string>('');
  const [negPercent, setNegPercent] = useState<number>(95);

  // Live minute-by-minute match engine state
  const [liveMatch, setLiveMatch] = useState<LiveMatchState | null>(null);
  const [subOutId, setSubOutId] = useState<string>('');
  const [subInId, setSubInId] = useState<string>('');

  const careerRef = useRef(career);
  careerRef.current = career;
  const leagueRef = useRef(league);
  leagueRef.current = league;
  const onUpdateCareerRef = useRef(onUpdateCareer);
  onUpdateCareerRef.current = onUpdateCareer;

  const userClub = useMemo(
    () => league.clubs.find((c) => c.id === career.clubId) || league.clubs[0],
    [league, career.clubId]
  );

  const nextOpponent: Club = useMemo(
    () => getNextOpponent(career, league),
    [career, league]
  );

  const ratings = useMemo(
    () => calcLineupRatings(career.squad, career.startingXIIds),
    [career.squad, career.startingXIIds]
  );

  const chemistry = useMemo(
    () => calcTeamChemistry(career.squad, career.startingXIIds, career.formation),
    [career.squad, career.startingXIIds, career.formation]
  );

  const starters = useMemo(() => {
    const map = new Map(career.squad.map((p) => [p.id, p]));
    return career.startingXIIds.map((id) => map.get(id)).filter((p): p is Player => Boolean(p));
  }, [career.squad, career.startingXIIds]);

  const bench = useMemo(() => {
    const xiSet = new Set(career.startingXIIds);
    return career.squad.filter((p) => !xiSet.has(p.id)).sort((a, b) => b.ovr - a.ovr);
  }, [career.squad, career.startingXIIds]);

  useEffect(() => {
    if (starters.length && !starters.some((p) => p.id === subOutId)) {
      setSubOutId(starters[starters.length - 1].id);
    }
    if (bench.length && !bench.some((p) => p.id === subInId)) {
      setSubInId(bench[0].id);
    }
  }, [starters, bench, subOutId, subInId]);

  const userRank = useMemo(() => {
    const idx = career.standings.findIndex((s) => s.clubId === career.clubId);
    return idx >= 0 ? idx + 1 : 1;
  }, [career.standings, career.clubId]);

  const userStanding = useMemo(
    () => career.standings.find((s) => s.clubId === career.clubId),
    [career.standings, career.clubId]
  );

  const filteredSquad = useMemo(() => {
    const list =
      posFilter === 'ALL'
        ? career.squad
        : career.squad.filter((p) => p.posGroup === posFilter);
    return [...list].sort((a, b) => b.ovr - a.ovr);
  }, [career.squad, posFilter]);

  const marketResults = useMemo(() => {
    const ownedIds = new Set(career.squad.map((p) => p.id));
    const q = marketSearch.trim().toLowerCase();
    return allPlayersPool
      .filter((p) => !ownedIds.has(p.id))
      .filter((p) => (marketPos === 'ALL' ? true : p.posGroup === marketPos))
      .filter((p) => p.valueM <= marketMaxPrice)
      .filter((p) =>
        q ? p.name.toLowerCase().includes(q) || p.nat.toLowerCase().includes(q) : true
      )
      .slice(0, 36);
  }, [allPlayersPool, career.squad, marketSearch, marketPos, marketMaxPrice]);

  const negotiationTarget = useMemo(
    () => marketResults.find((p) => p.id === negTargetId) || marketResults[0] || null,
    [marketResults, negTargetId]
  );

  const showNotice = (text: string, tone: 'success' | 'error' = 'success') => {
    setNotice({ text, tone });
    window.setTimeout(() => {
      setNotice((curr) => (curr?.text === text ? null : curr));
    }, 4000);
  };

  // Minute-by-minute live match loop
  useEffect(() => {
    if (!liveMatch || liveMatch.status !== 'running') return;

    const intervalMs = liveMatch.speed === 4 ? 75 : liveMatch.speed === 2 ? 150 : 280;
    const timer = window.setTimeout(() => {
      const opp =
        leagueRef.current.clubs.find((c) => c.id === liveMatch.opponentId) || nextOpponent;
      const { nextLive, scored } = advanceLiveMatchMinute(
        liveMatch,
        careerRef.current,
        opp
      );
      if (scored) playGoalSound();

      if (nextLive.status === 'finished' && !nextLive.committed) {
        const committedCareer = commitLiveMatchToCareer(
          nextLive,
          careerRef.current,
          leagueRef.current
        );
        onUpdateCareerRef.current(committedCareer);
        setLiveMatch({ ...nextLive, committed: true });
        showNotice(
          `انتهت مباراة الجولة ${nextLive.round} وتم تحديث جدول الترتيب والانتقال إلى الجولة ${committedCareer.round}`,
          'success'
        );
      } else {
        setLiveMatch(nextLive);
      }
    }, intervalMs);

    return () => window.clearTimeout(timer);
  }, [liveMatch, nextOpponent]);

  const handleChangeFormation = (form: FormationId, fromLiveMatch = false) => {
    playClickSound();
    const newXI = selectBestXI(career.squad, form);
    setSwapSlotIndex(null);
    onUpdateCareer({
      ...career,
      formation: form,
      startingXIIds: newXI,
      lastUpdated: Date.now(),
    });
    if (fromLiveMatch && liveMatch && liveMatch.status !== 'finished') {
      setLiveMatch({
        ...liveMatch,
        events: [
          ...liveMatch.events,
          {
            minute: liveMatch.minute,
            type: 'tactic',
            teamSide: liveMatch.isUserHome ? 'home' : 'away',
            playerName: career.managerName,
            textAr: `تعديل تكتيكي: تغيير رسم الخطة إلى ${form}`,
          },
        ],
      });
    }
  };

  const handleChangeMentality = (mentality: TacticalMentality, fromLiveMatch = false) => {
    playClickSound();
    onUpdateCareer({ ...career, mentality, lastUpdated: Date.now() });
    if (fromLiveMatch && liveMatch && liveMatch.status !== 'finished') {
      const mLabel = MENTALITIES.find((m) => m.id === mentality)?.labelAr || mentality;
      setLiveMatch({
        ...liveMatch,
        events: [
          ...liveMatch.events,
          {
            minute: liveMatch.minute,
            type: 'tactic',
            teamSide: liveMatch.isUserHome ? 'home' : 'away',
            playerName: career.managerName,
            textAr: `توجيهات من خط التماس: التحول إلى أسلوب (${mLabel})`,
          },
        ],
      });
    }
  };

  const handleUpdateInstructions = (
    patch: Partial<{ tempo: TacticalTempo; pressing: TacticalPressing; width: TacticalWidth }>
  ) => {
    playClickSound();
    const current = career.instructions ?? DEFAULT_INSTRUCTIONS;
    onUpdateCareer({
      ...career,
      instructions: { ...current, ...patch },
      lastUpdated: Date.now(),
    });
  };

  const handleSwapWithBench = (benchPlayer: Player) => {
    if (swapSlotIndex === null) return;
    playClickSound();
    const nextXI = [...career.startingXIIds];
    nextXI[swapSlotIndex] = benchPlayer.id;
    setSwapSlotIndex(null);
    onUpdateCareer({ ...career, startingXIIds: nextXI, lastUpdated: Date.now() });
    showNotice(`تم إشراك ${benchPlayer.name} في التشكيلة الأساسية`, 'success');
  };

  const handleLiveSubstitution = () => {
    if (!liveMatch || liveMatch.status === 'finished') return;
    if (liveMatch.subsUsed >= liveMatch.maxSubs) {
      showNotice('استنفدت الحد الأقصى للتبديلات (5 تبديلات)', 'error');
      return;
    }
    const outIdx = career.startingXIIds.indexOf(subOutId);
    const outPlayer = career.squad.find((p) => p.id === subOutId);
    const inPlayer = career.squad.find((p) => p.id === subInId);
    if (outIdx < 0 || !outPlayer || !inPlayer) return;

    playClickSound();
    const nextXI = [...career.startingXIIds];
    nextXI[outIdx] = inPlayer.id;
    onUpdateCareer({ ...career, startingXIIds: nextXI, lastUpdated: Date.now() });

    setLiveMatch({
      ...liveMatch,
      subsUsed: liveMatch.subsUsed + 1,
      subbedInIds: [...liveMatch.subbedInIds, inPlayer.id],
      events: [
        ...liveMatch.events,
        {
          minute: liveMatch.minute,
          type: 'sub',
          teamSide: liveMatch.isUserHome ? 'home' : 'away',
          playerName: inPlayer.name,
          textAr: `تبديل لفريقك: دخول ${inPlayer.name} (${inPlayer.ovr}) وخروج ${outPlayer.name}`,
        },
      ],
    });
    showNotice(`تم إشراك ${inPlayer.name} بدلاً من ${outPlayer.name}`, 'success');
  };

  const handleToggleLineupModal = (player: Player) => {
    const idx = career.startingXIIds.indexOf(player.id);
    if (idx >= 0) {
      if (!bench.length) return;
      const replacement = bench.find((b) => b.posGroup === player.posGroup) || bench[0];
      const nextXI = [...career.startingXIIds];
      nextXI[idx] = replacement.id;
      onUpdateCareer({ ...career, startingXIIds: nextXI, lastUpdated: Date.now() });
      showNotice(`تم تبديل ${player.name} بـ ${replacement.name}`, 'success');
    } else {
      const replaceIdx = career.startingXIIds.findIndex((id) => {
        const p = career.squad.find((x) => x.id === id);
        return p?.posGroup === player.posGroup;
      });
      const targetIdx = replaceIdx >= 0 ? replaceIdx : 10;
      const nextXI = [...career.startingXIIds];
      nextXI[targetIdx] = player.id;
      onUpdateCareer({ ...career, startingXIIds: nextXI, lastUpdated: Date.now() });
      showNotice(`دخل ${player.name} إلى التشكيلة الأساسية`, 'success');
    }
    setSelectedPlayer(null);
  };

  const handleBuyPlayer = (player: Player, customPriceM?: number) => {
    const price = customPriceM ?? player.valueM;
    if (career.squad.some((p) => p.id === player.id)) {
      showNotice(`${player.name} موجود بالفعل في قائمة ناديك`, 'error');
      return;
    }
    if (career.budgetM < price) {
      const missing = (price - career.budgetM).toFixed(1);
      showNotice(
        `الميزانية غير كافية للتعاقد مع ${player.name}! تحتاج إلى €${missing}M إضافية.`,
        'error'
      );
      return;
    }
    playGoalSound();
    const hydrated: Player = {
      ...player,
      fitness: 95,
      morale: 90,
      contractYears: 4,
      injuredRounds: 0,
      transferStatus: 'none',
    };
    const nextSquad = [hydrated, ...career.squad];
    const nextBudget = Math.round((career.budgetM - price) * 10) / 10;
    onUpdateCareer({
      ...career,
      squad: nextSquad,
      budgetM: nextBudget,
      transferLog: [
        {
          id: `tr-in-${Date.now()}`,
          playerName: player.name,
          pos: player.pos,
          ovr: player.ovr,
          type: 'in',
          feeM: price,
          round: career.round,
          otherClubAr: 'سوق الانتقالات',
        },
        ...(career.transferLog ?? []),
      ],
      financeLog: [
        {
          id: `fin-buy-${Date.now()}`,
          labelAr: `شراء عقد اللاعب ${player.name}`,
          amountM: -price,
          round: career.round,
        },
        ...(career.financeLog ?? []),
      ],
      messages: [
        {
          id: `msg-buy-${Date.now()}`,
          title: `تعاقد جديد: ${player.name}`,
          body: `انضم ${player.name} (${player.pos} · OVR ${player.ovr}) رسمياً إلى صفوف ${userClub.nameAr} مقابل €${price.toFixed(1)}M.`,
          round: career.round,
          category: 'transfer' as const,
          read: false,
        },
        ...(career.messages ?? []),
      ].slice(0, 18),
      lastUpdated: Date.now(),
    });
    setSelectedPlayer(null);
    showNotice(
      `تم التعاقد مع ${player.name} بنجاح مقابل €${price.toFixed(1)}M · الميزانية المتبقية €${nextBudget.toFixed(1)}M`,
      'success'
    );
  };

  const handleSellPlayer = (player: Player) => {
    if (career.squad.length <= 13) {
      showNotice('لا يمكن بيع اللاعب، الحد الأدنى للقائمة 13 لاعباً', 'error');
      return;
    }
    playClickSound();
    const salePrice = Math.round(player.valueM * 0.85 * 10) / 10;
    const nextSquad = career.squad.filter((p) => p.id !== player.id);
    const nextXI = career.startingXIIds.includes(player.id)
      ? selectBestXI(nextSquad, career.formation)
      : career.startingXIIds;
    const nextBudget = Math.round((career.budgetM + salePrice) * 10) / 10;
    onUpdateCareer({
      ...career,
      squad: nextSquad,
      startingXIIds: nextXI,
      budgetM: nextBudget,
      transferLog: [
        {
          id: `tr-out-${Date.now()}`,
          playerName: player.name,
          pos: player.pos,
          ovr: player.ovr,
          type: 'out',
          feeM: salePrice,
          round: career.round,
          otherClubAr: 'نادٍ خارجي',
        },
        ...(career.transferLog ?? []),
      ],
      financeLog: [
        {
          id: `fin-sell-${Date.now()}`,
          labelAr: `بيع عقد اللاعب ${player.name}`,
          amountM: salePrice,
          round: career.round,
        },
        ...(career.financeLog ?? []),
      ],
      lastUpdated: Date.now(),
    });
    setSelectedPlayer(null);
    showNotice(`تم بيع ${player.name} وإضافة €${salePrice.toFixed(1)}M للميزانية`, 'success');
  };

  const handleToggleTransferStatus = (player: Player, status: 'none' | 'sell' | 'loan') => {
    playClickSound();
    const nextSquad = career.squad.map((p) =>
      p.id === player.id ? { ...p, transferStatus: status } : p
    );
    onUpdateCareer({ ...career, squad: nextSquad, lastUpdated: Date.now() });
    const label =
      status === 'sell'
        ? `تم عرض ${player.name} في قائمة البيع`
        : status === 'loan'
        ? `تم عرض ${player.name} للإعارة`
        : `تمت إزالة ${player.name} من قائمة الانتقالات`;
    showNotice(label, 'success');
  };

  const handleRenewContract = (player: Player) => {
    const cost = Math.round(player.valueM * 0.08 * 10) / 10;
    if (career.budgetM < cost) {
      showNotice(`الميزانية غير كافية لمكافأة تجديد العقد (€${cost}M)`, 'error');
      return;
    }
    playClickSound();
    const nextSquad = career.squad.map((p) =>
      p.id === player.id
        ? {
            ...p,
            contractYears: Math.min(5, (p.contractYears ?? 2) + 2),
            morale: Math.min(100, (p.morale ?? 80) + 10),
          }
        : p
    );
    onUpdateCareer({
      ...career,
      squad: nextSquad,
      budgetM: Math.round((career.budgetM - cost) * 10) / 10,
      lastUpdated: Date.now(),
    });
    showNotice(`تم تجديد عقد ${player.name} لمدة موسمين إضافيين!`, 'success');
  };

  const handleRecoverPlayer = (player: Player) => {
    if (career.budgetM < 0.5) {
      showNotice('تحتاج إلى €0.5M لجلسة الاستشفاء الطبي المكثفة', 'error');
      return;
    }
    playClickSound();
    const nextSquad = career.squad.map((p) =>
      p.id === player.id ? { ...p, fitness: 100, injuredRounds: 0, morale: Math.min(100, (p.morale ?? 80) + 6) } : p
    );
    onUpdateCareer({
      ...career,
      squad: nextSquad,
      budgetM: Math.round((career.budgetM - 0.5) * 10) / 10,
      lastUpdated: Date.now(),
    });
    showNotice(`استعاد ${player.name} كامل لياقته البدنية (100%)`, 'success');
  };

  const handleNegotiateOffer = () => {
    if (!negotiationTarget) return;
    const offerM = Math.round(negotiationTarget.valueM * (negPercent / 100) * 10) / 10;
    if (career.budgetM < offerM) {
      showNotice(`الميزانية لا تكفي لتقديم عرض بقيمة €${offerM.toFixed(1)}M`, 'error');
      return;
    }
    const acceptChance = negPercent >= 100 ? 1 : negPercent >= 92 ? 0.72 : negPercent >= 85 ? 0.42 : 0.18;
    if (Math.random() <= acceptChance) {
      handleBuyPlayer(negotiationTarget, offerM);
    } else {
      playClickSound();
      showNotice(
        `رفض النادي العرض بقيمة €${offerM.toFixed(1)}M (${negPercent}%) للاعب ${negotiationTarget.name}. جرّب رفع العرض!`,
        'error'
      );
    }
  };

  const handleStartLiveMatch = () => {
    playClickSound();
    const initial = createLiveMatch(career, league);
    setLiveMatch(initial);
    setActiveSection('matches');
    setMatchesSubTab('live');
  };

  const handleInstantFinishMatch = () => {
    if (!liveMatch || liveMatch.status === 'finished') return;
    playClickSound();
    let current = liveMatch;
    const opp =
      league.clubs.find((c) => c.id === current.opponentId) || nextOpponent;
    while (current.minute < 90) {
      const step = advanceLiveMatchMinute({ ...current, status: 'running' }, career, opp);
      current = step.nextLive;
    }
    const committedCareer = commitLiveMatchToCareer(current, career, league);
    onUpdateCareer(committedCareer);
    setLiveMatch({ ...current, status: 'finished', committed: true });
    playGoalSound();
    showNotice(
      `انتهت مباراة الجولة ${current.round} وتم تحديث جدول الترتيب والانتقال إلى الجولة ${committedCareer.round}`,
      'success'
    );
  };

  const slots = FORMATIONS[career.formation];
  const instructions = career.instructions ?? DEFAULT_INSTRUCTIONS;
  const unreadMessagesCount = (career.messages ?? []).filter((m) => !m.read).length;
  const listedPlayers = career.squad.filter((p) => p.transferStatus && p.transferStatus !== 'none');

  // Exact 10 Sidebar Items (No "Online" item anywhere)
  const sidebarItems: {
    id: SidebarSection | 'main_menu';
    labelAr: string;
    icon: React.ReactNode;
    badge?: string;
  }[] = [
    { id: 'home', labelAr: 'الرئيسية', icon: <Home className="w-4 h-4" /> },
    { id: 'squad', labelAr: 'الفريق', icon: <Users className="w-4 h-4" /> },
    { id: 'tactics', labelAr: 'التكتيك', icon: <Shirt className="w-4 h-4" /> },
    {
      id: 'matches',
      labelAr: 'المباريات',
      icon: <Trophy className="w-4 h-4" />,
      badge: liveMatch && liveMatch.status === 'running' ? `${liveMatch.minute}'` : undefined,
    },
    { id: 'world', labelAr: 'العالم', icon: <Globe2 className="w-4 h-4" /> },
    { id: 'market', labelAr: 'السوق', icon: <ShoppingBag className="w-4 h-4" /> },
    { id: 'club', labelAr: 'النادي والإدارة', icon: <Building2 className="w-4 h-4" /> },
    { id: 'academy', labelAr: 'الأكاديمية', icon: <GraduationCap className="w-4 h-4" /> },
    { id: 'main_menu', labelAr: 'القائمة الرئيسية', icon: <LogOut className="w-4 h-4" /> },
    { id: 'settings', labelAr: 'الإعدادات', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen stadium-backdrop px-3 sm:px-6 lg:px-8 py-4 sm:py-5 max-w-[1440px] mx-auto">
      {/* RTL Two-Column Layout: Fixed Dark-Gold Sidebar on RIGHT + Main Workspace on LEFT */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* FIXED RIGHT-SIDEBAR (Dark Charcoal + Royal Gold Selection + Clear Icons, NO Online button) */}
        <aside className="w-full lg:w-[272px] shrink-0 lg:sticky lg:top-4 bg-[#101218]/95 border border-[#D4AF37]/20 rounded-2xl p-3.5 shadow-2xl space-y-3">
          {/* Club Identity Card inside Sidebar */}
          <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-center gap-3">
            <ClubCrest
              shortName={userClub.shortName}
              primaryColor={userClub.primaryColor}
              secondaryColor={userClub.secondaryColor}
              size={44}
            />
            <div className="min-w-0">
              <div className="text-sm font-black text-white truncate">{userClub.nameAr}</div>
              <div className="text-[11px] text-[#F5C451] truncate">{league.nameAr}</div>
              <div className="font-num text-[11px] text-slate-400 mt-0.5">
                OVR {ratings.ovr} · €{career.budgetM.toFixed(1)}M
              </div>
            </div>
          </div>

          {/* 10 Navigation Items */}
          <nav aria-label="القائمة الجانبية" className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-1 gap-1.5">
            {sidebarItems.map((item) => {
              const isMainMenu = item.id === 'main_menu';
              const active = !isMainMenu && activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    playClickSound();
                    if (isMainMenu) {
                      onUpdateCareer({ ...career, lastUpdated: Date.now() });
                      onBackToMenu();
                    } else {
                      setActiveSection(item.id as SidebarSection);
                    }
                  }}
                  className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-between gap-2 transition-all cursor-pointer whitespace-nowrap border ${
                    active
                      ? 'bg-gradient-to-l from-[#D4AF37]/25 to-[#D4AF37]/5 border-[#D4AF37]/70 text-[#F5C451] shadow-[0_0_20px_rgba(212,175,55,0.12)]'
                      : isMainMenu
                      ? 'bg-white/[0.02] border-white/5 hover:border-[#DC143C]/45 text-slate-300 hover:text-red-200'
                      : 'bg-transparent border-transparent hover:bg-white/[0.05] text-slate-300 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span className={active ? 'text-[#F5C451]' : 'text-slate-400'}>
                      {item.icon}
                    </span>
                    <span className="truncate">{item.labelAr}</span>
                  </span>
                  {item.badge && (
                    <span className="font-num text-[11px] font-black text-[#EF233C]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* MAIN CONTENT AREA */}
        <main className="flex-1 min-w-0 w-full space-y-5">
          {/* Compact Top Status Strip */}
          <div className="glass-panel rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4 text-xs sm:text-sm">
              <span className="text-slate-400">
                المدير الفني: <strong className="text-white">{career.managerName}</strong>
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-slate-400">
                الجولة: <strong className="font-num text-[#F5C451]">{career.round}</strong>
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-slate-400">
                المركز: <strong className="font-num text-white">#{userRank}</strong>
              </span>
            </div>

            <div className="flex items-center gap-5 font-num text-xs sm:text-sm">
              <span className="text-emerald-400 font-bold">
                الميزانية: €{career.budgetM.toFixed(1)}M
              </span>
              <span className="text-[#F5C451] font-bold">
                التناغم: {chemistry}%
              </span>
            </div>
          </div>

          {/* Feedback Toast */}
          {notice && (
            <div
              className={`px-4 py-3 rounded-xl border text-sm font-semibold flex items-center gap-2.5 ${
                notice.tone === 'error'
                  ? 'bg-[#DC143C]/20 border-[#DC143C]/50 text-red-200'
                  : 'bg-[#D4AF37]/15 border-[#D4AF37]/45 text-[#FDE68A]'
              }`}
            >
              {notice.tone === 'error' ? (
                <AlertTriangle className="w-4 h-4 text-[#EF233C] shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-[#F5C451] shrink-0" />
              )}
              <span>{notice.text}</span>
            </div>
          )}

          {/* ==================== 1. الرئيسية (HOME) ==================== */}
          {activeSection === 'home' && (
            <div className="space-y-6">
              {/* Quick Summary KPIs */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="glass-panel-gold rounded-2xl p-4">
                  <div className="text-xs text-slate-400">ترتيب الدوري</div>
                  <div className="font-num text-2xl font-black text-[#F5C451] mt-1">
                    #{userRank}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1 font-num">
                    {userStanding?.points ?? 0} نقطة
                  </div>
                </div>
                <div className="glass-panel rounded-2xl p-4">
                  <div className="text-xs text-slate-400">الميزانية المتاحة</div>
                  <div className="font-num text-2xl font-black text-emerald-400 mt-1">
                    €{career.budgetM.toFixed(1)}M
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">جاهزة للصفقات</div>
                </div>
                <div className="glass-panel rounded-2xl p-4">
                  <div className="text-xs text-slate-400">ثقة مجلس الإدارة</div>
                  <div className="font-num text-2xl font-black text-white mt-1">
                    {career.boardConfidence ?? 78}%
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">تقييم الأداء العام</div>
                </div>
                <div className="glass-panel rounded-2xl p-4">
                  <div className="text-xs text-slate-400">تقييم التشكيلة</div>
                  <div className="font-num text-2xl font-black text-[#F5C451] mt-1">
                    {ratings.ovr}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    الخطة {career.formation} · تناغم {chemistry}%
                  </div>
                </div>
              </div>

              {/* Next Match Highlight */}
              <div className="glass-panel-crimson rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between gap-5">
                <div className="flex items-center gap-4">
                  <ClubCrest
                    shortName={userClub.shortName}
                    primaryColor={userClub.primaryColor}
                    secondaryColor={userClub.secondaryColor}
                    size={54}
                  />
                  <div>
                    <div className="text-xs text-[#F5C451] font-bold">
                      المباراة القادمة · الجولة {career.round}
                    </div>
                    <div className="text-lg sm:text-xl font-black text-white mt-0.5">
                      {userClub.nameAr} × {nextOpponent.nameAr}
                    </div>
                    <div className="font-num text-xs text-slate-300 mt-0.5">
                      قوتك OVR {ratings.ovr} · المنافس OVR {nextOpponent.ovr}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleStartLiveMatch}
                  className="min-h-[46px] px-7 py-2.5 rounded-xl bg-gradient-to-l from-[#DC143C] to-[#EF233C] hover:brightness-110 text-white font-extrabold text-sm flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>بدء المباراة الآن</span>
                </button>
              </div>

              {/* Alerts & Inbox Messages */}
              <div className="glass-panel rounded-2xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <Bell className="w-5 h-5 text-[#F5C451]" />
                    <h2 className="text-base font-black text-white">التنبيهات والرسائل الإدارية</h2>
                  </div>
                  <span className="font-num text-xs text-[#F5C451]">
                    {unreadMessagesCount} غير مقروءة
                  </span>
                </div>

                <div className="space-y-3">
                  {(career.messages ?? []).map((msg) => (
                    <div
                      key={msg.id}
                      onClick={() => {
                        if (msg.read) return;
                        const nextMsgs = (career.messages ?? []).map((m) =>
                          m.id === msg.id ? { ...m, read: true } : m
                        );
                        onUpdateCareer({ ...career, messages: nextMsgs, lastUpdated: Date.now() });
                      }}
                      className={`p-4 rounded-xl border cursor-pointer transition-colors ${
                        msg.read
                          ? 'bg-white/[0.02] border-white/10'
                          : 'bg-[#D4AF37]/10 border-[#D4AF37]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-extrabold text-white">{msg.title}</h3>
                        <span className="font-num text-[11px] text-slate-400">
                          الجولة {msg.round}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 mt-1 leading-relaxed">{msg.body}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ==================== 2. الفريق (SQUAD) ==================== */}
          {activeSection === 'squad' && (
            <div className="space-y-5">
              <div className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-black text-white">إدارة الفريق · {userClub.nameAr}</h2>
                  <p className="text-xs text-slate-400">
                    إجمالي {career.squad.length} لاعباً · العقود، اللياقة البدنية، المعنويات، وقائمة البيع
                  </p>
                </div>

                <div className="flex items-center gap-1 p-1 bg-white/[0.04] rounded-xl">
                  {[
                    ['roster', 'قائمة اللاعبين'],
                    ['contracts', 'العقود والرواتب'],
                    ['fitness', 'اللياقة والإصابات'],
                  ].map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        playClickSound();
                        setSquadSubTab(k as 'roster' | 'contracts' | 'fitness');
                      }}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                        squadSubTab === k ? 'bg-[#D4AF37] text-[#090A0F]' : 'text-slate-300'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {squadSubTab === 'roster' && (
                <div className="glass-panel rounded-2xl p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                    <div className="flex items-center gap-1 p-1 bg-white/[0.04] rounded-xl">
                      {(
                        [
                          ['ALL', 'الكل'],
                          ['GK', 'حراسة'],
                          ['DEF', 'دفاع'],
                          ['MID', 'وسط'],
                          ['FWD', 'هجوم'],
                        ] as const
                      ).map(([key, label]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setPosFilter(key)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                            posFilter === key
                              ? 'bg-[#D4AF37] text-[#090A0F]'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-right border-collapse">
                      <thead>
                        <tr className="border-b border-white/10 text-xs text-slate-400">
                          <th className="py-3 px-3">التقييم</th>
                          <th className="py-3 px-3">المركز</th>
                          <th className="py-3 px-3">اللاعب</th>
                          <th className="py-3 px-3">العمر</th>
                          <th className="py-3 px-3">القيمة</th>
                          <th className="py-3 px-3">التشكيلة</th>
                          <th className="py-3 px-3">إجراءات السوق</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 text-sm">
                        {filteredSquad.map((p) => {
                          const isStarter = career.startingXIIds.includes(p.id);
                          const padY = career.compactTables ? 'py-2' : 'py-3';
                          return (
                            <tr
                              key={p.id}
                              onClick={() => setSelectedPlayer(p)}
                              className="hover:bg-white/[0.04] cursor-pointer transition-colors"
                            >
                              <td className={`${padY} px-3 font-num font-bold text-[#F5C451]`}>
                                {p.ovr}
                              </td>
                              <td className={`${padY} px-3 font-display text-xs text-slate-300`}>
                                {p.pos}
                              </td>
                              <td className={`${padY} px-3 font-bold text-white`}>{p.name}</td>
                              <td className={`${padY} px-3 font-num text-xs text-slate-300`}>
                                {p.age}
                              </td>
                              <td className={`${padY} px-3 font-num text-xs text-emerald-400`}>
                                €{p.valueM.toFixed(1)}M
                              </td>
                              <td className={`${padY} px-3 text-xs`}>
                                <span
                                  className={
                                    isStarter ? 'text-[#F5C451] font-bold' : 'text-slate-400'
                                  }
                                >
                                  {isStarter ? 'أساسي' : 'احتياط'}
                                </span>
                              </td>
                              <td className={`${padY} px-3`} onClick={(e) => e.stopPropagation()}>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleToggleTransferStatus(
                                        p,
                                        p.transferStatus === 'sell' ? 'none' : 'sell'
                                      )
                                    }
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                                      p.transferStatus === 'sell'
                                        ? 'bg-[#DC143C] text-white'
                                        : 'bg-white/[0.06] text-slate-300 hover:text-white'
                                    }`}
                                  >
                                    {p.transferStatus === 'sell' ? 'معروض للبيع' : 'عرض للبيع'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleToggleTransferStatus(
                                        p,
                                        p.transferStatus === 'loan' ? 'none' : 'loan'
                                      )
                                    }
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                                      p.transferStatus === 'loan'
                                        ? 'bg-[#D4AF37] text-[#090A0F]'
                                        : 'bg-white/[0.06] text-slate-300 hover:text-white'
                                    }`}
                                  >
                                    {p.transferStatus === 'loan' ? 'معروض للإعارة' : 'إعارة'}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {squadSubTab === 'contracts' && (
                <div className="glass-panel rounded-2xl p-5 space-y-3">
                  {filteredSquad.map((p) => (
                    <div
                      key={p.id}
                      className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <FileSignature className="w-4 h-4 text-[#F5C451]" />
                        <div>
                          <div className="text-sm font-bold text-white">
                            {p.name} <span className="font-num text-xs text-[#F5C451]">({p.ovr})</span>
                          </div>
                          <div className="text-xs text-slate-400 font-num">
                            الراتب: €{p.wageK}K/أسبوع · المتبقي: {p.contractYears ?? 2} سنوات
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRenewContract(p)}
                        className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[#D4AF37] hover:bg-[#F5C451] text-[#090A0F] text-xs font-extrabold cursor-pointer"
                      >
                        تجديد العقد (+2 سنة)
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {squadSubTab === 'fitness' && (
                <div className="glass-panel rounded-2xl p-5 space-y-3">
                  {filteredSquad.map((p) => {
                    const fit = p.fitness ?? 90;
                    const morale = p.morale ?? 84;
                    return (
                      <div
                        key={p.id}
                        className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 flex flex-wrap items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <HeartPulse
                            className={`w-4 h-4 ${
                              fit >= 85 ? 'text-emerald-400' : fit >= 70 ? 'text-amber-400' : 'text-red-400'
                            }`}
                          />
                          <div>
                            <div className="text-sm font-bold text-white">{p.name}</div>
                            <div className="text-xs text-slate-400 font-num">
                              اللياقة: {fit}% · المعنويات: {morale}% ·{' '}
                              {(p.injuredRounds ?? 0) > 0 ? 'مصاب' : 'جاهز طبياً'}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={fit >= 98 && (p.injuredRounds ?? 0) === 0}
                          onClick={() => handleRecoverPlayer(p)}
                          className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-white/[0.08] hover:bg-[#D4AF37] hover:text-[#090A0F] disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                        >
                          جلسة استشفاء (€0.5M)
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ==================== 3. التكتيك (TACTICS — Pitch positions preserved) ==================== */}
          {activeSection === 'tactics' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
              {/* Tactics Controls & Bench */}
              <div className="xl:col-span-5 space-y-5 order-2 xl:order-1">
                <div className="glass-panel rounded-2xl p-5 space-y-5">
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-extrabold text-[#F5C451]">الخطة التكتيكية</h3>
                      <span className="font-num text-xs font-bold text-emerald-400">
                        تناغم الفريق: {chemistry}%
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-2">
                      {(Object.keys(FORMATIONS) as FormationId[]).map((form) => (
                        <button
                          key={form}
                          type="button"
                          onClick={() => handleChangeFormation(form)}
                          className={`min-h-[40px] rounded-xl font-num text-xs font-bold transition-all cursor-pointer ${
                            career.formation === form
                              ? 'bg-[#D4AF37] text-[#090A0F]'
                              : 'bg-white/[0.04] hover:bg-white/[0.09] text-slate-200 border border-white/10'
                          }`}
                        >
                          {form}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-extrabold text-[#F5C451] mb-3">
                      أسلوب اللعب وعقلية الفريق
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {MENTALITIES.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => handleChangeMentality(m.id)}
                          className={`text-right p-3 rounded-xl border transition-all cursor-pointer ${
                            career.mentality === m.id
                              ? 'bg-[#D4AF37]/15 border-[#D4AF37] text-white'
                              : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.06]'
                          }`}
                        >
                          <div className="text-xs font-bold">{m.labelAr}</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">{m.descAr}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Tactical Instructions */}
                  <div className="pt-4 border-t border-white/10 space-y-3">
                    <h3 className="text-sm font-extrabold text-[#F5C451]">التعليمات التكتيكية</h3>
                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <div className="text-[11px] text-slate-400 mb-1">إيقاع اللعب</div>
                        <select
                          value={instructions.tempo}
                          onChange={(e) =>
                            handleUpdateInstructions({ tempo: e.target.value as TacticalTempo })
                          }
                          className="w-full min-h-[36px] px-2 rounded-lg bg-[#12151E] border border-white/15 text-white"
                        >
                          <option value="slow">هادئ</option>
                          <option value="balanced">متوازن</option>
                          <option value="fast">سريع</option>
                        </select>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-400 mb-1">شدة الضغط</div>
                        <select
                          value={instructions.pressing}
                          onChange={(e) =>
                            handleUpdateInstructions({ pressing: e.target.value as TacticalPressing })
                          }
                          className="w-full min-h-[36px] px-2 rounded-lg bg-[#12151E] border border-white/15 text-white"
                        >
                          <option value="low">منخفض</option>
                          <option value="medium">متوسط</option>
                          <option value="high">مرتفع</option>
                        </select>
                      </div>
                      <div>
                        <div className="text-[11px] text-slate-400 mb-1">الانتشار</div>
                        <select
                          value={instructions.width}
                          onChange={(e) =>
                            handleUpdateInstructions({ width: e.target.value as TacticalWidth })
                          }
                          className="w-full min-h-[36px] px-2 rounded-lg bg-[#12151E] border border-white/15 text-white"
                        >
                          <option value="narrow">ضيق (العمق)</option>
                          <option value="balanced">متوازن</option>
                          <option value="wide">عريض (الأطراف)</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bench List */}
                <div className="glass-panel rounded-2xl p-5">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="text-sm font-extrabold text-white">دكة البدلاء</h3>
                    {swapSlotIndex !== null && (
                      <span className="text-xs text-[#EF233C] font-bold truncate">
                        اختر بديلاً لـ {starters[swapSlotIndex]?.name}
                      </span>
                    )}
                  </div>

                  <div className="space-y-2 max-h-[280px] overflow-y-auto pl-1">
                    {bench.map((player) => (
                      <div
                        key={player.id}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/[0.03] border border-white/5 hover:border-white/15"
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedPlayer(player)}
                          className="flex items-center gap-3 text-right flex-1 min-w-0 cursor-pointer"
                        >
                          <span className="font-num text-sm font-bold text-[#F5C451] w-7">
                            {player.ovr}
                          </span>
                          <span className="font-display text-xs text-slate-400 w-9">{player.pos}</span>
                          <span className="text-xs sm:text-sm font-bold text-white truncate">
                            {player.name}
                          </span>
                        </button>

                        {swapSlotIndex !== null ? (
                          <button
                            type="button"
                            onClick={() => handleSwapWithBench(player)}
                            className="px-3 py-1.5 rounded-lg bg-[#D4AF37] text-[#090A0F] text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
                          >
                            <ArrowLeftRight className="w-3.5 h-3.5" />
                            <span>إشراك</span>
                          </button>
                        ) : (
                          <span className="font-num text-xs text-slate-400 shrink-0">
                            {player.age} سنة
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Pitch Visualizer (Exact player coordinates preserved) */}
              <div className="xl:col-span-7 glass-panel rounded-2xl p-4 sm:p-5 order-1 xl:order-2">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <div>
                    <h2 className="text-base font-extrabold text-white">أرضية الملعب التكتيكية</h2>
                    <p className="text-xs text-slate-400">
                      انقر على أي لاعب أساسي ثم اختر بديلاً من القائمة لإجراء التبديل
                    </p>
                  </div>
                  <div className="flex items-center gap-3 font-num text-xs">
                    <span className="text-slate-300">
                      هجوم <strong className="text-[#F5C451]">{ratings.att}</strong>
                    </span>
                    <span className="text-slate-300">
                      وسط <strong className="text-[#F5C451]">{ratings.mid}</strong>
                    </span>
                    <span className="text-slate-300">
                      دفاع <strong className="text-[#F5C451]">{ratings.def}</strong>
                    </span>
                  </div>
                </div>

                <div
                  className="relative w-full aspect-[4/4.6] sm:aspect-[4/3.8] rounded-2xl overflow-hidden border border-[#D4AF37]/30"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 45%, #123824 0%, #0A2216 65%, #07160F 100%)',
                  }}
                >
                  <svg
                    viewBox="0 0 400 460"
                    className="absolute inset-0 w-full h-full pointer-events-none opacity-30"
                    preserveAspectRatio="none"
                  >
                    <rect
                      x="16"
                      y="16"
                      width="368"
                      height="428"
                      fill="none"
                      stroke="#D4AF37"
                      strokeWidth="1.5"
                    />
                    <line
                      x1="16"
                      y1="230"
                      x2="384"
                      y2="230"
                      stroke="#D4AF37"
                      strokeWidth="1.5"
                    />
                    <circle
                      cx="200"
                      cy="230"
                      r="46"
                      fill="none"
                      stroke="#D4AF37"
                      strokeWidth="1.5"
                    />
                    <rect
                      x="115"
                      y="16"
                      width="170"
                      height="62"
                      fill="none"
                      stroke="#D4AF37"
                      strokeWidth="1.5"
                    />
                    <rect
                      x="115"
                      y="382"
                      width="170"
                      height="62"
                      fill="none"
                      stroke="#D4AF37"
                      strokeWidth="1.5"
                    />
                  </svg>

                  {slots.map((slot, idx) => {
                    const player = starters[idx];
                    if (!player) return null;
                    const isSelectedForSwap = swapSlotIndex === idx;
                    return (
                      <button
                        key={`${slot.label}-${idx}`}
                        type="button"
                        onClick={() => {
                          playClickSound();
                          setSwapSlotIndex(isSelectedForSwap ? null : idx);
                        }}
                        style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group cursor-pointer transition-transform ${
                          isSelectedForSwap ? 'scale-110 z-20' : 'hover:scale-105 z-10'
                        }`}
                      >
                        <div
                          className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex flex-col items-center justify-center shadow-lg border transition-colors ${
                            isSelectedForSwap
                              ? 'bg-[#DC143C] border-white text-white'
                              : 'bg-[#0F131D]/95 border-[#D4AF37]/70 text-white group-hover:border-[#FDE68A]'
                          }`}
                        >
                          <span className="font-num text-sm font-bold leading-none text-[#F5C451]">
                            {player.ovr}
                          </span>
                          <span className="font-display text-[9px] text-slate-300 mt-0.5">
                            {slot.label}
                          </span>
                        </div>
                        <span className="mt-1 px-1.5 py-0.5 rounded bg-black/75 text-[10px] sm:text-[11px] font-bold text-white max-w-[82px] truncate">
                          {player.name.split(' ').slice(-1)[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ==================== 4. المباريات (MATCHES) ==================== */}
          {activeSection === 'matches' && (
            <div className="space-y-6">
              <div className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-black text-white">المباريات والمنافسات</h2>
                  <p className="text-xs text-slate-400">
                    محرك المحاكاة الحية، جدول النتائج السابقة، وترتيب الدوري والهدافين
                  </p>
                </div>
                <div className="flex items-center gap-1 p-1 bg-white/[0.04] rounded-xl">
                  {[
                    ['live', 'المباراة الحية'],
                    ['fixtures', 'النتائج والمواعيد'],
                    ['table', 'الترتيب والإحصائيات'],
                  ].map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        playClickSound();
                        setMatchesSubTab(k as 'live' | 'fixtures' | 'table');
                      }}
                      className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                        matchesSubTab === k ? 'bg-[#D4AF37] text-[#090A0F]' : 'text-slate-300'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {matchesSubTab === 'live' && (
                <div className="space-y-6">
                  {!liveMatch && (
                    <div className="glass-panel-gold rounded-2xl p-6">
                      <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                        <div className="flex items-center gap-4">
                          <ClubCrest
                            shortName={userClub.shortName}
                            primaryColor={userClub.primaryColor}
                            secondaryColor={userClub.secondaryColor}
                            size={60}
                          />
                          <div>
                            <div className="text-xs text-[#F5C451] font-semibold">فريقك</div>
                            <div className="text-xl font-black text-white">{userClub.nameAr}</div>
                            <div className="font-num text-xs text-slate-400">
                              OVR {ratings.ovr} · {career.formation}
                            </div>
                          </div>
                        </div>

                        <div className="text-center">
                          <div className="text-xs text-slate-400 mb-1">
                            الجولة {career.round} · {league.nameAr}
                          </div>
                          <div className="font-display text-3xl font-black text-[#F5C451]">VS</div>
                          <button
                            type="button"
                            onClick={handleStartLiveMatch}
                            className="mt-3 min-h-[48px] px-8 py-2.5 rounded-xl bg-gradient-to-l from-[#DC143C] to-[#EF233C] hover:brightness-110 text-white font-extrabold text-sm flex items-center gap-2 mx-auto transition-all cursor-pointer shadow-lg"
                          >
                            <Play className="w-4 h-4 fill-current" />
                            <span>بدء المباراة الآن</span>
                          </button>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="text-left">
                            <div className="text-xs text-slate-400 font-semibold">المنافس</div>
                            <div className="text-xl font-black text-white">{nextOpponent.nameAr}</div>
                            <div className="font-num text-xs text-slate-400">
                              OVR {nextOpponent.ovr} · هجوم {nextOpponent.att}
                            </div>
                          </div>
                          <ClubCrest
                            shortName={nextOpponent.shortName}
                            primaryColor={nextOpponent.primaryColor}
                            secondaryColor={nextOpponent.secondaryColor}
                            size={60}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {liveMatch && (
                    <div className="space-y-6">
                      <div className="glass-panel-gold rounded-2xl p-5 sm:p-6">
                        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-white/10">
                          <div className="flex items-center gap-3">
                            <span className="text-xs text-slate-400">الجولة {liveMatch.round}</span>
                            <span className="font-num text-base font-black text-[#F5C451]">
                              {liveMatch.minute}&apos;{' '}
                              {liveMatch.status === 'finished'
                                ? '· صافرة النهاية'
                                : liveMatch.status === 'paused'
                                ? '· متوقف مؤقتاً'
                                : liveMatch.minute <= 45
                                ? '· الشوط الأول'
                                : '· الشوط الثاني'}
                            </span>
                          </div>

                          {liveMatch.status !== 'finished' ? (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setLiveMatch({
                                    ...liveMatch,
                                    status: liveMatch.status === 'running' ? 'paused' : 'running',
                                  })
                                }
                                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
                              >
                                {liveMatch.status === 'running' ? (
                                  <>
                                    <Pause className="w-3.5 h-3.5 text-[#F5C451]" />
                                    <span>إيقاف</span>
                                  </>
                                ) : (
                                  <>
                                    <Play className="w-3.5 h-3.5 text-[#F5C451] fill-current" />
                                    <span>استئناف</span>
                                  </>
                                )}
                              </button>

                              {([1, 2, 4] as const).map((spd) => (
                                <button
                                  key={spd}
                                  type="button"
                                  onClick={() => setLiveMatch({ ...liveMatch, speed: spd })}
                                  className={`min-h-[38px] px-2.5 py-1.5 rounded-xl font-num text-xs font-bold cursor-pointer ${
                                    liveMatch.speed === spd
                                      ? 'bg-[#D4AF37] text-[#090A0F]'
                                      : 'bg-white/[0.05] text-slate-300'
                                  }`}
                                >
                                  {spd}x
                                </button>
                              ))}

                              <button
                                type="button"
                                onClick={handleInstantFinishMatch}
                                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#DC143C]/20 hover:bg-[#DC143C]/35 border border-[#DC143C]/40 text-xs font-bold text-red-200 flex items-center gap-1 cursor-pointer"
                              >
                                <FastForward className="w-3.5 h-3.5" />
                                <span>إنهاء</span>
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  playClickSound();
                                  setLiveMatch(null);
                                  setMatchesSubTab('table');
                                }}
                                className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[#D4AF37] text-[#090A0F] text-xs font-extrabold cursor-pointer"
                              >
                                عرض جدول الترتيب
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  playClickSound();
                                  setLiveMatch(null);
                                }}
                                className="min-h-[38px] px-4 py-1.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-xs font-bold text-white cursor-pointer"
                              >
                                الاستعداد للجولة {career.round}
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden mb-6">
                          <div
                            className="h-full bg-gradient-to-l from-[#F5C451] to-[#DC143C] transition-all duration-150"
                            style={{ width: `${Math.round((liveMatch.minute / 90) * 100)}%` }}
                          />
                        </div>

                        <div className="grid grid-cols-3 items-center text-center mb-6 gap-2">
                          <div>
                            <div className="text-base sm:text-xl font-black text-white">
                              {liveMatch.homeNameAr}
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              {liveMatch.isUserHome ? 'فريقك · الأرض' : 'المستضيف'}
                            </div>
                          </div>
                          <div className="font-num text-4xl sm:text-5xl font-black text-[#F5C451]">
                            {liveMatch.homeGoals} - {liveMatch.awayGoals}
                          </div>
                          <div>
                            <div className="text-base sm:text-xl font-black text-white">
                              {liveMatch.awayNameAr}
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              {!liveMatch.isUserHome ? 'فريقك · الضيف' : 'الضيف'}
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-white/[0.03] border border-white/10 rounded-xl p-3.5 text-center">
                          <div>
                            <div className="text-slate-400">الاستحواذ</div>
                            <div className="font-num font-bold text-white mt-1">
                              {liveMatch.possessionHome}% - {100 - liveMatch.possessionHome}%
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-400">التسديدات</div>
                            <div className="font-num font-bold text-white mt-1">
                              {liveMatch.shotsHome} - {liveMatch.shotsAway}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-400">على المرمى</div>
                            <div className="font-num font-bold text-[#F5C451] mt-1">
                              {liveMatch.shotsOnTargetHome} - {liveMatch.shotsOnTargetAway}
                            </div>
                          </div>
                          <div>
                            <div className="text-slate-400">البطاقات الصفراء</div>
                            <div className="font-num font-bold text-amber-400 mt-1">
                              {liveMatch.yellowHome} - {liveMatch.yellowAway}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                        <div className="xl:col-span-5 glass-panel rounded-2xl p-5 space-y-5">
                          <div>
                            <h3 className="text-sm font-extrabold text-[#F5C451] mb-2.5">
                              تغيير الخطة أثناء المباراة
                            </h3>
                            <div className="grid grid-cols-5 gap-1.5">
                              {(Object.keys(FORMATIONS) as FormationId[]).map((form) => (
                                <button
                                  key={form}
                                  type="button"
                                  disabled={liveMatch.status === 'finished'}
                                  onClick={() => handleChangeFormation(form, true)}
                                  className={`min-h-[38px] rounded-lg font-num text-xs font-bold cursor-pointer disabled:opacity-50 ${
                                    career.formation === form
                                      ? 'bg-[#D4AF37] text-[#090A0F]'
                                      : 'bg-white/[0.04] hover:bg-white/[0.1] text-slate-200 border border-white/10'
                                  }`}
                                >
                                  {form}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <h3 className="text-sm font-extrabold text-[#F5C451] mb-2.5">
                              توجيهات أسلوب اللعب
                            </h3>
                            <div className="grid grid-cols-2 gap-2">
                              {MENTALITIES.map((m) => (
                                <button
                                  key={m.id}
                                  type="button"
                                  disabled={liveMatch.status === 'finished'}
                                  onClick={() => handleChangeMentality(m.id, true)}
                                  className={`p-2.5 rounded-xl border text-right text-xs font-bold cursor-pointer disabled:opacity-50 ${
                                    career.mentality === m.id
                                      ? 'bg-[#D4AF37]/15 border-[#D4AF37] text-white'
                                      : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.06]'
                                  }`}
                                >
                                  {m.labelAr}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="pt-4 border-t border-white/10 space-y-3">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-extrabold text-white">إجراء تبديل مباشر</span>
                              <span className="font-num text-[#F5C451]">
                                المتبقي: {liveMatch.maxSubs - liveMatch.subsUsed}/{liveMatch.maxSubs}
                              </span>
                            </div>

                            <select
                              value={subOutId}
                              disabled={liveMatch.status === 'finished'}
                              onChange={(e) => setSubOutId(e.target.value)}
                              className="w-full min-h-[40px] px-3 rounded-xl bg-[#12151E] border border-white/15 text-xs text-white"
                            >
                              {starters.map((p) => (
                                <option key={p.id} value={p.id}>
                                  خروج: {p.pos} · {p.name} ({p.ovr})
                                </option>
                              ))}
                            </select>

                            <select
                              value={subInId}
                              disabled={liveMatch.status === 'finished'}
                              onChange={(e) => setSubInId(e.target.value)}
                              className="w-full min-h-[40px] px-3 rounded-xl bg-[#12151E] border border-white/15 text-xs text-white"
                            >
                              {bench.map((p) => (
                                <option key={p.id} value={p.id}>
                                  دخول: {p.pos} · {p.name} ({p.ovr})
                                </option>
                              ))}
                            </select>

                            <button
                              type="button"
                              disabled={
                                liveMatch.status === 'finished' ||
                                liveMatch.subsUsed >= liveMatch.maxSubs ||
                                !bench.length
                              }
                              onClick={handleLiveSubstitution}
                              className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-[#D4AF37] hover:bg-[#F5C451] disabled:opacity-45 text-[#090A0F] font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer"
                            >
                              <RefreshCw className="w-3.5 h-3.5" />
                              <span>تنفيذ التبديل الآن</span>
                            </button>
                          </div>
                        </div>

                        <div className="xl:col-span-7 glass-panel rounded-2xl p-5">
                          <h3 className="text-sm font-extrabold text-white mb-4">
                            أحداث المباراة والتعليق المباشر
                          </h3>
                          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pl-1">
                            {[...liveMatch.events].reverse().map((ev, idx) => (
                              <div
                                key={`${ev.minute}-${idx}`}
                                className={`px-4 py-2.5 rounded-xl border text-xs sm:text-sm flex items-center justify-between gap-3 ${
                                  ev.type === 'goal'
                                    ? 'bg-[#D4AF37]/15 border-[#D4AF37]/50 text-white font-bold'
                                    : ev.type === 'yellow'
                                    ? 'bg-amber-500/10 border-amber-500/35 text-amber-200'
                                    : ev.type === 'sub' || ev.type === 'tactic'
                                    ? 'bg-[#DC143C]/10 border-[#DC143C]/30 text-slate-200'
                                    : 'bg-white/[0.02] border-white/10 text-slate-300'
                                }`}
                              >
                                <span>{ev.textAr}</span>
                                <span className="font-num text-xs text-[#F5C451] shrink-0">
                                  {ev.minute}&apos;
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {matchesSubTab === 'fixtures' && (
                <div className="space-y-5">
                  <div className="glass-panel rounded-2xl p-5">
                    <h3 className="text-base font-extrabold text-white mb-3">
                      سجل مبارياتك السابقة ({career.history.length})
                    </h3>
                    {career.history.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        لم تلعب أي مباراة بعد. ابدأ الجولة الأولى من تبويب المباراة الحية.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {career.history.map((m) => (
                          <div
                            key={m.id}
                            className="px-4 py-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between text-xs sm:text-sm"
                          >
                            <span className="font-num text-slate-400">جولة {m.round}</span>
                            <span className="font-bold text-white">{m.homeNameAr}</span>
                            <span className="font-num font-black text-[#F5C451]">
                              {m.homeGoals} - {m.awayGoals}
                            </span>
                            <span className="font-bold text-white">{m.awayNameAr}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {career.lastRoundFixtures && career.lastRoundFixtures.length > 0 && (
                    <div className="glass-panel rounded-2xl p-5">
                      <h3 className="text-base font-extrabold text-white mb-4">
                        كامل نتائج الجولة {career.lastRoundFixtures[0].round}
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {career.lastRoundFixtures.map((fix) => (
                          <div
                            key={fix.id}
                            className="px-4 py-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-2 text-xs sm:text-sm"
                          >
                            <span className="font-bold text-white truncate flex-1">
                              {fix.homeNameAr}
                            </span>
                            <span className="font-num font-black text-[#F5C451] px-3 shrink-0">
                              {fix.homeGoals} - {fix.awayGoals}
                            </span>
                            <span className="font-bold text-white truncate flex-1 text-left">
                              {fix.awayNameAr}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {matchesSubTab === 'table' && (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                  <div className="xl:col-span-8 glass-panel rounded-2xl p-5">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-base font-extrabold text-white">
                        جدول ترتيب {league.nameAr}
                      </h3>
                      <span className="font-num text-xs text-[#F5C451]">
                        الجولة {career.round}
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-right border-collapse">
                        <thead>
                          <tr className="border-b border-white/10 text-xs text-slate-400">
                            <th className="py-2.5 px-2.5">#</th>
                            <th className="py-2.5 px-2.5">النادي</th>
                            <th className="py-2.5 px-2.5">لعب</th>
                            <th className="py-2.5 px-2.5">ف</th>
                            <th className="py-2.5 px-2.5">ت</th>
                            <th className="py-2.5 px-2.5">خ</th>
                            <th className="py-2.5 px-2.5">له:عليه</th>
                            <th className="py-2.5 px-2.5">النقاط</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5 text-xs sm:text-sm">
                          {career.standings.map((row, idx) => {
                            const isUser = row.clubId === career.clubId;
                            return (
                              <tr
                                key={row.clubId}
                                className={
                                  isUser ? 'bg-[#D4AF37]/15 text-white font-bold' : 'text-slate-300'
                                }
                              >
                                <td className="py-2.5 px-2.5 font-num text-[#F5C451]">{idx + 1}</td>
                                <td className="py-2.5 px-2.5">{row.clubNameAr}</td>
                                <td className="py-2.5 px-2.5 font-num">{row.played}</td>
                                <td className="py-2.5 px-2.5 font-num">{row.won}</td>
                                <td className="py-2.5 px-2.5 font-num">{row.drawn}</td>
                                <td className="py-2.5 px-2.5 font-num">{row.lost}</td>
                                <td className="py-2.5 px-2.5 font-num">
                                  {row.gf}:{row.ga}
                                </td>
                                <td className="py-2.5 px-2.5 font-num font-bold text-[#F5C451]">
                                  {row.points}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Top Scorers & Assists */}
                  <div className="xl:col-span-4 glass-panel rounded-2xl p-5">
                    <h3 className="text-base font-extrabold text-[#F5C451] mb-4">
                      ترتيب الهدافين والصناعة
                    </h3>
                    {(career.leagueScorers ?? []).length === 0 ? (
                      <p className="text-xs text-slate-400">
                        ستظهر قائمة الهدافين وصانعي الأهداف تلقائياً بعد لعب الجولة الأولى.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {(career.leagueScorers ?? []).slice(0, 12).map((sc, i) => (
                          <div
                            key={sc.playerId}
                            className="px-3 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-white truncate">
                                <span className="font-num text-[#F5C451] ml-1.5">{i + 1}.</span>
                                {sc.playerName}
                              </div>
                              <div className="text-[11px] text-slate-400 truncate">
                                {sc.clubNameAr}
                              </div>
                            </div>
                            <div className="font-num text-xs shrink-0 text-left">
                              <span className="font-bold text-[#F5C451]">{sc.goals} هدف</span>
                              <span className="text-slate-400 mr-2">{sc.assists} أسيست</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ==================== 5. العالم (WORLD) ==================== */}
          {activeSection === 'world' && (
            <WorldSection allLeagues={allLeagues} userClub={userClub} currentLeague={league} />
          )}

          {/* ==================== 6. السوق (TRANSFER MARKET) ==================== */}
          {activeSection === 'market' && (
            <div className="space-y-5">
              <div className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-black text-white">سوق الانتقالات والمفاوضات</h2>
                  <p className="text-xs text-slate-400">
                    ميزانيتك المتاحة:{' '}
                    <strong className="font-num text-emerald-400">€{career.budgetM.toFixed(1)}M</strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1 p-1 bg-white/[0.04] rounded-xl">
                  {[
                    ['search', 'البحث والتصفية'],
                    ['negotiate', 'المفاوضات والعروض'],
                    ['listed', `المعروضون (${listedPlayers.length})`],
                    ['history', 'سجل الانتقالات'],
                  ].map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        playClickSound();
                        setMarketSubTab(k as 'search' | 'negotiate' | 'listed' | 'history');
                      }}
                      className={`px-3 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                        marketSubTab === k ? 'bg-[#D4AF37] text-[#090A0F]' : 'text-slate-300'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {marketSubTab === 'search' && (
                <div className="glass-panel rounded-2xl p-5 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="relative flex-1 min-w-[220px]">
                      <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={marketSearch}
                        onChange={(e) => setMarketSearch(e.target.value)}
                        placeholder="ابحث باسم اللاعب أو الجنسية..."
                        className="w-full min-h-[42px] pr-10 pl-3 rounded-xl bg-white/[0.04] border border-white/10 focus:border-[#D4AF37] focus:outline-none text-sm text-white"
                      />
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-slate-400">سقف السعر:</span>
                      <select
                        value={marketMaxPrice}
                        onChange={(e) => setMarketMaxPrice(Number(e.target.value))}
                        className="min-h-[40px] px-3 rounded-xl bg-[#12151E] border border-white/15 font-num text-white"
                      >
                        <option value={250}>الكل</option>
                        <option value={80}>حتى €80M</option>
                        <option value={40}>حتى €40M</option>
                        <option value={15}>حتى €15M</option>
                        <option value={5}>حتى €5M</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-1 p-1 bg-white/[0.04] rounded-xl">
                      {(['ALL', 'GK', 'DEF', 'MID', 'FWD'] as const).map((pos) => (
                        <button
                          key={pos}
                          type="button"
                          onClick={() => setMarketPos(pos)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                            marketPos === pos ? 'bg-[#D4AF37] text-[#090A0F]' : 'text-slate-300'
                          }`}
                        >
                          {pos === 'ALL' ? 'الكل' : pos}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {marketResults.map((p) => {
                      const affordable = career.budgetM >= p.valueM;
                      return (
                        <div
                          key={p.id}
                          onClick={() => setSelectedPlayer(p)}
                          className="bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 hover:border-[#D4AF37]/40 rounded-xl p-4 flex items-center justify-between gap-3 cursor-pointer transition-all"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-num text-lg font-bold text-[#F5C451]">{p.ovr}</span>
                              <span className="font-display text-xs text-slate-400">{p.pos}</span>
                              <span className="text-sm font-bold text-white truncate">{p.name}</span>
                            </div>
                            <p className="text-xs text-slate-400 mt-1">
                              {p.nat} · {p.age} سنة · PAC {p.pac} / SHO {p.sho}
                            </p>
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            <div className="text-left">
                              <div
                                className={`font-num text-sm font-bold ${
                                  affordable ? 'text-emerald-400' : 'text-red-400'
                                }`}
                              >
                                €{p.valueM.toFixed(1)}M
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleBuyPlayer(p);
                              }}
                              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer whitespace-nowrap ${
                                affordable
                                  ? 'bg-[#D4AF37] hover:bg-[#F5C451] text-[#090A0F]'
                                  : 'bg-white/[0.06] border border-white/10 text-slate-400 hover:text-red-300'
                              }`}
                            >
                              شراء
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {marketSubTab === 'negotiate' && (
                <div className="glass-panel rounded-2xl p-6 space-y-5">
                  <div className="flex items-center gap-2.5">
                    <Handshake className="w-5 h-5 text-[#F5C451]" />
                    <h3 className="text-base font-black text-white">غرفة المفاوضات المباشرة</h3>
                  </div>

                  {negotiationTarget ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                      <div className="space-y-3">
                        <label className="block text-xs text-slate-400">اختر اللاعب للتفاوض</label>
                        <select
                          value={negotiationTarget.id}
                          onChange={(e) => setNegTargetId(e.target.value)}
                          className="w-full min-h-[42px] px-3 rounded-xl bg-[#12151E] border border-white/15 text-sm text-white"
                        >
                          {marketResults.slice(0, 25).map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.pos} · OVR {p.ovr} · €{p.valueM.toFixed(1)}M)
                            </option>
                          ))}
                        </select>

                        <label className="block text-xs text-slate-400 pt-2">
                          نسبة العرض من القيمة السوقية: <strong className="font-num text-[#F5C451]">{negPercent}%</strong>
                        </label>
                        <input
                          type="range"
                          min={75}
                          max={110}
                          step={1}
                          value={negPercent}
                          onChange={(e) => setNegPercent(Number(e.target.value))}
                          className="w-full accent-[#D4AF37]"
                        />
                      </div>

                      <div className="p-5 rounded-2xl bg-white/[0.03] border border-[#D4AF37]/30 space-y-4">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-400">القيمة السوقية</span>
                          <span className="font-num text-white">€{negotiationTarget.valueM.toFixed(1)}M</span>
                        </div>
                        <div className="flex justify-between text-sm font-bold">
                          <span className="text-slate-300">قيمة عرضك</span>
                          <span className="font-num text-[#F5C451]">
                            €{(negotiationTarget.valueM * (negPercent / 100)).toFixed(1)}M
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={handleNegotiateOffer}
                          className="w-full min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-l from-[#D4AF37] to-[#F5C451] text-[#090A0F] font-extrabold text-sm cursor-pointer"
                        >
                          إرسال العرض الرسمي
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">لا توجد نتائج حالياً مطابقة للتصفية.</p>
                  )}
                </div>
              )}

              {marketSubTab === 'listed' && (
                <div className="glass-panel rounded-2xl p-5 space-y-3">
                  {listedPlayers.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      لا يوجد لاعبون معروضون للبيع أو الإعارة حالياً. يمكنك عرض أي لاعب من قسم &quot;الفريق&quot;.
                    </p>
                  ) : (
                    listedPlayers.map((p) => (
                      <div
                        key={p.id}
                        className="p-4 rounded-xl bg-white/[0.03] border border-white/10 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-sm font-bold text-white">
                            {p.name} ({p.pos} · <span className="font-num text-[#F5C451]">{p.ovr}</span>)
                          </div>
                          <div className="text-xs text-slate-400">
                            الحالة: {p.transferStatus === 'sell' ? 'معروض للبيع' : 'معروض للإعارة'}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleSellPlayer(p)}
                            className="px-3.5 py-2 rounded-lg bg-[#D4AF37] text-[#090A0F] text-xs font-extrabold cursor-pointer"
                          >
                            قبول عرض شراء (€{(p.valueM * 0.85).toFixed(1)}M)
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleTransferStatus(p, 'none')}
                            className="px-3 py-2 rounded-lg bg-white/10 text-xs text-slate-300 cursor-pointer"
                          >
                            إلغاء العرض
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {marketSubTab === 'history' && (
                <div className="glass-panel rounded-2xl p-5 space-y-2.5">
                  {(career.transferLog ?? []).length === 0 ? (
                    <p className="text-xs text-slate-400">لم تُبرم أي صفقات انتقالات بعد.</p>
                  ) : (
                    (career.transferLog ?? []).map((tr) => (
                      <div
                        key={tr.id}
                        className="px-4 py-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between text-xs sm:text-sm"
                      >
                        <div>
                          <span
                            className={`font-bold ml-2 ${
                              tr.type === 'in' ? 'text-emerald-400' : 'text-[#EF233C]'
                            }`}
                          >
                            {tr.type === 'in' ? 'شراء' : 'بيع'}
                          </span>
                          <span className="font-bold text-white">{tr.playerName}</span>
                          <span className="text-slate-400 mr-2 font-num">({tr.pos} · {tr.ovr})</span>
                        </div>
                        <div className="font-num font-bold text-[#F5C451]">
                          €{tr.feeM.toFixed(1)}M · جولة {tr.round}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* ==================== 7. النادي والإدارة ==================== */}
          {activeSection === 'club' && (
            <ClubManagementSection
              career={career}
              userClub={userClub}
              userRank={userRank}
              onUpdateCareer={onUpdateCareer}
              onNotice={showNotice}
            />
          )}

          {/* ==================== 8. الأكاديمية ==================== */}
          {activeSection === 'academy' && (
            <AcademySection
              career={career}
              onUpdateCareer={onUpdateCareer}
              onNotice={showNotice}
            />
          )}

          {/* ==================== 10. الإعدادات ==================== */}
          {activeSection === 'settings' && (
            <SettingsSection
              career={career}
              muted={muted}
              onToggleMute={onToggleMute}
              onUpdateCareer={onUpdateCareer}
              onResetCareer={onResetCareer}
              onNotice={showNotice}
            />
          )}
        </main>
      </div>

      {/* Player Inspection Modal */}
      {selectedPlayer && (
        <PlayerCardModal
          player={selectedPlayer}
          isStarter={career.startingXIIds.includes(selectedPlayer.id)}
          canBuy={!career.squad.some((p) => p.id === selectedPlayer.id)}
          canSell={career.squad.some((p) => p.id === selectedPlayer.id)}
          onClose={() => setSelectedPlayer(null)}
          onToggleLineup={
            career.squad.some((p) => p.id === selectedPlayer.id)
              ? handleToggleLineupModal
              : undefined
          }
          onBuy={handleBuyPlayer}
          onSell={handleSellPlayer}
        />
      )}
    </div>
  );
};
