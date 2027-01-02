import { PITCHES } from '../data/pitches';
import { TEAMS } from '../data/teams';
import {
  computeBestThirds,
  computeGroupStandings,
  worldCupManager,
  type KnockoutMatch,
  type WorldCupState,
} from '../state/WorldCupManager';
import { audio } from '../audio/RetroAudio';

export interface WorldCupModalCallbacks {
  onPlayCurrentMatch: () => void;
  onResetCup: () => void;
  onOpenShop: () => void;
  onCloseToSelect: () => void;
}

function renderFlagBadge(colors: [string, string, string]): string {
  return `<span class="wc-flag" style="background:linear-gradient(180deg, ${colors[0]} 0 33.3%, ${colors[1]} 33.3% 66.6%, ${colors[2]} 66.6% 100%)"></span>`;
}

export class WorldCupModal {
  private overlay: HTMLDivElement;
  private bodyEl: HTMLDivElement;
  private titleEl: HTMLDivElement;
  private subEl: HTMLDivElement;
  private playBtn: HTMLButtonElement;
  private resetBtn: HTMLButtonElement;
  private closeBtn: HTMLButtonElement;
  private tabsEl: HTMLDivElement;
  private isOpen = false;
  private activeTab: 'groups' | 'bracket' = 'groups';
  private isNewDraw = false;
  private cbs: WorldCupModalCallbacks;

  constructor(cbs: WorldCupModalCallbacks) {
    this.cbs = cbs;
    this.overlay = document.createElement('div');
    this.overlay.className = 'wc-overlay';
    this.overlay.setAttribute('aria-hidden', 'true');
    this.overlay.innerHTML = `
      <div class="wc-panel">
        <div class="wc-header">
          <div>
            <div class="wc-title" id="wc-title">🏆 COPA DEL MUNDO · SUPER KO SOCCER</div>
            <div class="wc-sub" id="wc-sub">Fase de Grupos · 4 Grupos de 4 Selecciones</div>
          </div>
          <div class="wc-header-actions">
            <button type="button" class="wc-btn-reset" id="wc-reset-btn" title="Borrar avance y empezar Copa nueva">🔄 Reiniciar Copa</button>
            <button type="button" class="wc-btn-close" id="wc-close-btn">✕ Menú</button>
          </div>
        </div>
        <div class="wc-tabs" id="wc-tabs">
          <button type="button" class="wc-tab active" data-tab="groups">📊 Grupos (A–F) + Mejores 3°</button>
          <button type="button" class="wc-tab" data-tab="bracket">🏆 Llave Octavos → Final</button>
        </div>
        <div class="wc-body" id="wc-body"></div>
        <div class="wc-footer">
          <button type="button" class="wc-btn-shop" id="wc-shop-btn">🛍️ MEJORAR EQUIPO / TIRO</button>
          <button type="button" class="wc-btn-play" id="wc-play-btn">⚽ JUGAR PARTIDO</button>
        </div>
      </div>
    `;
    (document.getElementById('app') ?? document.body).appendChild(this.overlay);

    this.titleEl = this.overlay.querySelector('#wc-title')!;
    this.subEl = this.overlay.querySelector('#wc-sub')!;
    this.tabsEl = this.overlay.querySelector('#wc-tabs')!;
    this.bodyEl = this.overlay.querySelector('#wc-body')!;
    this.playBtn = this.overlay.querySelector('#wc-play-btn')!;
    this.resetBtn = this.overlay.querySelector('#wc-reset-btn')!;
    this.closeBtn = this.overlay.querySelector('#wc-close-btn')!;
    const shopBtn = this.overlay.querySelector('#wc-shop-btn') as HTMLButtonElement | null;
    shopBtn?.addEventListener('click', () => {
      audio.blip();
      this.cbs.onOpenShop();
    });

    this.tabsEl.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement | null)?.closest('.wc-tab') as HTMLElement | null;
      if (!btn || !worldCupManager.state) return;
      const tab = btn.dataset.tab as 'groups' | 'bracket';
      if (tab === 'groups' || tab === 'bracket') {
        this.activeTab = tab;
        audio.blip();
        this.render(worldCupManager.state);
      }
    });

    this.playBtn.addEventListener('click', () => {
      audio.confirm();
      const st = worldCupManager.state;
      if (!st || st.stage === 'champion' || st.stage === 'eliminated') {
        this.close();
        this.cbs.onResetCup();
        return;
      }
      this.close();
      this.cbs.onPlayCurrentMatch();
    });

    this.resetBtn.addEventListener('click', () => {
      audio.blip();
      this.close();
      this.cbs.onResetCup();
    });

    this.closeBtn.addEventListener('click', () => {
      audio.blip();
      this.close();
      this.cbs.onCloseToSelect();
    });
  }

  public get openState(): boolean {
    return this.isOpen;
  }

  public open(isNewDraw = false): void {
    const st = worldCupManager.state;
    if (!st) return;
    this.isNewDraw = isNewDraw;
    this.activeTab = st.stage === 'groups' || st.stage === 'eliminated' ? 'groups' : 'bracket';
    this.isOpen = true;
    this.overlay.classList.add('open');
    this.overlay.setAttribute('aria-hidden', 'false');
    this.render(st);
  }

  public close(): void {
    this.isOpen = false;
    this.overlay.classList.remove('open');
    this.overlay.setAttribute('aria-hidden', 'true');
  }

  private render(st: WorldCupState): void {
    const userTeam = TEAMS[st.userTeamIdx];

    if (st.stage === 'champion') {
      this.tabsEl.style.display = 'none';
      this.renderCoronation(st);
      return;
    }

    this.tabsEl.style.display = 'flex';
    this.tabsEl.querySelectorAll('.wc-tab').forEach((el) => {
      const t = (el as HTMLElement).dataset.tab;
      el.classList.toggle('active', t === this.activeTab);
    });

    const divTag = st.division === 'female' ? '♀ FEMENINO' : '♂ MASCULINO';
    const cur = worldCupManager.getCurrentUserMatch();
    if (st.stage === 'groups') {
      this.titleEl.textContent = this.isNewDraw
        ? `🎲 SORTEO OFICIAL · COPA DEL MUNDO ${divTag}`
        : `🏆 COPA DEL MUNDO ${divTag} · GRUPOS (FECHA ${st.groupRound + 1}/3)`;
      this.subEl.textContent = cur
        ? `Tu próximo partido: ${userTeam.name} vs ${TEAMS[cur.opponentIdx].name} · Cancha: ${PITCHES[cur.pitchIdx].emoji} ${PITCHES[cur.pitchIdx].name} · Pasan los 2 primeros + 4 mejores 3°`
        : 'Fase de Grupos';
      this.playBtn.textContent = cur
        ? `⚽ JUGAR FECHA ${st.groupRound + 1}: ${userTeam.code} vs ${TEAMS[cur.opponentIdx].code}`
        : '⚽ CONTINUAR';
      if (this.activeTab === 'bracket') {
        this.renderKnockoutBracket(st);
      } else {
        this.renderGroupsGrid(st);
      }
    } else if (st.stage === 'eliminated') {
      this.titleEl.textContent = '❌ ELIMINADO EN FASE DE GRUPOS';
      this.subEl.textContent = `${userTeam.name} no quedó entre los 2 primeros de su grupo. ¡Reinicia la Copa para intentarlo de nuevo!`;
      this.playBtn.textContent = '🔄 INICIAR NUEVA COPA';
      if (this.activeTab === 'bracket') this.renderKnockoutBracket(st);
      else this.renderGroupsGrid(st);
    } else {
      const stageName =
        st.stage === 'r16'
          ? 'OCTAVOS DE FINAL'
          : st.stage === 'qf'
            ? 'CUARTOS DE FINAL'
            : st.stage === 'sf'
              ? 'SEMIFINALES'
              : 'GRAN FINAL MUNDIAL';
      this.titleEl.textContent = `🏆 MATA-MATA ${divTag} · ${stageName}`;
      this.subEl.textContent = cur
        ? `Eliminación directa (Gol de Oro si empatan) · ${userTeam.name} vs ${TEAMS[cur.opponentIdx].name} · ${PITCHES[cur.pitchIdx].emoji} ${PITCHES[cur.pitchIdx].name}`
        : stageName;
      this.playBtn.textContent = cur
        ? `⚡ JUGAR ${stageName}: ${userTeam.code} vs ${TEAMS[cur.opponentIdx].code}`
        : '⚽ JUGAR';
      if (this.activeTab === 'groups') this.renderGroupsGrid(st);
      else this.renderKnockoutBracket(st);
    }
  }

  private renderGroupsGrid(st: WorldCupState): void {
    const thirds = computeBestThirds(st.groups);
    const html = `
      <div class="wc-groups-grid">
        ${st.groups
          .map((grp) => {
            const rows = computeGroupStandings(grp);
            const isUserGroup = grp.teams.includes(st.userTeamIdx);
            return `
              <div class="wc-group-card${isUserGroup ? ' user-group' : ''}">
                <div class="wc-group-hdr">GRUPO ${grp.name}${isUserGroup ? ' · TU GRUPO' : ''}</div>
                <table class="wc-table">
                  <thead>
                    <tr><th>#</th><th>Selección</th><th>PJ</th><th>G-E-P</th><th>GF:GC</th><th>DG</th><th>PTS</th></tr>
                  </thead>
                  <tbody>
                    ${rows
                      .map((r, idx) => {
                        const t = TEAMS[r.teamIdx];
                        const isMe = r.teamIdx === st.userTeamIdx;
                        const stars = (t.worldCups ?? 0) > 0 ? ` ★${t.worldCups}` : '';
                        const dg = r.gf - r.gc;
                        return `
                          <tr class="${isMe ? 'me' : ''}${idx < 2 ? ' qual' : idx === 2 ? ' third-row' : ''}">
                            <td>${idx + 1}</td>
                            <td>${renderFlagBadge(t.flagColors)}${t.name}${stars}</td>
                            <td>${r.pj}</td>
                            <td>${r.pg}-${r.pe}-${r.pp}</td>
                            <td>${r.gf}:${r.gc}</td>
                            <td>${dg >= 0 ? '+' + dg : dg}</td>
                            <td><strong>${r.pts}</strong></td>
                          </tr>
                        `;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>
            `;
          })
          .join('')}
      </div>
      <div class="wc-group-card wc-thirds-card">
        <div class="wc-group-hdr">🥉 TABLA DE MEJORES TERCEROS (CLASIFICAN LOS 4 MEJORES A OCTAVOS · PTS → DG → GF → GC)</div>
        <table class="wc-table">
          <thead>
            <tr><th>#</th><th>Grp</th><th>Selección</th><th>PJ</th><th>GF:GC</th><th>DG</th><th>PTS</th></tr>
          </thead>
          <tbody>
            ${thirds
              .map((r, idx) => {
                const t = TEAMS[r.teamIdx];
                const isMe = r.teamIdx === st.userTeamIdx;
                const dg = r.gf - r.gc;
                return `
                  <tr class="${isMe ? 'me' : ''}${idx < 4 ? ' qual' : ''}">
                    <td>${idx + 1}${idx < 4 ? ' ✓' : ''}</td>
                    <td>${r.groupName ?? '-'}</td>
                    <td>${renderFlagBadge(t.flagColors)}${t.name}</td>
                    <td>${r.pj}</td>
                    <td>${r.gf}:${r.gc}</td>
                    <td>${dg >= 0 ? '+' + dg : dg}</td>
                    <td><strong>${r.pts}</strong></td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    `;
    this.bodyEl.innerHTML = html;
  }

  private renderKnockoutBracket(st: WorldCupState): void {
    const renderCard = (m: KnockoutMatch, label: string, phA: string, phB: string) => {
      const tA = m.teamA >= 0 ? TEAMS[m.teamA] : null;
      const tB = m.teamB >= 0 ? TEAMS[m.teamB] : null;
      const isUserMatch = m.teamA === st.userTeamIdx || m.teamB === st.userTeamIdx;
      const done = m.winner !== undefined;
      return `
        <div class="wc-ko-card${isUserMatch ? ' user-ko' : ''}${done ? ' done' : ''}">
          <div class="wc-ko-lbl">${label}</div>
          <div class="wc-ko-row${m.winner === m.teamA && done ? ' win' : ''}">
            <span>${tA ? `${renderFlagBadge(tA.flagColors)}${tA.name}${(tA.worldCups ?? 0) > 0 ? ` ★${tA.worldCups}` : ''}` : phA}</span>
            <strong>${m.scoreA ?? '-'}</strong>
          </div>
          <div class="wc-ko-row${m.winner === m.teamB && done ? ' win' : ''}">
            <span>${tB ? `${renderFlagBadge(tB.flagColors)}${tB.name}${(tB.worldCups ?? 0) > 0 ? ` ★${tB.worldCups}` : ''}` : phB}</span>
            <strong>${m.scoreB ?? '-'}</strong>
          </div>
        </div>
      `;
    };

    this.bodyEl.innerHTML = `
      <div class="wc-bracket wc-bracket-4">
        <div class="wc-col">
          <div class="wc-col-title">OCTAVOS DE FINAL</div>
          ${renderCard(st.knockout[0], 'O1 · 1A vs 3°', '1° Grupo A', 'Mejor 3° (#4)')}
          ${renderCard(st.knockout[1], 'O2 · 2B vs 2F', '2° Grupo B', '2° Grupo F')}
          ${renderCard(st.knockout[2], 'O3 · 1C vs 3°', '1° Grupo C', 'Mejor 3° (#3)')}
          ${renderCard(st.knockout[3], 'O4 · 1E vs 2D', '1° Grupo E', '2° Grupo D')}
          ${renderCard(st.knockout[4], 'O5 · 1B vs 3°', '1° Grupo B', 'Mejor 3° (#2)')}
          ${renderCard(st.knockout[5], 'O6 · 2A vs 2C', '2° Grupo A', '2° Grupo C')}
          ${renderCard(st.knockout[6], 'O7 · 1D vs 3°', '1° Grupo D', 'Mejor 3° (#1)')}
          ${renderCard(st.knockout[7], 'O8 · 1F vs 2E', '1° Grupo F', '2° Grupo E')}
        </div>
        <div class="wc-col">
          <div class="wc-col-title">CUARTOS</div>
          ${renderCard(st.knockout[8], 'QF 1', 'Ganador O1', 'Ganador O2')}
          ${renderCard(st.knockout[9], 'QF 2', 'Ganador O3', 'Ganador O4')}
          ${renderCard(st.knockout[10], 'QF 3', 'Ganador O5', 'Ganador O6')}
          ${renderCard(st.knockout[11], 'QF 4', 'Ganador O7', 'Ganador O8')}
        </div>
        <div class="wc-col">
          <div class="wc-col-title">SEMIFINALES</div>
          ${renderCard(st.knockout[12], 'SEMIFINAL 1', 'Ganador QF 1', 'Ganador QF 2')}
          ${renderCard(st.knockout[13], 'SEMIFINAL 2', 'Ganador QF 3', 'Ganador QF 4')}
        </div>
        <div class="wc-col">
          <div class="wc-col-title">🏆 FINAL</div>
          ${renderCard(st.knockout[14], 'GRAN FINAL', 'Ganador SF 1', 'Ganador SF 2')}
        </div>
      </div>
    `;
  }

  /** Pantalla de Coronación Mundial: Video a pantalla completa con felicitaciones -> Créditos estilo película sobre pantalla negra! */
  private renderCoronation(st: WorldCupState): void {
    const champ = TEAMS[st.userTeamIdx];
    this.titleEl.textContent = `🏆 ¡${champ.name} CAMPEÓN DEL MUNDO!`;
    this.subEl.textContent = 'Has conquistado la Copa Mundial de Super KO Soccer (+250 ⚽ Balones)';
    this.playBtn.textContent = '🏆 JUGAR NUEVA COPA DEL MUNDO';

    this.bodyEl.innerHTML = `
      <div class="wc-coronation-cinema">
        <div class="wc-cinema-video-phase" id="wc-cinema-video-phase">
          <div class="wc-cinema-congrats">
            ${renderFlagBadge(champ.flagColors)}
            <span>🏆 ¡FELICITACIONES ${champ.name}, CAMPEÓN MUNDIAL! 🏆</span>
          </div>
          <video class="wc-cinema-video" id="wc-coronation-video" autoplay muted playsinline>
            <source src="./assets/worldcup_coronation.mp4" type="video/mp4" />
          </video>
          <div class="wc-coronation-fallback" id="wc-coronation-fallback">
            <div class="wc-trophy-glow">🏆</div>
            <div class="wc-champ-banner">¡CAMPEÓN MUNDIAL!</div>
            <div class="wc-champ-team">${renderFlagBadge(champ.flagColors)}${champ.name}</div>
            <div class="wc-confetti">✨ 🎉 🎆 🏆 🎆 🎉 ✨</div>
          </div>
          <button type="button" class="wc-skip-to-credits" id="wc-to-credits-btn">🎬 VER CRÉDITOS DE PELÍCULA ▸</button>
        </div>

        <div class="wc-movie-credits" id="wc-movie-credits" style="display:none;">
          <div class="wc-movie-crawl">
            <div class="wc-mc-logo">⚽ SUPER KO SOCCER 🏆</div>
            <div class="wc-mc-sub">EDICIÓN COPA DEL MUNDO</div>
            <div class="wc-mc-block">
              <div class="wc-mc-role">CREADOR &amp; DIRECTOR DEL JUEGO</div>
              <div class="wc-mc-name">WALTER</div>
            </div>
            <div class="wc-mc-block">
              <div class="wc-mc-role">CASA DE DESARROLLO</div>
              <div class="wc-mc-name">LAW GAMES</div>
            </div>
            <div class="wc-mc-block">
              <div class="wc-mc-role">DISEÑO DE GAMEPLAY &amp; SÚPER TIROS</div>
              <div class="wc-mc-name">WALTER · LAW GAMES</div>
            </div>
            <div class="wc-mc-block">
              <div class="wc-mc-role">SELECCIÓN CAMPEONA</div>
              <div class="wc-mc-name">${champ.name}</div>
            </div>
            <div class="wc-mc-thanks">¡GRACIAS POR JUGAR Y LEVANTAR LA COPA DEL MUNDO!</div>
            <div class="wc-mc-end">— FIN —</div>
          </div>
          <button type="button" class="wc-replay-video-btn" id="wc-replay-video-btn">↺ Ver Video de Coronación</button>
        </div>
      </div>
    `;

    const videoPhase = this.bodyEl.querySelector('#wc-cinema-video-phase') as HTMLElement | null;
    const creditsPhase = this.bodyEl.querySelector('#wc-movie-credits') as HTMLElement | null;
    const vid = this.bodyEl.querySelector('#wc-coronation-video') as HTMLVideoElement | null;
    const fb = this.bodyEl.querySelector('#wc-coronation-fallback') as HTMLElement | null;
    const toCreditsBtn = this.bodyEl.querySelector('#wc-to-credits-btn') as HTMLButtonElement | null;
    const replayBtn = this.bodyEl.querySelector('#wc-replay-video-btn') as HTMLButtonElement | null;

    const showCredits = () => {
      if (videoPhase) videoPhase.style.display = 'none';
      if (creditsPhase) creditsPhase.style.display = 'flex';
    };

    toCreditsBtn?.addEventListener('click', showCredits);
    replayBtn?.addEventListener('click', () => {
      if (creditsPhase) creditsPhase.style.display = 'none';
      if (videoPhase) videoPhase.style.display = 'flex';
      if (vid) {
        vid.currentTime = 0;
        vid.play().catch(() => {});
      }
    });

    if (vid && fb) {
      vid.style.display = 'none';
      vid.addEventListener('canplay', () => {
        vid.style.display = 'block';
        fb.style.display = 'none';
      });
      vid.addEventListener('ended', () => {
        showCredits();
      });
      vid.addEventListener('error', () => {
        vid.style.display = 'none';
        fb.style.display = 'flex';
      });
    }
  }
}
