import {
  AVATAR_HAIR_COLORS,
  AVATAR_SKIN_TONES,
  SHOP_CATALOG,
  SUPER_SHOT_UPGRADES,
  type ShopCategory,
  type ShopItem,
} from '../data/shopCatalog';
import { getRecruitById, RECRUIT_PLAYERS, type RecruitPlayerDef } from '../data/recruitPlayers';
import type { GenderDivision, PlayerCosmetics, SuperShotType } from '../data/teams';

const STORAGE_KEY = 'super_ko_soccer_profile_v2';

export interface PlayerProfileData {
  coins: number;
  diamonds: number;
  winStreak: number; // Cada 5 victorias seguidas -> +3 diamantes!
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
    jerseyPrimary: string;
    shortsColor: string;
  };
  stats: {
    matchesPlayed: number;
    matchesWon: number;
    cupsWon: number;
    totalGoals: number;
    totalKOs: number;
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
    'hair_default',
    'beard_none',
    'acc_default',
    'kit_default',
    'shot_default',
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
        coins: Math.max(typeof parsed.coins === 'number' ? parsed.coins : DEFAULT_PROFILE.coins, 9999),
        diamonds: Math.max(typeof parsed.diamonds === 'number' ? parsed.diamonds : DEFAULT_PROFILE.diamonds, 999),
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
    this.data.coins = Math.max(this.data.coins, 999);
    this.data.diamonds = Math.max(this.data.diamonds, 99);
    this.data.ownedIds = SHOP_CATALOG.map((i) => i.id);
    this.data.ownedHairColors = AVATAR_HAIR_COLORS.map((c) => c.id);
    this.data.ownedRecruits = RECRUIT_PLAYERS.map((r) => r.id);
    this.save();
  }

  public isRecruitOwned(recruitId: string): boolean {
    return this.data.ownedRecruits.includes(recruitId);
  }

  public buyRecruit(recruit: RecruitPlayerDef): 'owned' | 'bought' | 'insufficient' {
    if (this.isRecruitOwned(recruit.id)) return 'owned';
    if (recruit.currency === 'diamonds') {
      if (this.data.diamonds < recruit.price) return 'insufficient';
      this.data.diamonds -= recruit.price;
    } else {
      if (this.data.coins < recruit.price) return 'insufficient';
      this.data.coins -= recruit.price;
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
    return getRecruitById(id);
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

  public buyOrEquip(item: ShopItem): 'equipped' | 'bought' | 'insufficient' {
    if (this.isOwned(item.id)) {
      this.data.equipped[item.category] = item.id;
      this.save();
      return 'equipped';
    }
    if (item.currency === 'diamonds') {
      if (this.data.diamonds < item.price) return 'insufficient';
      this.data.diamonds -= item.price;
    } else {
      if (this.data.coins < item.price) return 'insufficient';
      this.data.coins -= item.price;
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

  public setCustomKit(jerseyPrimary: string, shortsColor: string, enabled = true): void {
    this.data.customKit = { enabled, jerseyPrimary, shortsColor };
    this.save();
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

  /**
   * Economía estilo Valery:
   * - +5 monedas base por partido + bono por victoria/goles
   * - Racha de 5 victorias seguidas = +3 diamantes!
   * - Campeón de la Copa = +5 diamantes!
   */
  public grantMatchRewards(
    goals: number,
    kos: number,
    won: boolean,
    wonCup: boolean
  ): MatchRewardBreakdown {
    const matchCoins = 5;
    const bonusCoins = (won ? 3 : 0) + Math.min(5, goals);
    const totalCoins = matchCoins + bonusCoins;

    let streakDiamonds = 0;
    if (won) {
      this.data.winStreak += 1;
      if (this.data.winStreak % 5 === 0) {
        streakDiamonds = 3;
      }
    } else {
      this.data.winStreak = 0;
    }

    const cupDiamonds = wonCup ? 10 : 0;
    const totalDiamonds = streakDiamonds + cupDiamonds;

    this.data.coins += totalCoins;
    this.data.diamonds += totalDiamonds;
    this.data.stats.matchesPlayed += 1;
    if (won) this.data.stats.matchesWon += 1;
    if (wonCup) this.data.stats.cupsWon += 1;
    this.data.stats.totalGoals += goals;
    this.data.stats.totalKOs += kos;
    this.save();

    return {
      matchCoins,
      bonusCoins,
      totalCoins,
      streakDiamonds,
      cupDiamonds,
      totalDiamonds,
      winStreak: this.data.winStreak,
    };
  }
}

export const playerProfile = new PlayerProfileStore();
