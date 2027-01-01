import type { DifficultyId } from '../config/gameConfig';
import { PITCHES } from '../data/pitches';
import { TEAMS, type GenderDivision, type SuperShotType } from '../data/teams';

const WC_STORAGE_KEY_PREFIX = 'super_ko_soccer_worldcup_v1_';

export type WorldCupStage = 'groups' | 'qf' | 'sf' | 'final' | 'champion' | 'eliminated';

export interface GroupStanding {
  teamIdx: number;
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
  name: 'A' | 'B' | 'C' | 'D';
  teams: number[]; // 4 índices en TEAMS (2 cabezas de serie históricas + 2 retadores)
  matches: GroupMatch[]; // 6 partidos (2 por fecha)
}

export interface KnockoutMatch {
  id: string;
  round: 'qf' | 'sf' | 'final';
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
  groups: WorldCupGroup[];
  /** 4 Cuartos (0..3), 2 Semis (4..5), 1 Final (6) */
  knockout: KnockoutMatch[];
  /** Canchas rotativas para los 6 partidos del usuario (3 grupos + QF + SF + Final) */
  pitches: number[];
  /** Registro del último resultado para feedback */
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
  const wcBonus = (t.worldCups ?? 0) * 3.2; // Campeonas históricas lideran grupos y llaves!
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
    // Gol de oro ponderado por fortaleza
    const probA = 0.5 + Math.max(-0.35, Math.min(0.35, (strA - strB) * 0.025));
    if (Math.random() < probA) gA += 1;
    else gB += 1;
  }
  return [gA, gB];
}

export function computeGroupStandings(group: WorldCupGroup): GroupStanding[] {
  const map = new Map<number, GroupStanding>();
  group.teams.forEach((teamIdx) => {
    map.set(teamIdx, { teamIdx, pj: 0, pg: 0, pe: 0, pp: 0, gf: 0, gc: 0, pts: 0 });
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
  return Array.from(map.values()).sort((x, y) => {
    if (y.pts !== x.pts) return y.pts - x.pts;
    const dgX = x.gf - x.gc;
    const dgY = y.gf - y.gc;
    if (dgY !== dgX) return dgY - dgX;
    if (y.gf !== x.gf) return y.gf - x.gf;
    return getTeamStrength(y.teamIdx) - getTeamStrength(x.teamIdx);
  });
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
      if (!parsed || !Array.isArray(parsed.groups) || parsed.groups.length !== 4) {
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

  /** Crea una nueva Copa Mundial con 4 grupos de 4 (2 campeonas históricas por grupo) */
  public startNewCup(userTeamIdx: number, division: GenderDivision): WorldCupState {
    // Separar las 8 selecciones históricas campeonas (cabezas de serie) de las otras 8 retadoras
    const allIndices = TEAMS.map((_, i) => i);
    const champions = shuffle(allIndices.filter((i) => (TEAMS[i].worldCups ?? 0) > 0));
    const challengers = shuffle(allIndices.filter((i) => (TEAMS[i].worldCups ?? 0) === 0));

    const groupNames: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];
    const groups: WorldCupGroup[] = groupNames.map((name, gi) => {
      const gTeams = [
        champions[gi * 2],
        champions[gi * 2 + 1],
        challengers[gi * 2],
        challengers[gi * 2 + 1],
      ].filter((x): x is number => typeof x === 'number');

      // 3 fechas todos contra todos (2 partidos por fecha)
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
      { id: 'qf0', round: 'qf', teamA: -1, teamB: -1 },
      { id: 'qf1', round: 'qf', teamA: -1, teamB: -1 },
      { id: 'qf2', round: 'qf', teamA: -1, teamB: -1 },
      { id: 'qf3', round: 'qf', teamA: -1, teamB: -1 },
      { id: 'sf0', round: 'sf', teamA: -1, teamB: -1 },
      { id: 'sf1', round: 'sf', teamA: -1, teamB: -1 },
      { id: 'final', round: 'final', teamA: -1, teamB: -1 },
    ];

    const pitches = Array.from({ length: 6 }, (_, i) => i % PITCHES.length);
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

  /** Devuelve el rival, cancha, dificultad y si permite empate del partido actual del usuario */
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
      const diff: DifficultyId = st.groupRound === 0 ? 'normal' : st.groupRound === 1 ? 'hard' : 'hard';
      return {
        opponentIdx,
        pitchIdx: st.pitches[st.groupRound] ?? 0,
        difficulty: diff,
        allowDraw: true,
        stageLabel: `GRUPO ${grp.name} · FECHA ${st.groupRound + 1}/3`,
      };
    }

    const koSlice =
      st.stage === 'qf'
        ? st.knockout.slice(0, 4)
        : st.stage === 'sf'
          ? st.knockout.slice(4, 6)
          : st.knockout.slice(6, 7);
    const m = koSlice.find((km) => km.teamA === st.userTeamIdx || km.teamB === st.userTeamIdx);
    if (!m) return null;
    const opponentIdx = m.teamA === st.userTeamIdx ? m.teamB : m.teamA;
    const pitchSlot = st.stage === 'qf' ? 3 : st.stage === 'sf' ? 4 : 5;
    const diff: DifficultyId = st.stage === 'qf' ? 'hard' : 'legend';
    const stageLabel =
      st.stage === 'qf' ? 'CUARTOS DE FINAL' : st.stage === 'sf' ? 'SEMIFINAL' : 'GRAN FINAL MUNDIAL';
    return {
      opponentIdx,
      pitchIdx: st.pitches[pitchSlot] ?? 0,
      difficulty: diff,
      allowDraw: false,
      stageLabel,
    };
  }

  /** Registra el resultado del partido del usuario, simula los demás cruces y guarda en localStorage! */
  public recordUserMatchResult(userGoals: number, oppGoals: number): {
    advanced: boolean;
    wonCup: boolean;
    eliminated: boolean;
  } {
    const st = this.state;
    if (!st) return { advanced: false, wonCup: false, eliminated: false };

    if (st.stage === 'groups') {
      // 1) Guardar resultado del usuario y simular el resto de la fecha en los 4 grupos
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

      // Fin de Fase de Grupos -> clasificar los 2 primeros de cada grupo a Cuartos de Final!
      const standings = st.groups.map((g) => computeGroupStandings(g));
      const userGrpIdx = st.groups.findIndex((g) => g.teams.includes(st.userTeamIdx));
      const userRank = standings[userGrpIdx]?.findIndex((s) => s.teamIdx === st.userTeamIdx) ?? 3;

      // Cruces oficiales: 1A vs 2B, 1C vs 2D, 1B vs 2A, 1D vs 2C
      st.knockout[0].teamA = standings[0][0].teamIdx;
      st.knockout[0].teamB = standings[1][1].teamIdx;
      st.knockout[1].teamA = standings[2][0].teamIdx;
      st.knockout[1].teamB = standings[3][1].teamIdx;
      st.knockout[2].teamA = standings[1][0].teamIdx;
      st.knockout[2].teamB = standings[0][1].teamIdx;
      st.knockout[3].teamA = standings[3][0].teamIdx;
      st.knockout[3].teamB = standings[2][1].teamIdx;

      if (userRank <= 1) {
        st.stage = 'qf';
        this.save();
        return { advanced: true, wonCup: false, eliminated: false };
      } else {
        st.stage = 'eliminated';
        this.save();
        return { advanced: false, wonCup: false, eliminated: true };
      }
    }

    // --- FASE MATA-MATA (QF -> SF -> FINAL) ---
    const won = userGoals > oppGoals;
    if (!won) {
      // No sobreescribimos ni avanzamos la llave si perdió: así el jugador puede REINTENTAR este partido exacto (#8)!
      this.save();
      return { advanced: false, wonCup: false, eliminated: true };
    }

    const koIndices =
      st.stage === 'qf' ? [0, 1, 2, 3] : st.stage === 'sf' ? [4, 5] : [6];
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

    if (st.stage === 'qf') {
      st.knockout[4].teamA = st.knockout[0].winner!;
      st.knockout[4].teamB = st.knockout[1].winner!;
      st.knockout[5].teamA = st.knockout[2].winner!;
      st.knockout[5].teamB = st.knockout[3].winner!;
      st.stage = 'sf';
      this.save();
      return { advanced: true, wonCup: false, eliminated: false };
    }

    if (st.stage === 'sf') {
      st.knockout[6].teamA = st.knockout[4].winner!;
      st.knockout[6].teamB = st.knockout[5].winner!;
      st.stage = 'final';
      this.save();
      return { advanced: true, wonCup: false, eliminated: false };
    }

    // ¡CAMPEÓN DEL MUNDO!
    st.stage = 'champion';
    this.save();
    return { advanced: true, wonCup: true, eliminated: false };
  }
}

export const worldCupManager = new WorldCupManagerStore();
