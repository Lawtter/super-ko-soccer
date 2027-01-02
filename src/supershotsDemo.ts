import { TEAMS, buildPlayerCosmetics, type PlayerCosmetics, type SuperShotType } from './data/teams';
import { drawLayeredPlayer, type RenderablePlayer } from './sprites/LayeredPlayer';
import {
  drawBall,
  drawDiscoStageLights,
  drawHeartShape,
  drawMeteorCraters,
  drawSharkWaterWake,
  type MeteorCrater,
} from './sprites/PitchRenderer';
import { drawSuperCutIn, getShoutForShot, type SuperCutInState } from './ui/SuperCutIn';
import { audio } from './audio/RetroAudio';

type DemoShotId =
  | 'classic'
  | 'fire'
  | 'shark'
  | 'meteor'
  | 'lightning'
  | 'bowling'
  | 'tornado'
  | 'mirage'
  | 'freeze'
  | 'bomb'
  | 'rocket'
  | 'dragon'
  | 'rubik'
  | 'kangaroo'
  | 'blackhole'
  | 'quake'
  | 'heart'
  | 'beer'
  | 'rhino'
  | 'trex'
  | 'unicorn'
  | 'phoenix'
  | 'octopus'
  | 'ufo'
  | 'disco'
  | 'portal'
  | 'bees'
  | 'cactus'
  | 'kame'
  | 'destructodisc'
  | 'spiralbeam'
  | 'purpleflame'
  | 'rock'
  | 'leaf'
  | 'wind'
  | 'water'
  | 'eagle'
  | 'mole'
  | 'prism'
  | 'thunder';

interface ShotSpec {
  id: DemoShotId;
  emoji: string;
  name: string;
  short: string;
  detail: string;
  color: string;
}

const SHOTS: ShotSpec[] = [
  {
    id: 'classic',
    emoji: '⚽',
    name: 'SÚPER TIRO CLÁSICO (BASE)',
    short: 'Balón gigante cambiante de color con ondas expansivas',
    detail: 'Tiro base unisex (sin mejora Nv.2): el balón crece ~1.7x, cambia de color con halo neón y lanza ondas expansivas hacia el arco.',
    color: '#38bdf8',
  },
  {
    id: 'fire',
    emoji: '🔥',
    name: 'TIRO FUEGO (BASE)',
    short: 'Balón ardiendo con gran estela de fuego como en la portada',
    detail: 'Tiro base unisex (sin mejora Nv.2): el balón se enciende en llamas doradas y naranjas dejando una potente estela de fuego y chispas rumbo al arco.',
    color: '#f97316',
  },
  {
    id: 'kame',
    emoji: '🌊',
    name: 'TIRO ONDA KAME',
    short: 'Onda gigante de energía azul-blanca con rayo continuo',
    detail: 'Dispara una masiva esfera de plasma celeste-blanco con rayo láser continuo y anillos de presión que arrasa defensas hacia el arco.',
    color: '#38bdf8',
  },
  {
    id: 'destructodisc',
    emoji: '💿',
    name: 'TIRO DISCO ELÉCTRICO',
    short: 'Disco plano giratorio cortante envuelto en rayos eléctricos',
    detail: 'Lanza un disco de energía dorado-blanco girando a toda velocidad con chispas y arcos eléctricos azules cortando el aire.',
    color: '#facc15',
  },
  {
    id: 'spiralbeam',
    emoji: '🌀',
    name: 'TIRO RAYO ESPIRAL',
    short: 'Haz dorado perforador rodeado por espiral y rayos',
    detail: 'Disparo láser dorado perforador envuelto en una hélice espiral amarilla con estela magenta y rayos celestes.',
    color: '#fde047',
  },
  {
    id: 'purpleflame',
    emoji: '💜',
    name: 'TIRO LLAMA PÚRPURA',
    short: 'Estallidos de fuego morado brotando en ráfaga desde el piso',
    detail: 'Desata una cadena de pilares de llamas púrpuras que estallan consecutivamente desde el suelo avanzando hasta la portería.',
    color: '#a855f7',
  },
  {
    id: 'rock',
    emoji: '🪨',
    name: 'TIRO ROCA',
    short: 'Roca gigante giratoria con grietas ardientes',
    detail: 'Peñasco rodante con grietas de magma y escombros que aplasta defensas rumbo al arco.',
    color: '#a8a29e',
  },
  {
    id: 'leaf',
    emoji: '🍃',
    name: 'TIRO HOJA',
    short: 'Torbellino verde de hojas cortantes con curva veloz',
    detail: 'Remolino de hojas afiladas que zigzaguea suavemente hacia el arco dejando estela verde.',
    color: '#22c55e',
  },
  {
    id: 'wind',
    emoji: '💨',
    name: 'TIRO VIENTO',
    short: 'Ráfaga huracanada que aleja y empuja rivales',
    detail: 'Cono expansivo de viento que empuja y despeja a los rivales cercanos a su paso.',
    color: '#7dd3fc',
  },
  {
    id: 'water',
    emoji: '🌊',
    name: 'TIRO AGUA',
    short: 'Gran oleaje marino con espuma avanzando al arco',
    detail: 'Marejada oceánica con cresta de espuma blanca y salpicaduras arrollando hacia la portería.',
    color: '#0ea5e9',
  },
  {
    id: 'eagle',
    emoji: '🦅',
    name: 'TIRO ÁGUILA',
    short: 'Águila en picada ultra veloz con estela dorada',
    detail: 'El tiro directo más veloz del juego: águila dorada en picada supersónica hacia el arco.',
    color: '#facc15',
  },
  {
    id: 'mole',
    emoji: '🕳️',
    name: 'TIRO TOPO',
    short: 'Avanza bajo tierra y levanta rivales en su camino',
    detail: 'El balón se mete debajo del césped dejando un túnel de tierra y lanza por los aires a los defensas.',
    color: '#b45309',
  },
  {
    id: 'prism',
    emoji: '🌈',
    name: 'TIRO PANTALLA DE LUZ',
    short: 'Pantalla brillante de luz multicolor arcoíris',
    detail: 'Muro luminoso con todos los colores del arcoíris y destellos estelares deslumbrando hasta el arco.',
    color: '#f472b6',
  },
  {
    id: 'shark',
    emoji: '🦈',
    name: 'TIRO TIBURÓN',
    short: 'Cabeza de tiburón mordiendo que levanta rivales',
    detail: 'Avanza mordiendo con dientes grandes, levanta por los aires a los defensas que se crucen (3 lo detienen) y salta al arco.',
    color: '#38bdf8',
  },
  {
    id: 'meteor',
    emoji: '☄️',
    name: 'TIRO METEORITO',
    short: 'Sube al cielo, marca diana y cae en fuego',
    detail: 'Se eleva altísimo dejando una diana roja en el piso mientras los defensas corren a cubrir el arco, y cae en picada explosiva.',
    color: '#f97316',
  },
  {
    id: 'lightning',
    emoji: '⚡',
    name: 'TIRO RELÁMPAGO',
    short: 'Zig-zag eléctrico con rayos brillantes',
    detail: 'Avanza en descargas eléctricas en zig-zag con aura de plasma y electrocuta a los rivales que toca.',
    color: '#fde047',
  },
  {
    id: 'thunder',
    emoji: '🌩️',
    name: 'TIRO TRUENO',
    short: 'Va derecho y cae un trueno del cielo en cada rival que toca',
    detail: 'Avanza en línea recta bajo una nube tormentosa; cae un trueno del cielo sobre cada rival en su camino y electrocuta charcos en cancha mojada.',
    color: '#38bdf8',
  },
  {
    id: 'bowling',
    emoji: '🎳',
    name: 'TIRO APLANADORA',
    short: 'Bola metálica gigante que arrolla como bolos',
    detail: 'El balón crece al doble de tamaño, rueda pesadísimo y manda a volar como pinos de bolos a los defensas en su camino.',
    color: '#ef4444',
  },
  {
    id: 'tornado',
    emoji: '🌪️',
    name: 'TIRO TORNADO',
    short: 'Remolino 2D que absorbe y gira defensas',
    detail: 'Viaja dentro de un remolino giratorio con viento brillante que absorbe y lanza dando vueltas a los defensas.',
    color: '#2dd4bf',
  },
  {
    id: 'mirage',
    emoji: '💠',
    name: 'TIRO HOLOGRAMA x3',
    short: '3 balones en abanico (2 hologramas + 1 real)',
    detail: 'Se divide en 3 balones luminosos en abanico; cada vez que golpea a un defensa, el balón real cambia de carril antes de cerrarse al arco.',
    color: '#f472b6',
  },
  {
    id: 'freeze',
    emoji: '❄️',
    name: 'TIRO CONGELADOR',
    short: 'Congela defensas en cubos de hielo',
    detail: 'Viaja envuelto en cristales helados y convierte en cubo de hielo por varios segundos a cada defensa o arquero que toque.',
    color: '#67e8f9',
  },
  {
    id: 'bomb',
    emoji: '💣',
    name: 'TIRO BOMBA',
    short: 'Mecha encendida + explosión en área',
    detail: 'Avanza chispeando con su mecha encendida y al acercarse al área explota mandando a volar a todos alrededor.',
    color: '#fb923c',
  },
  {
    id: 'rocket',
    emoji: '🚀',
    name: 'TIRO COHETE',
    short: 'Arranca lento y prende turbo brutal',
    detail: 'Engaña saliendo despacio con humo blanco y a mitad de camino enciende su propulsor explosivo a toda velocidad.',
    color: '#f43f5e',
  },
  {
    id: 'dragon',
    emoji: '🐉',
    name: 'TIRO DRAGÓN',
    short: 'Cabeza de dragón serpenteando en fuego',
    detail: 'Una cabeza de dragón llameante serpentea por el aire dejando estela de fuego y mandando a volar a los rivales.',
    color: '#ef4444',
  },
  {
    id: 'rubik',
    emoji: '🧩',
    name: 'TIRO CUBO DE RUBIK',
    short: 'Cubo 3×3 girando con saltos de 90°',
    detail: 'Un cubo de Rubik multicolor gira dando giros secos de 90° en el aire, soltando cubitos de colores al golpear defensas.',
    color: '#3b82f6',
  },
  {
    id: 'kangaroo',
    emoji: '🦘',
    name: 'TIRO CANGURO',
    short: 'Botes altísimos por encima de defensas',
    detail: 'Da saltos gigantes por encima de los defensas y en el último bote cae picado directo a la portería.',
    color: '#a3e635',
  },
  {
    id: 'blackhole',
    emoji: '🕳️',
    name: 'TIRO AGUJERO NEGRO',
    short: 'Atrae defensas con gravedad y los escupe',
    detail: 'Vórtice morado oscuro que absorbe hacia el centro a los defensas cercanos y luego los lanza disparados.',
    color: '#a855f7',
  },
  {
    id: 'quake',
    emoji: '🌋',
    name: 'TIRO TERREMOTO',
    short: 'Fisura que parte el campo en dos con lava ardiente',
    detail: 'Abre una enorme fisura tectónica que parte el campo en dos revelando lava incandescente en el centro y lanzando a los rivales.',
    color: '#f97316',
  },
  {
    id: 'heart',
    emoji: '💖',
    name: 'TIRO CORAZÓN (♀)',
    short: 'Solo mujeres · Corazón brillante con lluvia de corazoncitos',
    detail: 'Exclusivo femenino: un corazón rosado palpitante vuela con destellos y lluvia de corazoncitos enamorando y levantando a los defensas.',
    color: '#ec4899',
  },
  {
    id: 'beer',
    emoji: '🍺',
    name: 'TIRO CERVEZA (♂)',
    short: 'Solo hombres · Tarro espumoso dorado con burbujas',
    detail: 'Exclusivo masculino: disparo de tarro de cerveza gigante con espuma blanca rebosante y estela de burbujas doradas mareando rivales.',
    color: '#f59e0b',
  },
  {
    id: 'rhino',
    emoji: '🦏',
    name: 'TIRO RINOCERONTE',
    short: 'Arranca lento, acelera y busca defensas como target',
    detail: 'Corre lento pisando fuerte, luego embiste turbo buscando automáticamente a los defensas delante para limpiar el camino al arco.',
    color: '#94a3b8',
  },
  {
    id: 'trex',
    emoji: '🦖',
    name: 'TIRO T-REX',
    short: 'Dinosaurio jurásico mordiendo y temblando',
    detail: 'Cabeza gigante de T-Rex que avanza a pisotones haciendo temblar el campo y mandando a volar rivales.',
    color: '#22c55e',
  },
  {
    id: 'unicorn',
    emoji: '🦄',
    name: 'TIRO UNICORNIO',
    short: 'Saltitos brillantes con estela arcoíris',
    detail: 'Cabeza de unicornio con cuerno dorado saltando con estela de arcoíris y destellos de colores hacia el gol.',
    color: '#f472b6',
  },
  {
    id: 'phoenix',
    emoji: '🦅',
    name: 'TIRO FÉNIX',
    short: 'Alas gigantes de fuego en picada al arco',
    detail: 'Vuela alto batiendo sus alas de fuego incandescentes y cae en picada directo hacia la portería.',
    color: '#f97316',
  },
  {
    id: 'octopus',
    emoji: '🐙',
    name: 'TIRO PULPO',
    short: 'Pulpo morado ondulante soltando tinta',
    detail: 'Un pulpo morado nada ondulando por la cancha soltando manchas de tinta oscura a su paso.',
    color: '#a855f7',
  },
  {
    id: 'ufo',
    emoji: '🛸',
    name: 'TIRO OVNI',
    short: 'Platillo volador que levita rivales con rayo verde',
    detail: 'Flota sobre el césped con un rayo verde abductor que levanta en el aire a los defensas cercanos.',
    color: '#4ade80',
  },
  {
    id: 'disco',
    emoji: '🪩',
    name: 'TIRO BOLA DISCO',
    short: 'Láseres de fiesta que paralizan bailando',
    detail: 'Bola de espejos girando con láseres de colores que deja a los defensas inmovilizados bailando.',
    color: '#ec4899',
  },
  {
    id: 'portal',
    emoji: '🌀',
    name: 'TIRO PORTAL',
    short: 'Entra en portal azul y sale en portal naranja',
    detail: 'Se teletransporta a mitad de cancha saltándose los defensas del medio (marca al arquero igual que Meteorito!).',
    color: '#38bdf8',
  },
  {
    id: 'bees',
    emoji: '🐝',
    name: 'TIRO ENJAMBRE',
    short: 'Abejas zumbando en zig-zag veloz',
    detail: 'Rodeado de abejitas amarillas y negras zumbando en zig-zag rápido hacia el arco.',
    color: '#fde047',
  },
  {
    id: 'cactus',
    emoji: '🌵',
    name: 'TIRO CACTUS',
    short: 'Esfera de espinas girando sin freno',
    detail: 'Un cactus espinoso gira velozmente arrollando defensas sin perder impulso.',
    color: '#16a34a',
  },
];

// Coordenadas lógicas base (426x240), renderizadas a 2x (852x480) para mezclar 8-bit nítido + 2D HD suave!
const W = 426;
const H = 240;

const canvas = document.getElementById('demo-canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

const titleEl = document.getElementById('shot-title')!;
const detailEl = document.getElementById('shot-detail')!;
const gridEl = document.getElementById('shot-grid')!;

let currentShot: DemoShotId = 'shark';
let useHdStyle = true;
let defenderCount = 2;
let t = 0;
let shotTime = 0;
let stopped = false;
let hitsTaken = 0;
let goalScored = false;
let explosionTimer = 0;
let netRipple = 0;
let shake = 0;
let activeCutIn: SuperCutInState | null = null;
let keeperModalShown = false;
let bombExploded = false;
let portalUsed = false;
let meteorDiveStarted = false;
let meteorCraters: MeteorCrater[] = [];
let mirageRealLane: -1 | 0 | 1 = 0;
let mirageSpread = 10;
let blackholeAbsorb = 0; // 0 = viajando, >0 = animación final de absorción e implosión!
let blackholeAbsorbPos = { x: 325, y: 132 };
let trexChompTimer = 0; // Cuando el T-Rex llega al arco, se come al arquero y luego lo escupe KO!
let trexChomped = false;
let ufoAbductTimer = 0; // Cuando el Trípode OVNI llega al arco, abduce/levanta al arquero en el rayo verde!
let ufoAbducted = false;

interface SimActor extends RenderablePlayer {
  vx: number;
  vy: number;
  vz: number;
  hit: boolean;
  frozen: boolean;
}

interface SimBall {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  active: boolean;
  trail: Array<{ x: number; y: number; z: number }>;
}

let shooter!: SimActor;
let keeper!: SimActor;
let defenders: SimActor[] = [];
let ball!: SimBall;
let skyBolts: Array<{ x: number; y: number; timer: number; maxTimer: number }> = [];
let particles: Array<{
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}> = [];

function resetSim(): void {
  const teamA = TEAMS[0];
  const teamB = TEAMS[3];
  shotTime = 0;
  stopped = false;
  hitsTaken = 0;
  goalScored = false;
  explosionTimer = 0;
  skyBolts = [];
  netRipple = 0;
  shake = 0;
  particles = [];

  shooter = {
    x: 78,
    y: 132,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    facing: 1,
    state: 'kick',
    animTime: 0,
    isCaptain: true,
    isUserTeam: true,
    isKeeper: false,
    hasBall: false,
    flashTimer: 0,
    hp: 100,
    maxHp: 100,
    koTimer: 0,
    koMaxDuration: 4,
    cosmetics: buildPlayerCosmetics(teamA, 5, false, true),
    hit: false,
    frozen: false,
  };

  keeper = {
    x: 356,
    y: 132,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    facing: -1,
    state: 'idle',
    animTime: 0,
    isCaptain: false,
    isUserTeam: false,
    isKeeper: true,
    hasBall: false,
    flashTimer: 0,
    hp: 90,
    maxHp: 90,
    koTimer: 0,
    koMaxDuration: 4,
    cosmetics: buildPlayerCosmetics(teamB, 0, true, false),
    hit: false,
    frozen: false,
  };

  defenders = [];
  const positions =
    defenderCount === 0
      ? []
      : defenderCount === 2
        ? [
          { x: 182, y: 132 },
          { x: 256, y: 136 },
        ]
        : [
          { x: 168, y: 132 },
          { x: 224, y: 134 },
          { x: 282, y: 130 },
        ];

  positions.forEach((pos, idx) => {
    defenders.push({
      x: pos.x,
      y: pos.y,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      facing: -1,
      state: 'idle',
      animTime: idx,
      isCaptain: false,
      isUserTeam: false,
      isKeeper: false,
      hasBall: false,
      flashTimer: 0,
      hp: 90,
      maxHp: 90,
      koTimer: 0,
      koMaxDuration: 4,
      cosmetics: buildPlayerCosmetics(teamB, idx + 1, false, false),
      hit: false,
      frozen: false,
    });
  });

  ball = {
    x: 92,
    y: 132,
    z: currentShot === 'shark' || currentShot === 'rhino' || currentShot === 'trex' ? 0 : 8,
    vx:
      currentShot === 'meteor'
        ? 0
        : currentShot === 'rocket' || currentShot === 'rhino'
          ? 85
          : currentShot === 'bowling'
            ? 135
            : 210,
    vy: 0,
    vz: currentShot === 'meteor' ? 84 : currentShot === 'kangaroo' ? 230 : 0,
    active: true,
    trail: [],
  };

  const spec = SHOTS.find((s) => s.id === currentShot)!;
  keeperModalShown = false;
  bombExploded = false;
  portalUsed = false;
  meteorDiveStarted = false;
  meteorCraters = [];
  mirageRealLane = 0;
  mirageSpread = 10;
  blackholeAbsorb = 0;
  trexChompTimer = 0;
  trexChomped = false;
  ufoAbductTimer = 0;
  ufoAbducted = false;
  activeCutIn = {
    cosmetics: shooter.cosmetics,
    shotName: spec.name,
    shout: getShoutForShot(spec.name),
    accentColor: spec.color,
    side: 'left',
    timer: 1.25,
    duration: 1.25,
  };

  audio.unlock();
  audio.superShot();
  audio.playSuperShotMusic(spec.id);
}

function spawnBurst(x: number, y: number, z: number, color: string, count = 14): void {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const spd = 35 + Math.random() * 85;
    const life = 0.4 + Math.random() * 0.35;
    particles.push({
      x,
      y,
      z,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd * 0.6,
      vz: 50 + Math.random() * 95,
      life,
      maxLife: life,
      color,
      size: 2 + Math.random() * 3,
    });
  }
}

function update(dt: number): void {
  t += dt;
  shotTime += dt;
  if (shake > 0) shake = Math.max(0, shake - dt);
  if (netRipple > 0) netRipple = Math.max(0, netRipple - dt);
  if (explosionTimer > 0) explosionTimer = Math.max(0, explosionTimer - dt);
  if (activeCutIn) {
    activeCutIn.timer -= dt;
    if (activeCutIn.timer <= 0) activeCutIn = null;
  }

  shooter.animTime += dt;
  if (shotTime > 0.35) shooter.state = 'idle';

  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z = Math.max(0, p.z + p.vz * dt);
    p.vz -= 320 * dt;
    if (p.life <= 0) particles.splice(i, 1);
  }

  for (const d of defenders) {
    d.animTime += dt;
    if (d.koTimer > 0) {
      d.koTimer = Math.max(0, d.koTimer - dt);
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vx *= 0.93;
      d.vy *= 0.93;
      if (d.z > 0 || d.vz > 0) {
        d.z += d.vz * dt;
        d.vz -= 420 * dt;
        if (d.z <= 0) {
          d.z = 0;
          d.vz = 0;
        }
      }
      continue;
    }

    if (currentShot === 'meteor' && ball.active && ball.z > 25 && !d.hit) {
      const targetX = 328 - defenders.indexOf(d) * 16;
      const dx = targetX - d.x;
      if (Math.abs(dx) > 4) {
        d.x += Math.sign(dx) * 58 * dt;
        d.state = 'run';
      }
    }
  }

  keeper.animTime += dt;
  if (keeper.koTimer > 0) {
    keeper.koTimer = Math.max(0, keeper.koTimer - dt);
    keeper.x += keeper.vx * dt;
    keeper.vx *= 0.92;
    if (keeper.z > 0 || keeper.vz > 0) {
      keeper.z += keeper.vz * dt;
      keeper.vz -= 420 * dt;
      if (keeper.z <= 0) {
        keeper.z = 0;
        keeper.vz = 0;
      }
    }
  } else if (ball.active) {
    const ty = Math.max(96, Math.min(164, ball.y));
    keeper.y += (ty - keeper.y) * Math.min(1, dt * 6);
  }

  if (!ball.active) {
    audio.stopAllSuperShotAudio();
  } else {
    if (currentShot !== 'bees') audio.stopBeesSwarm();
    if (currentShot !== 'rhino' && currentShot !== 'trex') audio.stopStompLoop();
    if (currentShot !== 'quake') audio.stopQuakeLoop();
  }
  if (ball.active) {
    ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
    if (ball.trail.length > 16) ball.trail.shift();

    if (
      currentShot === 'classic' ||
      currentShot === 'fire' ||
      currentShot === 'kame' ||
      currentShot === 'destructodisc' ||
      currentShot === 'spiralbeam' ||
      currentShot === 'purpleflame' ||
      currentShot === 'rock' ||
      currentShot === 'leaf' ||
      currentShot === 'wind' ||
      currentShot === 'water' ||
      currentShot === 'eagle' ||
      currentShot === 'mole' ||
      currentShot === 'prism'
    ) {
      const spd =
        currentShot === 'eagle'
          ? 365
          : currentShot === 'spiralbeam'
            ? 275
            : currentShot === 'rock'
              ? 210
              : currentShot === 'purpleflame'
                ? 225
                : 245;
      ball.x += spd * dt;
      ball.y = currentShot === 'leaf' ? 132 + Math.sin(shotTime * 11) * 14 : 132;
      ball.z =
        currentShot === 'purpleflame' || currentShot === 'rock' || currentShot === 'water' || currentShot === 'mole'
          ? 2
          : 10;
    } else if (currentShot === 'shark') {
      ball.x += 200 * dt;
      ball.y = 132 + Math.sin(shotTime * 11) * 10;
      ball.z = ball.x > 295 ? Math.min(26, (ball.x - 295) * 0.45) : 0;
      if (Math.random() < 0.6) {
        particles.push({
          x: ball.x - 8,
          y: ball.y + (Math.random() - 0.5) * 6,
          z: 2,
          vx: -35,
          vy: (Math.random() - 0.5) * 24,
          vz: 55,
          life: 0.25,
          maxLife: 0.25,
          color: '#bae6fd',
          size: 2.5,
        });
      }
    } else if (currentShot === 'meteor') {
      // Trayectoria triangular: sube vertical hasta el tope visible (1.3s), pausa arriba (0.25s) y baja diagonal recta al cráter!
      const maxZ = 108;
      if (shotTime < 1.3) {
        ball.vx = 0;
        ball.vy = 0;
        ball.z = Math.min(maxZ, ball.z + (maxZ / 1.3) * dt);
      } else if (shotTime < 1.55) {
        ball.vx = 0;
        ball.vy = 0;
        ball.z = maxZ;
      } else {
        if (!meteorDiveStarted) {
          meteorDiveStarted = true;
          const diveT = 0.42;
          ball.vx = (332 - ball.x) / diveT;
          ball.vy = (132 - ball.y) / diveT;
          ball.vz = -ball.z / diveT;
        }
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        ball.z += ball.vz * dt;
        if (ball.z <= 0) {
          ball.z = 0;
          if (meteorCraters.length === 0) {
            meteorCraters.push({ x: ball.x, y: ball.y, life: 5.0, maxLife: 5.0 });
            shake = 0.3;
            audio.ko();
          }
          ball.vz = 0;
          ball.vx = Math.max(ball.vx, 240);
        }
      }
      if (Math.random() < 0.7) {
        particles.push({
          x: ball.x - 3,
          y: ball.y + (Math.random() - 0.5) * 4,
          z: ball.z,
          vx: -30,
          vy: (Math.random() - 0.5) * 20,
          vz: 15,
          life: 0.28,
          maxLife: 0.28,
          color: Math.random() < 0.5 ? '#fde047' : '#f97316',
          size: 3,
        });
      }
      if (ball.z <= 0) {
        ball.z = 0;
        ball.vz = 0;
        explosionTimer = 0.45;
        shake = 0.35;
        spawnBurst(ball.x, ball.y, 4, '#f97316', 20);
        audio.playSample('./assets/sfx_meteor_impact.mp3', 0.96);
        ball.vx = 180;
      }
    } else if (currentShot === 'lightning') {
      // Zig-zag eléctrico clásico
      ball.x += 235 * dt;
      ball.y = 132 + Math.sign(Math.sin(shotTime * 22)) * 18;
      ball.z = 10;
    } else if (currentShot === 'thunder') {
      // ¡Va DERECHO al arco y cae un trueno del cielo en cada rival que toca!
      ball.x += 250 * dt;
      ball.y = 132;
      ball.z = 10;
    } else if (currentShot === 'bowling') {
      ball.x += 170 * dt;
      ball.z = 2;
    } else if (currentShot === 'tornado') {
      // Va DERECHO al arco y chupa hacia adentro a los defensas cercanos!
      ball.x += 200 * dt;
      ball.y = 132;
      ball.z = 0;
      for (const d of defenders) {
        if (!d.hit) {
          const dx = ball.x - d.x;
          const dy = ball.y - d.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 72 && dist > 6) {
            const pull = (1 - dist / 72) * 195 * dt;
            d.x += (dx / dist) * pull;
            d.y += (dy / dist) * pull;
          }
        }
      }
    } else if (currentShot === 'mirage') {
      // ¡Se va abriendo progresivamente en 3 espejismos grandes y al llegar al área se cierra al arco!
      ball.x += 205 * dt;
      mirageSpread =
        ball.x > 305
          ? Math.max(6, mirageSpread - 110 * dt)
          : Math.min(42, 10 + shotTime * 36);
      ball.y = 132 + mirageRealLane * mirageSpread;
      ball.z = 10;
    } else if (currentShot === 'freeze') {
      ball.x += 205 * dt;
      ball.z = 10;
      if (Math.random() < 0.7) {
        particles.push({
          x: ball.x - 3,
          y: ball.y + (Math.random() - 0.5) * 10,
          z: ball.z,
          vx: -25,
          vy: (Math.random() - 0.5) * 20,
          vz: 20,
          life: 0.35,
          maxLife: 0.35,
          color: '#cffafe',
          size: 2.5,
        });
      }
    } else if (currentShot === 'bomb') {
      ball.x += (bombExploded ? 260 : 175) * dt;
      ball.z = 6;
      if (!bombExploded && Math.random() < 0.8) {
        particles.push({
          x: ball.x - 2,
          y: ball.y - 6,
          z: ball.z + 6,
          vx: (Math.random() - 0.5) * 40,
          vy: (Math.random() - 0.5) * 30,
          vz: 60,
          life: 0.22,
          maxLife: 0.22,
          color: Math.random() < 0.5 ? '#fde047' : '#ef4444',
          size: 2.5,
        });
      }
      if (!bombExploded && ball.x >= 308) {
        bombExploded = true;
        explosionTimer = 0.55;
        shake = 0.45;
        meteorCraters.push({ x: ball.x, y: ball.y, life: 5.5, maxLife: 5.5, kind: 'bomb' });
        spawnBurst(ball.x, ball.y, 10, '#f97316', 26);
        spawnBurst(ball.x, ball.y, 12, '#fde047', 16);
        audio.bombExplosion();
        for (const d of defenders) {
          if (!d.hit && Math.hypot(d.x - ball.x, d.y - ball.y) < 105) {
            d.hit = true;
            d.hp = 0;
            d.koTimer = 4;
            d.state = 'ko';
            d.vz = 220;
            d.vx = Math.sign(d.x - ball.x || 1) * 90;
            d.vy = (d.y >= ball.y ? 1 : -1) * 85;
          }
        }
      }
    } else if (currentShot === 'rocket') {
      const turbo = ball.x > 185;
      ball.vx = turbo ? 360 : 88;
      ball.x += ball.vx * dt;
      ball.z = 11;
      particles.push({
        x: ball.x - 10,
        y: ball.y + (Math.random() - 0.5) * 4,
        z: ball.z,
        vx: turbo ? -140 : -35,
        vy: (Math.random() - 0.5) * 20,
        vz: 10,
        life: 0.25,
        maxLife: 0.25,
        color: turbo ? (Math.random() < 0.5 ? '#f43f5e' : '#fde047') : '#cbd5e1',
        size: turbo ? 4 : 2.5,
      });
    } else if (currentShot === 'dragon') {
      ball.x += 215 * dt;
      ball.y = 132 + Math.sin(shotTime * 6.5) * 6;
      ball.z = 10 + Math.cos(shotTime * 6.5) * 2;
      if (Math.random() < 0.8) {
        particles.push({
          x: ball.x - 8,
          y: ball.y + (Math.random() - 0.5) * 8,
          z: ball.z,
          vx: -50,
          vy: (Math.random() - 0.5) * 30,
          vz: 20,
          life: 0.3,
          maxLife: 0.3,
          color: Math.random() < 0.5 ? '#f97316' : '#fde047',
          size: 3.5,
        });
      }
    } else if (currentShot === 'rubik') {
      // Gira y da pequeños desplazamientos en ángulos rectos de 90° (estilo cubo!)
      const stepPhase = Math.floor(shotTime * 6) % 4;
      ball.x += (stepPhase === 1 ? 130 : 225) * dt;
      ball.y = 132 + (stepPhase === 1 ? -14 : stepPhase === 3 ? 14 : 0);
      ball.z = 11;
      if (Math.random() < 0.7) {
        const rubikColors = ['#ef4444', '#3b82f6', '#facc15', '#22c55e', '#f97316', '#ffffff'];
        particles.push({
          x: ball.x - 6,
          y: ball.y + (Math.random() - 0.5) * 10,
          z: ball.z,
          vx: -40,
          vy: (Math.random() - 0.5) * 28,
          vz: 30,
          life: 0.3,
          maxLife: 0.3,
          color: rubikColors[Math.floor(Math.random() * rubikColors.length)],
          size: 3,
        });
      }
    } else if (currentShot === 'kangaroo') {
      ball.x += 190 * dt;
      ball.z += ball.vz * dt;
      ball.vz -= 640 * dt;
      if (ball.z <= 0) {
        ball.z = 0;
        ball.vz = 235;
        spawnBurst(ball.x, ball.y, 2, '#a3e635', 8);
        audio.wallBounce();
      }
    } else if (currentShot === 'blackhole') {
      if (blackholeAbsorb > 0) {
        // Fase final de ABSORCIÓN e IMPLOSIÓN en el arco!
        blackholeAbsorb = Math.max(0.001, blackholeAbsorb - dt);
        ball.x = blackholeAbsorbPos.x;
        ball.y = blackholeAbsorbPos.y;
        // Chupa al arquero y a los defensas cercanos en espiral hacia el centro negro!
        for (const actor of [keeper, ...defenders]) {
          const dx = ball.x - actor.x;
          const dy = ball.y - actor.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 110 && dist > 3) {
            const pull = (1 - dist / 110) * 165 * dt;
            actor.x += (dx / dist) * pull - (dy / dist) * 55 * dt;
            actor.y += (dy / dist) * pull + (dx / dist) * 55 * dt;
          }
        }
        if (blackholeAbsorb <= 0.01) {
          blackholeAbsorb = 0;
          trexChompTimer = 0;
          trexChomped = false;
          ufoAbductTimer = 0;
          ufoAbducted = false;
          ball.x = 370; // ¡Al colapsar entra para GOL!
        }
      } else {
        ball.x += 165 * dt;
        ball.z = 12;
        for (const d of defenders) {
          if (!d.hit) {
            const dx = ball.x - d.x;
            const dy = ball.y - d.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 82 && dist > 6) {
              d.x += (dx / dist) * 115 * dt;
              d.y += (dy / dist) * 115 * dt;
            }
          }
        }
        if (ball.x >= 322) {
          blackholeAbsorb = 2.95;
          blackholeAbsorbPos = { x: ball.x, y: ball.y };
          shake = 0.55;
          audio.superShot();
        }
      }
    } else if (currentShot === 'quake') {
      // ¡Fisura tectónica abriéndose paso a través de la cancha con temblor constante y rocas/lava saltando!
      ball.x += 165 * dt;
      ball.z = 0;
      shake = Math.max(shake, 0.14);
      if (Math.random() < 0.75) {
        particles.push({
          x: ball.x + (Math.random() - 0.5) * 14,
          y: ball.y + (Math.random() - 0.5) * 14,
          z: 2,
          vx: (Math.random() - 0.5) * 55,
          vy: (Math.random() - 0.5) * 35,
          vz: 75 + Math.random() * 55,
          life: 0.4,
          maxLife: 0.4,
          color: Math.random() < 0.45 ? '#fde047' : Math.random() < 0.8 ? '#f97316' : '#57534e',
          size: 3,
        });
      }
      for (const d of defenders) {
        if (!d.hit && Math.hypot(d.x - ball.x, d.y - ball.y) < 34) {
          d.hit = true;
          d.hp = 0;
          d.koTimer = 4;
          d.state = 'ko';
          d.vz = 175;
          d.vx = 45;
          d.vy = (d.y < ball.y ? -1 : 1) * 55;
          hitsTaken += 1;
          audio.ko();
        }
      }
    } else if (currentShot === 'heart') {
      ball.x += 205 * dt;
      ball.y = 132 + Math.sin(shotTime * 9) * 14;
      ball.z = 12 + Math.cos(shotTime * 9) * 3;
      if (Math.random() < 0.8) {
        particles.push({
          x: ball.x - 6,
          y: ball.y + (Math.random() - 0.5) * 12,
          z: ball.z,
          vx: -35,
          vy: (Math.random() - 0.5) * 28,
          vz: 35,
          life: 0.35,
          maxLife: 0.35,
          color: Math.random() < 0.5 ? '#f472b6' : '#fde047',
          size: 3,
        });
      }
    } else if (currentShot === 'beer') {
      ball.x += 210 * dt;
      ball.y = 132 + Math.sin(shotTime * 8) * 10;
      ball.z = 10 + Math.abs(Math.sin(shotTime * 10)) * 5;
      if (Math.random() < 0.85) {
        particles.push({
          x: ball.x - 8,
          y: ball.y + (Math.random() - 0.5) * 12,
          z: ball.z + 6 + Math.random() * 6,
          vx: -35 - Math.random() * 25,
          vy: (Math.random() - 0.5) * 20,
          vz: 22 + Math.random() * 24,
          life: 0.45,
          maxLife: 0.45,
          color: Math.random() < 0.55 ? '#fef9c3' : '#f59e0b',
          size: 2.6,
        });
      }
    } else if (currentShot === 'rhino') {
      const charging = shotTime > 0.42;
      const spd = charging ? 265 : 95;
      let aimX = 1;
      let aimY = 0;
      if (charging) {
        const nextDef = defenders.find((d) => !d.hit && d.x > ball.x + 2);
        if (nextDef) {
          const dx = nextDef.x - ball.x;
          const dy = nextDef.y - ball.y;
          const l = Math.hypot(dx, dy) || 1;
          aimX = dx / l;
          aimY = dy / l;
        }
      }
      ball.vx = aimX * spd;
      ball.vy = aimY * spd;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.z = 0;
    } else if (currentShot === 'trex') {
      if (trexChompTimer > 0) {
        // ¡El T-Rex muerde y se come al arquero en la línea de gol, luego lo escupe inhabilitado (KO)!
        trexChompTimer -= dt;
        ball.x = keeper.x - 10;
        ball.z = 0;
        keeper.z = 4;
        if (trexChompTimer <= 0) {
          keeper.hp = 0;
          keeper.koTimer = 4.5;
          keeper.state = 'ko';
          keeper.vx = -55;
          keeper.vz = 175;
          spawnBurst(keeper.x, keeper.y, 10, '#22c55e', 18);
          shake = 0.35;
          audio.ko();
          ball.x = 370; // ¡GOL tras comerse al arquero!
        }
      } else {
        ball.x += 205 * dt;
        ball.z = Math.abs(Math.sin(shotTime * 10)) * 5;
        if (Math.sin(shotTime * 10) < -0.92) shake = Math.max(shake, 0.08);
        if (!trexChomped && ball.x >= keeper.x - 22) {
          trexChomped = true;
          trexChompTimer = 0.85;
          shake = 0.35;
          spawnBurst(keeper.x, keeper.y, 10, '#fde047', 12);
          audio.tackle();
        }
      }
    } else if (currentShot === 'unicorn') {
      ball.x += 210 * dt;
      ball.z = Math.abs(Math.sin(shotTime * 8)) * 22;
    } else if (currentShot === 'phoenix') {
      // Fase 1 (0..0.95s): Huevo sube desde el piso y se agrieta -> Fase 2: ¡eclosiona el Fénix en llamas hacia el arco!
      if (shotTime < 0.95) {
        ball.vx = 0;
        ball.vy = 0;
        ball.z = Math.min(62, shotTime * 65);
      } else {
        if (!portalUsed) {
          portalUsed = true;
          shake = 0.3;
          spawnBurst(ball.x, ball.y, ball.z, '#fde047', 16);
          spawnBurst(ball.x, ball.y, ball.z, '#f97316', 18);
          audio.superShot();
          audio.playSuperSample('./assets/sfx_phoenix.mp3', 0.94);
        }
        ball.vx = 250;
        ball.x += 250 * dt;
        ball.z = Math.max(8, ball.z - 62 * dt);
        // Lluvia constante de llamas y brasas detrás del Fénix!
        for (let k = 0; k < 2; k++) {
          particles.push({
            x: ball.x - 10 + (Math.random() - 0.5) * 10,
            y: ball.y + (Math.random() - 0.5) * 18,
            z: ball.z + (Math.random() - 0.5) * 8,
            vx: -55 - Math.random() * 40,
            vy: (Math.random() - 0.5) * 26,
            vz: 20 + Math.random() * 25,
            life: 0.36,
            maxLife: 0.36,
            color: Math.random() < 0.35 ? '#fef08a' : Math.random() < 0.7 ? '#f97316' : '#dc2626',
            size: 3.4,
          });
        }
      }
    } else if (currentShot === 'octopus') {
      ball.x += 205 * dt;
      ball.y = 132 + Math.sin(shotTime * 11) * 14;
      ball.z = 6;
    } else if (currentShot === 'ufo') {
      if (ufoAbductTimer > 0) {
        // ¡El Trípode se detiene ~3s sobre el arquero y lo LEVANTA lentamente abducido dentro del rayo verde!
        ufoAbductTimer -= dt;
        ball.x = keeper.x;
        ball.z = 30;
        const liftProg = 1 - ufoAbductTimer / 2.95; // 0 -> 1
        keeper.z = Math.min(40, liftProg * 46);
        keeper.x = keeper.x + Math.sin(t * 16) * 0.6;
        keeper.state = 'ko';
        keeper.hp = 0;
        keeper.koTimer = 4.5;
        if (Math.random() < 0.45) {
          particles.push({
            x: keeper.x + (Math.random() - 0.5) * 16,
            y: keeper.y,
            z: Math.random() * 24,
            vx: (Math.random() - 0.5) * 12,
            vy: 0,
            vz: 48,
            life: 0.45,
            maxLife: 0.45,
            color: Math.random() < 0.5 ? '#4ade80' : '#bbf7d0',
            size: 2.4,
          });
        }
        if (ufoAbductTimer <= 0) {
          keeper.vz = 95;
          keeper.vx = -40;
          spawnBurst(keeper.x, keeper.y, keeper.z, '#4ade80', 18);
          audio.ko();
          ball.x = 370; // ¡GOL tras abducir al arquero!
        }
      } else {
        ball.x += 195 * dt;
        ball.z = 20 + Math.sin(shotTime * 8) * 3;
        for (const d of defenders) {
          if (!d.hit && Math.hypot(d.x - ball.x, d.y - ball.y) < 38) {
            d.z = Math.min(20, d.z + 75 * dt);
          }
        }
        if (!ufoAbducted && ball.x >= keeper.x - 22) {
          ufoAbducted = true;
          ufoAbductTimer = 2.95;
          shake = 0.4;
          audio.superShot();
        }
      }
    } else if (currentShot === 'portal') {
      ball.x += 220 * dt;
      if (!portalUsed && shotTime > 0.28) {
        portalUsed = true;
        ball.x += 110;
        ball.trail = [];
        audio.jump();
      }
    } else if (currentShot === 'bees') {
      // Fase 1 (0..0.75s): recoge las abejas alrededor del balón -> Fase 2: ¡sale disparada la nube de abejas!
      if (shotTime < 0.75) {
        ball.vx = 0;
        ball.vy = 0;
        ball.z = 10;
      } else {
        ball.vx = 225;
        ball.x += 225 * dt;
        ball.y = 132 + Math.sin(shotTime * 24) * 12;
        ball.z = 10;
      }
    } else if (currentShot === 'disco') {
      ball.x += 215 * dt;
      ball.z = 6;
    } else if (currentShot === 'cactus') {
      // Fase 1 (0..1.30s): ¡El cactus brota rompiendo el suelo! -> Fase 2: ¡sale disparado girando con espinas!
      if (shotTime < 1.3) {
        ball.vx = 0;
        ball.vy = 0;
        ball.z = 0;
        if (shotTime > 0.15 && Math.random() < 0.4) {
          particles.push({
            x: ball.x + (Math.random() - 0.5) * 18,
            y: ball.y + 2,
            z: 2,
            vx: (Math.random() - 0.5) * 45,
            vy: (Math.random() - 0.5) * 20,
            vz: 65,
            life: 0.35,
            maxLife: 0.35,
            color: Math.random() < 0.5 ? '#78350f' : '#a16207',
            size: 2.5,
          });
        }
      } else {
        if (!portalUsed) {
          portalUsed = true;
          shake = 0.25;
          spawnBurst(ball.x, ball.y, 8, '#fde047', 14);
          audio.superShot();
        }
        ball.vx = 240;
        ball.x += 240 * dt;
        ball.z = 6;
      }
    }

    const canHitDefenders =
      !(currentShot === 'meteor' && ball.z > 28) &&
      !(currentShot === 'kangaroo' && ball.z > 26);
    if (canHitDefenders) {
      for (const d of defenders) {
        if (d.hit) continue;
        const dist = Math.hypot(d.x - ball.x, d.y - ball.y);
        if (
          dist <
          (currentShot === 'freeze' || currentShot === 'trex'
            ? 30
            : currentShot === 'bowling' ||
              currentShot === 'tornado' ||
              currentShot === 'blackhole' ||
              currentShot === 'dragon'
              ? 26
              : 18)
        ) {
          d.hit = true;
          d.hp = 0;
          d.koTimer = 4;
          hitsTaken += 1;
          shake = 0.22;
          if (currentShot === 'freeze') {
            d.frozen = true;
            d.state = 'idle';
            d.vx = 0;
            d.vy = 0;
            d.vz = 0;
          } else {
            d.state = 'ko';
            d.vz = currentShot === 'shark' ? 210 : currentShot === 'tornado' ? 225 : 165;
            d.vx = 65;
            d.vy = (hitsTaken % 2 === 0 ? 1 : -1) * (currentShot === 'bowling' || currentShot === 'blackhole' ? 120 : 45);
          }
          spawnBurst(d.x, d.y, 8, SHOTS.find((s) => s.id === currentShot)!.color, 12);
          if (currentShot === 'thunder') {
            skyBolts.push({ x: d.x, y: d.y, timer: 0.34, maxTimer: 0.34 });
            audio.thunder();
          } else {
            audio.ko();
          }

          // ¡En Tiro Espejismo x3: cada vez que golpea a un defensa, el balón real cambia de lugar a otro de los 3 espejismos!
          if (currentShot === 'mirage') {
            const others = ([-1, 0, 1] as const).filter((l) => l !== mirageRealLane);
            mirageRealLane = others[Math.floor(Math.random() * others.length)];
            for (const lane of [-1, 0, 1] as const) {
              spawnBurst(ball.x, 132 + lane * mirageSpread, ball.z, '#f472b6', 6);
            }
            ball.y = 132 + mirageRealLane * mirageSpread;
          }

          if (hitsTaken >= 3) {
            stopped = true;
            ball.active = false;
            spawnBurst(ball.x, ball.y, ball.z, '#ffffff', 16);
            break;
          }
        }
      }
    }

    if (ball.active && !keeperModalShown && !keeper.hit && keeper.hp >= keeper.maxHp && ball.x > 220) {
      keeperModalShown = true;
      activeCutIn = {
        cosmetics: keeper.cosmetics,
        shotName: 'ARQUERO AL 100%',
        shout: '¡LA VOY A DETENER!',
        accentColor: '#22c55e',
        side: 'right',
        timer: 1.2,
        duration: 1.2,
      };
    }

    for (let i = skyBolts.length - 1; i >= 0; i--) {
      skyBolts[i].timer -= dt;
      if (skyBolts[i].timer <= 0) skyBolts.splice(i, 1);
    }

    const inSpecialFinale = ufoAbductTimer > 0 || trexChompTimer > 0 || blackholeAbsorb > 0;
    if (!inSpecialFinale && ball.active && !keeper.hit && Math.hypot(keeper.x - ball.x, keeper.y - ball.y) < 20) {
      keeper.hit = true;
      keeper.hp = 0;
      keeper.koTimer = 4;
      if (currentShot === 'freeze') {
        keeper.frozen = true;
        keeper.state = 'idle';
      } else {
        keeper.state = 'ko';
        keeper.vx = 75;
        keeper.vz = 175;
      }
      shake = 0.3;
      spawnBurst(keeper.x, keeper.y, 8, SHOTS.find((s) => s.id === currentShot)!.color, 16);
      if (currentShot === 'thunder') {
        skyBolts.push({ x: keeper.x, y: keeper.y, timer: 0.34, maxTimer: 0.34 });
        audio.thunder();
        audio.playSample('./assets/sfx_lightning_bolt.mp3', 1.15, 0.62);
      } else {
        audio.ko();
      }
      ball.active = false;
      netRipple = 0.65;
    }

    if (ball.active && ball.x > 372) {
      ball.active = false;
      goalScored = true;
      netRipple = 0.9;
      if (currentShot === 'thunder' && !keeper.hit) {
        skyBolts.push({ x: 372, y: ball.y, timer: 0.34, maxTimer: 0.34 });
        audio.playSample('./assets/sfx_lightning_bolt.mp3', 1.15, 0.62);
      }
      audio.goal();
    }
  }

  for (let i = skyBolts.length - 1; i >= 0; i--) {
    skyBolts[i].timer -= dt;
    if (skyBolts[i].timer <= 0) skyBolts.splice(i, 1);
  }

  const inSpecialFinale = ufoAbductTimer > 0 || trexChompTimer > 0 || blackholeAbsorb > 0;
  if (!inSpecialFinale && shotTime > 4.2) {
    resetSim();
  }
}

function render(): void {
  ctx.save();
  ctx.scale(2, 2); // Render interno a 852x480 (2x) para 2D HD ultra nítido!
  ctx.imageSmoothingEnabled = useHdStyle;

  const sx = shake > 0 ? (Math.random() - 0.5) * 5 : 0;
  const sy = shake > 0 ? (Math.random() - 0.5) * 4 : 0;
  ctx.translate(sx, sy);

  // Fondo estadio
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, W, H);

  for (let y = 46; y < 222; y += 12) {
    ctx.fillStyle = Math.floor((y - 46) / 12) % 2 === 0 ? '#22c55e' : '#16a34a';
    ctx.fillRect(24, y, 350, 12);
  }

  // Muro y malla superior
  ctx.fillStyle = 'rgba(15,23,42,0.55)';
  ctx.fillRect(24, 24, 350, 12);
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(24, 36, 350, 10);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(24, 43, 350, 3);

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(24, 46, 350, 176);
  ctx.strokeRect(300, 78, 74, 114);

  // Portería derecha
  const gShake = netRipple > 0 ? Math.sin(netRipple * 35) * 2.5 : 0;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.fillRect(374 + gShake, 96, 28, 72);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = 378; gx < 402; gx += 5) {
    ctx.moveTo(gx + gShake, 96);
    ctx.lineTo(gx + gShake, 168);
  }
  for (let gy = 100; gy < 168; gy += 5) {
    ctx.moveTo(374 + gShake, gy);
    ctx.lineTo(402 + gShake, gy);
  }
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.strokeRect(374 + gShake, 96, 28, 72);

  // Mini tarjeta comparativa arriba-izquierda (Capitán 8-bit vs Skin 2D HD de Tienda!)
  drawSkinComparisonBadge();

  // Cráter animado del Meteorito en la cancha
  drawMeteorCraters(ctx, meteorCraters, 0, 0);

  // ¡Fisura gigante con LAVA partiendo el campo en dos durante el Tiro Terremoto!
  if (currentShot === 'quake' && (ball.active || goalScored || stopped)) {
    const startX = 92;
    const endX = Math.max(startX + 8, Math.min(360, ball.x));
    const cy = 132;
    const segs = Math.max(4, Math.floor((endX - startX) / 14));
    const topPts: Array<{ x: number; y: number }> = [];
    const botPts: Array<{ x: number; y: number }> = [];
    const midPts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i <= segs; i++) {
      const frac = i / segs;
      const x = startX + (endX - startX) * frac;
      const jag = i === 0 || i === segs ? 0 : Math.sin(i * 2.9) * 5.5;
      // Ancho de la fisura: ancha en el cuerpo (~16px) y afilada en la punta que va abriendo el campo!
      const halfW = i === segs ? 2 : 6 + Math.sin(Math.min(Math.PI, frac * Math.PI)) * 10;
      midPts.push({ x, y: cy + jag });
      topPts.push({ x, y: cy + jag - halfW });
      botPts.push({ x, y: cy + jag + halfW });
    }

    ctx.save();
    // 1. Borde de tierra y roca fracturada levantada
    ctx.fillStyle = '#291509';
    ctx.beginPath();
    topPts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y - 3) : ctx.lineTo(p.x, p.y - 3)));
    for (let i = botPts.length - 1; i >= 0; i--) ctx.lineTo(botPts[i].x, botPts[i].y + 3);
    ctx.closePath();
    ctx.fill();

    // 2. Abismo oscuro central partiendo el campo en dos
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    topPts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    for (let i = botPts.length - 1; i >= 0; i--) ctx.lineTo(botPts[i].x, botPts[i].y);
    ctx.closePath();
    ctx.fill();

    // 3. ¡Río de LAVA INCANDESCENTE latiendo en el centro de la fisura!
    const lavaPulse = 0.78 + Math.sin(t * 14) * 0.22;
    ctx.strokeStyle = `rgba(220, 38, 38, ${lavaPulse.toFixed(2)})`;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    midPts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 4.5;
    ctx.stroke();

    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Grietas secundarias saliendo a los lados de la fisura
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1.4;
    for (let i = 1; i < midPts.length - 1; i += 2) {
      const p = topPts[i];
      const b = botPts[i];
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - 6, p.y - 9);
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x + 5, b.y + 9);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Luces disco cubriendo todo el escenario mientras vuela el Tiro Bola Disco!
  if (currentShot === 'disco' && ball.active) {
    drawDiscoStageLights(ctx, W, H, t);
  }

  // Diana roja del meteorito
  if (currentShot === 'meteor' && ball.active && ball.z > 10) {
    const pulse = Math.floor(t * 14) % 2 === 0;
    ctx.strokeStyle = pulse ? '#ef4444' : '#fde047';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(332, 132, 16, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Jugadores (capitán usa 2D HD cuando el modo HD está activo para mostrar cómo brilla un Skin de Tienda!)
  const actors: SimActor[] = [shooter, keeper, ...defenders];
  actors.sort((a, b) => a.y - b.y);
  for (const a of actors) {
    const styledActor: RenderablePlayer = {
      ...a,
      cosmetics: {
        ...a.cosmetics,
        skinStyle: useHdStyle ? 'hd' : '8bit',
      },
    };
    ctx.imageSmoothingEnabled = useHdStyle;
    drawLayeredPlayer(ctx, styledActor, 0, 0);
    if (a.frozen) {
      ctx.fillStyle = 'rgba(103, 232, 249, 0.45)';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.5;
      ctx.fillRect(a.x - 10, a.y - 31, 20, 32);
      ctx.strokeRect(a.x - 10, a.y - 31, 20, 32);
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.fillRect(a.x - 7, a.y - 28, 3, 12);
    }
  }

  if (!ball.active) {
    audio.stopAllSuperShotAudio();
  } else {
    if (currentShot !== 'bees') audio.stopBeesSwarm();
    if (currentShot !== 'rhino' && currentShot !== 'trex') audio.stopStompLoop();
    if (currentShot !== 'quake') audio.stopQuakeLoop();
  }
  if (ball.active) {
    // ¡Los Súper Tiros SIEMPRE se ven en 2D HD bien animados (solo el skin del jugador cambia entre 8-bit y 2D HD)!
    ctx.imageSmoothingEnabled = true;
    drawHdSuperBall();
  }

  if (explosionTimer > 0) {
    const r = Math.max(1, (0.55 - explosionTimer) * 110);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // ¡Rayos verticales cayendo del cielo de forma inmediata sobre cada jugador impactado por Tiro Trueno!
  for (const b of skyBolts) {
    const a = Math.max(0, b.timer / b.maxTimer);
    ctx.save();
    // Flash instantáneo del cielo en el primer instante del impacto
    if (a > 0.72) {
      ctx.fillStyle = `rgba(224, 242, 254, ${((a - 0.72) * 0.65).toFixed(2)})`;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.globalAlpha = a;
    // Destello eléctrico en el piso donde impacta
    const gFlash = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, 24);
    gFlash.addColorStop(0, '#ffffff');
    gFlash.addColorStop(0.45, 'rgba(253, 224, 71, 0.85)');
    gFlash.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = gFlash;
    ctx.beginPath();
    ctx.ellipse(b.x, b.y, 24, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rayo vertical quebrado desde el techo del cielo (y = 0) hasta el jugador!
    const segs = 8;
    const pts: Array<{ x: number; y: number }> = [{ x: b.x, y: 0 }];
    for (let s = 1; s < segs; s++) {
      const u = s / segs;
      const jitter = (s % 2 === 0 ? 1 : -1) * (6 + (s % 3) * 4);
      pts.push({ x: b.x + jitter, y: b.y * u });
    }
    pts.push({ x: b.x, y: b.y });

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 7 * a + 1.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'miter';
    ctx.beginPath();
    pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();

    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3.2 * a + 1;
    ctx.beginPath();
    pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
    ctx.stroke();
    ctx.restore();
  }

  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    if (useHdStyle) {
      ctx.beginPath();
      ctx.arc(p.x, p.y - p.z, p.size * 0.7, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(Math.round(p.x), Math.round(p.y - p.z), Math.round(p.size), Math.round(p.size));
    }
    ctx.globalAlpha = 1;
  }

  // Un solo modal en pantalla: Cut-In del tirador (izq) o del arquero 3 rayas (der), o banner de resultado
  if (activeCutIn) {
    drawSuperCutIn(ctx, activeCutIn, W);
  } else {
    ctx.textAlign = 'center';
    ctx.font = 'bold 10px monospace';
    if (stopped) {
      ctx.fillStyle = 'rgba(0,0,0,0.82)';
      ctx.fillRect(156, 52, 200, 18);
      ctx.fillStyle = '#38bdf8';
      ctx.fillText('¡DETENIDO POR 3 DEFENSAS!', 256, 64);
    } else if (keeper.hit) {
      ctx.fillStyle = 'rgba(0,0,0,0.82)';
      ctx.fillRect(146, 52, 224, 18);
      ctx.fillStyle = '#f97316';
      ctx.fillText('¡ARQUERO VOLANDO (0 RAYAS)!', 258, 64);
    } else if (goalScored) {
      ctx.fillStyle = 'rgba(0,0,0,0.82)';
      ctx.fillRect(196, 52, 120, 18);
      ctx.fillStyle = '#fde047';
      ctx.fillText('¡GOOOOL!', 256, 64);
    }
  }

  ctx.restore();
}

/** Recuadro inferior izquierdo comparando cara a cara el Jugador 8-bit Gratis vs Skin 2D HD de Tienda */
function drawSkinComparisonBadge(): void {
  const by = H - 52;
  ctx.fillStyle = 'rgba(9, 13, 20, 0.88)';
  ctx.fillRect(6, by, 134, 48);
  ctx.strokeStyle = useHdStyle ? '#fde047' : '#64748b';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(6.5, by + 0.5, 133, 47);

  ctx.textAlign = 'center';
  ctx.font = 'bold 6.5px monospace';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('8-BIT GRATIS', 38, by + 9);
  ctx.fillStyle = '#fde047';
  ctx.fillText('SKIN 2D HD ★', 102, by + 9);

  const sample: RenderablePlayer = {
    x: 38,
    y: by + 44,
    z: 0,
    facing: 1,
    state: 'run',
    animTime: t,
    isCaptain: false,
    isUserTeam: true,
    isKeeper: false,
    hasBall: false,
    flashTimer: 0,
    hp: 100,
    maxHp: 100,
    koTimer: 0,
    koMaxDuration: 4,
    cosmetics: shooter.cosmetics,
  };
  const pixelSample: RenderablePlayer = {
    ...sample,
    cosmetics: { ...shooter.cosmetics, skinStyle: '8bit' },
  };
  ctx.imageSmoothingEnabled = false;
  drawLayeredPlayer(ctx, pixelSample, 0, 0);

  const hdSample: RenderablePlayer = {
    ...sample,
    x: 102,
    cosmetics: { ...shooter.cosmetics, skinStyle: 'hd' },
  };
  ctx.imageSmoothingEnabled = true;
  drawLayeredPlayer(ctx, hdSample, 0, 0);
}

/**
 * Jugador en estilo 2D HD con curvas suaves, sombreado, reflejos y textura (Skin de Tienda!)
 */
export function drawHdPlayer(ctx: CanvasRenderingContext2D, p: RenderablePlayer, hasAura: boolean): void {
  const c: PlayerCosmetics = p.cosmetics;
  const sx = p.x;
  const sy = p.y;
  const drawY = sy - p.z;

  // Sombra suave elíptica
  ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
  ctx.beginPath();
  ctx.ellipse(sx, sy, p.state === 'ko' ? 9 : 7, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Aura brillante para Skin Legendario (Capitán)
  if (hasAura && p.state !== 'ko') {
    const grad = ctx.createRadialGradient(sx, drawY - 14, 3, sx, drawY - 14, 18);
    grad.addColorStop(0, 'rgba(250, 204, 21, 0.38)');
    grad.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sx, drawY - 14, 18, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(sx, drawY);
  if (p.facing < 0) ctx.scale(-1, 1);

  if (p.state === 'ko') {
    // KO 2D HD completo: piernas, guayos, pantaloneta, brazos, manos/guantes, pelo y ojos brotados!
    const airborne = p.z > 2;
    const flail = airborne ? Math.sin(p.animTime * 20) * 3.2 : 0;
    const handCol = p.isKeeper ? '#f8fafc' : c.skin;

    ctx.rotate(airborne ? -0.34 : 0);

    // Pierna trasera (media + guayo) pateando al aire
    ctx.save();
    ctx.translate(-11, -6.5);
    ctx.rotate(airborne ? -0.35 + flail * 0.14 : -0.18);
    roundRect(ctx, -6, -1.6, 5.5, 3.2, 1.3, c.socksColor, '#0f172a', 0.9);
    roundRect(ctx, -9.2, -2.0, 4.4, 3.8, 1.4, c.bootsColor, '#0f172a', 0.95);
    ctx.restore();

    // Brazo trasero (manga + antebrazo + mano/guante) agitado arriba
    ctx.save();
    ctx.translate(1.5, -8.5);
    ctx.rotate(airborne ? -1.15 - flail * 0.15 : -0.65);
    roundRect(ctx, -1.6, -4.6, 3.4, 4.2, 1.3, c.jerseyPrimary, '#0f172a', 0.95);
    roundRect(ctx, -1.5, -8.4, 3.0, 4.4, 1.3, c.skin, '#0f172a', 0.9);
    ctx.fillStyle = handCol;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(0, -9.2, p.isKeeper ? 2.4 : 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Pantaloneta
    roundRect(ctx, -12.5, -8.5, 7.2, 6.8, 2.2, c.shortsColor, '#0f172a', 1.1);

    // Pierna delantera (media + guayo)
    ctx.save();
    ctx.translate(-10.5, -3.2);
    ctx.rotate(airborne ? 0.35 - flail * 0.14 : 0.15);
    roundRect(ctx, -6, -1.6, 5.5, 3.2, 1.3, c.socksColor, '#0f172a', 0.9);
    roundRect(ctx, -9.2, -2.0, 4.4, 3.8, 1.4, c.bootsColor, '#0f172a', 0.95);
    ctx.restore();

    // Torso / Camiseta con brillo 2D HD + franja deportiva
    const jKoGrad = ctx.createLinearGradient(-6, -10, 5, -1);
    jKoGrad.addColorStop(0, '#ffffff');
    jKoGrad.addColorStop(0.28, c.jerseyPrimary);
    jKoGrad.addColorStop(1, c.jerseyPrimary);
    roundRect(ctx, -6.5, -9.2, 11.5, 7.6, 2.8, jKoGrad, '#0f172a', 1.2);
    ctx.fillStyle = c.jerseyAccent;
    ctx.fillRect(-2.2, -8.4, 2.5, 6.0);

    // Brazo delantero (manga + antebrazo + mano/guante)
    ctx.save();
    ctx.translate(1.2, -2.2);
    ctx.rotate(airborne ? 0.95 + flail * 0.15 : 0.42);
    roundRect(ctx, -1.6, 0, 3.4, 4.0, 1.3, c.jerseyPrimary, '#0f172a', 0.95);
    roundRect(ctx, -1.5, 3.4, 3.0, 4.2, 1.3, c.skin, '#0f172a', 0.9);
    ctx.fillStyle = handCol;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(0, 8.2, p.isKeeper ? 2.4 : 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Cabeza con sombreado facial suave
    const skinKoGrad = ctx.createRadialGradient(11, -9, 1, 9.5, -7, 7);
    skinKoGrad.addColorStop(0, '#fff7ed');
    skinKoGrad.addColorStop(0.35, c.skin);
    skinKoGrad.addColorStop(1, c.skin);
    ctx.fillStyle = skinKoGrad;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(9.5, -7, 6.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pelo 2D HD en la parte superior/trasera de la cabeza
    if (c.hairStyle !== 'bald') {
      ctx.fillStyle = c.hairColor;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 0.95;
      ctx.beginPath();
      ctx.arc(10.8, -7.2, 6.1, -0.55 * Math.PI, 0.48 * Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Ojos brotados gigantes HD con temblor cómico!
    const jitter = Math.sin(p.animTime * 42) * 0.45;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(8.2, -10.8, 3.1, 0, Math.PI * 2);
    ctx.arc(12.0, -10.2, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(8.5 + jitter, -10.8, 1.15, 0, Math.PI * 2);
    ctx.arc(12.3 + jitter, -10.2, 1.05, 0, Math.PI * 2);
    ctx.fill();

    // Boca abierta gritando de susto
    ctx.fillStyle = '#991b1b';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.ellipse(7.8, -4.6, 2.4, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Estrellitas doradas girando alrededor de la cabeza cuando cae KO
    if (!airborne) {
      const starA = p.animTime * 8;
      for (let i = 0; i < 3; i++) {
        const a = starA + (i * Math.PI * 2) / 3;
        const stx = 9.5 + Math.cos(a) * 7.5;
        const sty = -16.2 + Math.sin(a) * 2.6;
        ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#ffffff';
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.arc(stx, sty, 1.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.restore();
    return;
  }

  const stride = p.state === 'run' ? Math.sin(p.animTime * 11) * 3 : 0;
  const armSwing = p.state === 'run' ? Math.sin(p.animTime * 11) * 2.4 : 0;
  const bounce = p.state === 'run' ? Math.abs(Math.sin(p.animTime * 11)) * 1.4 : 0;

  // Piernas + guayos con reflejo
  roundRect(ctx, -4 - stride, -6, 3.5, 4.5, 1.5, c.socksColor, '#0f172a', 0.9);
  roundRect(ctx, -4.5 - stride, -3, 5, 3, 1.4, c.bootsColor, '#0f172a', 0.9);
  roundRect(ctx, 1 + stride, -6, 3.5, 4.5, 1.5, c.socksColor, '#0f172a', 0.9);
  roundRect(ctx, 1 + stride, -3, 5, 3, 1.4, c.bootsColor, '#0f172a', 0.9);

  // Brazo trasero (manga + antebrazo/puño)
  roundRect(ctx, -9.2 - armSwing * 0.6, -16.8 - bounce, 3.6, 3.8, 1.4, c.jerseyPrimary, '#0f172a', 1);
  roundRect(ctx, -9.5 - armSwing, -13.6 - bounce, 3.2, 4.0, 1.4, c.skin, '#0f172a', 1);

  // Pantaloneta con sombra
  roundRect(ctx, -5.5, -11 - bounce, 11, 6, 2, c.shortsColor, '#0f172a', 1.1);

  // Camiseta con degradado + brillo textil 2D HD!
  const jGrad = ctx.createLinearGradient(-6, -18 - bounce, 6, -10 - bounce);
  jGrad.addColorStop(0, '#ffffff');
  jGrad.addColorStop(0.25, c.jerseyPrimary);
  jGrad.addColorStop(1, c.jerseyPrimary);
  roundRect(ctx, -6.5, -17.5 - bounce, 13, 8, 3, jGrad, '#0f172a', 1.2);
  // Franja deportiva
  ctx.fillStyle = c.jerseyAccent;
  ctx.fillRect(-5.5, -14 - bounce, 11, 2.2);

  // Brazo delantero (manga + antebrazo/puño balanceándose!)
  roundRect(ctx, 5.6 + armSwing * 0.6, -16.8 - bounce, 3.6, 3.8, 1.4, c.jerseyPrimary, '#0f172a', 1);
  roundRect(ctx, 6.2 + armSwing, -13.6 - bounce, 3.2, 4.0, 1.4, c.skin, '#0f172a', 1);

  // Cabeza redondeada con sombreado facial suave
  const headY = -22.5 - bounce;
  const skinGrad = ctx.createRadialGradient(2, headY - 2, 1, 0, headY, 8);
  skinGrad.addColorStop(0, '#fff7ed');
  skinGrad.addColorStop(0.35, c.skin);
  skinGrad.addColorStop(1, c.skin);
  ctx.fillStyle = skinGrad;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, headY, 6.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Ojos estilo anime-arcade con brillito blanco
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(1.5, headY - 0.5, 1.8, 2.1, 0, 0, Math.PI * 2);
  ctx.ellipse(4.6, headY - 0.5, 1.4, 2.0, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(2.0, headY - 0.3, 1.0, 0, Math.PI * 2);
  ctx.arc(4.9, headY - 0.3, 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(1.5, headY - 1.2, 0.7, 0.7);

  // Barba 2D HD (si tiene!)
  if (c.beard !== 'none') {
    ctx.fillStyle = c.hairColor;
    if (c.beard === 'full') {
      ctx.beginPath();
      ctx.arc(0.5, headY + 1.4, 5.4, 0.15 * Math.PI, 0.9 * Math.PI);
      ctx.fill();
    } else if (c.beard === 'goatee') {
      roundRect(ctx, 0.6, headY + 2.4, 4.2, 3.2, 1.2, c.hairColor, '#0f172a', 0.5);
    } else if (c.beard === 'stubble') {
      ctx.globalAlpha = 0.4;
      ctx.beginPath();
      ctx.arc(0.5, headY + 1.6, 5.2, 0.2 * Math.PI, 0.85 * Math.PI);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  // Boca
  ctx.fillStyle = '#451a03';
  ctx.fillRect(1.8, headY + 2.8, 2.6, 1);

  // Peinado 2D HD relleno según el estilo del jugador
  if (c.hairStyle === 'bald') {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(-1.5, headY - 3.6, 2.2, 1.0, -0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (c.hairStyle === 'receding') {
    // Entradas marcadas (estilo Dayro!)
    ctx.fillStyle = c.hairColor;
    ctx.beginPath();
    ctx.arc(-2.4, headY - 2.2, 4.5, Math.PI * 0.75, Math.PI * 1.72);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(1.2, headY - 4.5, 2.2, 1.1);
  } else {
    ctx.fillStyle = c.hairColor;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(-0.3, headY - 1.4, 6.4, Math.PI * 0.92, Math.PI * 2.04);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (c.hairStyle === 'spiky' || c.hairStyle === 'mohawk') {
      ctx.beginPath();
      ctx.moveTo(-4, headY - 6.2);
      ctx.lineTo(-1, headY - 9.8);
      ctx.lineTo(1.5, headY - 6.5);
      ctx.lineTo(4.2, headY - 8.6);
      ctx.lineTo(5.2, headY - 5.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Banda de capitán con reflejo
  if (c.accessory === 'headband') {
    roundRect(ctx, -6.2, headY - 3.6, 12.4, 2.3, 1, c.accessoryColor, '#0f172a', 0.8);
    // Colitas ondeando
    const wave = Math.sin(t * 14) * 1.5;
    ctx.strokeStyle = c.accessoryColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-6, headY - 2.5);
    ctx.quadraticCurveTo(-9, headY - 3 + wave, -12, headY - 1.5 + wave);
    ctx.stroke();
  }

  ctx.restore();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string | CanvasGradient,
  stroke: string,
  lineWidth: number
): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

/** Súper Tiros en estilo 2D HD con glow, degradados y curvas limpias */
function drawHdSuperBall(): void {
  const bx = ball.x;
  const by = ball.y;
  const bz = ball.z;
  const drawY = by - bz;

  if (
    currentShot === 'classic' ||
    currentShot === 'fire' ||
    currentShot === 'kame' ||
    currentShot === 'destructodisc' ||
    currentShot === 'spiralbeam' ||
    currentShot === 'purpleflame' ||
    currentShot === 'rock' ||
    currentShot === 'leaf' ||
    currentShot === 'wind' ||
    currentShot === 'water' ||
    currentShot === 'eagle' ||
    currentShot === 'mole' ||
    currentShot === 'prism'
  ) {
    drawBall(
      ctx,
      {
        x: ball.x,
        y: ball.y,
        z: ball.z,
        vx: ball.vx || 235,
        spin: t * 14,
        superType: currentShot as SuperShotType,
        trail: ball.trail,
        originX: 92,
        originY: 132,
      },
      0,
      0
    );
    return;
  }

  if (currentShot === 'shark') {
    const chompOpen = Math.floor(performance.now() / 85) % 2 === 0;
    const jaw = chompOpen ? 5.5 : 1.5;

    // ¡Humedad de agua + olas espumosas abriéndose a los lados + aleta dorsal atrás en el agua!
    drawSharkWaterWake(ctx, bx, by, 1, t);

    ctx.save();
    ctx.translate(bx, drawY);

    // Aleta dorsal curva
    ctx.fillStyle = '#0284c7';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-14, -4);
    ctx.quadraticCurveTo(-12, -16, -6, -15);
    ctx.quadraticCurveTo(-7, -8, -4, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Boca interior roja
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.ellipse(4, 1, 10, jaw + 2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cabeza superior aerodinámica con degradado metálico azul
    const sGrad = ctx.createLinearGradient(-12, -12, 14, 2);
    sGrad.addColorStop(0, '#0369a1');
    sGrad.addColorStop(0.55, '#38bdf8');
    sGrad.addColorStop(1, '#bae6fd');
    ctx.fillStyle = sGrad;
    ctx.beginPath();
    ctx.moveTo(-13, 0);
    ctx.quadraticCurveTo(-10, -12, 4, -10);
    ctx.quadraticCurveTo(14, -8, 17, -1);
    ctx.lineTo(-2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dientes superiores grandes y afilados (triángulos blancos!)
    ctx.fillStyle = '#ffffff';
    for (let tx = 0; tx <= 12; tx += 4) {
      ctx.beginPath();
      ctx.moveTo(tx - 1, -0.5);
      ctx.lineTo(tx + 2.5, -0.5);
      ctx.lineTo(tx + 0.8, 3.8);
      ctx.closePath();
      ctx.fill();
    }

    // Mandíbula inferior articulada
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.moveTo(-10, 2 + jaw);
    ctx.quadraticCurveTo(4, 8 + jaw, 14, 2 + jaw);
    ctx.lineTo(0, 1 + jaw);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Dientes inferiores grandes apuntando arriba!
    ctx.fillStyle = '#ffffff';
    for (let tx = 1; tx <= 11; tx += 4) {
      ctx.beginPath();
      ctx.moveTo(tx - 1, 2 + jaw);
      ctx.lineTo(tx + 2.4, 2 + jaw);
      ctx.lineTo(tx + 0.7, -2 + jaw);
      ctx.closePath();
      ctx.fill();
    }

    // Ojo feroz con brillo
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.ellipse(4, -5.5, 2.6, 1.8, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(4.8, -5.5, 1.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    return;
  }

  if (currentShot === 'rubik') {
    // Cubo de Rubik 3x3 girando con colores vivos!
    const colors = ['#ef4444', '#3b82f6', '#facc15', '#22c55e', '#f97316', '#ffffff'];
    const shift = Math.floor(t * 9);
    ctx.save();
    ctx.translate(bx, drawY);
    ctx.rotate(t * 7);
    const cell = 5;
    const total = cell * 3;
    const half = total / 2;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-half - 1.5, -half - 1.5, total + 3, total + 3);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        ctx.fillStyle = colors[(row * 3 + col + shift) % colors.length];
        ctx.fillRect(-half + col * cell + 0.5, -half + row * cell + 0.5, cell - 1, cell - 1);
      }
    }
    ctx.restore();
    return;
  }

  if (
    currentShot === 'meteor' ||
    currentShot === 'lightning' ||
    currentShot === 'thunder' ||
    currentShot === 'beer' ||
    currentShot === 'bowling' ||
    currentShot === 'tornado' ||
    currentShot === 'freeze' ||
    currentShot === 'bomb' ||
    currentShot === 'rocket' ||
    currentShot === 'dragon' ||
    currentShot === 'rhino' ||
    currentShot === 'trex' ||
    currentShot === 'unicorn' ||
    currentShot === 'phoenix' ||
    currentShot === 'octopus' ||
    currentShot === 'ufo' ||
    currentShot === 'disco' ||
    currentShot === 'portal' ||
    currentShot === 'bees' ||
    currentShot === 'cactus'
  ) {
    drawBall(
      ctx,
      {
        x: bx,
        y: by,
        z: bz,
        vx: ball.vx,
        spin: t * 8,
        superType: currentShot as SuperShotType,
        superTimer: shotTime,
        portalUsed,
        trail: ball.trail,
      },
      0,
      0
    );
    return;
  }

  if (currentShot === 'heart') {
    const pulse = 1 + Math.sin(t * 20) * 0.16;
    for (let i = 0; i < ball.trail.length; i += 2) {
      const pt = ball.trail[i];
      const a = (i + 1) / (ball.trail.length + 1);
      ctx.globalAlpha = a * 0.75;
      drawHeartShape(ctx, pt.x, pt.y - pt.z, 4 * a, i % 4 === 0 ? '#f472b6' : '#fde047');
    }
    ctx.globalAlpha = 1;
    const hGrad = ctx.createRadialGradient(bx, drawY, 3, bx, drawY, 20);
    hGrad.addColorStop(0, 'rgba(244, 114, 182, 0.7)');
    hGrad.addColorStop(1, 'rgba(244, 114, 182, 0)');
    ctx.fillStyle = hGrad;
    ctx.beginPath();
    ctx.arc(bx, drawY, 20, 0, Math.PI * 2);
    ctx.fill();
    drawHeartShape(ctx, bx, drawY, 11 * pulse, '#ec4899', '#ffffff');
    return;
  }

  if (currentShot === 'blackhole') {
    const absorbing = blackholeAbsorb > 0;
    const absorbProg = absorbing ? 1 - blackholeAbsorb / 2.95 : 0; // 0 -> 1 en ~3s!
    // Durante la absorción: crece GIGANTE hasta 72px succionando toda el área ~2.3s, luego implosiona a 0!
    const outerR = absorbing
      ? absorbProg < 0.78
        ? 18 + (absorbProg / 0.78) * 54
        : Math.max(2, 72 * (1 - (absorbProg - 0.78) / 0.22))
      : 18;

    const bhGrad = ctx.createRadialGradient(bx, drawY, 2, bx, drawY, outerR);
    bhGrad.addColorStop(0, '#000000');
    bhGrad.addColorStop(0.55, '#581c87');
    bhGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = bhGrad;
    ctx.beginPath();
    ctx.arc(bx, drawY, outerR, 0, Math.PI * 2);
    ctx.fill();

    // Brazos espirales de luz entrando hacia el centro del agujero negro!
    ctx.save();
    ctx.translate(bx, drawY);
    const armCount = absorbing ? 8 : 4;
    for (let i = 0; i < armCount; i++) {
      const a0 = t * (absorbing ? 14 : 8) + (i * Math.PI * 2) / armCount;
      const startR = outerR * (absorbing ? 1.15 : 0.85);
      ctx.strokeStyle = i % 2 === 0 ? '#e9d5ff' : '#a855f7';
      ctx.lineWidth = absorbing ? 1.8 : 1.3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a0) * startR, Math.sin(a0) * startR);
      ctx.quadraticCurveTo(
        Math.cos(a0 + 0.7) * (startR * 0.45),
        Math.sin(a0 + 0.7) * (startR * 0.45),
        0,
        0
      );
      ctx.stroke();
    }
    // Núcleo negro absoluto + destello blanco de singularidad al implosionar
    ctx.fillStyle = absorbProg > 0.82 ? '#ffffff' : '#000000';
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(2, outerR * 0.34), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (currentShot === 'mirage') {
    // 3 espejismos GRANDES (radio 10.5px) abriéndose; el real cambia de carril al golpear cada defensa!
    const centerY = 132 - bz;
    for (const lane of [-1, 0, 1] as const) {
      const ly = centerY + lane * mirageSpread;
      const isReal = lane === mirageRealLane;
      ctx.save();
      ctx.globalAlpha = isReal ? 0.98 : 0.62;
      const mGrad = ctx.createRadialGradient(bx - 2, ly - 2, 2, bx, ly, 12);
      mGrad.addColorStop(0, '#ffffff');
      mGrad.addColorStop(0.45, '#f472b6');
      mGrad.addColorStop(1, 'rgba(168, 85, 247, 0.25)');
      ctx.fillStyle = mGrad;
      ctx.beginPath();
      ctx.arc(bx, ly, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isReal ? '#fde047' : '#f9a8d4';
      ctx.lineWidth = isReal ? 2 : 1.4;
      ctx.stroke();
      ctx.restore();
    }
    return;
  }

  // Estela suave brillante
  const spec = SHOTS.find((s) => s.id === currentShot)!;
  for (let i = 0; i < ball.trail.length; i++) {
    const pt = ball.trail[i];
    const a = (i + 1) / (ball.trail.length + 1);
    ctx.globalAlpha = a * 0.55;
    ctx.fillStyle = spec.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y - pt.z, 6 * a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Esfera 2D HD con glow y reflejo especular
  const r = 5.5;
  ctx.save();
  const glowColor = SHOTS.find((s) => s.id === currentShot)!.color;
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 12;
  const bGrad = ctx.createRadialGradient(bx - 2, drawY - 2, 1, bx, drawY, r);
  bGrad.addColorStop(0, '#ffffff');
  bGrad.addColorStop(0.45, glowColor);
  bGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = bGrad;
  ctx.beginPath();
  ctx.arc(bx, drawY, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Botones de Súper Tiros
SHOTS.forEach((shot) => {
  const btn = document.createElement('button');
  btn.className = `shot-btn${shot.id === currentShot ? ' selected' : ''}`;
  btn.innerHTML = `<div class="title">${shot.emoji} ${shot.name}</div><div class="sub">${shot.short}</div>`;
  btn.addEventListener('click', () => {
    currentShot = shot.id;
    titleEl.textContent = `${shot.emoji} ${shot.name}`;
    detailEl.textContent = shot.detail;
    document.querySelectorAll('.shot-btn').forEach((b) => b.classList.remove('selected'));
    btn.classList.add('selected');
    resetSim();
  });
  gridEl.appendChild(btn);
});

const style8Btn = document.getElementById('style-8bit')!;
const styleHdBtn = document.getElementById('style-hd')!;
style8Btn.addEventListener('click', () => {
  useHdStyle = false;
  style8Btn.classList.add('active');
  styleHdBtn.classList.remove('hd-active');
  resetSim();
});
styleHdBtn.addEventListener('click', () => {
  useHdStyle = true;
  styleHdBtn.classList.add('hd-active');
  style8Btn.classList.remove('active');
  resetSim();
});

const defBtns = [
  { id: 'def-0', count: 0 },
  { id: 'def-2', count: 2 },
  { id: 'def-3', count: 3 },
];
defBtns.forEach(({ id, count }) => {
  const b = document.getElementById(id)!;
  b.addEventListener('click', () => {
    defenderCount = count;
    defBtns.forEach((x) => document.getElementById(x.id)!.classList.remove('active'));
    b.classList.add('active');
    resetSim();
  });
});

document.getElementById('btn-fire')!.addEventListener('click', resetSim);

resetSim();

let last = performance.now();
let rafId = 0;
function loop(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  rafId = requestAnimationFrame(loop);
}
rafId = requestAnimationFrame(loop);

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    cancelAnimationFrame(rafId);
  });
}
