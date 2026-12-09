import express from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import type { Club, CupMatch, CupParticipant, DatabasePayload, MatchEvent, OnlineRoom } from './src/types/game.js';

const PORT = Number(process.env.PORT) || 3000;
const DB_PATH = path.resolve(process.cwd(), 'public/data/database.json');

let clubsById = new Map<string, Club>();
let allClubs: Club[] = [];

function loadDatabase() {
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const data = JSON.parse(raw) as DatabasePayload;
    const map = new Map<string, Club>();
    const list: Club[] = [];
    for (const league of data.leagues) {
      for (const club of league.clubs) {
        map.set(club.id, club);
        list.push(club);
      }
    }
    clubsById = map;
    allClubs = list;
  } catch (err) {
    console.error('Failed to load database.json on server:', err);
  }
}

loadDatabase();

interface ClientMeta {
  ws: WebSocket;
  clientId: string;
  roomCode: string | null;
}

const rooms = new Map<string, OnlineRoom>();
const clients = new Map<WebSocket, ClientMeta>();

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function broadcastRoom(code: string) {
  const room = rooms.get(code);
  if (!room) return;
  const payload = JSON.stringify({ type: 'room:state', room });
  for (const meta of clients.values()) {
    if (meta.roomCode === code && meta.ws.readyState === WebSocket.OPEN) {
      meta.ws.send(payload);
    }
  }
}

function sendError(ws: WebSocket, message: string) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type: 'room:error', message }));
  }
}

function simulateCupMatchServer(match: CupMatch): CupMatch {
  const homeClub = clubsById.get(match.homeClubAr) || allClubs.find((c) => c.nameAr === match.homeClubAr);
  const awayClub = clubsById.get(match.awayClubAr) || allClubs.find((c) => c.nameAr === match.awayClubAr);

  const ratingDiff = (match.homeOvr - match.awayOvr) * 0.08;
  const homeExpected = Math.max(0.4, 1.35 + ratingDiff + (Math.random() * 0.6 - 0.3));
  const awayExpected = Math.max(0.4, 1.35 - ratingDiff + (Math.random() * 0.6 - 0.3));

  const sampleGoals = (lambda: number) => {
    let g = 0;
    const p = Math.min(0.65, lambda / 4);
    for (let i = 0; i < 4; i++) {
      if (Math.random() < p) g++;
    }
    return g;
  };

  let homeGoals = sampleGoals(homeExpected);
  let awayGoals = sampleGoals(awayExpected);

  // Knockout cannot end in a draw — simulate decisive extra-time/penalty goal
  let extraTime = false;
  if (homeGoals === awayGoals) {
    extraTime = true;
    const homeEdge = 0.5 + (match.homeOvr - match.awayOvr) * 0.025;
    if (Math.random() < homeEdge) homeGoals += 1;
    else awayGoals += 1;
  }

  const events: MatchEvent[] = [];
  const pickScorer = (club: Club | undefined, fallbackName: string) => {
    if (!club || !club.players.length) return fallbackName;
    const attackers = club.players.filter((p) => p.posGroup === 'FWD' || p.posGroup === 'MID');
    const pool = attackers.length ? attackers : club.players;
    return pool[Math.floor(Math.random() * Math.min(6, pool.length))].name;
  };

  for (let i = 0; i < homeGoals; i++) {
    const min = i === homeGoals - 1 && extraTime && homeGoals > awayGoals
      ? 90 + Math.floor(Math.random() * 28) + 1
      : Math.floor(Math.random() * 88) + 2;
    const scorer = pickScorer(homeClub, `مهاجم ${match.homeClubAr}`);
    events.push({
      minute: min,
      type: 'goal',
      teamSide: 'home',
      playerName: scorer,
      textAr: `هدف رائع بتوقيع ${scorer} لصالح ${match.homeClubAr}!`,
    });
  }

  for (let i = 0; i < awayGoals; i++) {
    const min = i === awayGoals - 1 && extraTime && awayGoals > homeGoals
      ? 90 + Math.floor(Math.random() * 28) + 1
      : Math.floor(Math.random() * 88) + 2;
    const scorer = pickScorer(awayClub, `مهاجم ${match.awayClubAr}`);
    events.push({
      minute: min,
      type: 'goal',
      teamSide: 'away',
      playerName: scorer,
      textAr: `هدف حاسم سجله ${scorer} لصالح ${match.awayClubAr}!`,
    });
  }

  events.sort((a, b) => a.minute - b.minute);

  const winnerClientId = homeGoals > awayGoals ? match.homeClientId : match.awayClientId;

  return {
    ...match,
    homeGoals,
    awayGoals,
    winnerClientId,
    events,
    status: 'finished',
  };
}

function getRoundNameAr(totalTeamsInRound: number): string {
  if (totalTeamsInRound <= 2) return 'النهائي الكبير';
  if (totalTeamsInRound <= 4) return 'نصف النهائي';
  if (totalTeamsInRound <= 8) return 'ربع النهائي';
  return 'دور الـ 16';
}

function buildInitialBracket(participants: CupParticipant[]): CupMatch[] {
  const count = participants.length;
  const targetSize = count <= 2 ? 2 : count <= 4 ? 4 : 8;
  const entrants: CupParticipant[] = [...participants];

  // Fill remaining slots with invited top clubs if lobby has e.g. 3 players for a 4-team cup
  const usedIds = new Set(entrants.map((e) => e.clubId));
  const candidateAiClubs = allClubs.filter((c) => c.ovr >= 78 && !usedIds.has(c.id));
  let aiIdx = 0;
  while (entrants.length < targetSize) {
    const aiClub = candidateAiClubs[aiIdx % Math.max(1, candidateAiClubs.length)] || allClubs[aiIdx];
    aiIdx++;
    if (!aiClub) break;
    usedIds.add(aiClub.id);
    entrants.push({
      clientId: `ai-${aiClub.id}-${aiIdx}`,
      managerName: 'مدرب آلي (ضيف)',
      clubId: aiClub.id,
      clubNameAr: aiClub.nameAr,
      clubOvr: aiClub.ovr,
      primaryColor: aiClub.primaryColor,
      secondaryColor: aiClub.secondaryColor,
      ready: true,
      isHost: false,
    });
  }

  // Shuffle entrants
  for (let i = entrants.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [entrants[i], entrants[j]] = [entrants[j], entrants[i]];
  }

  const roundNameAr = getRoundNameAr(targetSize);
  const matches: CupMatch[] = [];
  for (let i = 0; i < entrants.length; i += 2) {
    const home = entrants[i];
    const away = entrants[i + 1];
    matches.push({
      id: `m-r0-${i / 2}`,
      roundNameAr,
      roundIndex: 0,
      homeClientId: home.clientId,
      homeManager: home.managerName,
      homeClubAr: home.clubNameAr,
      homeOvr: home.clubOvr,
      awayClientId: away.clientId,
      awayManager: away.managerName,
      awayClubAr: away.clubNameAr,
      awayOvr: away.clubOvr,
      status: 'pending',
    });
  }
  return matches;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, clubs: allClubs.length, rooms: rooms.size });
  });

  app.get('/api/rooms/:code', (req, res) => {
    const code = String(req.params.code || '').toUpperCase().trim();
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'الغرفة غير موجودة' });
      return;
    }
    res.json({
      code: room.code,
      status: room.status,
      participantCount: room.participants.length,
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    const clientId = `mgr-${Math.random().toString(36).slice(2, 10)}`;
    clients.set(ws, { ws, clientId, roomCode: null });
    ws.send(JSON.stringify({ type: 'session:init', clientId }));

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        const meta = clients.get(ws);
        if (!meta) return;

        if (msg.type === 'room:create') {
          const managerName = String(msg.managerName || 'المدرب').trim().slice(0, 24);
          const secretPin = String(msg.secretPin || '').trim().slice(0, 12);
          const club = clubsById.get(String(msg.clubId));
          if (!club) {
            sendError(ws, 'يرجى اختيار نادٍ صحيح من قاعدة البيانات');
            return;
          }
          if (secretPin.length < 3) {
            sendError(ws, 'الكود السري للغرفة يجب أن يكون 3 أحرف أو أرقام على الأقل');
            return;
          }

          const code = generateRoomCode();
          const host: CupParticipant = {
            clientId: meta.clientId,
            managerName,
            clubId: club.id,
            clubNameAr: club.nameAr,
            clubOvr: club.ovr,
            primaryColor: club.primaryColor,
            secondaryColor: club.secondaryColor,
            ready: true,
            isHost: true,
          };

          const room: OnlineRoom = {
            code,
            secretPin,
            hostClientId: meta.clientId,
            status: 'lobby',
            participants: [host],
            matches: [],
            createdAt: Date.now(),
          };
          rooms.set(code, room);
          meta.roomCode = code;
          broadcastRoom(code);
          return;
        }

        if (msg.type === 'room:join') {
          const code = String(msg.code || '').toUpperCase().trim();
          const secretPin = String(msg.secretPin || '').trim();
          const managerName = String(msg.managerName || 'مدرب منافس').trim().slice(0, 24);
          const club = clubsById.get(String(msg.clubId));
          const room = rooms.get(code);

          if (!room) {
            sendError(ws, 'لم يتم العثور على غرفة بهذا الكود');
            return;
          }
          if (room.secretPin !== secretPin) {
            sendError(ws, 'الكود السري غير صحيح، تحقق من منشئ الغرفة');
            return;
          }
          if (room.status !== 'lobby') {
            sendError(ws, 'البطولة بدأت بالفعل داخل هذه الغرفة');
            return;
          }
          if (!club) {
            sendError(ws, 'يرجى اختيار نادٍ صحيح');
            return;
          }
          if (room.participants.length >= 8) {
            sendError(ws, 'الغرفة ممتلئة (الحد الأقصى 8 مدربين)');
            return;
          }

          const existingIdx = room.participants.findIndex((p) => p.clientId === meta.clientId);
          const participant: CupParticipant = {
            clientId: meta.clientId,
            managerName,
            clubId: club.id,
            clubNameAr: club.nameAr,
            clubOvr: club.ovr,
            primaryColor: club.primaryColor,
            secondaryColor: club.secondaryColor,
            ready: false,
            isHost: existingIdx >= 0 ? room.participants[existingIdx].isHost : false,
          };

          if (existingIdx >= 0) {
            room.participants[existingIdx] = participant;
          } else {
            room.participants.push(participant);
          }

          meta.roomCode = code;
          broadcastRoom(code);
          return;
        }

        if (msg.type === 'room:toggle_ready') {
          if (!meta.roomCode) return;
          const room = rooms.get(meta.roomCode);
          if (!room || room.status !== 'lobby') return;
          const p = room.participants.find((x) => x.clientId === meta.clientId);
          if (p) {
            p.ready = !p.ready;
            broadcastRoom(room.code);
          }
          return;
        }

        if (msg.type === 'room:change_club') {
          if (!meta.roomCode) return;
          const room = rooms.get(meta.roomCode);
          if (!room || room.status !== 'lobby') return;
          const club = clubsById.get(String(msg.clubId));
          if (!club) return;
          const p = room.participants.find((x) => x.clientId === meta.clientId);
          if (p) {
            p.clubId = club.id;
            p.clubNameAr = club.nameAr;
            p.clubOvr = club.ovr;
            p.primaryColor = club.primaryColor;
            p.secondaryColor = club.secondaryColor;
            broadcastRoom(room.code);
          }
          return;
        }

        if (msg.type === 'cup:start') {
          if (!meta.roomCode) return;
          const room = rooms.get(meta.roomCode);
          if (!room || room.hostClientId !== meta.clientId) return;
          room.matches = buildInitialBracket(room.participants);
          room.status = 'playing';
          room.championManager = undefined;
          room.championClubAr = undefined;
          broadcastRoom(room.code);
          return;
        }

        if (msg.type === 'cup:play_round') {
          if (!meta.roomCode) return;
          const room = rooms.get(meta.roomCode);
          if (!room || room.hostClientId !== meta.clientId || room.status !== 'playing') return;

          const pending = room.matches.filter((m) => m.status === 'pending');
          if (!pending.length) return;

          const currentRoundIdx = pending[0].roundIndex;
          const roundMatches = room.matches.filter((m) => m.roundIndex === currentRoundIdx);

          const finishedRound: CupMatch[] = [];
          for (let i = 0; i < room.matches.length; i++) {
            const m = room.matches[i];
            if (m.roundIndex === currentRoundIdx && m.status === 'pending') {
              const sim = simulateCupMatchServer(m);
              room.matches[i] = sim;
              finishedRound.push(sim);
            }
          }

          if (finishedRound.length === 1) {
            // Final just finished!
            const finalMatch = finishedRound[0];
            const winIsHome = finalMatch.winnerClientId === finalMatch.homeClientId;
            room.status = 'finished';
            room.championManager = winIsHome ? finalMatch.homeManager : finalMatch.awayManager;
            room.championClubAr = winIsHome ? finalMatch.homeClubAr : finalMatch.awayClubAr;
          } else {
            // Advance winners to next knockout round
            const nextRoundIdx = currentRoundIdx + 1;
            const nextRoundName = getRoundNameAr(finishedRound.length);
            for (let i = 0; i < finishedRound.length; i += 2) {
              const m1 = finishedRound[i];
              const m2 = finishedRound[i + 1];
              if (!m1 || !m2) continue;

              const w1Home = m1.winnerClientId === m1.homeClientId;
              const w2Home = m2.winnerClientId === m2.homeClientId;

              room.matches.push({
                id: `m-r${nextRoundIdx}-${i / 2}`,
                roundNameAr: nextRoundName,
                roundIndex: nextRoundIdx,
                homeClientId: w1Home ? m1.homeClientId : m1.awayClientId,
                homeManager: w1Home ? m1.homeManager : m1.awayManager,
                homeClubAr: w1Home ? m1.homeClubAr : m1.awayClubAr,
                homeOvr: w1Home ? m1.homeOvr : m1.awayOvr,
                awayClientId: w2Home ? m2.homeClientId : m2.awayClientId,
                awayManager: w2Home ? m2.homeManager : m2.awayManager,
                awayClubAr: w2Home ? m2.homeClubAr : m2.awayClubAr,
                awayOvr: w2Home ? m2.homeOvr : m2.awayOvr,
                status: 'pending',
              });
            }
          }

          void roundMatches;
          broadcastRoom(room.code);
          return;
        }

        if (msg.type === 'cup:rematch') {
          if (!meta.roomCode) return;
          const room = rooms.get(meta.roomCode);
          if (!room || room.hostClientId !== meta.clientId) return;
          room.status = 'lobby';
          room.matches = [];
          room.championManager = undefined;
          room.championClubAr = undefined;
          broadcastRoom(room.code);
          return;
        }

        if (msg.type === 'room:leave') {
          if (!meta.roomCode) return;
          const code = meta.roomCode;
          const room = rooms.get(code);
          meta.roomCode = null;
          if (room) {
            room.participants = room.participants.filter((p) => p.clientId !== meta.clientId);
            if (room.participants.length === 0) {
              rooms.delete(code);
            } else {
              if (room.hostClientId === meta.clientId) {
                room.hostClientId = room.participants[0].clientId;
                room.participants[0].isHost = true;
              }
              broadcastRoom(code);
            }
          }
        }
      } catch {
        // Ignore malformed WS message
      }
    });

    ws.on('close', () => {
      const meta = clients.get(ws);
      clients.delete(ws);
      if (meta?.roomCode) {
        const room = rooms.get(meta.roomCode);
        if (room) {
          room.participants = room.participants.filter((p) => p.clientId !== meta.clientId);
          if (room.participants.length === 0) {
            rooms.delete(meta.roomCode);
          } else {
            if (room.hostClientId === meta.clientId) {
              room.hostClientId = room.participants[0].clientId;
              room.participants[0].isHost = true;
            }
            broadcastRoom(meta.roomCode);
          }
        }
      }
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`MANAGER BATTLE server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
