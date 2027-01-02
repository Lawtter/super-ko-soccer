import {
  AVATAR_HAIR_COLORS,
  AVATAR_SKIN_TONES,
  SHOP_CATALOG,
  SUPER_SHOT_UPGRADES,
  type ShopCategory,
  type ShopItem,
} from '../data/shopCatalog';
import { getRecruitById, RECRUIT_PLAYERS, type RecruitPlayerDef } from '../data/recruitPlayers';
import { ALL_ACHIEVEMENTS, type AchievementDef } from '../data/achievements';
import type { GenderDivision, PlayerCosmetics, SuperShotType } from '../data/teams';

const STORAGE_KEY = 'super_ko_soccer_profile_v2';

export interface DailyMissionState {
  id: 'goals3' | 'kos4' | 'supers3';
  title: string;
  target: number;
  progress: number;
  rewardCoins: number;
  claimed: boolean;
}

export interface PlayerProfileData {
  coins: number;
  diamonds: number;
  winStreak: number; // Cada 5 victorias seguidas -> +20 ⚽ Balones extra!
  nickname?: string;
  logoId?: string;
  dailyDate?: string;
  dailyMissions?: DailyMissionState[];
  ownedIds: string[];
  ownedHairColors: string[];
  /** Súper Tiros mejorados a Nivel 2 (efecto especial adicional activado) */
  upgradedSuperShots: SuperShotType[];
  /** Jugadores estrella fichados en la Tienda */
  ownedRecruits: string[];
  /** Alineación titular de 6 posiciones (0=GK, 1=DF1, 2=DF2, 3=MF1, 4=MF2, 5=CAP) por división */
  lineup: Record<GenderDivision, Array<string | null>>;
  equipped: Record<ShopCategory, string>;
  avatar: {
    gender: GenderDivision;
    skinColor: string;
    hairColorId: string;
  };
  customKit?: {
    enabled: boolean;
    teamName?: string;
    jerseyPrimary: string;
    shortsColor: string;
  };
  /** Logros ya cobrados */
  claimedAchievements?: string[];
  /** IDs de selecciones con las que ganaste la Copa Mundial (ej. 'colombia', 'argentina') */
  cupTeamsWon?: string[];
  stats: {
    matchesPlayed: number;
    matchesWon: number;
    cupsWon: number;
    totalGoals: number;
    totalKOs: number;
    totalGrabs?: number;
    totalSlides?: number;
    totalSuperShots?: number;
    onlineMatchesPlayed?: number;
    onlineMatchesWon?: number;
    onlineGoals?: number;
    onlineKOs?: number;
    onlineGrabs?: number;
    onlineSlides?: number;
    onlineSuperShots?: number;
  };
}

export interface MatchRewardBreakdown {
  matchCoins: number;
  bonusCoins: number;
  totalCoins: number;
  streakDiamonds: number;
  cupDiamonds: number;
  totalDiamonds: number;
  winStreak: number;
}

const DEFAULT_PROFILE: PlayerProfileData = {
  coins: 9999, // Saldo QA habilitado para probar todas las compras de la Tienda (restaurar a 20 antes de publicar)
  diamonds: 999, // Diamantes QA habilitados para probar todos los artículos VIP (restaurar a 4 antes de publicar)
  winStreak: 0,
  ownedIds: [
    'skin_8bit',
    'aura_none',
    'hair_default',
    'beard_none',
    'acc_default',
    'kit_default',
    'shot_default',
    'shot_fire',
  ],
  ownedHairColors: ['hc_black', 'hc_brown', 'hc_blonde'],
  upgradedSuperShots: [],
  ownedRecruits: [],
  lineup: {
    male: [null, null, null, null, null, null],
    female: [null, null, null, null, null, null],
  },
  equipped: {
    skin: 'skin_8bit',
    aura: 'aura_none',
    hair: 'hair_default',
    beard: 'beard_none',
    accessory: 'acc_default',
    kit: 'kit_default',
    supershot: 'shot_default',
  },
  avatar: {
    gender: 'male',
    skinColor: AVATAR_SKIN_TONES[2].color,
    hairColorId: 'hc_black',
  },
  stats: {
    matchesPlayed: 0,
    matchesWon: 0,
    cupsWon: 0,
    totalGoals: 0,
    totalKOs: 0,
  },
};

class PlayerProfileStore {
  public data: PlayerProfileData;

  constructor() {
    this.data = this.load();
  }

  private load(): PlayerProfileData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_PROFILE);
      const parsed = JSON.parse(raw) as Partial<PlayerProfileData>;
      return {
        coins: typeof parsed.coins === 'number' ? parsed.coins : DEFAULT_PROFILE.coins,
        diamonds: typeof parsed.diamonds === 'number' ? parsed.diamonds : DEFAULT_PROFILE.diamonds,
        winStreak: typeof parsed.winStreak === 'number' ? parsed.winStreak : 0,
        ownedIds: Array.isArray(parsed.ownedIds)
          ? Array.from(new Set([...DEFAULT_PROFILE.ownedIds, ...parsed.ownedIds]))
          : [...DEFAULT_PROFILE.ownedIds],
        ownedHairColors: Array.isArray(parsed.ownedHairColors)
          ? Array.from(new Set([...DEFAULT_PROFILE.ownedHairColors, ...parsed.ownedHairColors]))
          : [...DEFAULT_PROFILE.ownedHairColors],
        upgradedSuperShots: Array.isArray(parsed.upgradedSuperShots)
          ? Array.from(new Set(parsed.upgradedSuperShots))
          : [],
        ownedRecruits: Array.isArray(parsed.ownedRecruits)
          ? Array.from(new Set(parsed.ownedRecruits))
          : [],
        lineup: {
          male:
            Array.isArray(parsed.lineup?.male) && parsed.lineup!.male.length === 6
              ? [...parsed.lineup!.male]
              : [null, null, null, null, null, null],
          female:
            Array.isArray(parsed.lineup?.female) && parsed.lineup!.female.length === 6
              ? [...parsed.lineup!.female]
              : [null, null, null, null, null, null],
        },
        equipped: { ...DEFAULT_PROFILE.equipped, ...(parsed.equipped ?? {}) },
        avatar: { ...DEFAULT_PROFILE.avatar, ...(parsed.avatar ?? {}) },
        customKit: parsed.customKit ? { ...parsed.customKit } : undefined,
        nickname: parsed.nickname,
        logoId: parsed.logoId,
        dailyDate: parsed.dailyDate,
        dailyMissions: Array.isArray(parsed.dailyMissions) ? parsed.dailyMissions : undefined,
        claimedAchievements: Array.isArray(parsed.claimedAchievements)
          ? Array.from(new Set(parsed.claimedAchievements))
          : [],
        cupTeamsWon: Array.isArray(parsed.cupTeamsWon) ? Array.from(new Set(parsed.cupTeamsWon)) : [],
        stats: { ...DEFAULT_PROFILE.stats, ...(parsed.stats ?? {}) },
      };
    } catch {
      return structuredClone(DEFAULT_PROFILE);
    }
  }

  public save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // ignore storage errors
    }
  }

  public isOwned(itemId: string): boolean {
    return this.data.ownedIds.includes(itemId);
  }

  public isEquipped(item: ShopItem): boolean {
    return this.data.equipped[item.category] === item.id;
  }

  /** Modo pruebas: desbloquea todos los artículos, colores y suma monedas/diamantes para testear todo */
  public unlockAllForTesting(): void {
    this.data.coins = Math.max(this.data.coins, 9999);
    this.data.diamonds = Math.max(this.data.diamonds, 999);
    this.data.ownedIds = SHOP_CATALOG.map((i) => i.id);
    this.data.ownedHairColors = AVATAR_HAIR_COLORS.map((c) => c.id);
    this.data.ownedRecruits = RECRUIT_PLAYERS.map((r) => r.id);
    this.save();
  }

  /** Modo pruebas: reinicia la tienda como jugador nuevo (sin compras, 50 ⚽ y 0 💎) para revisar todos los precios */
  public resetShopForTesting(): void {
    this.data.coins = 50;
    this.data.diamonds = 0;
    this.data.ownedIds = [...DEFAULT_PROFILE.ownedIds];
    this.data.ownedHairColors = [...DEFAULT_PROFILE.ownedHairColors];
    this.data.upgradedSuperShots = [];
    this.data.ownedRecruits = [];
    this.data.lineup = {
      male: [null, null, null, null, null, null],
      female: [null, null, null, null, null, null],
    };
    this.data.equipped = { ...DEFAULT_PROFILE.equipped };
    this.data.avatar.hairColorId = 'hc_black';
    this.save();
  }

  public isRecruitOwned(recruitId: string): boolean {
    return this.data.ownedRecruits.includes(recruitId);
  }

  public buyRecruit(
    recruit: RecruitPlayerDef,
    payWith?: 'coins' | 'diamonds'
  ): 'owned' | 'bought' | 'insufficient' {
    if (this.isRecruitOwned(recruit.id)) return 'owned';
    const useDiamonds =
      payWith === 'diamonds'
        ? true
        : payWith === 'coins'
          ? false
          : recruit.currency === 'diamonds';
    const cost =
      useDiamonds && recruit.currency !== 'diamonds' && recruit.altDiamondPrice
        ? recruit.altDiamondPrice
        : recruit.price;
    if (useDiamonds) {
      if (this.data.diamonds < cost) return 'insufficient';
      this.data.diamonds -= cost;
    } else {
      if (this.data.coins < cost) return 'insufficient';
      this.data.coins -= cost;
    }
    this.data.ownedRecruits.push(recruit.id);
    // Si su posición recomendada está libre, asignarlo automáticamente!
    const line = this.data.lineup[recruit.gender];
    if (line && !line[recruit.recommendedSlot]) {
      line[recruit.recommendedSlot] = recruit.id;
    }
    this.save();
    return 'bought';
  }

  public getLineup(gender: GenderDivision): Array<string | null> {
    return this.data.lineup[gender] ?? [null, null, null, null, null, null];
  }

  public getRecruitAtSlot(gender: GenderDivision, slotIdx: number): RecruitPlayerDef | undefined {
    const id = this.getLineup(gender)[slotIdx];
    if (!id || !this.isRecruitOwned(id)) return undefined;
    const rec = getRecruitById(id);
    // Regla estricta: un jugador masculino jamás puede jugar en equipo femenino ni viceversa
    if (!rec || rec.gender !== gender) return undefined;
    return rec;
  }

  public getRecruitAssignedSlot(gender: GenderDivision, recruitId: string): number {
    return this.getLineup(gender).indexOf(recruitId);
  }

  public assignRecruitToSlot(gender: GenderDivision, slotIdx: number, recruitId: string | null): void {
    if (slotIdx < 0 || slotIdx > 5) return;
    const line = this.data.lineup[gender];
    if (!line) return;
    if (recruitId) {
      if (!this.isRecruitOwned(recruitId)) return;
      const rec = getRecruitById(recruitId);
      // Prohibir asignar jugador de otra división
      if (!rec || rec.gender !== gender) return;
      // Quitar de cualquier posición anterior para no duplicar al jugador en cancha
      for (let i = 0; i < line.length; i++) {
        if (line[i] === recruitId) line[i] = null;
      }
      line[slotIdx] = recruitId;
    } else {
      line[slotIdx] = null;
    }
    this.save();
  }

  /** Aplica el look de un jugador fichado sobre el uniforme base del equipo */
  public applyRecruitCosmetics(base: PlayerCosmetics, recruit: RecruitPlayerDef, isKeeper: boolean): PlayerCosmetics {
    const out = this.applyToTeammateCosmetics(base, isKeeper);
    out.gender = recruit.gender;
    out.skin = recruit.look.skin;
    out.hairStyle = recruit.look.hairStyle;
    out.hairColor = recruit.look.hairColor;
    out.beard = recruit.gender === 'female' ? 'none' : recruit.look.beard;
    out.accessory = recruit.look.accessory;
    out.accessoryColor = recruit.look.accessoryColor;
    return out;
  }

  public setAvatarGender(gender: GenderDivision): void {
    this.data.avatar.gender = gender;
    if (gender === 'female') {
      this.data.equipped.beard = 'beard_none';
    }
    this.save();
  }

  public setAvatarSkinColor(color: string): void {
    this.data.avatar.skinColor = color;
    this.save();
  }

  public buyOrEquipHairColor(colorId: string): 'equipped' | 'bought' | 'insufficient' {
    const def = AVATAR_HAIR_COLORS.find((c) => c.id === colorId);
    if (!def) return 'insufficient';
    if (this.data.ownedHairColors.includes(colorId) || def.price === 0) {
      this.data.avatar.hairColorId = colorId;
      this.save();
      return 'equipped';
    }
    if (def.currency === 'diamonds') {
      if (this.data.diamonds < def.price) return 'insufficient';
      this.data.diamonds -= def.price;
    } else {
      if (this.data.coins < def.price) return 'insufficient';
      this.data.coins -= def.price;
    }
    this.data.ownedHairColors.push(colorId);
    this.data.avatar.hairColorId = colorId;
    this.save();
    return 'bought';
  }

  public buyOrEquip(
    item: ShopItem,
    payWith?: 'coins' | 'diamonds'
  ): 'equipped' | 'bought' | 'insufficient' {
    if (this.isOwned(item.id)) {
      this.data.equipped[item.category] = item.id;
      this.save();
      return 'equipped';
    }
    const useDiamonds =
      payWith === 'diamonds'
        ? true
        : payWith === 'coins'
          ? false
          : item.currency === 'diamonds';
    const cost =
      useDiamonds && item.currency !== 'diamonds' && item.altDiamondPrice
        ? item.altDiamondPrice
        : item.price;
    if (useDiamonds) {
      if (this.data.diamonds < cost) return 'insufficient';
      this.data.diamonds -= cost;
    } else {
      if (this.data.coins < cost) return 'insufficient';
      this.data.coins -= cost;
    }
    this.data.ownedIds.push(item.id);
    this.data.equipped[item.category] = item.id;
    this.save();
    return 'bought';
  }

  public getEquippedItem(category: ShopCategory): ShopItem | undefined {
    const id = this.data.equipped[category];
    return SHOP_CATALOG.find((i) => i.id === id);
  }

  /** Aplica todas las opciones del Avatar Maker y prendas compradas al Capitán del usuario */
  public applyToCaptainCosmetics(base: PlayerCosmetics): PlayerCosmetics {
    const out: PlayerCosmetics = { ...base };
    out.gender = this.data.avatar.gender;
    out.skin = this.data.avatar.skinColor;

    const hairColorDef = AVATAR_HAIR_COLORS.find((c) => c.id === this.data.avatar.hairColorId);
    if (hairColorDef) out.hairColor = hairColorDef.color;

    const skinItem = this.getEquippedItem('skin');
    if (skinItem?.skinStyle) out.skinStyle = skinItem.skinStyle;

    const auraItem = this.getEquippedItem('aura');
    out.auraStyle = auraItem?.auraStyle ?? 'none';

    const hairItem = this.getEquippedItem('hair');
    if (hairItem?.hairStyle) out.hairStyle = hairItem.hairStyle;

    const beardItem = this.getEquippedItem('beard');
    if (beardItem?.beard !== undefined) {
      out.beard = out.gender === 'female' ? 'none' : beardItem.beard;
    }

    const accItem = this.getEquippedItem('accessory');
    if (accItem?.accessory) {
      out.accessory = accItem.accessory;
      if (accItem.accessoryColor) out.accessoryColor = accItem.accessoryColor;
    }

    const kitItem = this.getEquippedItem('kit');
    if (this.data.customKit?.enabled) {
      out.jerseyPrimary = this.data.customKit.jerseyPrimary;
      out.jerseyAccent = this.data.customKit.shortsColor;
      out.shortsColor = this.data.customKit.shortsColor;
    } else if (kitItem?.kitOverride) {
      out.jerseyPrimary = kitItem.kitOverride.jerseyPrimary;
      out.jerseyAccent = kitItem.kitOverride.jerseyAccent;
      out.shortsColor = kitItem.kitOverride.shortsColor;
      out.socksColor = kitItem.kitOverride.socksColor;
      out.bootsColor = kitItem.kitOverride.bootsColor;
    }

    return out;
  }

  public setCustomKit(jerseyPrimary: string, shortsColor: string, enabled = true, teamName?: string): void {
    const prevName = this.data.customKit?.teamName ?? '';
    this.data.customKit = {
      enabled,
      teamName: teamName !== undefined ? teamName : prevName,
      jerseyPrimary,
      shortsColor,
    };
    this.save();
  }

  public setCustomTeamName(teamName: string): void {
    const cur = this.data.customKit ?? { enabled: true, jerseyPrimary: '#facc15', shortsColor: '#1d4ed8' };
    this.data.customKit = { ...cur, enabled: true, teamName: teamName.trim().slice(0, 14) };
    this.save();
  }

  public getCustomTeamName(): string | null {
    const name = this.data.customKit?.enabled ? this.data.customKit.teamName?.trim() : '';
    return name ? name.toUpperCase() : null;
  }

  public toggleCustomKit(enabled: boolean): void {
    const cur = this.data.customKit ?? { enabled: false, jerseyPrimary: '#facc15', shortsColor: '#1d4ed8' };
    this.data.customKit = { ...cur, enabled };
    this.save();
  }

  /** Aplica el uniforme personalizado (camiseta, pantaloneta, medias, guayos) y el estilo de skin (2D HD / Pixelado) al RESTO de tu equipo! */
  public applyToTeammateCosmetics(base: PlayerCosmetics, isKeeper: boolean): PlayerCosmetics {
    const out: PlayerCosmetics = { ...base };
    const skinItem = this.getEquippedItem('skin');
    if (skinItem?.skinStyle) {
      // El aura dorada VIP legendaria queda exclusiva para el capitán; los compañeros usan HD o Pixelado según tu skin!
      out.skinStyle =
        skinItem.skinStyle === 'hd_legend' ||
        skinItem.skinStyle === 'hd_instinct' ||
        skinItem.skinStyle === 'hd_glitch' ||
        skinItem.skinStyle === 'hd_ego' ||
        skinItem.skinStyle === 'hd_crimson'
          ? 'hd'
          : skinItem.skinStyle;
    }
    if (!isKeeper) {
      const kitItem = this.getEquippedItem('kit');
      if (this.data.customKit?.enabled) {
        out.jerseyPrimary = this.data.customKit.jerseyPrimary;
        out.jerseyAccent = this.data.customKit.shortsColor;
        out.shortsColor = this.data.customKit.shortsColor;
      } else if (kitItem?.kitOverride) {
        out.jerseyPrimary = kitItem.kitOverride.jerseyPrimary;
        out.jerseyAccent = kitItem.kitOverride.jerseyAccent;
        out.shortsColor = kitItem.kitOverride.shortsColor;
        out.socksColor = kitItem.kitOverride.socksColor;
        out.bootsColor = kitItem.kitOverride.bootsColor;
      }
    }
    return out;
  }

  public getEquippedSuperShotOverride(): SuperShotType | null {
    const shotItem = this.getEquippedItem('supershot');
    return shotItem?.superShot ?? 'classic';
  }

  /** Cambia al siguiente Súper Tiro comprado (para alternar directo desde el menú de Nuevo Partido!) */
  public cycleOwnedSuperShot(division: 'male' | 'female'): boolean {
    const owned = SHOP_CATALOG.filter(
      (it) =>
        it.category === 'supershot' &&
        this.isOwned(it.id) &&
        (!it.genderOnly || it.genderOnly === division)
    );
    if (owned.length <= 1) return false;
    const curId = this.data.equipped.supershot;
    const idx = owned.findIndex((it) => it.id === curId);
    const next = owned[(idx + 1) % owned.length];
    this.data.equipped.supershot = next.id;
    this.save();
    return true;
  }

  /** Cambia a la siguiente Aura / Skin comprada (para alternar directo desde el menú de Nuevo Partido!) */
  public cycleOwnedAura(): boolean {
    const owned = SHOP_CATALOG.filter((it) => it.category === 'skin' && this.isOwned(it.id));
    if (owned.length <= 1) return false;
    const curId = this.data.equipped.skin;
    const idx = owned.findIndex((it) => it.id === curId);
    const next = owned[(idx + 1) % owned.length];
    this.data.equipped.skin = next.id;
    this.save();
    return true;
  }

  public getOwnedCount(category: ShopCategory): number {
    return SHOP_CATALOG.filter((it) => it.category === category && this.isOwned(it.id)).length;
  }

  public isSuperShotUpgraded(shot: SuperShotType): boolean {
    return this.data.upgradedSuperShots.includes(shot);
  }

  public buySuperShotUpgrade(shot: SuperShotType): 'bought' | 'already' | 'insufficient' {
    if (this.isSuperShotUpgraded(shot)) return 'already';
    const def = SUPER_SHOT_UPGRADES[shot];
    if (!def) return 'already';
    if (def.currency === 'diamonds') {
      if (this.data.diamonds < def.price) return 'insufficient';
      this.data.diamonds -= def.price;
    } else {
      if (this.data.coins < def.price) return 'insufficient';
      this.data.coins -= def.price;
    }
    this.data.upgradedSuperShots.push(shot);
    this.save();
    return 'bought';
  }

  public getNickname(): string {
    return this.data.nickname?.trim() || 'Walter';
  }

  public setNickname(name: string): void {
    this.data.nickname = name.trim().slice(0, 14) || 'Walter';
    this.save();
  }

  public getLogoId(): string {
    return this.data.logoId || 'lion';
  }

  public setLogoId(id: string): void {
    this.data.logoId = id;
    this.save();
  }

  /** Calcula el rango competitivo actual basado en victorias y copas (listo para el Online!) */
  public getCompetitiveRank(): { name: string; badge: string; color: string; points: number } {
    const pts = this.data.stats.matchesWon * 25 + this.data.stats.cupsWon * 150 + this.data.stats.totalGoals * 3;
    if (pts >= 1000) return { name: 'LEYENDA', badge: '👑', color: '#facc15', points: pts };
    if (pts >= 550) return { name: 'PLATINO', badge: '💠', color: '#38bdf8', points: pts };
    if (pts >= 280) return { name: 'ORO', badge: '🥇', color: '#fbbf24', points: pts };
    if (pts >= 100) return { name: 'PLATA', badge: '🥈', color: '#cbd5e1', points: pts };
    return { name: 'BRONCE', badge: '🥉', color: '#d97706', points: pts };
  }

  /** Devuelve las 3 Misiones Diarias del día actual (reinician automáticamente cada día, premian solo con ⚽ Balones) */
  public getDailyMissions(): DailyMissionState[] {
    const today = new Date().toISOString().slice(0, 10);
    if (this.data.dailyDate !== today || !Array.isArray(this.data.dailyMissions) || this.data.dailyMissions.length === 0) {
      this.data.dailyDate = today;
      this.data.dailyMissions = [
        { id: 'goals3', title: '⚽ Marca 3 goles en partidos', target: 3, progress: 0, rewardCoins: 4, claimed: false },
        { id: 'kos4', title: '💥 Consigue 4 KOs en partidos', target: 4, progress: 0, rewardCoins: 5, claimed: false },
        { id: 'supers3', title: '⚡ Dispara 3 Súper Tiros', target: 3, progress: 0, rewardCoins: 6, claimed: false },
      ];
      this.save();
    }
    return this.data.dailyMissions;
  }

  public hasClaimableDailyMission(): boolean {
    return this.getDailyMissions().some((m) => !m.claimed && m.progress >= m.target);
  }

  public claimDailyMission(id: DailyMissionState['id']): number {
    const m = this.getDailyMissions().find((x) => x.id === id);
    if (!m || m.claimed || m.progress < m.target) return 0;
    m.claimed = true;
    this.data.coins += m.rewardCoins;
    this.save();
    return m.rewardCoins;
  }

  public addDiamonds(amount: number): void {
    if (amount <= 0) return;
    this.data.diamonds += Math.round(amount);
    this.save();
  }

  /**
   * Economía anti-farmeo (incluso jugando varias horas al día):
   * - Amistoso CPU: 1 ⚽ derrota / 2 ⚽ victoria (+1 ⚽ si marca 3+ goles).
   * - Online / Wi-Fi: DOBLE (2 ⚽ derrota / 4 ⚽ victoria +1 ⚽ si marca 3+ goles).
   * - Racha de 3 victorias: +3 ⚽ bonus.
   * - Campeón Copa Mundial: +15 ⚽ bonus.
   * - 💎 Diamantes son moneda premium exclusiva de compra con dinero real en la Tienda.
   */
  /** Restaura un perfil completo cargado desde la nube (MySQL) al iniciar sesión */
  public importCloudProfile(raw: Partial<PlayerProfileData>): void {
    if (!raw || typeof raw !== 'object') return;
    this.data = {
      ...structuredClone(DEFAULT_PROFILE),
      ...raw,
      ownedIds: Array.isArray(raw.ownedIds)
        ? Array.from(new Set([...DEFAULT_PROFILE.ownedIds, ...raw.ownedIds]))
        : [...DEFAULT_PROFILE.ownedIds],
      ownedHairColors: Array.isArray(raw.ownedHairColors)
        ? Array.from(new Set([...DEFAULT_PROFILE.ownedHairColors, ...raw.ownedHairColors]))
        : [...DEFAULT_PROFILE.ownedHairColors],
      equipped: { ...DEFAULT_PROFILE.equipped, ...(raw.equipped ?? {}) },
      avatar: { ...DEFAULT_PROFILE.avatar, ...(raw.avatar ?? {}) },
      stats: { ...DEFAULT_PROFILE.stats, ...(raw.stats ?? {}) },
      claimedAchievements: Array.isArray(raw.claimedAchievements) ? [...raw.claimedAchievements] : [],
      cupTeamsWon: Array.isArray(raw.cupTeamsWon) ? [...raw.cupTeamsWon] : [],
    };
    this.save();
  }

  /**
   * Estadísticas dinámicas del Club Propio Online (3/3/3 base -> hasta 5/5/5 fichando jugadores en Tienda!)
   */
  public getOnlineClubStats(gender: GenderDivision): { speed: number; power: number; toughness: number; recruitsCount: number } {
    let speed = 3;
    let power = 3;
    let toughness = 3;
    let recruitsCount = 0;
    for (let slot = 0; slot < 6; slot++) {
      const rec = this.getRecruitAtSlot(gender, slot);
      if (!rec) continue;
      recruitsCount += 1;
      if (rec.trait === 'speed' || rec.trait === 'dribbler' || rec.trait === 'slide') {
        speed += 0.65;
      } else if (rec.trait === 'power' || rec.trait === 'sniper' || rec.trait === 'combo') {
        power += 0.65;
      } else if (rec.trait === 'tank' || rec.trait === 'keeper' || rec.trait === 'brawler' || rec.trait === 'medic') {
        toughness += 0.65;
      }
      // Bonus secundario para Legendarios
      if (rec.rarity === 'legendario') {
        speed += 0.25;
        power += 0.25;
        toughness += 0.25;
      }
    }
    return {
      speed: Math.min(5, Math.round(speed)),
      power: Math.min(5, Math.round(power)),
      toughness: Math.min(5, Math.round(toughness)),
      recruitsCount,
    };
  }

  public getAchievementProgress(def: AchievementDef): number {
    const st = this.data.stats;
    switch (def.metric) {
      case 'cup_team':
        return def.teamId && (this.data.cupTeamsWon ?? []).includes(def.teamId) ? 1 : 0;
      case 'grabs':
        return st.totalGrabs ?? 0;
      case 'slides':
        return st.totalSlides ?? 0;
      case 'goals':
        return st.totalGoals ?? 0;
      case 'kos':
        return st.totalKOs ?? 0;
      case 'superShots':
        return st.totalSuperShots ?? 0;
      case 'wins':
        return st.matchesWon ?? 0;
      case 'onlineGrabs':
        return st.onlineGrabs ?? 0;
      case 'onlineSlides':
        return st.onlineSlides ?? 0;
      case 'onlineGoals':
        return st.onlineGoals ?? 0;
      case 'onlineKos':
        return st.onlineKOs ?? 0;
      case 'onlineSuperShots':
        return st.onlineSuperShots ?? 0;
      case 'onlineWins':
        return st.onlineMatchesWon ?? 0;
    }
  }

  public isAchievementClaimed(id: string): boolean {
    return (this.data.claimedAchievements ?? []).includes(id);
  }

  public hasClaimableAchievement(): boolean {
    return ALL_ACHIEVEMENTS.some(
      (a) => !this.isAchievementClaimed(a.id) && this.getAchievementProgress(a) >= a.target
    );
  }

  public claimAchievement(id: string): number {
    const def = ALL_ACHIEVEMENTS.find((a) => a.id === id);
    if (!def || this.isAchievementClaimed(id)) return 0;
    if (this.getAchievementProgress(def) < def.target) return 0;
    if (!this.data.claimedAchievements) this.data.claimedAchievements = [];
    this.data.claimedAchievements.push(id);
    this.data.coins += def.rewardCoins;
    this.save();
    return def.rewardCoins;
  }

  public grantMatchRewards(
    goals: number,
    kos: number,
    won: boolean,
    wonCup: boolean,
    superShots = 0,
    isOnline = false,
    extra?: { grabs?: number; slides?: number; cupTeamId?: string }
  ): MatchRewardBreakdown {
    const mult = isOnline ? 2 : 1;
    const matchCoins = 1 * mult;
    const goalBonus = goals >= 3 ? 1 : 0;
    let bonusCoins = (won ? 1 * mult : 0) + goalBonus;

    if (won) {
      this.data.winStreak += 1;
      if (this.data.winStreak % 3 === 0) {
        bonusCoins += 3;
      }
    } else {
      this.data.winStreak = 0;
    }

    if (wonCup) {
      bonusCoins += 15;
      if (extra?.cupTeamId) {
        if (!this.data.cupTeamsWon) this.data.cupTeamsWon = [];
        if (!this.data.cupTeamsWon.includes(extra.cupTeamId)) {
          this.data.cupTeamsWon.push(extra.cupTeamId);
        }
      }
    }
    const totalCoins = matchCoins + bonusCoins;

    // Actualizar progreso de Misiones Diarias
    const missions = this.getDailyMissions();
    for (const m of missions) {
      if (m.claimed) continue;
      if (m.id === 'goals3') m.progress = Math.min(m.target, m.progress + goals);
      if (m.id === 'kos4') m.progress = Math.min(m.target, m.progress + kos);
      if (m.id === 'supers3') m.progress = Math.min(m.target, m.progress + superShots);
    }

    const grabs = extra?.grabs ?? 0;
    const slides = extra?.slides ?? 0;
    this.data.coins += totalCoins;
    if (isOnline) {
      this.data.stats.onlineMatchesPlayed = (this.data.stats.onlineMatchesPlayed ?? 0) + 1;
      if (won) this.data.stats.onlineMatchesWon = (this.data.stats.onlineMatchesWon ?? 0) + 1;
      this.data.stats.onlineGoals = (this.data.stats.onlineGoals ?? 0) + goals;
      this.data.stats.onlineKOs = (this.data.stats.onlineKOs ?? 0) + kos;
      this.data.stats.onlineGrabs = (this.data.stats.onlineGrabs ?? 0) + grabs;
      this.data.stats.onlineSlides = (this.data.stats.onlineSlides ?? 0) + slides;
      this.data.stats.onlineSuperShots = (this.data.stats.onlineSuperShots ?? 0) + superShots;
    } else {
      this.data.stats.matchesPlayed += 1;
      if (won) this.data.stats.matchesWon += 1;
      if (wonCup) this.data.stats.cupsWon += 1;
      this.data.stats.totalGoals += goals;
      this.data.stats.totalKOs += kos;
      this.data.stats.totalGrabs = (this.data.stats.totalGrabs ?? 0) + grabs;
      this.data.stats.totalSlides = (this.data.stats.totalSlides ?? 0) + slides;
      this.data.stats.totalSuperShots = (this.data.stats.totalSuperShots ?? 0) + superShots;
    }
    this.save();

    return {
      matchCoins,
      bonusCoins,
      totalCoins,
      streakDiamonds: 0,
      cupDiamonds: 0,
      totalDiamonds: 0,
      winStreak: this.data.winStreak,
    };
  }
}

export const playerProfile = new PlayerProfileStore();
