import type { DifficultyId } from '../config/gameConfig';
import { PITCHES } from '../data/pitches';
import { TEAMS, type GenderDivision, type SuperShotType } from '../data/teams';

const WC_STORAGE_KEY_PREFIX = 'super_ko_soccer_worldcup_v2_';

export type WorldCupStage = 'groups' | 'r16' | 'qf' | 'sf' | 'final' | 'champion' | 'eliminated';

export interface GroupStanding {
  teamIdx: number;
  groupName?: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
  pj: number;
  pg: number;
  pe: number;
  pp: number;
  gf: number;
  gc: number;
  pts: number;
}

export interface GroupMatch {
  round: 0 | 1 | 2; // Fecha 1, 2, 3
  teamA: number;
  teamB: number;
  scoreA?: number;
  scoreB?: number;
  played: boolean;
}

export interface WorldCupGroup {
  name: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
  teams: number[]; // 4 índices en TEAMS (2 cabezas de serie + 2 retadores)
  matches: GroupMatch[]; // 6 partidos (2 por fecha)
}

export interface KnockoutMatch {
  id: string;
  round: 'r16' | 'qf' | 'sf' | 'final';
  teamA: number; // -1 si aún por definir
  teamB: number;
  scoreA?: number;
  scoreB?: number;
  winner?: number;
}

export interface WorldCupState {
  userTeamIdx: number;
  division: GenderDivision;
  stage: WorldCupStage;
  groupRound: 0 | 1 | 2; // Fecha actual en fase de grupos
  groups: WorldCupGroup[]; // 6 grupos (A–F) de 4 selecciones = 24 selecciones!
  /** 8 Octavos (0..7), 4 Cuartos (8..11), 2 Semis (12..13), 1 Final (14) */
  knockout: KnockoutMatch[];
  /** Canchas rotativas para los 7 partidos del usuario (3 grupos + R16 + QF + SF + Final) */
  pitches: number[];
  lastMatchSummary?: string;
}

const SHOT_STRENGTH: Partial<Record<SuperShotType, number>> = {
  dragon: 10,
  phoenix: 10,
  meteor: 9.5,
  portal: 9.5,
  ufo: 9,
  shark: 8.8,
  rhino: 8.6,
  trex: 8.5,
  bowling: 8.4,
  tornado: 8.4,
  freeze: 8.2,
  lightning: 8.0,
  bomb: 7.8,
  disco: 7.6,
  rubik: 7.6,
};

/** Fortaleza real de una selección: Copas del Mundo históricas + potencia de su Súper Tiro + stats */
export function getTeamStrength(teamIdx: number): number {
  const t = TEAMS[teamIdx];
  if (!t) return 10;
  const wcBonus = (t.worldCups ?? 0) * 3.2;
  const shotBonus = SHOT_STRENGTH[t.superShot] ?? 7.0;
  const statsBonus = (t.stats.speed + t.stats.power + t.stats.toughness) * 0.65;
  return wcBonus + shotBonus + statsBonus;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function simulateScore(teamA: number, teamB: number, allowDraw: boolean): [number, number] {
  const strA = getTeamStrength(teamA);
  const strB = getTeamStrength(teamB);
  const diff = (strA - strB) * 0.08;
  const rollA = Math.random() * 2.8 + Math.max(0, diff);
  const rollB = Math.random() * 2.8 + Math.max(0, -diff);
  let gA = Math.max(0, Math.round(rollA));
  let gB = Math.max(0, Math.round(rollB));
  if (!allowDraw && gA === gB) {
    const probA = 0.5 + Math.max(-0.35, Math.min(0.35, (strA - strB) * 0.025));
    if (Math.random() < probA) gA += 1;
    else gB += 1;
  }
  return [gA, gB];
}

function compareStandings(x: GroupStanding, y: GroupStanding): number {
  if (y.pts !== x.pts) return y.pts - x.pts;
  const dgX = x.gf - x.gc;
  const dgY = y.gf - y.gc;
  if (dgY !== dgX) return dgY - dgX;
  if (y.gf !== x.gf) return y.gf - x.gf;
  if (x.gc !== y.gc) return x.gc - y.gc; // Menos goles en contra
  return getTeamStrength(y.teamIdx) - getTeamStrength(x.teamIdx);
}

export function computeGroupStandings(group: WorldCupGroup): GroupStanding[] {
  const map = new Map<number, GroupStanding>();
  group.teams.forEach((teamIdx) => {
    map.set(teamIdx, { teamIdx, groupName: group.name, pj: 0, pg: 0, pe: 0, pp: 0, gf: 0, gc: 0, pts: 0 });
  });
  group.matches.forEach((m) => {
    if (!m.played || m.scoreA === undefined || m.scoreB === undefined) return;
    const a = map.get(m.teamA);
    const b = map.get(m.teamB);
    if (!a || !b) return;
    a.pj++;
    b.pj++;
    a.gf += m.scoreA;
    a.gc += m.scoreB;
    b.gf += m.scoreB;
    b.gc += m.scoreA;
    if (m.scoreA > m.scoreB) {
      a.pg++;
      a.pts += 3;
      b.pp++;
    } else if (m.scoreB > m.scoreA) {
      b.pg++;
      b.pts += 3;
      a.pp++;
    } else {
      a.pe++;
      b.pe++;
      a.pts += 1;
      b.pts += 1;
    }
  });
  return Array.from(map.values()).sort(compareStandings);
}

/** Tabla de Mejores Terceros (los 6 terceros ordenados por PTS -> DG -> GF -> menos GC; pasan los 4 mejores!) */
export function computeBestThirds(groups: WorldCupGroup[]): GroupStanding[] {
  const thirds = groups.map((g) => computeGroupStandings(g)[2]).filter(Boolean);
  return thirds.sort(compareStandings);
}

class WorldCupManagerStore {
  public state: WorldCupState | null = null;
  public activeDivision: GenderDivision = 'male';

  constructor() {
    this.state = this.loadForDivision('male');
  }

  public loadForDivision(division: GenderDivision): WorldCupState | null {
    this.activeDivision = division;
    try {
      const raw = localStorage.getItem(WC_STORAGE_KEY_PREFIX + division);
      if (!raw) {
        this.state = null;
        return null;
      }
      const parsed = JSON.parse(raw) as WorldCupState;
      if (!parsed || !Array.isArray(parsed.groups) || parsed.groups.length !== 6) {
        this.state = null;
        return null;
      }
      this.state = parsed;
      return parsed;
    } catch {
      this.state = null;
      return null;
    }
  }

  public save(): void {
    try {
      const key = WC_STORAGE_KEY_PREFIX + (this.state?.division ?? this.activeDivision);
      if (this.state) {
        localStorage.setItem(key, JSON.stringify(this.state));
      } else {
        localStorage.removeItem(key);
      }
    } catch {
      // ignore storage errors
    }
  }

  public reset(division?: GenderDivision): void {
    if (division) this.activeDivision = division;
    this.state = null;
    this.save();
  }

  /** Crea una Copa Mundial oficial de 24 selecciones: 6 Grupos (A–F) de 4 (2 potencias por grupo) -> Octavos (12 + 4 mejores terceros) */
  public startNewCup(userTeamIdx: number, division: GenderDivision): WorldCupState {
    // Ordenar las 24 selecciones por fortaleza (8 campeonas históricas + 4 más fuertes = 12 cabezas de serie, 2 por grupo!)
    const sortedByPower = TEAMS.map((_, i) => i).sort((a, b) => getTeamStrength(b) - getTeamStrength(a));
    const pot1 = shuffle(sortedByPower.slice(0, 12)); // 12 cabezas de serie (2 por grupo)
    const pot2 = shuffle(sortedByPower.slice(12, 24)); // 12 retadoras (2 por grupo)

    const groupNames: Array<'A' | 'B' | 'C' | 'D' | 'E' | 'F'> = ['A', 'B', 'C', 'D', 'E', 'F'];
    const groups: WorldCupGroup[] = groupNames.map((name, gi) => {
      const gTeams = [
        pot1[gi * 2],
        pot1[gi * 2 + 1],
        pot2[gi * 2],
        pot2[gi * 2 + 1],
      ].filter((x): x is number => typeof x === 'number');

      const [t0, t1, t2, t3] = gTeams;
      const matches: GroupMatch[] = [
        { round: 0, teamA: t0, teamB: t2, played: false },
        { round: 0, teamA: t1, teamB: t3, played: false },
        { round: 1, teamA: t0, teamB: t3, played: false },
        { round: 1, teamA: t1, teamB: t2, played: false },
        { round: 2, teamA: t0, teamB: t1, played: false },
        { round: 2, teamA: t2, teamB: t3, played: false },
      ];
      return { name, teams: gTeams, matches };
    });

    const knockout: KnockoutMatch[] = [
      // 8 Octavos de Final (0..7)
      { id: 'r16_0', round: 'r16', teamA: -1, teamB: -1 },
      { id: 'r16_1', round: 'r16', teamA: -1, teamB: -1 },
      { id: 'r16_2', round: 'r16', teamA: -1, teamB: -1 },
      { id: 'r16_3', round: 'r16', teamA: -1, teamB: -1 },
      { id: 'r16_4', round: 'r16', teamA: -1, teamB: -1 },
      { id: 'r16_5', round: 'r16', teamA: -1, teamB: -1 },
      { id: 'r16_6', round: 'r16', teamA: -1, teamB: -1 },
      { id: 'r16_7', round: 'r16', teamA: -1, teamB: -1 },
      // 4 Cuartos de Final (8..11)
      { id: 'qf_0', round: 'qf', teamA: -1, teamB: -1 },
      { id: 'qf_1', round: 'qf', teamA: -1, teamB: -1 },
      { id: 'qf_2', round: 'qf', teamA: -1, teamB: -1 },
      { id: 'qf_3', round: 'qf', teamA: -1, teamB: -1 },
      // 2 Semifinales (12..13)
      { id: 'sf_0', round: 'sf', teamA: -1, teamB: -1 },
      { id: 'sf_1', round: 'sf', teamA: -1, teamB: -1 },
      // Gran Final (14)
      { id: 'final', round: 'final', teamA: -1, teamB: -1 },
    ];

    const pitches = Array.from({ length: 7 }, (_, i) => i % PITCHES.length);
    this.activeDivision = division;
    this.state = {
      userTeamIdx,
      division,
      stage: 'groups',
      groupRound: 0,
      groups,
      knockout,
      pitches,
    };
    this.save();
    return this.state;
  }

  public getCurrentUserMatch(): {
    opponentIdx: number;
    pitchIdx: number;
    difficulty: DifficultyId;
    allowDraw: boolean;
    stageLabel: string;
  } | null {
    const st = this.state;
    if (!st || st.stage === 'champion' || st.stage === 'eliminated') return null;

    if (st.stage === 'groups') {
      const grp = st.groups.find((g) => g.teams.includes(st.userTeamIdx));
      if (!grp) return null;
      const m = grp.matches.find(
        (gm) => gm.round === st.groupRound && (gm.teamA === st.userTeamIdx || gm.teamB === st.userTeamIdx)
      );
      if (!m) return null;
      const opponentIdx = m.teamA === st.userTeamIdx ? m.teamB : m.teamA;
      const diff: DifficultyId = st.groupRound === 0 ? 'normal' : 'hard';
      return {
        opponentIdx,
        pitchIdx: st.pitches[st.groupRound] ?? 0,
        difficulty: diff,
        allowDraw: true,
        stageLabel: `GRUPO ${grp.name} · FECHA ${st.groupRound + 1}/3`,
      };
    }

    const range =
      st.stage === 'r16'
        ? [0, 8]
        : st.stage === 'qf'
          ? [8, 12]
          : st.stage === 'sf'
            ? [12, 14]
            : [14, 15];
    const m = st.knockout
      .slice(range[0], range[1])
      .find((km) => km.teamA === st.userTeamIdx || km.teamB === st.userTeamIdx);
    if (!m) return null;
    const opponentIdx = m.teamA === st.userTeamIdx ? m.teamB : m.teamA;
    const pitchSlot = st.stage === 'r16' ? 3 : st.stage === 'qf' ? 4 : st.stage === 'sf' ? 5 : 6;
    const diff: DifficultyId = st.stage === 'r16' ? 'hard' : 'legend';
    const stageLabel =
      st.stage === 'r16'
        ? 'OCTAVOS DE FINAL'
        : st.stage === 'qf'
          ? 'CUARTOS DE FINAL'
          : st.stage === 'sf'
            ? 'SEMIFINAL'
            : 'GRAN FINAL MUNDIAL';
    return {
      opponentIdx,
      pitchIdx: st.pitches[pitchSlot] ?? 0,
      difficulty: diff,
      allowDraw: false,
      stageLabel,
    };
  }

  public recordUserMatchResult(userGoals: number, oppGoals: number): {
    advanced: boolean;
    wonCup: boolean;
    eliminated: boolean;
  } {
    const st = this.state;
    if (!st) return { advanced: false, wonCup: false, eliminated: false };

    if (st.stage === 'groups') {
      for (const grp of st.groups) {
        for (const m of grp.matches) {
          if (m.round !== st.groupRound || m.played) continue;
          if (m.teamA === st.userTeamIdx) {
            m.scoreA = userGoals;
            m.scoreB = oppGoals;
            m.played = true;
          } else if (m.teamB === st.userTeamIdx) {
            m.scoreA = oppGoals;
            m.scoreB = userGoals;
            m.played = true;
          } else {
            const [sA, sB] = simulateScore(m.teamA, m.teamB, true);
            m.scoreA = sA;
            m.scoreB = sB;
            m.played = true;
          }
        }
      }

      if (st.groupRound < 2) {
        st.groupRound = (st.groupRound + 1) as 0 | 1 | 2;
        this.save();
        return { advanced: true, wonCup: false, eliminated: false };
      }

      // Fin de Fase de Grupos -> pasan los 2 primeros de cada grupo (12) + los 4 MEJORES TERCEROS (por PTS, DG, GF, GC)!
      const standings = st.groups.map((g) => computeGroupStandings(g));
      const bestThirds = computeBestThirds(st.groups);
      const top4Thirds = bestThirds.slice(0, 4);

      const qualifiedIds = new Set<number>();
      standings.forEach((s) => {
        qualifiedIds.add(s[0].teamIdx);
        qualifiedIds.add(s[1].teamIdx);
      });
      top4Thirds.forEach((t) => qualifiedIds.add(t.teamIdx));

      // Armar los 8 cruces oficiales de OCTAVOS DE FINAL (16 selecciones!)
      st.knockout[0].teamA = standings[0][0].teamIdx; // 1A vs Mejor 3° #4
      st.knockout[0].teamB = top4Thirds[3].teamIdx;
      st.knockout[1].teamA = standings[1][1].teamIdx; // 2B vs 2F
      st.knockout[1].teamB = standings[5][1].teamIdx;
      st.knockout[2].teamA = standings[2][0].teamIdx; // 1C vs Mejor 3° #3
      st.knockout[2].teamB = top4Thirds[2].teamIdx;
      st.knockout[3].teamA = standings[4][0].teamIdx; // 1E vs 2D
      st.knockout[3].teamB = standings[3][1].teamIdx;
      st.knockout[4].teamA = standings[1][0].teamIdx; // 1B vs Mejor 3° #2
      st.knockout[4].teamB = top4Thirds[1].teamIdx;
      st.knockout[5].teamA = standings[0][1].teamIdx; // 2A vs 2C
      st.knockout[5].teamB = standings[2][1].teamIdx;
      st.knockout[6].teamA = standings[3][0].teamIdx; // 1D vs Mejor 3° #1
      st.knockout[6].teamB = top4Thirds[0].teamIdx;
      st.knockout[7].teamA = standings[5][0].teamIdx; // 1F vs 2E
      st.knockout[7].teamB = standings[4][1].teamIdx;

      if (qualifiedIds.has(st.userTeamIdx)) {
        st.stage = 'r16';
        this.save();
        return { advanced: true, wonCup: false, eliminated: false };
      } else {
        st.stage = 'eliminated';
        this.save();
        return { advanced: false, wonCup: false, eliminated: true };
      }
    }

    // --- FASE MATA-MATA (R16 -> QF -> SF -> FINAL) ---
    const won = userGoals > oppGoals;
    if (!won) {
      // No sobreescribe la llave: permite reintentar este mismo partido (#8)!
      this.save();
      return { advanced: false, wonCup: false, eliminated: true };
    }

    const koIndices =
      st.stage === 'r16'
        ? [0, 1, 2, 3, 4, 5, 6, 7]
        : st.stage === 'qf'
          ? [8, 9, 10, 11]
          : st.stage === 'sf'
            ? [12, 13]
            : [14];
    for (const idx of koIndices) {
      const m = st.knockout[idx];
      if (m.teamA === st.userTeamIdx) {
        m.scoreA = userGoals;
        m.scoreB = oppGoals;
        m.winner = st.userTeamIdx;
      } else if (m.teamB === st.userTeamIdx) {
        m.scoreA = oppGoals;
        m.scoreB = userGoals;
        m.winner = st.userTeamIdx;
      } else {
        const [sA, sB] = simulateScore(m.teamA, m.teamB, false);
        m.scoreA = sA;
        m.scoreB = sB;
        m.winner = sA > sB ? m.teamA : m.teamB;
      }
    }

    if (st.stage === 'r16') {
      st.knockout[8].teamA = st.knockout[0].winner!;
      st.knockout[8].teamB = st.knockout[1].winner!;
      st.knockout[9].teamA = st.knockout[2].winner!;
      st.knockout[9].teamB = st.knockout[3].winner!;
      st.knockout[10].teamA = st.knockout[4].winner!;
      st.knockout[10].teamB = st.knockout[5].winner!;
      st.knockout[11].teamA = st.knockout[6].winner!;
      st.knockout[11].teamB = st.knockout[7].winner!;
      st.stage = 'qf';
      this.save();
      return { advanced: true, wonCup: false, eliminated: false };
    }

    if (st.stage === 'qf') {
      st.knockout[12].teamA = st.knockout[8].winner!;
      st.knockout[12].teamB = st.knockout[9].winner!;
      st.knockout[13].teamA = st.knockout[10].winner!;
      st.knockout[13].teamB = st.knockout[11].winner!;
      st.stage = 'sf';
      this.save();
      return { advanced: true, wonCup: false, eliminated: false };
    }

    if (st.stage === 'sf') {
      st.knockout[14].teamA = st.knockout[12].winner!;
      st.knockout[14].teamB = st.knockout[13].winner!;
      st.stage = 'final';
      this.save();
      return { advanced: true, wonCup: false, eliminated: false };
    }

    st.stage = 'champion';
    this.save();
    return { advanced: true, wonCup: true, eliminated: false };
  }
}

export const worldCupManager = new WorldCupManagerStore();
