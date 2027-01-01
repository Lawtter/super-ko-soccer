import type { PlayerCosmetics } from '../data/teams';
import { drawChibiPortrait } from '../sprites/ChibiSpriteSheet';

export interface SuperCutInState {
  cosmetics: PlayerCosmetics;
  isKeeper?: boolean;
  shotName: string;
  shout: string;
  accentColor: string;
  side: 'left' | 'right';
  timer: number;
  duration: number;
}

const SHOT_SHOUTS: Record<string, string> = {
  'TIRO FUEGO': '¡BALÓN DE FUEGO!',
  'TIRO TIBURÓN': '¡MUERDE, TIBURÓN!',
  'TIRO METEORITO': '¡CAEN DEL CIELO!',
  'TIRO RELÁMPAGO': '¡DESCARGA TOTAL!',
  'TIRO APLANADORA': '¡A VOLAR TODOS!',
  'TIRO TORNADO': '¡REMOLINO KO!',
  'TIRO HOLOGRAMA x3': '¡ADIVINA CUÁL ES!',
  'TIRO CONGELADOR': '¡QUEDEN HELADOS!',
  'TIRO BOMBA': '¡VA A EXPLOTAR!',
  'TIRO COHETE': '¡TURBO AL MÁXIMO!',
  'TIRO DRAGÓN': '¡FUEGO DE DRAGÓN!',
  'TIRO CUBO DE RUBIK': '¡RESUELVE ESTO!',
  'TIRO CANGURO': '¡SALTO IMPARABLE!',
  'TIRO AGUJERO NEGRO': '¡GRAVEDAD CERO!',
  'TIRO TERREMOTO': '¡TIEMBLA EL PISO!',
  'TIRO CORAZÓN': '¡FLECHAZO DE GOL!',
  'TIRO CERVEZA': '¡SALUD Y GOLAZO!',
  'TIRO RINOCERONTE': '¡LIMPIA EL CAMINO!',
  'TIRO T-REX': '¡RUGIDO JURÁSICO!',
  'TIRO UNICORNIO': '¡GALOPE ARCOÍRIS!',
  'TIRO FÉNIX': '¡ALAS DE FUEGO!',
  'TIRO PULPO': '¡LLUVIA DE TINTA!',
  'TIRO OVNI': '¡ABDUCCIÓN TOTAL!',
  'TIRO BOLA DISCO': '¡A BAILAR TODOS!',
  'TIRO PORTAL': '¡TELETRANSPORTE!',
  'TIRO ENJAMBRE': '¡CUIDADO ABEJAS!',
  'TIRO CACTUS': '¡PURO ESPINAZO!',
  'TIRO ONDA KAME': '¡ONDA DE PODER!',
  'TIRO DISCO ELÉCTRICO': '¡DISCO CORTANTE!',
  'TIRO RAYO ESPIRAL': '¡RAYO ESPIRAL!',
  'TIRO LLAMA PÚRPURA': '¡LLAMAS DEL PISO!',
};

export function getShoutForShot(shotName: string): string {
  return SHOT_SHOUTS[shotName.toUpperCase()] ?? '¡TOMA SÚPER TIRO!';
}

/**
 * Modal/viñeta estilo anime-arcade que entra desde la esquina superior
 * mostrando el rostro en primer plano del jugador gritando su Súper Tiro
 * (usando sus prendas reales de `cosmetics`!).
 */
export function drawSuperCutIn(
  ctx: CanvasRenderingContext2D,
  cutIn: SuperCutInState,
  canvasW: number
): void {
  const progress = 1 - cutIn.timer / Math.max(0.01, cutIn.duration);
  // Entrada rápida (0..0.15), sostenido (0.15..0.82), salida rápida (0.82..1)
  let slide = 1;
  if (progress < 0.15) {
    slide = easeOutBack(progress / 0.15);
  } else if (progress > 0.82) {
    slide = Math.max(0, 1 - (progress - 0.82) / 0.18);
  }

  const boxW = 166;
  const boxH = 54;
  const margin = 8;
  const targetX = cutIn.side === 'left' ? margin : canvasW - boxW - margin;
  const offX = cutIn.side === 'left' ? -boxW - 16 : canvasW + 16;
  const x = offX + (targetX - offX) * slide;
  const y = 8;

  ctx.save();
  ctx.translate(x, y);

  // Sombra fuerte del modal
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fillRect(3, 3, boxW, boxH);

  // Fondo inclinado dinámico con líneas de velocidad estilo cómic/anime
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, boxW, boxH);

  ctx.save();
  ctx.beginPath();
  ctx.rect(2, 2, boxW - 4, boxH - 4);
  ctx.clip();

  // Líneas de velocidad animadas
  const speedShift = (performance.now() * 0.18) % 24;
  ctx.fillStyle = cutIn.accentColor;
  ctx.globalAlpha = 0.22;
  for (let i = -1; i < 6; i++) {
    const ly = i * 11 + (speedShift % 11);
    ctx.fillRect(0, ly, boxW, 3);
  }
  ctx.globalAlpha = 1;

  // Fondo del retrato
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(4, 4, 48, 46);

  // Retrato en primer plano del MISMO sprite real que está en cancha (2D HD o Pixel-Art 16-bit)!
  const jitter = Math.sin(progress * 45) * 0.9;
  if (!drawChibiPortrait(ctx, cutIn.cosmetics, Boolean(cutIn.isKeeper), 4, 4, 48, 46, jitter)) {
    drawCloseUpPortrait(ctx, cutIn.cosmetics, 28, 34, progress);
  }

  ctx.restore();

  // Marco brillante doble
  ctx.strokeStyle = cutIn.accentColor;
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, boxW - 2, boxH - 2);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  ctx.strokeRect(3, 3, 48, 48);

  // Globo de diálogo / grito animado
  const bubbleX = 56;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(bubbleX, 7, boxW - bubbleX - 6, 20);
  // Triangulito del globo apuntando a la boca del jugador
  ctx.beginPath();
  ctx.moveTo(bubbleX, 14);
  ctx.lineTo(bubbleX - 5, 18);
  ctx.lineTo(bubbleX, 21);
  ctx.closePath();
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 8px monospace';
  ctx.fillText(cutIn.shout, bubbleX + 4, 20);

  // Nombre del Súper Tiro abajo
  ctx.fillStyle = cutIn.accentColor;
  ctx.font = 'bold 9px monospace';
  ctx.fillText(`⚡ ${cutIn.shotName}`, bubbleX + 2, 41);

  ctx.restore();
}

function drawCloseUpPortrait(
  ctx: CanvasRenderingContext2D,
  c: PlayerCosmetics,
  cx: number,
  cy: number,
  progress: number
): void {
  const talkingOpen = Math.floor(progress * 18) % 2 === 0;
  const jitter = Math.sin(progress * 45) * 0.8;

  // Retrato Chibi-Anime 2D HD cuando el jugador usa estilo HD!
  if (c.skinStyle !== '8bit') {
    ctx.save();
    ctx.translate(cx, cy + jitter);

    // Resplandor radial anime detrás del rostro
    const aura = ctx.createRadialGradient(0, -6, 4, 0, -6, 26);
    aura.addColorStop(0, 'rgba(250, 204, 21, 0.45)');
    aura.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(-24, -30, 48, 48);

    // Hombros + camiseta con degradado 2D HD y contorno negro
    ctx.beginPath();
    ctx.roundRect(-20, 6, 40, 16, 6);
    ctx.fillStyle = c.jerseyPrimary;
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = c.jerseyAccent;
    ctx.fillRect(-18, 11, 36, 4);

    // Cuello
    ctx.fillStyle = c.skin;
    ctx.fillRect(-5, 2, 10, 6);

    // Cabello trasero (si es largo / trenzas / colitas)
    if (c.hairStyle === 'long' || c.hairStyle === 'braids' || c.hairStyle === 'ponytail' || c.hairStyle === 'pigtails') {
      ctx.beginPath();
      ctx.roundRect(-17, -14, 34, 25, 8);
      ctx.fillStyle = c.hairColor;
      ctx.fill();
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }

    // Cabeza redondeada Chibi-Anime con sombreado suave
    const sGrad = ctx.createRadialGradient(-3, -12, 2, 0, -8, 17);
    sGrad.addColorStop(0, '#fff7ed');
    sGrad.addColorStop(0.45, c.skin);
    sGrad.addColorStop(1, c.skin);
    ctx.beginPath();
    ctx.arc(0, -8, 13.5, 0, Math.PI * 2);
    ctx.fillStyle = sGrad;
    ctx.fill();
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Cabello superior anime con picos
    if (c.hairStyle === 'bald') {
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.beginPath();
      ctx.ellipse(-4, -16, 4, 2, -0.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = c.hairColor;
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -11, 14, Math.PI * 0.94, Math.PI * 2.06);
      ctx.lineTo(10, -10);
      ctx.lineTo(4, -15);
      ctx.lineTo(0, -10);
      ctx.lineTo(-5, -15);
      ctx.lineTo(-11, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Banda / Gorra / Corona
    if (c.accessory === 'headband') {
      ctx.beginPath();
      ctx.roundRect(-13.5, -16, 27, 4.5, 2);
      ctx.fillStyle = c.accessoryColor;
      ctx.fill();
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else if (c.accessory === 'crown') {
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-9, -20);
      ctx.lineTo(-9, -27);
      ctx.lineTo(-4, -23);
      ctx.lineTo(0, -28);
      ctx.lineTo(4, -23);
      ctx.lineTo(9, -27);
      ctx.lineTo(9, -20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Ojos grandes Chibi-Anime brillantes + cejas furiosas determinadas!
    for (const ex of [-5, 5]) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(ex, -8.5, 3.6, 4.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.arc(ex + 0.6, -8.2, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex - 0.6, -9.8, 1.0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-9.5, -14.2);
    ctx.lineTo(-2.0, -12.0);
    ctx.moveTo(9.5, -14.2);
    ctx.lineTo(2.0, -12.0);
    ctx.stroke();

    // Boca gritando animada con dientes blancos!
    ctx.fillStyle = '#991b1b';
    ctx.strokeStyle = '#090d16';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(0, -1.2, talkingOpen ? 5.8 : 4.2, talkingOpen ? 4.2 : 2.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-4, -4.2, 8, 1.8);

    ctx.restore();
    return;
  }

  ctx.save();
  ctx.translate(cx, cy + jitter);

  // Hombros / camiseta en primer plano
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-20, 6, 40, 14);
  ctx.fillStyle = c.jerseyPrimary;
  ctx.fillRect(-18, 8, 36, 12);
  ctx.fillStyle = c.jerseyAccent;
  ctx.fillRect(-16, 12, 32, 4);

  // Cuello
  ctx.fillStyle = c.skin;
  ctx.fillRect(-5, 3, 10, 6);

  // Cabeza grande expresiva
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-14, -22, 28, 26);
  ctx.fillStyle = c.skin;
  ctx.fillRect(-12, -20, 24, 22);

  // Pelo arriba en primer plano según el corte del jugador!
  if (c.hairStyle === 'bald') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-6, -18, 5, 2);
  } else {
    ctx.fillStyle = c.hairColor;
    if (c.hairStyle === 'afro') {
      ctx.fillRect(-17, -29, 34, 13);
      ctx.fillRect(-18, -24, 5, 14);
      ctx.fillRect(13, -24, 5, 14);
    } else if (c.hairStyle === 'mohawk') {
      ctx.fillRect(-5, -31, 10, 12);
      ctx.fillRect(-12, -23, 24, 4);
    } else if (c.hairStyle === 'buzz') {
      ctx.fillRect(-13, -23, 26, 4);
    } else if (c.hairStyle === 'receding') {
      // Entradas pronunciadas (estilo Dayro Moreno!) en primer plano
      ctx.fillRect(-14, -22, 5, 12);
      ctx.fillRect(9, -22, 5, 12);
      ctx.fillRect(-6, -24, 12, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-9, -19, 3, 2);
      ctx.fillRect(6, -19, 3, 2);
    } else if (c.hairStyle === 'dreads') {
      ctx.fillRect(-15, -27, 30, 9);
      ctx.fillRect(-16, -18, 4, 16);
      ctx.fillRect(12, -18, 4, 16);
    } else if (c.hairStyle === 'quiff') {
      ctx.fillRect(-13, -25, 26, 7);
      ctx.fillRect(-4, -30, 15, 6);
    } else if (c.hairStyle === 'long' || c.hairStyle === 'braids' || c.hairStyle === 'pigtails') {
      ctx.fillRect(-15, -26, 30, 9);
      ctx.fillRect(-18, -18, 6, 22);
      ctx.fillRect(12, -18, 6, 22);
    } else if (c.hairStyle === 'bun') {
      ctx.fillRect(-14, -26, 28, 8);
      ctx.fillRect(-8, -33, 16, 8);
    } else if (c.hairStyle === 'mullet' || c.hairStyle === 'ponytail') {
      ctx.fillRect(-14, -26, 28, 8);
      ctx.fillRect(-17, -18, 5, 18);
      ctx.fillRect(12, -18, 4, 12);
    } else {
      ctx.fillRect(-14, -26, 28, 8);
      ctx.fillRect(-15, -22, 4, 10);
      ctx.fillRect(11, -22, 4, 8);
      if (c.hairStyle === 'spiky') {
        ctx.fillRect(-8, -30, 6, 5);
        ctx.fillRect(1, -29, 6, 4);
      }
    }
  }

  // Accesorio real del jugador (banda, gorra, corona, moño o gafas!)
  if (c.accessory === 'headband') {
    ctx.fillStyle = c.accessoryColor;
    ctx.fillRect(-13, -19, 26, 4);
  } else if (c.accessory === 'cap') {
    ctx.fillStyle = c.accessoryColor;
    ctx.fillRect(-14, -25, 28, 6);
    ctx.fillRect(4, -21, 14, 3);
  } else if (c.accessory === 'crown') {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-10, -29, 20, 6);
    ctx.fillRect(-10, -33, 4, 4);
    ctx.fillRect(-2, -34, 4, 5);
    ctx.fillRect(6, -33, 4, 4);
  } else if (c.accessory === 'bow') {
    ctx.fillStyle = c.accessoryColor || '#f472b6';
    ctx.fillRect(-10, -29, 8, 5);
    ctx.fillRect(2, -29, 8, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-2, -28, 4, 3);
  }

  // Ojos intensos estilo anime/arcade
  if (c.accessory === 'shades') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-10, -13, 22, 7);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-8, -11, 7, 3);
    ctx.fillRect(3, -11, 7, 3);
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-9, -13, 7, 6);
    ctx.fillRect(3, -13, 7, 6);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-6, -11, 3, 3);
    ctx.fillRect(6, -11, 3, 3);
    // Brillo de determinación en los ojos
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-7, -12, 1, 1);
    ctx.fillRect(5, -12, 1, 1);
    // Cejas inclinadas gritando!
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-10, -15, 8, 2);
    ctx.fillRect(2, -15, 8, 2);
  }

  // Barba en el retrato en primer plano!
  if (c.beard !== 'none') {
    ctx.fillStyle = c.hairColor;
    if (c.beard === 'full') {
      ctx.fillRect(-12, -5, 24, 8);
      ctx.fillRect(-10, 1, 20, 4);
    } else if (c.beard === 'goatee') {
      ctx.fillRect(-8, -6, 16, 2); // bigote
      ctx.fillRect(-7, 0, 14, 4);  // barbilla
      ctx.fillRect(-8, -4, 2, 5);
      ctx.fillRect(6, -4, 2, 5);
    } else if (c.beard === 'stubble') {
      ctx.globalAlpha = 0.45;
      ctx.fillRect(-11, -4, 22, 7);
      ctx.globalAlpha = 1;
    }
  }

  // Boca animada hablando / gritando el súper tiro!
  ctx.fillStyle = '#7f1d1d';
  if (talkingOpen) {
    ctx.fillRect(-6, -4, 13, 6);
    // Dientes arriba
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-5, -4, 11, 2);
  } else {
    ctx.fillRect(-4, -3, 9, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-3, -3, 7, 1);
  }

  ctx.restore();
}

function easeOutBack(x: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}
