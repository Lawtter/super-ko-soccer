import { SHOP_CATALOG, type ShopCategory, type ShopItem } from '../data/shopCatalog';
import type { PlayerCosmetics, SuperShotType } from '../data/teams';

const STORAGE_KEY = 'super_ko_soccer_profile_v1';

export interface PlayerProfileData {
  coins: number;
  ownedIds: string[];
  equipped: Record<ShopCategory, string>;
  stats: {
    matchesPlayed: number;
    matchesWon: number;
    cupsWon: number;
    totalGoals: number;
    totalKOs: number;
  };
}

export interface MatchRewardBreakdown {
  goalsCoins: number;
  koCoins: number;
  winCoins: number;
  cupBonus: number;
  total: number;
}

const DEFAULT_PROFILE: PlayerProfileData = {
  coins: 180, // Monedas de bienvenida para probar la Tienda desde el primer minuto!
  ownedIds: ['skin_8bit', 'hair_default', 'acc_default', 'kit_default', 'shot_default'],
  equipped: {
    skin: 'skin_8bit',
    hair: 'hair_default',
    accessory: 'acc_default',
    kit: 'kit_default',
    supershot: 'shot_default',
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
        ownedIds: Array.isArray(parsed.ownedIds)
          ? Array.from(new Set([...DEFAULT_PROFILE.ownedIds, ...parsed.ownedIds]))
          : [...DEFAULT_PROFILE.ownedIds],
        equipped: { ...DEFAULT_PROFILE.equipped, ...(parsed.equipped ?? {}) },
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
      // Ignore storage quota errors
    }
  }

  public isOwned(itemId: string): boolean {
    return this.data.ownedIds.includes(itemId);
  }

  public isEquipped(item: ShopItem): boolean {
    return this.data.equipped[item.category] === item.id;
  }

  public buyOrEquip(item: ShopItem): 'equipped' | 'bought' | 'insufficient' {
    if (this.isOwned(item.id)) {
      this.data.equipped[item.category] = item.id;
      this.save();
      return 'equipped';
    }
    if (this.data.coins < item.price) {
      return 'insufficient';
    }
    this.data.coins -= item.price;
    this.data.ownedIds.push(item.id);
    this.data.equipped[item.category] = item.id;
    this.save();
    return 'bought';
  }

  public getEquippedItem(category: ShopCategory): ShopItem | undefined {
    const id = this.data.equipped[category];
    return SHOP_CATALOG.find((i) => i.id === id);
  }

  /** Aplica todas las prendas y el Skin 2D HD comprados al Capitán del usuario */
  public applyToCaptainCosmetics(base: PlayerCosmetics): PlayerCosmetics {
    const out: PlayerCosmetics = { ...base };

    const skinItem = this.getEquippedItem('skin');
    if (skinItem?.skinStyle) out.skinStyle = skinItem.skinStyle;

    const hairItem = this.getEquippedItem('hair');
    if (hairItem?.hairStyle) out.hairStyle = hairItem.hairStyle;
    if (hairItem?.beard) out.beard = hairItem.beard;

    const accItem = this.getEquippedItem('accessory');
    if (accItem?.accessory) {
      out.accessory = accItem.accessory;
      if (accItem.accessoryColor) out.accessoryColor = accItem.accessoryColor;
    }

    const kitItem = this.getEquippedItem('kit');
    if (kitItem?.kitOverride) {
      out.jerseyPrimary = kitItem.kitOverride.jerseyPrimary;
      out.jerseyAccent = kitItem.kitOverride.jerseyAccent;
      out.shortsColor = kitItem.kitOverride.shortsColor;
      out.socksColor = kitItem.kitOverride.socksColor;
      out.bootsColor = kitItem.kitOverride.bootsColor;
    }

    return out;
  }

  public getEquippedSuperShotOverride(): SuperShotType | null {
    const shotItem = this.getEquippedItem('supershot');
    return shotItem?.superShot ?? null;
  }

  public grantMatchRewards(
    goals: number,
    kos: number,
    won: boolean,
    wonCup: boolean
  ): MatchRewardBreakdown {
    const goalsCoins = goals * 15;
    const koCoins = Math.min(20, kos) * 4;
    const winCoins = won ? 60 : 20; // incluso perdiendo ganas 20 monedas por jugar!
    const cupBonus = wonCup ? 250 : 0;
    const total = goalsCoins + koCoins + winCoins + cupBonus;

    this.data.coins += total;
    this.data.stats.matchesPlayed += 1;
    if (won) this.data.stats.matchesWon += 1;
    if (wonCup) this.data.stats.cupsWon += 1;
    this.data.stats.totalGoals += goals;
    this.data.stats.totalKOs += kos;
    this.save();

    return { goalsCoins, koCoins, winCoins, cupBonus, total };
  }
}

export const playerProfile = new PlayerProfileStore();
