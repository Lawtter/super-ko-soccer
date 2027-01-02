import { TEAMS } from './teams';

export type AchievementTab = 'cups' | 'offline' | 'online';

export type AchievementMetric =
  | 'cup_team'
  | 'grabs'
  | 'slides'
  | 'goals'
  | 'kos'
  | 'superShots'
  | 'wins'
  | 'onlineGrabs'
  | 'onlineSlides'
  | 'onlineGoals'
  | 'onlineKos'
  | 'onlineSuperShots'
  | 'onlineWins';

export interface AchievementDef {
  id: string;
  tab: AchievementTab;
  emoji: string;
  title: string;
  desc: string;
  metric: AchievementMetric;
  teamId?: string;
  target: number;
  rewardCoins: number;
}

const CUP_ACHIEVEMENTS: AchievementDef[] = TEAMS.map((t) => ({
  id: `cup_${t.id}`,
  tab: 'cups',
  emoji: '🏆',
  title: `Campeón con ${t.name}`,
  desc: `Gana la Copa Mundial jugando con ${t.name}`,
  metric: 'cup_team',
  teamId: t.id,
  target: 1,
  rewardCoins: 60,
}));

const OFFLINE_MILESTONES: AchievementDef[] = [
  // Agarrones
  { id: 'off_grabs_50', tab: 'offline', emoji: '🤼', title: 'Agarrón Inicial', desc: 'Realiza 50 agarrones en partidos Offline', metric: 'grabs', target: 50, rewardCoins: 15 },
  { id: 'off_grabs_500', tab: 'offline', emoji: '🤼', title: 'Experto en Agarre', desc: 'Realiza 500 agarrones en partidos Offline', metric: 'grabs', target: 500, rewardCoins: 40 },
  { id: 'off_grabs_5000', tab: 'offline', emoji: '👑', title: 'Maestro de 5.000 Agarrones', desc: 'Alcanza 5.000 agarrones en partidos Offline', metric: 'grabs', target: 5000, rewardCoins: 150 },
  // Barridas
  { id: 'off_slides_50', tab: 'offline', emoji: '🦵', title: 'Barredora Limpia', desc: 'Realiza 50 barridas en partidos Offline', metric: 'slides', target: 50, rewardCoins: 15 },
  { id: 'off_slides_500', tab: 'offline', emoji: '🦵', title: 'Muralla Deslizante', desc: 'Realiza 500 barridas en partidos Offline', metric: 'slides', target: 500, rewardCoins: 40 },
  { id: 'off_slides_2500', tab: 'offline', emoji: '🛡️', title: 'Leyenda de 2.500 Barridas', desc: 'Alcanza 2.500 barridas en partidos Offline', metric: 'slides', target: 2500, rewardCoins: 120 },
  // Goles
  { id: 'off_goals_25', tab: 'offline', emoji: '⚽', title: 'Goleador Local', desc: 'Anota 25 goles en partidos Offline', metric: 'goals', target: 25, rewardCoins: 15 },
  { id: 'off_goals_250', tab: 'offline', emoji: '⚽', title: 'Artillero 250', desc: 'Anota 250 goles en partidos Offline', metric: 'goals', target: 250, rewardCoins: 45 },
  { id: 'off_goals_1000', tab: 'offline', emoji: '🌟', title: 'Botín de 1.000 Goles', desc: 'Anota 1.000 goles en partidos Offline', metric: 'goals', target: 1000, rewardCoins: 150 },
  // KOs
  { id: 'off_kos_25', tab: 'offline', emoji: '💥', title: 'Puño de Acero', desc: 'Consigue 25 KOs en partidos Offline', metric: 'kos', target: 25, rewardCoins: 15 },
  { id: 'off_kos_250', tab: 'offline', emoji: '💥', title: 'Demoledor 250', desc: 'Consigue 250 KOs en partidos Offline', metric: 'kos', target: 250, rewardCoins: 45 },
  { id: 'off_kos_1000', tab: 'offline', emoji: '🥊', title: 'Rey de 1.000 KOs', desc: 'Consigue 1.000 KOs en partidos Offline', metric: 'kos', target: 1000, rewardCoins: 150 },
  // Súper Tiros
  { id: 'off_supers_25', tab: 'offline', emoji: '⚡', title: 'Chispa Especial', desc: 'Dispara 25 Súper Tiros en partidos Offline', metric: 'superShots', target: 25, rewardCoins: 15 },
  { id: 'off_supers_250', tab: 'offline', emoji: '⚡', title: 'Cañón de Energía', desc: 'Dispara 250 Súper Tiros en partidos Offline', metric: 'superShots', target: 250, rewardCoins: 45 },
  { id: 'off_supers_1000', tab: 'offline', emoji: '🔥', title: '1.000 Súper Tiros', desc: 'Dispara 1.000 Súper Tiros en partidos Offline', metric: 'superShots', target: 1000, rewardCoins: 150 },
  // Victorias
  { id: 'off_wins_10', tab: 'offline', emoji: '🏅', title: '10 Victorias', desc: 'Gana 10 partidos Offline', metric: 'wins', target: 10, rewardCoins: 20 },
  { id: 'off_wins_100', tab: 'offline', emoji: '🏅', title: '100 Victorias', desc: 'Gana 100 partidos Offline', metric: 'wins', target: 100, rewardCoins: 60 },
  { id: 'off_wins_500', tab: 'offline', emoji: '👑', title: '500 Victorias', desc: 'Gana 500 partidos Offline', metric: 'wins', target: 500, rewardCoins: 200 },
];

const ONLINE_MILESTONES: AchievementDef[] = [
  // Agarrones Online
  { id: 'on_grabs_50', tab: 'online', emoji: '🤼', title: 'Agarrón Online', desc: 'Realiza 50 agarrones en partidos Online', metric: 'onlineGrabs', target: 50, rewardCoins: 25 },
  { id: 'on_grabs_500', tab: 'online', emoji: '🤼', title: 'Dominador Online', desc: 'Realiza 500 agarrones en partidos Online', metric: 'onlineGrabs', target: 500, rewardCoins: 75 },
  { id: 'on_grabs_5000', tab: 'online', emoji: '👑', title: '5.000 Agarrones Online', desc: 'Alcanza 5.000 agarrones en partidos Online', metric: 'onlineGrabs', target: 5000, rewardCoins: 250 },
  // Barridas Online
  { id: 'on_slides_50', tab: 'online', emoji: '🦵', title: 'Barrida Online', desc: 'Realiza 50 barridas en partidos Online', metric: 'onlineSlides', target: 50, rewardCoins: 25 },
  { id: 'on_slides_500', tab: 'online', emoji: '🦵', title: 'Muro Online', desc: 'Realiza 500 barridas en partidos Online', metric: 'onlineSlides', target: 500, rewardCoins: 75 },
  { id: 'on_slides_2500', tab: 'online', emoji: '🛡️', title: '2.500 Barridas Online', desc: 'Alcanza 2.500 barridas en partidos Online', metric: 'onlineSlides', target: 2500, rewardCoins: 200 },
  // Goles Online
  { id: 'on_goals_25', tab: 'online', emoji: '⚽', title: 'Goleador Online', desc: 'Anota 25 goles en partidos Online', metric: 'onlineGoals', target: 25, rewardCoins: 25 },
  { id: 'on_goals_250', tab: 'online', emoji: '⚽', title: 'Pichichi Online', desc: 'Anota 250 goles en partidos Online', metric: 'onlineGoals', target: 250, rewardCoins: 80 },
  { id: 'on_goals_1000', tab: 'online', emoji: '🌟', title: '1.000 Goles Online', desc: 'Anota 1.000 goles en partidos Online', metric: 'onlineGoals', target: 1000, rewardCoins: 250 },
  // KOs Online
  { id: 'on_kos_25', tab: 'online', emoji: '💥', title: 'Noqueador Online', desc: 'Consigue 25 KOs en partidos Online', metric: 'onlineKos', target: 25, rewardCoins: 25 },
  { id: 'on_kos_250', tab: 'online', emoji: '💥', title: 'Terror Online', desc: 'Consigue 250 KOs en partidos Online', metric: 'onlineKos', target: 250, rewardCoins: 80 },
  { id: 'on_kos_1000', tab: 'online', emoji: '🥊', title: '1.000 KOs Online', desc: 'Consigue 1.000 KOs en partidos Online', metric: 'onlineKos', target: 1000, rewardCoins: 250 },
  // Súper Tiros Online
  { id: 'on_supers_25', tab: 'online', emoji: '⚡', title: 'Súper Tiro Online', desc: 'Dispara 25 Súper Tiros en partidos Online', metric: 'onlineSuperShots', target: 25, rewardCoins: 25 },
  { id: 'on_supers_250', tab: 'online', emoji: '⚡', title: 'Rayo Online', desc: 'Dispara 250 Súper Tiros en partidos Online', metric: 'onlineSuperShots', target: 250, rewardCoins: 80 },
  { id: 'on_supers_1000', tab: 'online', emoji: '🔥', title: '1.000 Súper Tiros Online', desc: 'Dispara 1.000 Súper Tiros en partidos Online', metric: 'onlineSuperShots', target: 1000, rewardCoins: 250 },
  // Victorias Online
  { id: 'on_wins_5', tab: 'online', emoji: '🌐', title: '5 Victorias Online', desc: 'Gana 5 partidos Online 1 vs 1', metric: 'onlineWins', target: 5, rewardCoins: 30 },
  { id: 'on_wins_50', tab: 'online', emoji: '🌐', title: '50 Victorias Online', desc: 'Gana 50 partidos Online 1 vs 1', metric: 'onlineWins', target: 50, rewardCoins: 100 },
  { id: 'on_wins_250', tab: 'online', emoji: '👑', title: '250 Victorias Online', desc: 'Gana 250 partidos Online 1 vs 1', metric: 'onlineWins', target: 250, rewardCoins: 300 },
];

export const ALL_ACHIEVEMENTS: AchievementDef[] = [
  ...CUP_ACHIEVEMENTS,
  ...OFFLINE_MILESTONES,
  ...ONLINE_MILESTONES,
];
