import React, { useMemo, useState } from 'react';
import {
  Globe2,
  ArrowLeftRight,
  Wallet,
  Building2,
  ShieldCheck,
  Dumbbell,
  UserPlus,
  Volume2,
  VolumeX,
  RotateCcw,
  Sparkles,
  Award,
} from 'lucide-react';
import type {
  CareerState,
  Club,
  ContinentId,
  League,
  Player,
} from '../../types/game';
import { SPONSOR_DEALS, generateYouthProspect } from '../../utils/engine';
import { ClubCrest } from '../ClubCrest';
import { playClickSound, playGoalSound } from '../../utils/sound';

interface WorldSectionProps {
  allLeagues: League[];
  userClub: Club;
  currentLeague: League;
}

export const WorldSection: React.FC<WorldSectionProps> = ({
  allLeagues,
  userClub,
  currentLeague,
}) => {
  const [subTab, setSubTab] = useState<'leagues' | 'compare'>('leagues');
  const [continent, setContinent] = useState<ContinentId>(currentLeague.continent);
  const [selectedLeagueId, setSelectedLeagueId] = useState<string>(currentLeague.id);
  const [compareLeagueA, setCompareLeagueA] = useState<string>(currentLeague.id);
  const [compareClubAId, setCompareClubAId] = useState<string>(userClub.id);
  const [compareLeagueB, setCompareLeagueB] = useState<string>(allLeagues[0]?.id || currentLeague.id);
  const [compareClubBId, setCompareClubBId] = useState<string>(
    allLeagues[0]?.clubs[0]?.id || userClub.id
  );

  const continentLeagues = useMemo(
    () => allLeagues.filter((l) => l.continent === continent),
    [allLeagues, continent]
  );

  const inspectedLeague = useMemo(
    () => allLeagues.find((l) => l.id === selectedLeagueId) || continentLeagues[0],
    [allLeagues, selectedLeagueId, continentLeagues]
  );

  const clubA = useMemo(() => {
    const lg = allLeagues.find((l) => l.id === compareLeagueA);
    return lg?.clubs.find((c) => c.id === compareClubAId) || userClub;
  }, [allLeagues, compareLeagueA, compareClubAId, userClub]);

  const clubB = useMemo(() => {
    const lg = allLeagues.find((l) => l.id === compareLeagueB);
    return lg?.clubs.find((c) => c.id === compareClubBId) || lg?.clubs[0] || userClub;
  }, [allLeagues, compareLeagueB, compareClubBId, userClub]);

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-white">عالم كرة القدم · 30 دورياً عالمياً وعربياً</h2>
          <p className="text-xs text-slate-400">
            استكشف الدوريات والأندية عبر القارات الثلاث وقارن القوة الفنية والميزانيات
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white/[0.04] rounded-xl">
          <button
            type="button"
            onClick={() => {
              playClickSound();
              setSubTab('leagues');
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
              subTab === 'leagues' ? 'bg-[#D4AF37] text-[#090A0F]' : 'text-slate-300'
            }`}
          >
            الدوريات والأندية
          </button>
          <button
            type="button"
            onClick={() => {
              playClickSound();
              setSubTab('compare');
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
              subTab === 'compare' ? 'bg-[#D4AF37] text-[#090A0F]' : 'text-slate-300'
            }`}
          >
            مقارنة القوى
          </button>
        </div>
      </div>

      {subTab === 'leagues' && (
        <div className="space-y-5">
          {/* Continent Filter */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['europe', 'أوروبا (20 دورياً)'],
                ['africa', 'أفريقيا (5 دوريات)'],
                ['asia', 'آسيا (5 دوريات)'],
              ] as const
            ).map(([cid, label]) => (
              <button
                key={cid}
                type="button"
                onClick={() => {
                  playClickSound();
                  setContinent(cid);
                  const first = allLeagues.find((l) => l.continent === cid);
                  if (first) setSelectedLeagueId(first.id);
                }}
                className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors ${
                  continent === cid
                    ? 'bg-[#D4AF37] text-[#090A0F]'
                    : 'glass-panel text-slate-300 hover:text-white'
                }`}
              >
                <Globe2 className="w-4 h-4" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Leagues List */}
            <div className="lg:col-span-5 glass-panel rounded-2xl p-4 space-y-2 max-h-[520px] overflow-y-auto">
              {continentLeagues.map((lg) => {
                const active = inspectedLeague?.id === lg.id;
                return (
                  <button
                    key={lg.id}
                    type="button"
                    onClick={() => {
                      playClickSound();
                      setSelectedLeagueId(lg.id);
                    }}
                    className={`w-full text-right px-4 py-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                      active
                        ? 'bg-[#D4AF37]/15 border-[#D4AF37] text-white'
                        : 'bg-white/[0.02] border-white/5 hover:bg-white/[0.05] text-slate-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold truncate">{lg.nameAr}</div>
                      <div className="text-[11px] text-slate-400">{lg.countryAr}</div>
                    </div>
                    <span className="font-num text-xs text-[#F5C451] shrink-0">
                      {lg.clubs.length} نادٍ
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Clubs in Selected League */}
            {inspectedLeague && (
              <div className="lg:col-span-7 glass-panel rounded-2xl p-5">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-white/10">
                  <div>
                    <h3 className="text-base font-black text-white">{inspectedLeague.nameAr}</h3>
                    <p className="text-xs text-slate-400">
                      {inspectedLeague.countryAr} · {inspectedLeague.name}
                    </p>
                  </div>
                  <span className="font-num text-xs text-[#F5C451]">
                    {inspectedLeague.clubs.length} نادياً
                  </span>
                </div>

                <div className="space-y-2.5 max-h-[430px] overflow-y-auto pl-1">
                  {inspectedLeague.clubs.map((c) => (
                    <div
                      key={c.id}
                      className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <ClubCrest
                          shortName={c.shortName}
                          primaryColor={c.primaryColor}
                          secondaryColor={c.secondaryColor}
                          size={38}
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-extrabold text-white truncate">
                            {c.nameAr}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            الميزانية €{c.budgetM}M · {c.players.length} لاعباً
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 font-num text-xs shrink-0">
                        <span className="text-slate-400">هجوم {c.att}</span>
                        <span className="text-slate-400">دفاع {c.def}</span>
                        <span className="text-base font-black text-[#F5C451]">{c.ovr}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'compare' && (
        <div className="glass-panel rounded-2xl p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Club A Picker */}
            <div className="p-4 rounded-xl bg-white/[0.03] border border-[#D4AF37]/30 space-y-3">
              <div className="text-xs font-bold text-[#F5C451]">النادي الأول</div>
              <select
                value={compareLeagueA}
                onChange={(e) => {
                  const lg = allLeagues.find((l) => l.id === e.target.value);
                  setCompareLeagueA(e.target.value);
                  if (lg?.clubs[0]) setCompareClubAId(lg.clubs[0].id);
                }}
                className="w-full min-h-[40px] px-3 rounded-lg bg-[#12151E] border border-white/15 text-xs text-white"
              >
                {allLeagues.map((lg) => (
                  <option key={lg.id} value={lg.id}>
                    {lg.nameAr}
                  </option>
                ))}
              </select>
              <select
                value={clubA.id}
                onChange={(e) => setCompareClubAId(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-lg bg-[#12151E] border border-white/15 text-xs text-white"
              >
                {(allLeagues.find((l) => l.id === compareLeagueA)?.clubs || []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nameAr} (OVR {c.ovr})
                  </option>
                ))}
              </select>
            </div>

            {/* Club B Picker */}
            <div className="p-4 rounded-xl bg-white/[0.03] border border-[#DC143C]/35 space-y-3">
              <div className="text-xs font-bold text-[#EF233C]">النادي الثاني</div>
              <select
                value={compareLeagueB}
                onChange={(e) => {
                  const lg = allLeagues.find((l) => l.id === e.target.value);
                  setCompareLeagueB(e.target.value);
                  if (lg?.clubs[0]) setCompareClubBId(lg.clubs[0].id);
                }}
                className="w-full min-h-[40px] px-3 rounded-lg bg-[#12151E] border border-white/15 text-xs text-white"
              >
                {allLeagues.map((lg) => (
                  <option key={lg.id} value={lg.id}>
                    {lg.nameAr}
                  </option>
                ))}
              </select>
              <select
                value={clubB.id}
                onChange={(e) => setCompareClubBId(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-lg bg-[#12151E] border border-white/15 text-xs text-white"
              >
                {(allLeagues.find((l) => l.id === compareLeagueB)?.clubs || []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nameAr} (OVR {c.ovr})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Comparison Bars */}
          <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/10 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <ClubCrest
                  shortName={clubA.shortName}
                  primaryColor={clubA.primaryColor}
                  secondaryColor={clubA.secondaryColor}
                  size={48}
                />
                <div>
                  <div className="font-black text-white">{clubA.nameAr}</div>
                  <div className="font-num text-xs text-[#F5C451]">OVR {clubA.ovr}</div>
                </div>
              </div>

              <ArrowLeftRight className="w-5 h-5 text-slate-400" />

              <div className="flex items-center gap-3 text-left">
                <div>
                  <div className="font-black text-white">{clubB.nameAr}</div>
                  <div className="font-num text-xs text-[#EF233C]">OVR {clubB.ovr}</div>
                </div>
                <ClubCrest
                  shortName={clubB.shortName}
                  primaryColor={clubB.primaryColor}
                  secondaryColor={clubB.secondaryColor}
                  size={48}
                />
              </div>
            </div>

            {[
              { label: 'التقييم العام', a: clubA.ovr, b: clubB.ovr },
              { label: 'قوة الهجوم', a: clubA.att, b: clubB.att },
              { label: 'سيطرة الوسط', a: clubA.mid, b: clubB.mid },
              { label: 'صلابة الدفاع', a: clubA.def, b: clubB.def },
              { label: 'الميزانية (€M)', a: clubA.budgetM, b: clubB.budgetM },
            ].map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-num">
                  <span className="font-bold text-[#F5C451]">{row.a}</span>
                  <span className="text-slate-300 font-sans font-semibold">{row.label}</span>
                  <span className="font-bold text-[#EF233C]">{row.b}</span>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden flex">
                  <div
                    className="h-full bg-[#D4AF37]"
                    style={{
                      width: `${Math.round((row.a / Math.max(1, row.a + row.b)) * 100)}%`,
                    }}
                  />
                  <div className="h-full bg-[#DC143C] flex-1" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

interface ClubManagementProps {
  career: CareerState;
  userClub: Club;
  userRank: number;
  onUpdateCareer: (next: CareerState) => void;
  onNotice: (text: string, tone?: 'success' | 'error') => void;
}

export const ClubManagementSection: React.FC<ClubManagementProps> = ({
  career,
  userClub,
  userRank,
  onUpdateCareer,
  onNotice,
}) => {
  const [subTab, setSubTab] = useState<'finance' | 'sponsors' | 'board'>('finance');
  const wageBillM = useMemo(
    () => Math.round((career.squad.reduce((s, p) => s + p.wageK, 0) / 1000) * 10) / 10,
    [career.squad]
  );

  const stadiumLevel = career.stadiumLevel ?? 2;
  const stadiumUpgradeCost = stadiumLevel * 8;
  const boardConf = career.boardConfidence ?? 78;
  const fanConf = career.fanConfidence ?? 80;
  const activeSponsor =
    SPONSOR_DEALS.find((s) => s.id === career.activeSponsorId) || SPONSOR_DEALS[0];

  const handleUpgradeStadium = () => {
    if (stadiumLevel >= 5) {
      onNotice('وصل الملعب إلى أقصى سعة وتطوير متاح (المستوى 5)', 'error');
      return;
    }
    if (career.budgetM < stadiumUpgradeCost) {
      onNotice(`الميزانية غير كافية لتطوير الملعب (المطلوب €${stadiumUpgradeCost}M)`, 'error');
      return;
    }
    playGoalSound();
    const nextLevel = stadiumLevel + 1;
    const nextBudget = Math.round((career.budgetM - stadiumUpgradeCost) * 10) / 10;
    onUpdateCareer({
      ...career,
      stadiumLevel: nextLevel,
      budgetM: nextBudget,
      fanConfidence: Math.min(100, fanConf + 6),
      financeLog: [
        {
          id: `fin-stad-${Date.now()}`,
          labelAr: `تطوير مدرجات ومرافق الملعب إلى المستوى ${nextLevel}`,
          amountM: -stadiumUpgradeCost,
          round: career.round,
        },
        ...(career.financeLog ?? []),
      ],
      lastUpdated: Date.now(),
    });
    onNotice(`تم تطوير ملعب ${userClub.nameAr} إلى المستوى ${nextLevel}!`, 'success');
  };

  const handleSelectSponsor = (spId: string) => {
    if (career.activeSponsorId === spId) return;
    const sp = SPONSOR_DEALS.find((s) => s.id === spId);
    if (!sp) return;
    playClickSound();
    onUpdateCareer({
      ...career,
      activeSponsorId: sp.id,
      budgetM: Math.round((career.budgetM + sp.signingBonusM) * 10) / 10,
      financeLog: [
        {
          id: `fin-sp-${Date.now()}`,
          labelAr: `مكافأة توقيع عقد رعاية: ${sp.nameAr}`,
          amountM: sp.signingBonusM,
          round: career.round,
        },
        ...(career.financeLog ?? []),
      ],
      lastUpdated: Date.now(),
    });
    onNotice(`تم توقيع عقد الرعاية مع ${sp.nameAr} (+€${sp.signingBonusM}M)`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-white">النادي والإدارة · {userClub.nameAr}</h2>
          <p className="text-xs text-slate-400">
            إدارة الميزانية والعقود التجارية وتطوير المنشآت ومتابعة ثقة مجلس الإدارة
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white/[0.04] rounded-xl">
          {[
            ['finance', 'المالية والمصروفات'],
            ['sponsors', 'الرعاة والملعب'],
            ['board', 'ثقة الإدارة والجماهير'],
          ].map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                playClickSound();
                setSubTab(k as 'finance' | 'sponsors' | 'board');
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                subTab === k ? 'bg-[#D4AF37] text-[#090A0F]' : 'text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'finance' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="glass-panel-gold rounded-2xl p-5">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Wallet className="w-4 h-4 text-[#F5C451]" />
                <span>الميزانية المتاحة</span>
              </div>
              <div className="font-num text-2xl font-black text-emerald-400 mt-2">
                €{career.budgetM.toFixed(1)}M
              </div>
            </div>
            <div className="glass-panel rounded-2xl p-5">
              <div className="text-xs text-slate-400">فاتورة الرواتب الأسبوعية</div>
              <div className="font-num text-2xl font-black text-[#EF233C] mt-2">
                -€{wageBillM.toFixed(1)}M
              </div>
            </div>
            <div className="glass-panel rounded-2xl p-5">
              <div className="text-xs text-slate-400">دخل الرعاية والملعب / جولة</div>
              <div className="font-num text-2xl font-black text-[#F5C451] mt-2">
                +€{(activeSponsor.bonusPerMatchM + stadiumLevel * 0.45).toFixed(1)}M
              </div>
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-5">
            <h3 className="text-sm font-extrabold text-white mb-3">سجل العمليات المالية</h3>
            <div className="space-y-2 max-h-[340px] overflow-y-auto pl-1">
              {(career.financeLog ?? []).map((item) => (
                <div
                  key={item.id}
                  className="px-4 py-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between text-xs sm:text-sm"
                >
                  <span className="text-slate-200">{item.labelAr}</span>
                  <span
                    className={`font-num font-bold shrink-0 ${
                      item.amountM >= 0 ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {item.amountM >= 0 ? `+€${item.amountM.toFixed(1)}M` : `-€${Math.abs(item.amountM).toFixed(1)}M`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'sponsors' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 glass-panel rounded-2xl p-5 space-y-4">
            <h3 className="text-sm font-extrabold text-[#F5C451]">عقود الرعاية التجارية</h3>
            {SPONSOR_DEALS.map((sp) => {
              const isSelected = sp.id === activeSponsor.id;
              return (
                <div
                  key={sp.id}
                  className={`p-4 rounded-xl border flex flex-wrap items-center justify-between gap-4 ${
                    isSelected
                      ? 'bg-[#D4AF37]/12 border-[#D4AF37]'
                      : 'bg-white/[0.03] border-white/10'
                  }`}
                >
                  <div>
                    <div className="text-xs text-[#F5C451] font-semibold">{sp.tierAr}</div>
                    <div className="text-base font-black text-white mt-0.5">{sp.nameAr}</div>
                    <div className="text-xs text-slate-400 font-num mt-1">
                      مكافأة كل مباراة: +€{sp.bonusPerMatchM}M · منحة التوقيع: €{sp.signingBonusM}M
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isSelected}
                    onClick={() => handleSelectSponsor(sp.id)}
                    className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer ${
                      isSelected
                        ? 'bg-[#D4AF37] text-[#090A0F]'
                        : 'bg-white/[0.07] hover:bg-white/[0.14] text-white'
                    }`}
                  >
                    {isSelected ? 'الراعي الحالي' : 'توقيع العقد'}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-5 glass-panel-gold rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-3">
              <Building2 className="w-6 h-6 text-[#F5C451]" />
              <div>
                <h3 className="text-base font-black text-white">تطوير الملعب والمنشآت</h3>
                <p className="text-xs text-slate-400">المستوى الحالي: {stadiumLevel} / 5</p>
              </div>
            </div>
            <div className="p-4 rounded-xl bg-white/[0.04] border border-white/10 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">السعة التقديرية</span>
                <span className="font-num font-bold text-white">
                  {(25000 + stadiumLevel * 12000).toLocaleString('en-US')} متفرج
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">عائد التذاكر لكل جولة</span>
                <span className="font-num font-bold text-emerald-400">
                  +€{(stadiumLevel * 0.45).toFixed(1)}M
                </span>
              </div>
            </div>
            <button
              type="button"
              disabled={stadiumLevel >= 5}
              onClick={handleUpgradeStadium}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-l from-[#D4AF37] to-[#F5C451] disabled:opacity-50 text-[#090A0F] font-extrabold text-sm cursor-pointer"
            >
              {stadiumLevel >= 5
                ? 'الملعب مطوّر بالكامل'
                : `توسعة الملعب (€${stadiumUpgradeCost}M)`}
            </button>
          </div>
        </div>
      )}

      {subTab === 'board' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[
            {
              title: 'ثقة مجلس الإدارة',
              val: boardConf,
              desc: `الهدف الرئيسي: إنهاء الموسم ضمن المراكز المتقدمة (المركز الحالي #${userRank})`,
            },
            {
              title: 'رضا الجماهير',
              val: fanConf,
              desc: 'يرتفع بتحقيق الانتصارات والتعاقدات القوية وتطوير الملعب',
            },
          ].map((m) => (
            <div key={m.title} className="glass-panel rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-[#F5C451]" />
                  <h3 className="text-base font-black text-white">{m.title}</h3>
                </div>
                <span className="font-num text-2xl font-black text-[#F5C451]">{m.val}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-l from-[#F5C451] to-[#D4AF37]"
                  style={{ width: `${m.val}%` }}
                />
              </div>
              <p className="text-xs text-slate-400">{m.desc}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

interface AcademySectionProps {
  career: CareerState;
  onUpdateCareer: (next: CareerState) => void;
  onNotice: (text: string, tone?: 'success' | 'error') => void;
}

export const AcademySection: React.FC<AcademySectionProps> = ({
  career,
  onUpdateCareer,
  onNotice,
}) => {
  const [subTab, setSubTab] = useState<'training' | 'youth'>('training');
  const alreadyTrained = (career.trainedRound ?? 0) >= career.round;
  const youthList = career.scoutedYouth ?? [];

  const handleRunTraining = (focus: 'fitness' | 'attack' | 'defense' | 'tactics') => {
    if (alreadyTrained) {
      onNotice('تم تنفيذ الحصة التدريبية لهذه الجولة بالفعل، العب المباراة التالية أولاً', 'error');
      return;
    }
    playGoalSound();
    const updatedSquad = career.squad.map((p) => {
      let nextOvr = p.ovr;
      let nextFit = p.fitness ?? 90;
      let nextMorale = p.morale ?? 82;
      if (focus === 'fitness') {
        nextFit = Math.min(100, nextFit + 12);
        nextMorale = Math.min(100, nextMorale + 4);
      } else if (focus === 'attack' && (p.posGroup === 'FWD' || p.posGroup === 'MID')) {
        if (p.age <= 26 && Math.random() < 0.45) nextOvr = Math.min(94, p.ovr + 1);
      } else if (focus === 'defense' && (p.posGroup === 'DEF' || p.posGroup === 'GK')) {
        if (p.age <= 27 && Math.random() < 0.45) nextOvr = Math.min(94, p.ovr + 1);
      } else if (focus === 'tactics') {
        nextMorale = Math.min(100, nextMorale + 6);
        nextFit = Math.min(100, nextFit + 4);
      }
      return { ...p, ovr: nextOvr, fitness: nextFit, morale: nextMorale };
    });

    onUpdateCareer({
      ...career,
      squad: updatedSquad,
      trainedRound: career.round,
      lastUpdated: Date.now(),
    });
    onNotice('تم إتمام الحصة التدريبية الأسبوعية بنجاح ورفع جاهزية اللاعبين!', 'success');
  };

  const handleScoutYouth = () => {
    if (career.budgetM < 1.5) {
      onNotice('تحتاج إلى €1.5M لإرسال الكشافين للبحث عن موهبة جديدة', 'error');
      return;
    }
    playClickSound();
    const prospect = generateYouthProspect(
      career.clubId,
      career.continent,
      career.round * 13 + youthList.length * 7 + Math.floor(Math.random() * 50)
    );
    onUpdateCareer({
      ...career,
      budgetM: Math.round((career.budgetM - 1.5) * 10) / 10,
      scoutedYouth: [prospect, ...youthList],
      lastUpdated: Date.now(),
    });
    onNotice(`اكتشف الكشافون موهبة شابة جديدة: ${prospect.name} (${prospect.pos})`, 'success');
  };

  const handlePromoteYouth = (youth: Player) => {
    playGoalSound();
    onUpdateCareer({
      ...career,
      squad: [youth, ...career.squad],
      scoutedYouth: youthList.filter((y) => y.id !== youth.id),
      lastUpdated: Date.now(),
    });
    onNotice(`تم تصعيد ${youth.name} من الأكاديمية إلى الفريق الأول!`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-white">الأكاديمية والتدريب الأسبوعي</h2>
          <p className="text-xs text-slate-400">
            طوّر مهارات ولياقة الفريق الأول واكتشف مواهب قطاع الناشئين
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-white/[0.04] rounded-xl">
          <button
            type="button"
            onClick={() => {
              playClickSound();
              setSubTab('training');
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
              subTab === 'training' ? 'bg-[#D4AF37] text-[#090A0F]' : 'text-slate-300'
            }`}
          >
            تدريب الفريق
          </button>
          <button
            type="button"
            onClick={() => {
              playClickSound();
              setSubTab('youth');
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer ${
              subTab === 'youth' ? 'bg-[#D4AF37] text-[#090A0F]' : 'text-slate-300'
            }`}
          >
            الناشئون ({youthList.length})
          </button>
        </div>
      </div>

      {subTab === 'training' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            {
              id: 'fitness' as const,
              title: 'الاستشفاء واللياقة البدنية',
              desc: 'يرفع اللياقة البدنية بنسبة +12% لجميع اللاعبين ويعزز المعنويات',
            },
            {
              id: 'attack' as const,
              title: 'تدريبات الإنهاء والهجوم',
              desc: 'يركّز على تطوير تقييم المهاجمين ولاعبي الوسط الشباب',
            },
            {
              id: 'defense' as const,
              title: 'التمركز والصلابة الدفاعية',
              desc: 'يركّز على تطوير قدرات المدافعين وحراس المرمى الشباب',
            },
            {
              id: 'tactics' as const,
              title: 'المناورة التكتيكية والانسجام',
              desc: 'يرفع الروح المعنوية والانسجام الجماعي قبل المباراة القادمة',
            },
          ].map((drill) => (
            <div key={drill.id} className="glass-panel rounded-2xl p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2.5 text-[#F5C451] mb-2">
                  <Dumbbell className="w-5 h-5" />
                  <h3 className="text-base font-black text-white">{drill.title}</h3>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{drill.desc}</p>
              </div>
              <button
                type="button"
                disabled={alreadyTrained}
                onClick={() => handleRunTraining(drill.id)}
                className="mt-4 min-h-[42px] px-4 py-2 rounded-xl bg-[#D4AF37] hover:bg-[#F5C451] disabled:opacity-45 text-[#090A0F] font-extrabold text-xs cursor-pointer"
              >
                {alreadyTrained ? 'تم التدريب في هذه الجولة' : 'بدء الحصة التدريبية'}
              </button>
            </div>
          ))}
        </div>
      )}

      {subTab === 'youth' && (
        <div className="space-y-4">
          <div className="glass-panel-gold rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-black text-white">قطاع الناشئين والكشافون</h3>
              <p className="text-xs text-slate-300">
                أرسل كشافي النادي لاستقطاب موهبة شابة (16–18 سنة) بتكلفة €1.5M
              </p>
            </div>
            <button
              type="button"
              onClick={handleScoutYouth}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-gradient-to-l from-[#D4AF37] to-[#F5C451] text-[#090A0F] font-extrabold text-xs flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>كشف موهبة جديدة (€1.5M)</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {youthList.map((y) => (
              <div key={y.id} className="glass-panel rounded-2xl p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-sm font-black text-white">{y.name}</div>
                    <div className="text-xs text-slate-400">
                      {y.pos} · {y.age} سنة · {y.nat}
                    </div>
                  </div>
                  <div className="text-left font-num">
                    <div className="text-lg font-black text-[#F5C451]">{y.ovr}</div>
                    <div className="text-[10px] text-emerald-400">سقف التطور {y.potential}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handlePromoteYouth(y)}
                  className="w-full min-h-[38px] px-3 py-1.5 rounded-xl bg-white/[0.08] hover:bg-[#D4AF37] hover:text-[#090A0F] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>تصعيد للفريق الأول</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

interface SettingsSectionProps {
  career: CareerState;
  muted: boolean;
  onToggleMute: () => void;
  onUpdateCareer: (next: CareerState) => void;
  onResetCareer: () => void;
  onNotice: (text: string, tone?: 'success' | 'error') => void;
}

export const SettingsSection: React.FC<SettingsSectionProps> = ({
  career,
  muted,
  onToggleMute,
  onUpdateCareer,
  onResetCareer,
  onNotice,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-2xl p-6 space-y-6">
        <div>
          <h2 className="text-lg font-black text-white">الإعدادات وتفضيلات اللعب</h2>
          <p className="text-xs text-slate-400">
            تخصيص الصوت وسرعة المحاكاة الافتراضية وتفضيلات العرض وإدارة الحفظ
          </p>
        </div>

        {/* Sound Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-t border-white/10">
          <div>
            <div className="text-sm font-bold text-white">المؤثرات الصوتية</div>
            <div className="text-xs text-slate-400">أصوات النقرات والأهداف أثناء المباراة</div>
          </div>
          <button
            type="button"
            onClick={onToggleMute}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-bold text-white flex items-center gap-2 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-[#F5C451]" />}
            <span>{muted ? 'مكتوم' : 'مفعّل'}</span>
          </button>
        </div>

        {/* Default Match Speed */}
        <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-t border-white/10">
          <div>
            <div className="text-sm font-bold text-white">سرعة محاكاة المباريات الافتراضية</div>
            <div className="text-xs text-slate-400">السرعة التي تبدأ بها المباريات الحية</div>
          </div>
          <div className="flex items-center gap-2">
            {([1, 2, 4] as const).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => {
                  playClickSound();
                  onUpdateCareer({ ...career, preferredSpeed: spd, lastUpdated: Date.now() });
                  onNotice(`تم ضبط السرعة الافتراضية على ${spd}x`, 'success');
                }}
                className={`min-h-[40px] px-4 rounded-xl font-num text-xs font-bold cursor-pointer ${
                  (career.preferredSpeed ?? 1) === spd
                    ? 'bg-[#D4AF37] text-[#090A0F]'
                    : 'bg-white/[0.05] text-slate-300'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>
        </div>

        {/* Compact Tables Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-t border-white/10">
          <div>
            <div className="text-sm font-bold text-white">نمط عرض الجداول المضغوط</div>
            <div className="text-xs text-slate-400">تقليل ارتفاع الصفوف في قوائم اللاعبين والترتيب</div>
          </div>
          <button
            type="button"
            onClick={() => {
              playClickSound();
              onUpdateCareer({
                ...career,
                compactTables: !career.compactTables,
                lastUpdated: Date.now(),
              });
            }}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-bold cursor-pointer ${
              career.compactTables
                ? 'bg-[#D4AF37] text-[#090A0F]'
                : 'bg-white/[0.06] text-slate-300 border border-white/15'
            }`}
          >
            {career.compactTables ? 'مفعّل' : 'قياسي'}
          </button>
        </div>

        {/* Reset Save / Start New Career */}
        <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-sm font-bold text-red-300">إعادة ضبط الحفظ أو بدء مهنة جديدة</div>
            <div className="text-xs text-slate-400">
              يسمح لك باختيار قارة ودوري ونادٍ جديد بالكامل
            </div>
          </div>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#DC143C]/20 hover:bg-[#DC143C]/35 border border-[#DC143C]/45 text-xs font-bold text-red-200 flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>بدء مهنة جديدة</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playClickSound();
                  onResetCareer();
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#DC143C] text-white text-xs font-extrabold cursor-pointer"
              >
                تأكيد المسح والبدء من جديد
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[40px] px-3 py-2 rounded-xl bg-white/10 text-xs text-slate-300 cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Achievements / Manager Summary */}
      <div className="glass-panel rounded-2xl p-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Award className="w-5 h-5 text-[#F5C451]" />
          <span className="text-xs sm:text-sm text-slate-300">
            يتم حفظ جميع التغييرات تلقائياً في متصفحك (LocalStorage)
          </span>
        </div>
        <span className="font-num text-xs text-[#F5C451]">الجولة {career.round}</span>
      </div>
    </div>
  );
};
