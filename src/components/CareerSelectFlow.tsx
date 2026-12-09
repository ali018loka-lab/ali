import React, { useMemo, useState } from 'react';
import { ArrowRight, Globe2, Search, Shield, Trophy, Play } from 'lucide-react';
import type { CareerState, Club, ContinentId, League } from '../types/game';
import { ClubCrest } from './ClubCrest';
import { playClickSound } from '../utils/sound';

interface CareerSelectFlowProps {
  leagues: League[];
  savedCareer: CareerState | null;
  onBackToMenu: () => void;
  onResumeSaved: () => void;
  onStartCareer: (club: Club, league: League, managerName: string) => void;
}

const CONTINENTS: {
  id: ContinentId;
  titleAr: string;
  subtitleAr: string;
  accent: string;
}[] = [
  {
    id: 'europe',
    titleAr: 'أوروبا',
    subtitleAr: '20 دورياً أوروبياً · عمالقة البريميرليغ ولا ليغا والكالتشيو والبوندسليغا',
    accent: 'from-[#D4AF37]/20 to-transparent border-[#D4AF37]/30 hover:border-[#F5C451]',
  },
  {
    id: 'africa',
    titleAr: 'أفريقيا',
    subtitleAr: '5 دوريات أفريقية · الدوري المصري والمغربي والتونسي والجزائري وجنوب أفريقيا',
    accent: 'from-[#DC143C]/20 to-transparent border-[#DC143C]/30 hover:border-[#EF233C]',
  },
  {
    id: 'asia',
    titleAr: 'آسيا',
    subtitleAr: '5 دوريات آسيوية · دوري روشن السعودي والإماراتي والقطري والياباني والكوري',
    accent: 'from-amber-500/20 to-transparent border-amber-500/30 hover:border-amber-400',
  },
];

export const CareerSelectFlow: React.FC<CareerSelectFlowProps> = ({
  leagues,
  savedCareer,
  onBackToMenu,
  onResumeSaved,
  onStartCareer,
}) => {
  const [step, setStep] = useState<'continent' | 'league' | 'club'>('continent');
  const [selectedContinent, setSelectedContinent] = useState<ContinentId | null>(null);
  const [selectedLeague, setSelectedLeague] = useState<League | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [managerName, setManagerName] = useState('المدرب الملكي');

  const continentLeagues = useMemo(() => {
    if (!selectedContinent) return [];
    const list = leagues.filter((l) => l.continent === selectedContinent);
    if (!searchQuery.trim()) return list;
    const q = searchQuery.trim().toLowerCase();
    return list.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.nameAr.includes(q) ||
        l.countryAr.includes(q)
    );
  }, [leagues, selectedContinent, searchQuery]);

  const leagueClubs = useMemo(() => {
    if (!selectedLeague) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return selectedLeague.clubs;
    return selectedLeague.clubs.filter(
      (c) => c.name.toLowerCase().includes(q) || c.nameAr.includes(q)
    );
  }, [selectedLeague, searchQuery]);

  const savedClubInfo = useMemo(() => {
    if (!savedCareer) return null;
    const lg = leagues.find((l) => l.id === savedCareer.leagueId);
    const cl = lg?.clubs.find((c) => c.id === savedCareer.clubId);
    return lg && cl ? { league: lg, club: cl } : null;
  }, [leagues, savedCareer]);

  const handleBack = () => {
    playClickSound();
    setSearchQuery('');
    if (step === 'club') {
      setStep('league');
      setSelectedLeague(null);
    } else if (step === 'league') {
      setStep('continent');
      setSelectedContinent(null);
    } else {
      onBackToMenu();
    }
  };

  return (
    <div className="min-h-screen stadium-backdrop px-4 sm:px-8 py-6 max-w-7xl mx-auto">
      {/* Top Bar with Permanent Back Button */}
      <header className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-white/10">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={handleBack}
            className="min-h-[44px] px-4 py-2 rounded-xl glass-panel hover:border-[#D4AF37]/50 text-slate-100 font-semibold text-sm flex items-center gap-2 transition-all hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
          >
            <ArrowRight className="w-4 h-4 text-[#D4AF37]" />
            <span>رجوع</span>
          </button>

          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
              طور المهنة أوفلاين
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              {step === 'continent' && 'الخطوة 1 من 3 · اختر القارة'}
              {step === 'league' && 'الخطوة 2 من 3 · اختر الدوري'}
              {step === 'club' && `الخطوة 3 من 3 · اختر ناديك في ${selectedLeague?.nameAr}`}
            </p>
          </div>
        </div>

        {(step === 'league' || step === 'club') && (
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={step === 'league' ? 'ابحث عن دوري أو دولة...' : 'ابحث عن نادٍ...'}
              className="w-full min-h-[44px] pr-10 pl-4 rounded-xl bg-white/[0.04] border border-white/10 focus:border-[#D4AF37]/60 focus:outline-none text-sm text-white placeholder:text-slate-500"
            />
          </div>
        )}
      </header>

      {/* Resume Saved Career Banner (only on step 1) */}
      {step === 'continent' && savedCareer && savedClubInfo && (
        <div className="glass-panel-gold rounded-2xl p-5 sm:p-6 mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <ClubCrest
              shortName={savedClubInfo.club.shortName}
              primaryColor={savedClubInfo.club.primaryColor}
              secondaryColor={savedClubInfo.club.secondaryColor}
              size={54}
            />
            <div>
              <div className="text-xs font-semibold text-[#F5C451]">مسيرة محفوظة جاهزة للاستكمال</div>
              <h2 className="text-lg sm:text-xl font-bold text-white mt-0.5">
                {savedClubInfo.club.nameAr} · {savedClubInfo.league.nameAr}
              </h2>
              <p className="text-xs text-slate-400 font-num mt-0.5">
                المدرب: {savedCareer.managerName} · الجولة {savedCareer.round} · الميزانية €{savedCareer.budgetM.toFixed(1)}M
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playClickSound();
              onResumeSaved();
            }}
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-gradient-to-l from-[#D4AF37] to-[#F5C451] text-[#090A0F] font-extrabold text-sm flex items-center gap-2 hover:brightness-110 transition-all cursor-pointer whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>استكمال المسيرة</span>
          </button>
        </div>
      )}

      {/* Step 1: Continent Grid */}
      {step === 'continent' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {CONTINENTS.map((cont) => {
            const count = leagues.filter((l) => l.continent === cont.id).length;
            const clubCount = leagues
              .filter((l) => l.continent === cont.id)
              .reduce((s, l) => s + l.clubs.length, 0);
            return (
              <button
                key={cont.id}
                type="button"
                onClick={() => {
                  playClickSound();
                  setSelectedContinent(cont.id);
                  setStep('league');
                }}
                className={`text-right glass-panel bg-gradient-to-br ${cont.accent} rounded-2xl p-7 transition-all duration-200 hover:-translate-y-1 cursor-pointer flex flex-col justify-between min-h-[230px]`}
              >
                <div className="flex items-start justify-between">
                  <div className="w-12 h-12 rounded-xl bg-white/[0.06] border border-white/10 flex items-center justify-center">
                    <Globe2 className="w-6 h-6 text-[#F5C451]" />
                  </div>
                  <span className="font-num text-sm font-bold text-[#F5C451]">
                    {count} دوريات
                  </span>
                </div>

                <div className="mt-8">
                  <h2 className="text-2xl font-black text-white">{cont.titleAr}</h2>
                  <p className="text-sm text-slate-300 mt-2 leading-relaxed">{cont.subtitleAr}</p>
                  <div className="text-xs text-slate-400 font-num mt-4 pt-3 border-t border-white/10">
                    {clubCount} نادياً متاحاً للإدارة
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Step 2: League Grid */}
      {step === 'league' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {continentLeagues.map((league) => {
            const topClub = league.clubs[0];
            return (
              <button
                key={league.id}
                type="button"
                onClick={() => {
                  playClickSound();
                  setSelectedLeague(league);
                  setSearchQuery('');
                  setStep('club');
                }}
                className="text-right glass-panel hover:border-[#D4AF37]/50 rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-[#F5C451] font-semibold">
                      {league.countryAr}
                    </span>
                    <span className="text-xs text-slate-400 font-num">
                      {league.clubs.length} نادٍ
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold text-white mt-1.5">{league.nameAr}</h3>
                  <p className="text-xs text-slate-400 font-display mt-0.5">{league.name}</p>
                </div>

                {topClub && (
                  <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-300">
                    <span>الأعلى تقييماً: {topClub.nameAr}</span>
                    <span className="font-num font-bold text-[#F5C451]">OVR {topClub.ovr}</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Step 3: Club Selection */}
      {step === 'club' && selectedLeague && (
        <div>
          <div className="glass-panel rounded-2xl p-4 sm:p-5 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <label htmlFor="manager-name-input" className="block text-xs font-semibold text-[#F5C451] mb-1">
                اسم المدير الفني
              </label>
              <input
                id="manager-name-input"
                type="text"
                maxLength={28}
                value={managerName}
                onChange={(e) => setManagerName(e.target.value)}
                className="w-full sm:w-72 min-h-[42px] px-3.5 rounded-xl bg-white/[0.05] border border-white/15 focus:border-[#D4AF37] focus:outline-none text-sm font-bold text-white"
              />
            </div>
            <div className="text-xs sm:text-sm text-slate-400">
              اختر ناديك من بين <span className="font-num text-white font-bold">{selectedLeague.clubs.length}</span> نادياً في {selectedLeague.nameAr}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {leagueClubs.map((club) => (
              <div
                key={club.id}
                className="glass-panel hover:border-[#D4AF37]/50 rounded-2xl p-5 flex flex-col justify-between transition-all"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <ClubCrest
                        shortName={club.shortName}
                        primaryColor={club.primaryColor}
                        secondaryColor={club.secondaryColor}
                        size={48}
                      />
                      <div>
                        <h3 className="text-base font-extrabold text-white">{club.nameAr}</h3>
                        <p className="text-xs text-slate-400 font-display">{club.name}</p>
                      </div>
                    </div>

                    <div className="text-left shrink-0">
                      <div className="font-num text-2xl font-bold text-[#F5C451] leading-none">
                        {club.ovr}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">OVR</div>
                    </div>
                  </div>

                  {/* Line ratings + budget */}
                  <div className="grid grid-cols-4 gap-2 mt-4 py-2.5 px-3 rounded-xl bg-white/[0.03] border border-white/5 text-center">
                    <div>
                      <div className="text-[10px] text-slate-400">هجوم</div>
                      <div className="font-num text-sm font-bold text-white">{club.att}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">وسط</div>
                      <div className="font-num text-sm font-bold text-white">{club.mid}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">دفاع</div>
                      <div className="font-num text-sm font-bold text-white">{club.def}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">الميزانية</div>
                      <div className="font-num text-sm font-bold text-emerald-400">€{club.budgetM}M</div>
                    </div>
                  </div>

                  {/* Top 3 stars */}
                  <div className="mt-3 text-xs text-slate-400 truncate">
                    النجوم: {club.players.slice(0, 3).map((p) => `${p.name} (${p.ovr})`).join(' · ')}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    onStartCareer(club, selectedLeague, managerName);
                  }}
                  className="mt-4 w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-l from-[#D4AF37] to-[#F5C451] hover:brightness-110 text-[#090A0F] font-extrabold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Shield className="w-4 h-4" />
                  <span>تولّي القيادة الفنية</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
