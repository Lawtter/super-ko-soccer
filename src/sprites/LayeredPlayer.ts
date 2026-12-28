import type { PlayerCosmetics } from '../data/teams';

export type PlayerAnimState =
  | 'idle'
  | 'run'
  | 'kick'
  | 'jump'
  | 'bicycle'
  | 'header'
  | 'hurricane'
  | 'slide'
  | 'shoulder'
  | 'grabHold'
  | 'grabbed'
  | 'thrown'
  | 'recover'
  | 'hurt'
  | 'ko'
  | 'celebrate';

export interface RenderablePlayer {
  x: number;
  y: number;
  z: number;
  facing: number; // 1 derecha, -1 izquierda
  state: PlayerAnimState;
  animTime: number;
  isCaptain: boolean;
  isUserTeam: boolean;
  isKeeper: boolean;
  hasBall: boolean;
  flashTimer: number;
  hp: number;
  maxHp: number;
  koTimer: number;
  koMaxDuration: number;
  cosmetics: PlayerCosmetics;
}

/**
 * Renderizador pixel-art 8-bit POR CAPAS (estilo cabezón expresivo tipo NES).
 * Todas las prendas se dibujan desde `cosmetics`, listo para la Tienda de Fase 2.
 */
export function drawLayeredPlayer(
  ctx: CanvasRenderingContext2D,
  p: RenderablePlayer,
  camX: number,
  camY: number
): void {
  const sx = Math.round(p.x - camX);
  const sy = Math.round(p.y - camY);

  // Sombra en el césped
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  const shadowW = p.state === 'ko' || p.state === 'slide' ? 16 : 11;
  ctx.fillRect(sx - Math.floor(shadowW / 2), sy - 2, shadowW, 4);

  // Parpadeo de invulnerabilidad / golpe reciente
  if (p.flashTimer > 0 && Math.floor(p.flashTimer * 20) % 2 === 0) {
    return;
  }

  const drawY = Math.round(sy - p.z);

  ctx.save();
  ctx.translate(sx, drawY);
  if (p.facing < 0) {
    ctx.scale(-1, 1);
  }

  if (p.state === 'ko' || p.state === 'thrown') {
    drawKoPose(ctx, p);
  } else if (p.state === 'hurt' || p.state === 'grabbed') {
    drawHurtPose(ctx, p);
  } else if (p.state === 'slide') {
    drawSlidePose(ctx, p);
  } else if (p.state === 'bicycle') {
    drawBicyclePose(ctx, p);
  } else if (p.state === 'header') {
    drawHeaderPose(ctx, p);
  } else if (p.state === 'hurricane') {
    drawHurricanePose(ctx, p);
  } else {
    drawStandingPose(ctx, p);
  }

  ctx.restore();

  // --- INDICADOR DE RESISTENCIA (3 segmentos) o RECUPERACIÓN KO ---
  if (p.state === 'ko' && p.koTimer > 0) {
    const ratio = Math.max(0, Math.min(1, p.koTimer / Math.max(0.1, p.koMaxDuration)));
    const barW = 16;
    const bx = sx - 8;
    const by = drawY - 19;
    ctx.fillStyle = '#000000';
    ctx.fillRect(bx - 1, by - 1, barW + 2, 4);
    ctx.fillStyle = '#334155';
    ctx.fillRect(bx, by, barW, 2);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(bx, by, Math.round(barW * ratio), 2);
  } else if (p.hp < p.maxHp || p.hasBall || p.isKeeper || (p.isCaptain && p.isUserTeam)) {
    const ratio = Math.max(0, Math.min(1, p.hp / Math.max(1, p.maxHp)));
    const filled = ratio > 0.67 ? 3 : ratio > 0.34 ? 2 : ratio > 0 ? 1 : 0;
    const segColor = filled === 3 ? '#22c55e' : filled === 2 ? '#facc15' : '#ef4444';
    const bx = sx - 8;
    const by = drawY - 31;
    ctx.fillStyle = '#000000';
    ctx.fillRect(bx - 1, by - 1, 17, 4);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < filled ? segColor : '#1e293b';
      ctx.fillRect(bx + i * 5 + (i > 0 ? 1 : 0), by, 4, 2);
    }
  }

  // Indicador de Capitán (flecha amarilla brillante sobre la barra)
  if (p.isCaptain && p.isUserTeam && p.state !== 'ko') {
    const bob = Math.round(Math.sin(p.animTime * 9) * 1.5);
    const indY = drawY - 38 + bob;
    ctx.fillStyle = '#000000';
    ctx.fillRect(sx - 4, indY - 1, 9, 5);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(sx - 3, indY, 7, 2);
    ctx.fillRect(sx - 2, indY + 2, 5, 1);
    ctx.fillRect(sx - 1, indY + 3, 3, 1);
  }
}

function drawStandingPose(ctx: CanvasRenderingContext2D, p: RenderablePlayer): void {
  const c = p.cosmetics;
  const stride = p.state === 'run' ? Math.sin(p.animTime * 11) : 0;
  const legA = Math.round(stride * 3);
  const legB = -legA;
  const bounce = p.state === 'run' ? Math.abs(Math.round(Math.sin(p.animTime * 11))) : 0;
  const jumpPose = p.state === 'jump' || p.z > 2;

  // --- CAPA 1: Piernas, medias y guayos ---
  if (jumpPose) {
    // Piernas flexionadas en el aire / chilena
    px(ctx, -6, -6, 4, 3, c.socksColor);
    px(ctx, -7, -4, 4, 3, c.bootsColor);
    px(ctx, 2, -7, 5, 3, c.socksColor);
    px(ctx, 5, -7, 4, 3, c.bootsColor);
  } else if (p.state === 'kick') {
    px(ctx, -5, -6, 3, 4, c.socksColor);
    px(ctx, -5, -3, 4, 3, c.bootsColor);
    px(ctx, 2, -7, 5, 3, c.socksColor);
    px(ctx, 6, -7, 4, 3, c.bootsColor);
  } else {
    // Pierna trasera
    px(ctx, -4 + legB, -6, 3, 4, c.socksColor);
    px(ctx, -4 + legB, -3, 4, 3, c.bootsColor);
    // Pierna delantera
    px(ctx, 1 + legA, -6, 3, 4, c.socksColor);
    px(ctx, 1 + legA, -3, 4, 3, c.bootsColor);
  }

  // --- CAPA 2: Pantaloneta ---
  px(ctx, -5, -10 - bounce, 10, 5, c.shortsColor, true);

  // --- CAPA 3: Camiseta + franja + brazos ---
  const shoulderPush = p.state === 'shoulder' ? 2 : 0;
  px(ctx, -6 + shoulderPush, -16 - bounce, 12, 7, c.jerseyPrimary, true);
  // Franja/detalle de camiseta
  px(ctx, -5 + shoulderPush, -13 - bounce, 10, 2, c.jerseyAccent);
  // Brazos (si es arquero con balón, levanta los brazos; si hace agarrón, estira ambas manos adelante!)
  if (p.state === 'celebrate') {
    px(ctx, -7, -21 - bounce, 3, 6, c.skin, true);
    px(ctx, 5, -21 - bounce, 3, 6, c.skin, true);
  } else if (p.isKeeper && p.hasBall) {
    px(ctx, 3, -16 - bounce, 5, 4, '#ffffff', true); // guantes sosteniendo el balón
  } else if (p.state === 'shoulder' || p.state === 'grabHold') {
    // ¡Agarrón con las manos extendidas hacia adelante sujetando al rival!
    px(ctx, 4, -17 - bounce, 7, 3, c.skin, true);
    px(ctx, 5, -13 - bounce, 7, 3, c.skin, true);
  } else if (p.state === 'recover') {
    // Recuperándose tras fallar agarrón o barrida (manos en rodillas / cansado)
    px(ctx, -4, -12, 3, 4, c.skin);
    px(ctx, 3, -12, 3, 4, c.skin);
  } else {
    px(ctx, -6 - Math.round(stride * 1.5), -14 - bounce, 3, 4, c.skin);
    px(ctx, 4 + Math.round(stride * 1.5), -14 - bounce, 3, 4, c.skin);
  }

  // --- CAPA 4: Cabeza grande expresiva (estilo NES) ---
  const headY = -25 - bounce;
  px(ctx, -6, headY, 12, 10, c.skin, true);

  // Ojos grandes y expresivos (hacia adelante)
  const angry = p.state === 'shoulder' || p.state === 'kick' || p.hasBall;
  // Blanco del ojo
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, headY + 3, 3, 3);
  ctx.fillRect(4, headY + 3, 2, 3);
  // Pupilas
  ctx.fillStyle = '#111111';
  ctx.fillRect(1, headY + 4, 2, 2);
  ctx.fillRect(5, headY + 4, 1, 2);
  // Cejas expresivas
  if (angry) {
    ctx.fillStyle = '#111111';
    ctx.fillRect(0, headY + 2, 3, 1);
    ctx.fillRect(4, headY + 2, 2, 1);
  }
  // Boca
  ctx.fillStyle = p.state === 'celebrate' ? '#b91c1c' : '#3f1d0b';
  if (p.state === 'celebrate' || p.state === 'kick') {
    ctx.fillRect(1, headY + 7, 4, 2);
  } else {
    ctx.fillRect(2, headY + 7, 3, 1);
  }

  // --- CAPA 5: Peinado + Barba ---
  drawHair(ctx, c, headY);
  drawBeard(ctx, c, headY);

  // --- CAPA 6: Accesorio de cabeza (banda / gorra / gafas) ---
  drawAccessory(ctx, c, headY);
}

function drawSlidePose(ctx: CanvasRenderingContext2D, p: RenderablePlayer): void {
  const c = p.cosmetics;
  // Cuerpo inclinado barriéndose hacia adelante
  px(ctx, -10, -8, 9, 6, c.jerseyPrimary, true);
  px(ctx, -9, -6, 7, 2, c.jerseyAccent);
  px(ctx, -2, -7, 6, 5, c.shortsColor, true);
  // Pierna estirada al frente
  px(ctx, 4, -6, 6, 3, c.socksColor);
  px(ctx, 9, -6, 4, 3, c.bootsColor, true);
  // Cabeza inclinada atrás
  const headY = -14;
  px(ctx, -12, headY, 10, 9, c.skin, true);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-5, headY + 3, 3, 3);
  ctx.fillStyle = '#111111';
  ctx.fillRect(-4, headY + 4, 2, 2);
  ctx.fillStyle = c.hairColor;
  ctx.fillRect(-12, headY - 2, 10, 3);
  if (c.accessory === 'headband') {
    ctx.fillStyle = c.accessoryColor;
    ctx.fillRect(-12, headY + 1, 10, 2);
  }
}

function drawBicyclePose(ctx: CanvasRenderingContext2D, p: RenderablePlayer): void {
  const c = p.cosmetics;
  // Chilena acrobática boca arriba pateando por encima de la cabeza
  ctx.fillStyle = 'rgba(250, 204, 21, 0.55)';
  ctx.fillRect(4, -22, 8, 2);
  ctx.fillRect(6, -18, 7, 2);

  // Cabeza abajo-atrás
  px(ctx, -11, -11, 10, 9, c.skin, true);
  ctx.fillStyle = c.hairColor;
  ctx.fillRect(-12, -11, 4, 9);
  if (c.accessory === 'headband') {
    ctx.fillStyle = c.accessoryColor;
    ctx.fillRect(-9, -11, 2, 9);
  }
  // Torso invertido
  px(ctx, -2, -15, 8, 7, c.jerseyPrimary, true);
  px(ctx, -1, -13, 6, 2, c.jerseyAccent);
  // Pantaloneta
  px(ctx, 2, -19, 7, 5, c.shortsColor, true);
  // Pierna pateando arriba al cielo!
  px(ctx, 4, -25, 4, 7, c.socksColor);
  px(ctx, 4, -28, 5, 4, c.bootsColor, true);
  // Otra pierna recogida
  px(ctx, -2, -20, 4, 4, c.bootsColor);
}

function drawHeaderPose(ctx: CanvasRenderingContext2D, p: RenderablePlayer): void {
  const c = p.cosmetics;
  // Cabezazo en palomita horizontal lanzándose de frente!
  ctx.fillStyle = 'rgba(56, 189, 248, 0.7)';
  ctx.fillRect(11, -16, 6, 2);
  ctx.fillRect(12, -12, 5, 2);

  // Piernas estiradas atrás
  px(ctx, -14, -12, 5, 3, c.bootsColor);
  px(ctx, -10, -13, 5, 4, c.socksColor);
  // Pantaloneta y torso horizontal volando
  px(ctx, -6, -15, 6, 6, c.shortsColor, true);
  px(ctx, -1, -16, 8, 7, c.jerseyPrimary, true);
  px(ctx, 1, -14, 5, 2, c.jerseyAccent);
  // Brazo echado atrás
  px(ctx, -3, -10, 5, 3, c.skin, true);
  // Cabeza al frente impactando el balón!
  const headY = -18;
  px(ctx, 5, headY, 10, 9, c.skin, true);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(10, headY + 3, 3, 3);
  ctx.fillStyle = '#111111';
  ctx.fillRect(11, headY + 4, 2, 2);
  if (c.hairStyle !== 'bald') {
    ctx.fillStyle = c.hairColor;
    ctx.fillRect(5, headY - 2, 8, 3);
  }
  if (c.accessory === 'headband') {
    ctx.fillStyle = c.accessoryColor;
    ctx.fillRect(5, headY + 1, 10, 2);
  }
}

function drawHurricanePose(ctx: CanvasRenderingContext2D, p: RenderablePlayer): void {
  const c = p.cosmetics;
  // Batidora giratoria estilo Double Dragon (alterna sentido rápido con estela de viento!)
  const spinFlip = Math.floor(p.animTime * 22) % 2 === 0 ? 1 : -1;

  // Anillo de viento giratorio alrededor de las piernas
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.fillRect(-14, -10, 28, 2);
  ctx.fillStyle = 'rgba(250, 204, 21, 0.7)';
  ctx.fillRect(-12, -7, 24, 2);

  ctx.save();
  ctx.scale(spinFlip, 1);

  // Pierna extendida horizontalmente golpeando en giro
  px(ctx, 4, -11, 7, 4, c.socksColor);
  px(ctx, 10, -12, 5, 5, c.bootsColor, true);
  // Pierna contraria recogida
  px(ctx, -6, -9, 4, 4, c.bootsColor);

  // Pantaloneta y torso girando
  px(ctx, -5, -13, 10, 5, c.shortsColor, true);
  px(ctx, -6, -19, 12, 7, c.jerseyPrimary, true);
  px(ctx, -5, -16, 10, 2, c.jerseyAccent);
  // Brazos pegados al cuerpo en giro
  px(ctx, -7, -18, 3, 5, c.skin);
  px(ctx, 4, -18, 3, 5, c.skin);

  // Cabeza concentrada
  const headY = -28;
  px(ctx, -6, headY, 12, 10, c.skin, true);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, headY + 3, 3, 3);
  ctx.fillRect(4, headY + 3, 2, 3);
  ctx.fillStyle = '#111111';
  ctx.fillRect(1, headY + 4, 2, 2);
  ctx.fillRect(5, headY + 4, 1, 2);
  drawHair(ctx, c, headY);
  drawAccessory(ctx, c, headY);

  ctx.restore();
}

function drawHurtPose(ctx: CanvasRenderingContext2D, p: RenderablePlayer): void {
  const c = p.cosmetics;
  // Temblor rápido de impacto ("¡Auch!") quedándose quieto 1 segundo
  const tremble = Math.round(Math.sin(p.animTime * 48) * 1.5);

  ctx.save();
  ctx.translate(tremble, 0);

  // Piernas abiertas tambaleándose
  px(ctx, -5, -6, 3, 4, c.socksColor);
  px(ctx, -6, -3, 4, 3, c.bootsColor);
  px(ctx, 2, -6, 3, 4, c.socksColor);
  px(ctx, 2, -3, 4, 3, c.bootsColor);

  // Pantaloneta y torso echado ligeramente hacia atrás
  px(ctx, -5, -10, 10, 5, c.shortsColor, true);
  px(ctx, -7, -16, 12, 7, c.jerseyPrimary, true);
  px(ctx, -6, -13, 10, 2, c.jerseyAccent);

  // Brazos encogidos por el golpe
  px(ctx, -9, -15, 3, 4, c.skin, true);
  px(ctx, 5, -15, 3, 4, c.skin, true);

  // Cabeza echada atrás con gesto de dolor (> < ojos cerrados + boca abierta!)
  const headY = -25;
  px(ctx, -7, headY, 12, 10, c.skin, true);

  // Ojos apretados de dolor (estilo cómic retro)
  ctx.fillStyle = '#111111';
  ctx.fillRect(-1, headY + 3, 3, 1);
  ctx.fillRect(0, headY + 4, 2, 1);
  ctx.fillRect(-1, headY + 5, 3, 1);
  ctx.fillRect(3, headY + 3, 2, 1);
  ctx.fillRect(2, headY + 4, 2, 1);
  ctx.fillRect(3, headY + 5, 2, 1);

  // Boca abierta de quejido
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(0, headY + 7, 4, 2);

  drawHair(ctx, c, headY);
  drawBeard(ctx, c, headY);
  drawAccessory(ctx, c, headY);

  // Chispita / estrellita de golpe al lado
  if (Math.floor(p.animTime * 16) % 2 === 0) {
    ctx.fillStyle = '#fde047';
    ctx.fillRect(7, headY - 1, 3, 3);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(8, headY, 1, 1);
  }

  ctx.restore();
}

function drawKoPose(ctx: CanvasRenderingContext2D, p: RenderablePlayer): void {
  const c = p.cosmetics;
  const airborne = p.z > 2;

  if (airborne) {
    // ¡Saliendo volando por los aires con los OJOS BROTADOS y boca abierta de susto!
    px(ctx, -11, -14, 5, 4, c.bootsColor);
    px(ctx, -8, -12, 6, 5, c.shortsColor, true);
    px(ctx, -3, -15, 9, 7, c.jerseyPrimary, true);
    px(ctx, -2, -13, 7, 2, c.jerseyAccent);
    // Brazos abiertos al aire
    px(ctx, -4, -20, 3, 5, c.skin, true);
    px(ctx, 5, -20, 3, 5, c.skin, true);
    // Cabeza con OJOS GIGANTES BROTADOS!
    px(ctx, 4, -18, 10, 9, c.skin, true);
    // Ojos saltones enormes sobresaliendo de la cara
    ctx.fillStyle = '#111111';
    ctx.fillRect(8, -19, 8, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(9, -18, 6, 4);
    ctx.fillStyle = '#111111';
    ctx.fillRect(10, -17, 2, 2);
    ctx.fillRect(13, -17, 2, 2);
    // Boca abierta gritando
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(9, -12, 4, 3);
    return;
  }

  // Tirado boca arriba en el piso con OJOS BROTADOS y estrellitas girando
  px(ctx, -10, -6, 7, 5, c.shortsColor, true);
  px(ctx, -13, -5, 4, 3, c.bootsColor);
  px(ctx, -3, -7, 8, 6, c.jerseyPrimary, true);
  px(ctx, -1, -5, 5, 2, c.jerseyAccent);
  // Cabeza tumbada
  px(ctx, 4, -9, 9, 8, c.skin, true);
  // Ojos brotados saltones (clásico NES!)
  ctx.fillStyle = '#111111';
  ctx.fillRect(6, -11, 7, 6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(7, -10, 5, 4);
  const eyeJitter = Math.floor(p.animTime * 16) % 2;
  ctx.fillStyle = '#111111';
  ctx.fillRect(8 + eyeJitter, -9, 1, 2);
  ctx.fillRect(10 + eyeJitter, -9, 1, 2);
  // Boca abierta mareada
  ctx.fillStyle = '#7f1d1d';
  ctx.fillRect(8, -4, 3, 2);

  // Estrellitas girando sobre la cabeza
  const starAngle = p.animTime * 8;
  for (let i = 0; i < 3; i++) {
    const a = starAngle + (i * Math.PI * 2) / 3;
    const stX = Math.round(8 + Math.cos(a) * 6);
    const stY = Math.round(-15 + Math.sin(a) * 2.5);
    ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#ffffff';
    ctx.fillRect(stX, stY, 2, 2);
  }
}

function drawHair(ctx: CanvasRenderingContext2D, c: PlayerCosmetics, headY: number): void {
  if (c.hairStyle === 'bald') {
    // Calvo brillante con destello blanco clásico!
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-3, headY + 1, 2, 1);
    ctx.fillRect(-1, headY, 2, 1);
    return;
  }

  ctx.fillStyle = c.hairColor;
  switch (c.hairStyle) {
    case 'spiky':
      ctx.fillRect(-6, headY - 2, 12, 3);
      ctx.fillRect(-7, headY - 3, 3, 2);
      ctx.fillRect(-2, headY - 4, 4, 2);
      ctx.fillRect(3, headY - 3, 3, 2);
      ctx.fillRect(-6, headY + 1, 3, 4);
      break;
    case 'afro':
      ctx.fillRect(-8, headY - 4, 15, 6);
      ctx.fillRect(-9, headY - 2, 4, 6);
      ctx.fillRect(-6, headY - 5, 11, 2);
      break;
    case 'mohawk':
      ctx.fillRect(-2, headY - 5, 5, 5);
      ctx.fillRect(-4, headY - 3, 8, 2);
      ctx.fillRect(-5, headY - 1, 10, 2);
      break;
    case 'ponytail':
      ctx.fillRect(-6, headY - 2, 12, 3);
      ctx.fillRect(-6, headY + 1, 3, 4);
      // Coleta larga saliendo atrás!
      ctx.fillRect(-9, headY + 1, 3, 3);
      ctx.fillRect(-11, headY + 3, 3, 4);
      break;
    case 'mullet':
      ctx.fillRect(-6, headY - 2, 12, 3);
      ctx.fillRect(-8, headY + 1, 4, 7);
      ctx.fillRect(-9, headY + 5, 3, 3);
      break;
    case 'buzz':
      // Rapado / fade corto muy limpio
      ctx.fillRect(-6, headY - 1, 12, 2);
      ctx.fillRect(-6, headY + 1, 2, 2);
      break;
    case 'receding':
      // Entradas pronunciadas / perdiendo el pelo (estilo Dayro Moreno!)
      ctx.fillRect(-6, headY - 1, 5, 2); // pelo atrás
      ctx.fillRect(-6, headY + 1, 3, 4); // patilla/lados
      ctx.fillRect(-1, headY - 1, 3, 1); // mechoncito central ligero
      // Brillo sutil en la frente amplia
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(2, headY, 2, 1);
      break;
    case 'dreads':
      // Rastas cayendo atrás y a los lados
      ctx.fillRect(-7, headY - 3, 13, 4);
      ctx.fillRect(-8, headY + 1, 2, 7);
      ctx.fillRect(-5, headY + 1, 2, 6);
      ctx.fillRect(-9, headY + 2, 2, 6);
      break;
    case 'quiff':
      // Copete alto moderno hacia adelante
      ctx.fillRect(-6, headY - 2, 11, 3);
      ctx.fillRect(-1, headY - 4, 7, 3);
      ctx.fillRect(3, headY - 5, 4, 2);
      ctx.fillRect(-6, headY + 1, 2, 3);
      break;
    case 'sidepart':
    default:
      ctx.fillRect(-6, headY - 2, 12, 3);
      ctx.fillRect(-6, headY + 1, 3, 4);
      // Raya al lado
      ctx.fillStyle = c.skin;
      ctx.fillRect(-2, headY - 2, 1, 2);
      break;
  }
}

function drawBeard(ctx: CanvasRenderingContext2D, c: PlayerCosmetics, headY: number): void {
  if (c.beard === 'none') return;
  ctx.fillStyle = c.hairColor;
  if (c.beard === 'full') {
    // Barba tupida cubriendo mandíbula y mentón (brutal en calvos!)
    ctx.fillRect(-4, headY + 6, 10, 4);
    ctx.fillRect(-1, headY + 9, 7, 2);
    ctx.fillRect(0, headY + 6, 6, 1); // bigote
  } else if (c.beard === 'goatee') {
    // Candado / chivera alrededor de la boca (estilo Dayro Moreno!)
    ctx.fillRect(1, headY + 6, 5, 1); // bigote
    ctx.fillRect(1, headY + 8, 5, 2); // mentón
    ctx.fillRect(1, headY + 7, 1, 2);
    ctx.fillRect(5, headY + 7, 1, 2);
  } else if (c.beard === 'stubble') {
    // Barba de 3 días sutil
    ctx.globalAlpha = 0.55;
    ctx.fillRect(-2, headY + 7, 8, 3);
    ctx.globalAlpha = 1;
  }
}

function drawAccessory(ctx: CanvasRenderingContext2D, c: PlayerCosmetics, headY: number): void {
  if (c.accessory === 'headband') {
    ctx.fillStyle = c.accessoryColor;
    ctx.fillRect(-6, headY + 1, 12, 2);
    // Colitas de la banda ondeando atrás
    ctx.fillRect(-9, headY + 1, 3, 1);
    ctx.fillRect(-10, headY + 2, 3, 1);
  } else if (c.accessory === 'cap') {
    ctx.fillStyle = c.accessoryColor;
    ctx.fillRect(-6, headY - 2, 12, 3);
    ctx.fillRect(4, headY, 5, 2);
  } else if (c.accessory === 'shades') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-1, headY + 3, 7, 3);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(0, headY + 4, 2, 1);
    ctx.fillRect(4, headY + 4, 2, 1);
  }
}

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  outline = false
): void {
  if (outline) {
    ctx.fillStyle = '#111111';
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  }
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}
