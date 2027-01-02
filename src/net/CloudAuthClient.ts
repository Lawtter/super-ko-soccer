/**
 * Cliente REST para Cuentas Online, Guardado en la Nube (MySQL) y Tabla Mundial
 */
const TOKEN_KEY = 'super_ko_soccer_jwt_v1';
const USER_KEY = 'super_ko_soccer_cloud_user_v1';

export interface CloudUserInfo {
  id: number;
  email: string;
  nickname: string;
  logoId?: string;
  elo: number;
}

export interface LeaderboardEntry {
  id: number;
  nickname: string;
  club_name: string;
  logo_id: string;
  elo_rating: number;
  online_matches_won: number;
  cups_won: number;
  total_goals: number;
}

function getApiBase(): string {
  const envBase = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_ONLINE_API_URL;
  if (envBase) return envBase.replace(/\/$/, '');
  const host = window.location.hostname;
  const isLocalDev =
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host.startsWith('192.168.') ||
    host.startsWith('10.');
  if (isLocalDev) {
    return `${window.location.protocol}//${host}:8091`;
  }
  return 'https://www.lawinmo.com/soccer-api';
}

export class CloudAuthClient {
  public getToken(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  }

  public getUser(): CloudUserInfo | null {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? (JSON.parse(raw) as CloudUserInfo) : null;
    } catch {
      return null;
    }
  }

  public isLoggedIn(): boolean {
    return Boolean(this.getToken() && this.getUser());
  }

  public logout(): void {
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch {
      // ignorar
    }
  }

  private saveSession(token: string, user: CloudUserInfo): void {
    try {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch {
      // ignorar
    }
  }

  public async register(
    email: string,
    password: string,
    nickname: string,
    currentProfile: unknown
  ): Promise<{ ok: boolean; error?: string; user?: CloudUserInfo }> {
    try {
      const res = await fetch(`${getApiBase()}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, nickname, profile: currentProfile }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; token?: string; user?: CloudUserInfo };
      if (!res.ok || !data.ok || !data.token || !data.user) {
        return { ok: false, error: data.error || 'No se pudo registrar la cuenta.' };
      }
      this.saveSession(data.token, data.user);
      return { ok: true, user: data.user };
    } catch {
      return { ok: false, error: 'Servidor Online no disponible en este momento.' };
    }
  }

  public async login(
    email: string,
    password: string
  ): Promise<{ ok: boolean; error?: string; user?: CloudUserInfo; profile?: unknown }> {
    try {
      const res = await fetch(`${getApiBase()}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        token?: string;
        user?: CloudUserInfo;
        profile?: unknown;
      };
      if (!res.ok || !data.ok || !data.token || !data.user) {
        return { ok: false, error: data.error || 'Correo o contraseña incorrectos.' };
      }
      this.saveSession(data.token, data.user);
      return { ok: true, user: data.user, profile: data.profile };
    } catch {
      return { ok: false, error: 'Servidor Online no disponible en este momento.' };
    }
  }

  public async syncProfile(profile: unknown): Promise<{ ok: boolean; elo?: number; error?: string }> {
    const token = this.getToken();
    if (!token) return { ok: false, error: 'Sin sesión iniciada.' };
    try {
      const res = await fetch(`${getApiBase()}/api/profile/sync`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ profile }),
      });
      const data = (await res.json()) as { ok?: boolean; elo?: number; error?: string };
      if (!res.ok || !data.ok) return { ok: false, error: data.error || 'Error al sincronizar.' };
      const cur = this.getUser();
      if (cur && typeof data.elo === 'number') {
        this.saveSession(token, { ...cur, elo: data.elo });
      }
      return { ok: true, elo: data.elo };
    } catch {
      return { ok: false, error: 'Sin conexión al servidor.' };
    }
  }

  public async fetchLeaderboard(): Promise<LeaderboardEntry[]> {
    try {
      const res = await fetch(`${getApiBase()}/api/leaderboard`);
      const data = (await res.json()) as { ok?: boolean; leaderboard?: LeaderboardEntry[] };
      return Array.isArray(data.leaderboard) ? data.leaderboard : [];
    } catch {
      return [];
    }
  }
}

export const cloudAuth = new CloudAuthClient();
