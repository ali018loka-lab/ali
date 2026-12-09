import { useEffect, useMemo, useState } from 'react';
import { Trophy, Users, Volume2, VolumeX, Shield, Globe2, Sparkles } from 'lucide-react';
import type { CareerState, Club, DatabasePayload, League, Player } from './types/game';
import { BrandLogo } from './components/ClubCrest';
import { CareerSelectFlow } from './components/CareerSelectFlow';
import { CareerHub } from './components/CareerHub';
import { OnlineCupArena } from './components/OnlineCupArena';
import { createInitialCareer, hydrateCareer } from './utils/engine';
import { isSoundMuted, playClickSound, setSoundMuted } from './utils/sound';

type AppScreen = 'main_menu' | 'career_select' | 'career_hub' | 'online_cup';

const CAREER_STORAGE_KEY = 'manager_battle_career_v1';

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('main_menu');
  const [database, setDatabase] = useState<DatabasePayload | null>(null);
  const [loadingDb, setLoadingDb] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const [career, setCareer] = useState<CareerState | null>(null);
  const [muted, setMuted] = useState(isSoundMuted());

  useEffect(() => {
    let active = true;
    fetch('/data/database.json')
      .then((res) => {
        if (!res.ok) throw new Error('تعذر تحميل قاعدة بيانات الأندية');
        return res.json() as Promise<DatabasePayload>;
      })
      .then((data) => {
        if (!active) return;
        setDatabase(data);
        setLoadingDb(false);
      })
      .catch((err) => {
        if (!active) return;
        setDbError(err.message || 'خطأ في تحميل البيانات');
        setLoadingDb(false);
      });

    try {
      const saved = localStorage.getItem(CAREER_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as CareerState;
        if (parsed && parsed.clubId && parsed.leagueId) {
          setCareer(hydrateCareer(parsed));
        }
      }
    } catch {
      // Ignore corrupt localStorage
    }

    return () => {
      active = false;
    };
  }, []);

  const allPlayersPool = useMemo<Player[]>(() => {
    if (!database) return [];
    const list: Player[] = [...database.freeAgents];
    for (const league of database.leagues) {
      for (const club of league.clubs) {
        for (const p of club.players) {
          list.push(p);
        }
      }
    }
    return list.sort((a, b) => b.ovr - a.ovr);
  }, [database]);

  const activeCareerLeague = useMemo<League | null>(() => {
    if (!database || !career) return null;
    return database.leagues.find((l) => l.id === career.leagueId) || null;
  }, [database, career]);

  const totalStats = useMemo(() => {
    if (!database) return { leagues: 30, clubs: 430, players: 9103 };
    const clubs = database.leagues.reduce((s, l) => s + l.clubs.length, 0);
    const players = database.leagues.reduce(
      (s, l) => s + l.clubs.reduce((cs, c) => cs + c.players.length, 0),
      0
    );
    return { leagues: database.leagues.length, clubs, players };
  }, [database]);

  const saveCareer = (next: CareerState) => {
    setCareer(next);
    try {
      localStorage.setItem(CAREER_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  };

  const handleStartNewCareer = (club: Club, league: League, managerName: string) => {
    const initial = createInitialCareer(club, league, managerName);
    saveCareer(initial);
    setScreen('career_hub');
  };

  const handleToggleSound = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
    if (!next) playClickSound();
  };

  if (loadingDb) {
    return (
      <div className="min-h-screen stadium-backdrop flex flex-col items-center justify-center p-6 text-center">
        <BrandLogo size="lg" />
        <h1 className="font-display text-2xl font-black text-white mt-5 tracking-wider">
          MANAGER BATTLE
        </h1>
        <p className="text-sm text-[#F5C451] mt-2">
          جارٍ تجهيز قاعدة بيانات 30 دورياً وأكثر من 9,000 لاعب...
        </p>
      </div>
    );
  }

  if (dbError || !database) {
    return (
      <div className="min-h-screen stadium-backdrop flex flex-col items-center justify-center p-6 text-center">
        <p className="text-red-400 font-bold mb-4">{dbError || 'تعذر تشغيل اللعبة'}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="px-6 py-2.5 rounded-xl bg-[#D4AF37] text-[#090A0F] font-bold text-sm cursor-pointer"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  if (screen === 'career_select') {
    return (
      <CareerSelectFlow
        leagues={database.leagues}
        savedCareer={career}
        onBackToMenu={() => setScreen('main_menu')}
        onResumeSaved={() => setScreen('career_hub')}
        onStartCareer={handleStartNewCareer}
      />
    );
  }

  if (screen === 'career_hub' && career && activeCareerLeague) {
    return (
      <CareerHub
        career={career}
        league={activeCareerLeague}
        allLeagues={database.leagues}
        allPlayersPool={allPlayersPool}
        muted={muted}
        onToggleMute={handleToggleSound}
        onUpdateCareer={saveCareer}
        onResetCareer={() => {
          try {
            localStorage.removeItem(CAREER_STORAGE_KEY);
          } catch {
            // Ignore storage errors
          }
          setCareer(null);
          setScreen('career_select');
        }}
        onBackToMenu={() => setScreen('main_menu')}
      />
    );
  }

  if (screen === 'online_cup') {
    return (
      <OnlineCupArena
        leagues={database.leagues}
        onBackToMenu={() => setScreen('main_menu')}
      />
    );
  }

  // MAIN MENU
  return (
    <div className="min-h-screen stadium-backdrop flex flex-col justify-between px-4 sm:px-8 py-6 max-w-7xl mx-auto">
      {/* Top 3-Zone Header */}
      <header className="flex items-center justify-between gap-6 py-2 border-b border-white/10">
        <div className="flex items-center gap-3 shrink-0">
          <BrandLogo size="sm" />
          <span className="font-display text-lg sm:text-xl font-bold tracking-wider text-white whitespace-nowrap">
            MANAGER BATTLE
          </span>
        </div>

        <div className="hidden md:flex items-center gap-4 text-xs text-slate-400 font-num">
          <span>{totalStats.leagues} دورياً عالمياً</span>
          <span aria-hidden="true">·</span>
          <span>{totalStats.clubs} نادياً</span>
          <span aria-hidden="true">·</span>
          <span>{totalStats.players.toLocaleString('en-US')} لاعباً</span>
        </div>

        <button
          type="button"
          onClick={handleToggleSound}
          aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
          className="min-h-[40px] px-3.5 py-2 rounded-xl glass-panel hover:border-[#D4AF37]/45 text-xs font-bold text-slate-200 flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
        >
          {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-[#F5C451]" />}
          <span className="hidden sm:inline">{muted ? 'الصوت مكتوم' : 'المؤثرات الصوتية'}</span>
        </button>
      </header>

      {/* Hero Centerpiece & Two Separate Primary Modes */}
      <main className="my-auto py-10 sm:py-14">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <div className="inline-flex items-center justify-center mb-5">
            <BrandLogo size="lg" />
          </div>
          <h1 className="font-display text-4xl sm:text-6xl font-bold tracking-wide text-white leading-tight text-balance">
            MANAGER <span className="text-[#F5C451]">BATTLE</span>
          </h1>
          <p className="text-base sm:text-lg text-slate-300 mt-4 leading-relaxed max-w-2xl mx-auto">
            تولَّ القيادة الفنية لأقوى أندية العالم والعرب عبر 30 دورياً في أوروبا وأفريقيا وآسيا، أدر الميزانية والصفقات والتكتيك أو تحدَّ أصدقاءك في الكأس الجماعية المباشرة.
          </p>
        </div>

        {/* Two Completely Distinct Mode Cards / Primary Buttons */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 max-w-5xl mx-auto items-stretch">
          {/* Mode 1: Offline Career */}
          <div className="glass-panel-gold rounded-2xl p-7 sm:p-8 flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_20px_50px_-15px_rgba(212,175,55,0.28)]">
            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="w-14 h-14 rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 flex items-center justify-center">
                  <Trophy className="w-7 h-7 text-[#F5C451]" />
                </div>
                <span className="text-xs font-bold text-[#F5C451]">
                  3 قارات · 30 دورياً
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-black text-white">
                اللعب أوفلاين - مهنة مدرب
              </h2>
              <p className="text-sm text-slate-300 mt-3 leading-relaxed">
                اختر القارة والدوري من بين 20 دورياً أوروبياً و5 دوريات أفريقية و5 آسيوية، تحكّم في التشكيلة والتكتيك وميزانية الصفقات وخض منافسات الموسم.
              </p>

              <div className="mt-6 pt-4 border-t border-white/10 grid grid-cols-3 gap-2 text-center text-xs text-slate-300">
                <div>
                  <Globe2 className="w-4 h-4 text-[#F5C451] mx-auto mb-1" />
                  <span>أوروبا وأفريقيا وآسيا</span>
                </div>
                <div>
                  <Shield className="w-4 h-4 text-[#F5C451] mx-auto mb-1" />
                  <span>خطط وتبديلات حية</span>
                </div>
                <div>
                  <Sparkles className="w-4 h-4 text-[#F5C451] mx-auto mb-1" />
                  <span>سوق انتقالات حقيقي</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                playClickSound();
                setScreen('career_select');
              }}
              className="mt-8 w-full min-h-[52px] px-6 py-3.5 rounded-xl bg-gradient-to-l from-[#D4AF37] to-[#F5C451] hover:brightness-110 active:scale-[0.99] text-[#090A0F] font-black text-base shadow-lg transition-all cursor-pointer"
            >
              اللعب أوفلاين - مهنة مدرب
            </button>
          </div>

          {/* Mode 2: Online Multiplayer Cup */}
          <div className="glass-panel-crimson rounded-2xl p-7 sm:p-8 flex flex-col justify-between transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_20px_50px_-15px_rgba(220,20,60,0.32)]">
            <div>
              <div className="flex items-center justify-between mb-6">
                <div className="w-14 h-14 rounded-2xl bg-[#DC143C]/20 border border-[#DC143C]/45 flex items-center justify-center">
                  <Users className="w-7 h-7 text-[#EF233C]" />
                </div>
                <span className="text-xs font-bold text-[#EF233C]">
                  منافسة مباشرة · غرف خاصة
                </span>
              </div>

              <h2 className="text-2xl sm:text-3xl font-black text-white">
                اللعب أونلاين - الكأس الجماعية
              </h2>
              <p className="text-sm text-slate-300 mt-3 leading-relaxed">
                أنشئ غرفة بطولة جديدة بكود سري وادعُ أصدقاءك، أو انضم عبر كود الغرفة بأنديتكم المختارة للتنافس في أدوار إقصائية مباشرة حتى التتويج.
              </p>

              <div className="mt-6 pt-4 border-t border-white/10 grid grid-cols-2 gap-3 text-xs text-slate-300">
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
                  <div className="font-bold text-white">إنشاء غرفة جديدة</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">كود سري واختيار النادي</div>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10">
                  <div className="font-bold text-white">الانضمام بكود الغرفة</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">مزامنة فورية للبطولة</div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                playClickSound();
                setScreen('online_cup');
              }}
              className="mt-8 w-full min-h-[52px] px-6 py-3.5 rounded-xl bg-gradient-to-l from-[#B91C1C] to-[#EF233C] hover:brightness-110 active:scale-[0.99] text-white font-black text-base shadow-lg transition-all cursor-pointer"
            >
              اللعب أونلاين - الكأس الجماعية
            </button>
          </div>
        </div>
      </main>

      {/* Clean Minimal Footer */}
      <footer className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
        <span>MANAGER BATTLE · تجربة إدارة كرة قدم متكاملة</span>
        <span>أوروبا · أفريقيا · آسيا</span>
      </footer>
    </div>
  );
}
