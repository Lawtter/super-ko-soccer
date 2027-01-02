import { buildPlayerCosmetics, TEAMS, type GenderDivision, type SkinStyle } from './data/teams';
import { drawLayeredPlayer, type PlayerAnimState } from './sprites/LayeredPlayer';

interface SlotItem {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  skinStyle: SkinStyle;
  overdriveLevel: number;
}

const LEVELS = [
  { level: 0, title: '0 Cargas (Base)', sub: 'Sin carga de batidora', cls: '' },
  { level: 1, title: '⚡ +1 Carga', sub: '🟡 1 bola electrificada amarilla', cls: 'lvl1' },
  { level: 2, title: '⚡ +2 Cargas', sub: '🟡 Amarilla + 🔵 Azul Claro (arco a arco)', cls: 'lvl2' },
  { level: 3, title: '👑 +3 MAX', sub: '🟡 Amarilla + 🔵 Azul Claro + 🟣 Morado Oscuro', cls: 'lvl3' },
];

const slots: SlotItem[] = [];
let gender: GenderDivision = 'male';
let animState: PlayerAnimState = 'run';

function buildGrid(containerId: string, skinStyle: SkinStyle): void {
  const container = document.getElementById(containerId);
  if (!container) return;
  for (const cfg of LEVELS) {
    const card = document.createElement('div');
    card.className = `card ${cfg.cls}`;
    const canvas = document.createElement('canvas');
    canvas.width = 240;
    canvas.height = 240;
    const label = document.createElement('div');
    label.className = 'label';
    label.textContent = cfg.title;
    const sub = document.createElement('div');
    sub.className = 'sub';
    sub.textContent = cfg.sub;
    card.appendChild(canvas);
    card.appendChild(label);
    card.appendChild(sub);
    container.appendChild(card);
    slots.push({
      canvas,
      ctx: canvas.getContext('2d')!,
      skinStyle,
      overdriveLevel: cfg.level,
    });
  }
}

buildGrid('grid-common', '8bit');
buildGrid('grid-epic', 'hd');
buildGrid('grid-epic2', 'hd_ego');
buildGrid('grid-epic3', 'hd_crimson');
buildGrid('grid-legend', 'hd_legend');
buildGrid('grid-instinct', 'hd_instinct');
buildGrid('grid-glitch', 'hd_glitch');

const btnMale = document.getElementById('btn-male')!;
const btnFemale = document.getElementById('btn-female')!;
const btnRun = document.getElementById('btn-run')!;
const btnIdle = document.getElementById('btn-idle')!;

btnMale.addEventListener('click', () => {
  gender = 'male';
  btnMale.classList.add('active');
  btnFemale.classList.remove('active');
});
btnFemale.addEventListener('click', () => {
  gender = 'female';
  btnFemale.classList.add('active');
  btnMale.classList.remove('active');
});
btnRun.addEventListener('click', () => {
  animState = 'run';
  btnRun.classList.add('active');
  btnIdle.classList.remove('active');
});
btnIdle.addEventListener('click', () => {
  animState = 'idle';
  btnIdle.classList.add('active');
  btnRun.classList.remove('active');
});

function render(nowMs: number): void {
  const t = nowMs / 1000;
  const team = TEAMS[0]; // Colombia

  for (const s of slots) {
    const { ctx, canvas } = s;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Fondo de césped con franjas idéntico al partido
    ctx.fillStyle = '#0c1322';
    ctx.fillRect(0, 0, canvas.width, 72);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(0, 72, canvas.width, canvas.height - 72);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(0, 128, canvas.width, 52);

    const base = buildPlayerCosmetics(team, 5, false, true, gender);
    const cosmetics = {
      ...base,
      skinStyle: s.skinStyle,
      accessory: 'none' as const,
      beard: 'none' as const,
    };

    ctx.save();
    ctx.scale(3.6, 3.6);
    drawLayeredPlayer(
      ctx,
      {
        x: 33.3,
        y: 52,
        z: 0,
        facing: 1,
        state: animState,
        animTime: t,
        runPhase: (t * 11) % 8,
        moveSpeed: animState === 'run' ? 68 : 0,
        isCaptain: true,
        isUserTeam: true,
        isKeeper: false,
        hasBall: false,
        flashTimer: 0,
        hp: 100,
        maxHp: 100,
        koTimer: 0,
        koMaxDuration: 4,
        overdriveLevel: s.overdriveLevel,
        cosmetics,
      },
      0,
      0
    );
    ctx.restore();
  }

  requestAnimationFrame(render);
}

requestAnimationFrame(render);
