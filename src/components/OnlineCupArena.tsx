import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Copy,
  Check,
  Crown,
  KeyRound,
  PlusCircle,
  LogIn,
  Play,
  Users,
  RotateCcw,
  Search,
} from 'lucide-react';
import type { Club, ContinentId, League, OnlineRoom } from '../types/game';
import { ClubCrest } from './ClubCrest';
import { playClickSound, playGoalSound } from '../utils/sound';

interface OnlineCupArenaProps {
  leagues: League[];
  onBackToMenu: () => void;
}

export const OnlineCupArena: React.FC<OnlineCupArenaProps> = ({
  leagues,
  onBackToMenu,
}) => {
  const wsRef = useRef<WebSocket | null>(null);
  const [clientId, setClientId] = useState<string>('');
  const [connected, setConnected] = useState(false);
  const [room, setRoom] = useState<OnlineRoom | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Shared club picker state
  const [continent, setContinent] = useState<ContinentId>('europe');
  const [selectedLeagueId, setSelectedLeagueId] = useState<string>(leagues[0]?.id || '');
  const [selectedClubId, setSelectedClubId] = useState<string>(leagues[0]?.clubs[0]?.id || '');
  const [clubSearch, setClubSearch] = useState('');

  // Create form state
  const [createManager, setCreateManager] = useState('القائد الذهبي');
  const [createPin, setCreatePin] = useState('2027');

  // Join form state
  const [joinManager, setJoinManager] = useState('المنافس');
  const [joinCode, setJoinCode] = useState('');
  const [joinPin, setJoinPin] = useState('');

  const continentLeagues = useMemo(
    () => leagues.filter((l) => l.continent === continent),
    [leagues, continent]
  );

  const activeLeague = useMemo(
    () => leagues.find((l) => l.id === selectedLeagueId) || continentLeagues[0],
    [leagues, selectedLeagueId, continentLeagues]
  );

  const filteredClubs = useMemo(() => {
    if (!activeLeague) return [];
    const q = clubSearch.trim().toLowerCase();
    if (!q) return activeLeague.clubs;
    return activeLeague.clubs.filter(
      (c) => c.name.toLowerCase().includes(q) || c.nameAr.includes(q)
    );
  }, [activeLeague, clubSearch]);

  const selectedClub: Club | undefined = useMemo(() => {
    for (const l of leagues) {
      const found = l.clubs.find((c) => c.id === selectedClubId);
      if (found) return found;
    }
    return activeLeague?.clubs[0];
  }, [leagues, selectedClubId, activeLeague]);

  useEffect(() => {
    if (continentLeagues.length && !continentLeagues.some((l) => l.id === selectedLeagueId)) {
      const firstLeague = continentLeagues[0];
      setSelectedLeagueId(firstLeague.id);
      if (firstLeague.clubs[0]) setSelectedClubId(firstLeague.clubs[0].id);
    }
  }, [continent, continentLeagues, selectedLeagueId]);

  useEffect(() => {
    let active = true;
    let reconnectTimer: number | null = null;

    const connect = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!active) return;
        setConnected(true);
        setErrorMsg(null);
      };

      ws.onmessage = (event) => {
        if (!active) return;
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'session:init') {
            setClientId(data.clientId);
          } else if (data.type === 'room:state') {
            setRoom((prev) => {
              if (
                prev &&
                data.room?.status === 'finished' &&
                prev.status !== 'finished'
              ) {
                playGoalSound();
              }
              return data.room;
            });
            setErrorMsg(null);
          } else if (data.type === 'room:error') {
            setErrorMsg(data.message);
          }
        } catch {
          // Ignore invalid payload
        }
      };

      ws.onclose = () => {
        if (!active) return;
        setConnected(false);
        reconnectTimer = window.setTimeout(connect, 2000);
      };
    };

    connect();

    return () => {
      active = false;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      if (wsRef.current) {
        if (wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'room:leave' }));
        }
        wsRef.current.close();
      }
    };
  }, []);

  const sendWS = (payload: Record<string, unknown>) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    } else {
      setErrorMsg('جارٍ إعادة الاتصال بالخادم، يرجى المحاولة بعد لحظة');
    }
  };

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    playClickSound();
    if (!selectedClub) return;
    sendWS({
      type: 'room:create',
      managerName: createManager,
      secretPin: createPin,
      clubId: selectedClub.id,
    });
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    playClickSound();
    if (!selectedClub) return;
    sendWS({
      type: 'room:join',
      code: joinCode.toUpperCase().trim(),
      secretPin: joinPin.trim(),
      managerName: joinManager,
      clubId: selectedClub.id,
    });
  };

  const handleBack = () => {
    playClickSound();
    if (room) {
      sendWS({ type: 'room:leave' });
      setRoom(null);
    } else {
      onBackToMenu();
    }
  };

  const handleCopyInvite = () => {
    if (!room) return;
    navigator.clipboard
      ?.writeText(`كود الغرفة: ${room.code} | الكود السري: ${room.secretPin}`)
      .catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const isHost = room ? room.hostClientId === clientId : false;

  // Group matches by roundIndex for clean bracket columns
  const roundsGrouped = useMemo(() => {
    if (!room) return [];
    const map = new Map<number, typeof room.matches>();
    for (const m of room.matches) {
      if (!map.has(m.roundIndex)) map.set(m.roundIndex, []);
      map.get(m.roundIndex)!.push(m);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [room]);

  return (
    <div className="min-h-screen stadium-backdrop px-4 sm:px-8 py-6 max-w-7xl mx-auto">
      {/* Top Bar with Permanent Back Button */}
      <header className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-white/10">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={handleBack}
            className="min-h-[44px] px-4 py-2 rounded-xl glass-panel hover:border-[#DC143C]/60 text-white font-semibold text-sm flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap"
          >
            <ArrowRight className="w-4 h-4 text-[#EF233C]" />
            <span>رجوع</span>
          </button>

          <div>
            <h1 className="text-xl sm:text-2xl font-black text-white">
              اللعب أونلاين · الكأس الجماعية
            </h1>
            <p className="text-xs sm:text-sm text-slate-400">
              {room
                ? `غرفة البطولة #${room.code} · ${connected ? 'متصل بالخادم المباشر' : 'إعادة اتصال...'}`
                : 'أنشئ غرفة بكود سري أو انضم إلى أصدقائك للمنافسة على لقب الكأس'}
            </p>
          </div>
        </div>

        {room && (
          <div className="flex items-center gap-3">
            <div className="px-4 py-2 rounded-xl glass-panel-gold font-num text-sm">
              <span className="text-slate-400 ml-2">الكود:</span>
              <strong className="text-[#F5C451] tracking-wider">{room.code}</strong>
              <span className="text-slate-500 mx-2">·</span>
              <span className="text-slate-400 ml-1">السري:</span>
              <strong className="text-white">{room.secretPin}</strong>
            </div>
            <button
              type="button"
              onClick={handleCopyInvite}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-[#D4AF37]" />}
              <span>{copied ? 'تم النسخ' : 'نسخ الدعوة'}</span>
            </button>
          </div>
        )}
      </header>

      {errorMsg && (
        <div className="mb-6 px-4 py-3 rounded-xl bg-[#DC143C]/20 border border-[#DC143C]/50 text-red-200 text-sm font-semibold">
          {errorMsg}
        </div>
      )}

      {/* VIEW A: ENTRY CARDS (CREATE / JOIN + CLUB SELECTOR) */}
      {!room && (
        <div className="space-y-8">
          {/* Two Separate Clear Cards: Create Room vs Join by Code */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Create Room Card */}
            <form
              onSubmit={handleCreateRoom}
              className="glass-panel-gold rounded-2xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-11 h-11 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 flex items-center justify-center">
                    <PlusCircle className="w-5 h-5 text-[#F5C451]" />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-white">إنشاء غرفة جديدة</h2>
                    <p className="text-xs text-slate-400">
                      أنشئ بطولة كأس خاصة وحدد الكود السري لدعوة المدربين
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      اسم المدير الفني
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={24}
                      value={createManager}
                      onChange={(e) => setCreateManager(e.target.value)}
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.04] border border-white/15 focus:border-[#D4AF37] focus:outline-none text-sm text-white font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      الكود السري للغرفة
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        minLength={3}
                        maxLength={12}
                        value={createPin}
                        onChange={(e) => setCreatePin(e.target.value)}
                        placeholder="مثال: 2027"
                        className="w-full min-h-[44px] pr-10 pl-3 rounded-xl bg-white/[0.04] border border-white/15 focus:border-[#D4AF37] focus:outline-none font-num text-sm text-white"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between gap-4">
                <div className="text-xs text-slate-300">
                  النادي المختار:{' '}
                  <strong className="text-[#F5C451]">{selectedClub?.nameAr || '—'}</strong>
                </div>
                <button
                  type="submit"
                  className="min-h-[44px] px-6 py-2.5 rounded-xl bg-gradient-to-l from-[#D4AF37] to-[#F5C451] hover:brightness-110 text-[#090A0F] font-extrabold text-sm cursor-pointer transition-all whitespace-nowrap"
                >
                  إنشاء الغرفة
                </button>
              </div>
            </form>

            {/* Join Room Card */}
            <form
              onSubmit={handleJoinRoom}
              className="glass-panel-crimson rounded-2xl p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-11 h-11 rounded-xl bg-[#DC143C]/20 border border-[#DC143C]/45 flex items-center justify-center">
                    <LogIn className="w-5 h-5 text-[#EF233C]" />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-white">الانضمام بكود الغرفة</h2>
                    <p className="text-xs text-slate-400">
                      أدخل كود الغرفة والكود السري للمشاركة بناديك المفضل
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      اسمك كمدرب
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={24}
                      value={joinManager}
                      onChange={(e) => setJoinManager(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.04] border border-white/15 focus:border-[#EF233C] focus:outline-none text-sm text-white font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      كود الغرفة
                    </label>
                    <input
                      type="text"
                      required
                      value={joinCode}
                      onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                      placeholder="مثال: A7K92P"
                      className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.04] border border-white/15 focus:border-[#EF233C] focus:outline-none font-num text-sm text-white uppercase tracking-wider"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      الكود السري
                    </label>
                    <input
                      type="text"
                      required
                      value={joinPin}
                      onChange={(e) => setJoinPin(e.target.value)}
                      placeholder="••••"
                      className="w-full min-h-[44px] px-3 rounded-xl bg-white/[0.04] border border-white/15 focus:border-[#EF233C] focus:outline-none font-num text-sm text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between gap-4">
                <div className="text-xs text-slate-300">
                  النادي المختار:{' '}
                  <strong className="text-white">{selectedClub?.nameAr || '—'}</strong>
                </div>
                <button
                  type="submit"
                  className="min-h-[44px] px-6 py-2.5 rounded-xl bg-gradient-to-l from-[#DC143C] to-[#EF233C] hover:brightness-110 text-white font-extrabold text-sm cursor-pointer transition-all whitespace-nowrap"
                >
                  انضمام الآن
                </button>
              </div>
            </form>
          </div>

          {/* Club Picker for Online Mode */}
          <div className="glass-panel rounded-2xl p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
              <div>
                <h3 className="text-base font-extrabold text-white">اختر ناديك لبطولة الكأس</h3>
                <p className="text-xs text-slate-400">
                  جميع الأندية من الـ 30 دورياً متاحة للاختيار قبل إنشاء الغرفة أو الانضمام
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    ['europe', 'أوروبا (20)'],
                    ['africa', 'أفريقيا (5)'],
                    ['asia', 'آسيا (5)'],
                  ] as const
                ).map(([cid, label]) => (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => {
                      playClickSound();
                      setContinent(cid);
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                      continent === cid
                        ? 'bg-[#D4AF37] text-[#090A0F]'
                        : 'bg-white/[0.05] text-slate-300 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">الدوري</label>
                <select
                  value={activeLeague?.id || ''}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSelectedLeagueId(nextId);
                    const found = leagues.find((l) => l.id === nextId);
                    if (found?.clubs[0]) setSelectedClubId(found.clubs[0].id);
                  }}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#12151E] border border-white/15 focus:border-[#D4AF37] focus:outline-none text-sm text-white"
                >
                  {continentLeagues.map((lg) => (
                    <option key={lg.id} value={lg.id}>
                      {lg.nameAr} ({lg.countryAr})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1.5">بحث سريع عن نادٍ</label>
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={clubSearch}
                    onChange={(e) => setClubSearch(e.target.value)}
                    placeholder="اكتب اسم النادي..."
                    className="w-full min-h-[44px] pr-10 pl-3 rounded-xl bg-white/[0.04] border border-white/15 focus:border-[#D4AF37] focus:outline-none text-sm text-white"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 max-h-[340px] overflow-y-auto pl-1">
              {filteredClubs.map((club) => {
                const active = selectedClub?.id === club.id;
                return (
                  <button
                    key={club.id}
                    type="button"
                    onClick={() => {
                      playClickSound();
                      setSelectedClubId(club.id);
                    }}
                    className={`text-right p-3.5 rounded-xl border flex items-center justify-between gap-3 transition-all cursor-pointer ${
                      active
                        ? 'bg-[#D4AF37]/15 border-[#F5C451] text-white'
                        : 'bg-white/[0.03] border-white/10 hover:border-white/25 text-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <ClubCrest
                        shortName={club.shortName}
                        primaryColor={club.primaryColor}
                        secondaryColor={club.secondaryColor}
                        size={38}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold truncate">{club.nameAr}</div>
                        <div className="text-[11px] text-slate-400 truncate font-display">
                          {club.name}
                        </div>
                      </div>
                    </div>
                    <span className="font-num text-sm font-bold text-[#F5C451] shrink-0">
                      {club.ovr}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* VIEW B: INSIDE ONLINE ROOM (LOBBY / BRACKET / CHAMPION) */}
      {room && (
        <div className="space-y-6">
          {/* Lobby View */}
          {room.status === 'lobby' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 glass-panel rounded-2xl p-6">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                  <div className="flex items-center gap-2.5">
                    <Users className="w-5 h-5 text-[#F5C451]" />
                    <h2 className="text-lg font-extrabold text-white">
                      المدربون المشاركون ({room.participants.length}/8)
                    </h2>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      playClickSound();
                      sendWS({ type: 'room:toggle_ready' });
                    }}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/15 text-xs font-bold text-white cursor-pointer"
                  >
                    تبديل حالة الجاهزية
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {room.participants.map((p) => (
                    <div
                      key={p.clientId}
                      className="p-4 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <ClubCrest
                          shortName={p.clubNameAr.slice(0, 3)}
                          primaryColor={p.primaryColor}
                          secondaryColor={p.secondaryColor}
                          size={42}
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-extrabold text-white truncate">
                            {p.managerName} {p.isHost ? '(المضيف)' : ''}
                          </div>
                          <div className="text-xs text-slate-400 truncate">
                            {p.clubNameAr} · OVR <span className="font-num text-[#F5C451]">{p.clubOvr}</span>
                          </div>
                        </div>
                      </div>

                      <span
                        className={`text-xs font-bold shrink-0 ${
                          p.ready ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {p.ready ? 'جاهز' : 'ينتظر'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Host Controls */}
              <div className="lg:col-span-4 glass-panel-gold rounded-2xl p-6 flex flex-col justify-between">
                <div>
                  <h3 className="text-base font-black text-white">إدارة الكأس الجماعية</h3>
                  <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                    شارك كود الغرفة <strong className="font-num text-[#F5C451]">{room.code}</strong> والكود السري{' '}
                    <strong className="font-num text-white">{room.secretPin}</strong> مع أصدقائك، أو ابدأ البطولة مباشرة وسيتم إكمال المقاعد الشاغرة بأندية نخبة عالمية.
                  </p>
                </div>

                {isHost ? (
                  <button
                    type="button"
                    onClick={() => {
                      playClickSound();
                      sendWS({ type: 'cup:start' });
                    }}
                    className="mt-6 w-full min-h-[48px] px-5 py-3 rounded-xl bg-gradient-to-l from-[#D4AF37] to-[#F5C451] hover:brightness-110 text-[#090A0F] font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>بدء قرعة وبطولة الكأس</span>
                  </button>
                ) : (
                  <div className="mt-6 p-3.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-slate-300 text-center">
                    بانتظار مضيف الغرفة لبدء بطولة الكأس...
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Playing / Finished Knockout Bracket */}
          {(room.status === 'playing' || room.status === 'finished') && (
            <div className="space-y-6">
              {/* Champion Banner */}
              {room.status === 'finished' && room.championClubAr && (
                <div className="glass-panel-gold rounded-2xl p-6 sm:p-8 text-center">
                  <Crown className="w-12 h-12 text-[#F5C451] mx-auto mb-3" />
                  <div className="text-xs font-bold text-[#F5C451]">بطل الكأس الجماعية</div>
                  <h2 className="text-2xl sm:text-3xl font-black text-white mt-1">
                    {room.championClubAr}
                  </h2>
                  <p className="text-sm text-slate-300 mt-1">
                    بقيادة المدرب: <strong className="text-[#FDE68A]">{room.championManager}</strong>
                  </p>
                  {isHost && (
                    <button
                      type="button"
                      onClick={() => {
                        playClickSound();
                        sendWS({ type: 'cup:rematch' });
                      }}
                      className="mt-5 min-h-[44px] px-6 py-2.5 rounded-xl bg-gradient-to-l from-[#D4AF37] to-[#F5C451] text-[#090A0F] font-extrabold text-sm inline-flex items-center gap-2 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>تنظيم كأس جديدة</span>
                    </button>
                  )}
                </div>
              )}

              {/* Host Play Current Round Action */}
              {room.status === 'playing' && isHost && (
                <div className="glass-panel-crimson rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="text-sm font-bold text-white">
                    أنت المضيف · اضغط لتشغيل مباريات الدور الحالي وبث النتائج لجميع المشاركين
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playClickSound();
                      sendWS({ type: 'cup:play_round' });
                    }}
                    className="min-h-[44px] px-6 py-2.5 rounded-xl bg-gradient-to-l from-[#DC143C] to-[#EF233C] hover:brightness-110 text-white font-extrabold text-sm flex items-center gap-2 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>لعب الجولة الحالية</span>
                  </button>
                </div>
              )}

              {/* Knockout Rounds Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {roundsGrouped.map(([roundIdx, roundMatches]) => (
                  <div key={roundIdx} className="glass-panel rounded-2xl p-5 space-y-4">
                    <h3 className="text-sm font-black text-[#F5C451] pb-2 border-b border-white/10">
                      {roundMatches[0]?.roundNameAr}
                    </h3>

                    {roundMatches.map((m) => (
                      <div
                        key={m.id}
                        className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-2.5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <div className="min-w-0">
                            <span
                              className={`font-extrabold ${
                                m.winnerClientId === m.homeClientId ? 'text-[#F5C451]' : 'text-white'
                              }`}
                            >
                              {m.homeClubAr}
                            </span>
                            <span className="text-slate-400 mr-1.5">({m.homeManager})</span>
                          </div>
                          <span className="font-num text-base font-black text-white">
                            {m.status === 'finished' ? m.homeGoals : '—'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-xs">
                          <div className="min-w-0">
                            <span
                              className={`font-extrabold ${
                                m.winnerClientId === m.awayClientId ? 'text-[#F5C451]' : 'text-white'
                              }`}
                            >
                              {m.awayClubAr}
                            </span>
                            <span className="text-slate-400 mr-1.5">({m.awayManager})</span>
                          </div>
                          <span className="font-num text-base font-black text-white">
                            {m.status === 'finished' ? m.awayGoals : '—'}
                          </span>
                        </div>

                        {m.events && m.events.length > 0 && (
                          <div className="pt-2 border-t border-white/10 space-y-1">
                            {m.events.map((ev, i) => (
                              <div key={i} className="text-[11px] text-slate-300 flex justify-between">
                                <span className="truncate">{ev.textAr}</span>
                                <span className="font-num text-[#F5C451] mr-2 shrink-0">
                                  {ev.minute}&apos;
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
