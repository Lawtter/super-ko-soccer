# 📋 Pendientes de Desarrollo — Super KO Soccer

> [!IMPORTANT]
> **Reglas permanentes del proyecto (Memoria):**
> 1. **No subir a producción** hasta que Walter confirme explícitamente que todo está OK en local.
> 2. **Tamaño y proporción idénticos en todos los sprites:** Nunca integrar diseños de jugadores (`base`, `acciones`, `run8`, `hurricane8`) con cuerpos más pequeños o peinados sobredimensionados respecto al jugador parado normal; siempre verificar que la altura real del cuerpo (pies a cabeza) coincida al píxel entre parado, corriendo y acciones.
> 3. **Economía / Monetización de Diamantes (`💎`):** Los **💎 Diamantes** son moneda premium exclusiva de compra con dinero real en la tienda (no se regalan en misiones diarias ni recompensas gratuitas; las misiones y partidos premian con **⚽ Balones**).

## 🎨 Arte Chibi-Anime 2D HD (Nano Banana / Google Flow)
- [x] **Pose de Agarrón / Empujón (`shoulder` y `grabHold`):** Integrada en `player_chibi_actions_sheet.jpg`!
- [x] **Animación de la Batidora (`hurricane`):** Integrada en `player_chibi_actions_sheet.jpg` con giro 360° y estela de viento!
- [x] **Animación de Celebración de Gol (`celebrate`):** Integrada en `player_chibi_actions_sheet.jpg` saltando feliz con brazos arriba!
- [x] **Poses ilustradas extra en 2D HD:** Rodilla al suelo (`hurt`/`recover`), Chilena (`bicycle`) y Cabezazo en palomita (`header`) integradas!
- [x] **Sprite sheet Femenino (`♀`) base dedicado:** Integrada en `player_chibi_female_sheet.jpg` (6 poses con anatomía deportiva femenina natural y coleta alta)!
- [x] **Poses de acción Femeninas (`♀`):** Integrada en `player_chibi_female_actions_sheet.jpg` (Agarrón, Batidora, Celebración, Puño aéreo, Chilena y Cabezazo)!
- [x] **Ciclo de 8 cuadros corriendo para Femenino (`♀`):** Extraído de Google Flow e integrado en `player_chibi_female_run8.png`!
- [x] **Cortes de cabello variados y animados en 2D HD:** Bases calvas (`player_chibi_male_bald_sheet.jpg`, `player_chibi_female_bald_sheet.jpg`) + carreras/batidoras de 8 cuadros calvas + hojas de peinados ilustrados 2D HD (`hairstyles_male_sheet.jpg`, `hairstyles_female_sheet.jpg`) integradas.
- [x] **Solución de raíz — Auto-anclaje exacto del cráneo cuadro por cuadro (`Auto-Head Anchor`):** Implementado y verificado en navegador (`computeSheetHeadAnchors` en `ChibiSpriteSheet.ts`): escanea los píxeles reales de la coronilla y centro del cráneo en cada celda `(col, row)` al cargar las hojas calvas y ancla automáticamente todos los peinados y accesorios en barredoras, saltos, patadas, KO y los 8 cuadros de carrera.
- [x] **Videos / demos animadas en cada tarjeta de la Guía de Entrenamiento:** Mini demos animadas interactivas integradas dentro de cada tarjeta de la Guía (`Pateo Manual 360° + Recarga`, `Pase Manual y Centro Alto`, `Saltos y Esquive Corto`, `Barrida y Agarre Cargables`, `Batidora 360° + Orbes` y `Órdenes Tácticas en Cancha`).
- [ ] **Rostros, barbas y expresiones variadas en 2D HD:** Diferentes caras y expresiones (concentrado, celebrando, gritando, enamorado 💖, mareado 🍺, KO) para que cada jugador y avatar tenga personalidad única.
- [x] **Acabado / efecto pixelado 16-bit pulido (♂ y ♀):** Integrados `player_pixel_male_sheet.jpg` y `player_pixel_female_sheet.jpg` (Nano Banana SNES/GBA) para el estilo Retro Pixelado!

## ⚡ Nuevos Súper Tiros Pendientes
- [x] **🪨 Tiro Roca:** Peñasco giratorio con grietas ardientes + Mejora Nv.2 + SFX + demo.
- [x] **🍃 Tiro Hoja:** Torbellino de hojas verdes cortantes con curva + Mejora Nv.2 + SFX + demo.
- [x] **💨 Tiro Viento:** Ráfaga expansiva que empuja y aleja rivales + Mejora Nv.2 + SFX + demo.
- [x] **🌊 Tiro Agua:** Gran oleaje marino con espuma + Mejora Nv.2 + SFX + demo.
- [x] **🦅 Tiro Águila:** Águila en picada ultra veloz + Mejora Nv.2 + SFX + demo.
- [x] **🕳️ Tiro Topo:** Avanza bajo tierra hasta el arco y levanta por los aires a los rivales + Mejora Nv.2 + SFX + demo.
- [x] **🌈 Tiro Pantalla de Luz de Colores:** Muro prismático arcoíris deslumbrante + Mejora Nv.2 + SFX + demo.

## ⚽ Mecánicas y Jugabilidad
- [x] **Sistema híbrido de carga de Súper Tiro (golpes + `B` sostenido en espacios libres):** 3 cargas cada `2s` (`2s → 4s → 6s`) con desaceleración progresiva e indicador `⚡ 1/3 → 3/3` en Botón `B`.
- [x] **Salto corto con balón controlado:** Salto ágil sin frenar la corrida (`0.78×`) con cooldown de `4.5s` solo para esquivar golpes.

## 🔊 Audio y Configuración
- [x] **Menú de Sonido independiente:** Mezclador en el menú de pausa con 4 canales guardados en local (`🎵 Música`, `🔔 Efectos`, `💥 Golpes`, `⚡ Súper Tiros`).

## 🌟 Roadmap Pre-Online (Aprobado por Walter)
- [x] **⚡ Últimos 30 Segundos — Modo Hype:** Al faltar `30s` del 2do tiempo, el reloj brilla en rojo/dorado, suena alerta y la barra de Súper Tiro carga **+30% más rápido**.
- [x] **🏟️ Modo Entrenamiento Libre (Práctica):** Cancha sin reloj (`∞`) desde el Menú con tu capitán + 1 aliado + arquero rival y recarga rápida de Súper Tiro.
- [x] **🎯 Misiones Diarias y Logros (solo ⚽ Balones):** 3 retos diarios con recompensa en **⚽ Balones** + ajuste de economía para que **💎 Diamantes** queden exclusivos de compra con dinero real en la tienda.
- [x] **🎬 Cámara Lenta de Golazo + Estadísticas:** Breve cámara lenta (`0.65s`) al entrar un Súper Tiro en la red + conteo de Súper Tiros, Goles y KOs.
- [x] **💬 Emotes Rápidos en Partido:** Botón discreto `💬` con 4 reacciones rápidas (`🔥 ¡Golazo!`, `😎 GG`, `😂 ¡Uy!`, `👏 ¡Buena!`) flotando sobre el capitán.
- [x] **🪪 Perfil de Jugador + Sección de Logos/Escudos + Rango:** Botón `🪪 Perfil` con apodo editable, 12 escudos/logos seleccionables, estadísticas globales y rango competitivo (`Bronce → Plata → Oro → Platino → Leyenda`) listo para Online.
- [ ] **✂️ Hornear cortes de cabello, barbas, accesorios y trajes VIP (Nano Banana — al reiniciar cuota semanal):**
  - [x] **♂ 5/5 peinados masculinos de Tienda completos (`bald`, `afro`, `mohawk`, `dreads`, `receding`)** integrados y calibrados al píxel (`31.5px`).
  - [ ] **♀ Peinados femeninos restantes:** `female:long` (3/4 listas, solo falta `run8`) + `pigtails`, `bun`, `braids`, `female:afro` y `female:dreads`.
  - [ ] **🧔 Barbas horneadas en 2D HD:** barba corta/candado limpia + nueva **Barba Larga Vikinga**.
  - [ ] **🕶️ Accesorios de cabeza en 2D HD:** gafas mejoradas, **🏍️ Casco de Moto deportivo**, **👨‍🚀 Casco de Astronauta**, audífonos neón.
  - [ ] **🤖 Avatares de Equipo Completo VIP:** **🤖 Cyber-Robot estilo RoboCop** (transforma los 6 jugadores de tu equipo en robots) y **👨‍🚀 Equipo Astronautas**.

## 🏆 Sección de Logros (Offline + Online)
- [x] **Pantalla dedicada de Logros (dentro de `🪪 Perfil` → `🏆 Logros`):**
  - **Logros por Copa Mundial con cada selección:** ganar la Copa Mundial con Colombia, Argentina, Brasil, Alemania, etc. (1 logro por cada selección en `TEAMS`).
  - **Logros de hitos acumulados (Offline):** 50 / 500 / **5.000 agarrones**, barridas, KOs, goles, Súper Tiros y victorias.
  - **Logros equivalentes para modo Online:** victorias Online, 5.000 agarrones Online, barridas, goles, KOs y Súper Tiros Online, con barra de progreso y cobro en **⚽ Balones**.

## 🏟️ Club Propio Online (`3/3/3 → 5/5/5`)
- [x] **Progresión de estadísticas del Club Propio en Online:**
  - **Modo Offline:** mantiene las Selecciones Nacionales con sus estadísticas reales.
  - **Modo Online:** el jugador compite con su **Club Propio** arrancando parejo en **`3 / 3 / 3`** y subiendo automáticamente hasta **`5 / 5 / 5`** al fichar y alinear jugadores estrella en la Tienda.

## 🚀 Fase 3 (Online Global + MySQL + Apps Android/iOS + Pagos Reales)
- [x] **🗄️ Base de Datos MySQL (`server/schema.sql`, `server/db.mjs`) + Auth JWT + Guardado en la Nube + Top Mundial (`server/onlineServer.mjs`, `src/net/CloudAuthClient.ts`):** listos en local (`🪪 Perfil` → `☁️ Cuenta Online` y `🌍 Top Mundial`); solo falta configurar `DB_PASSWORD` en `server/.env` (local y Lightsail) y levantar con PM2 + Nginx.
- [x] **📱 Proyectos nativos Capacitor (`android/` e `ios/`):** generados y bloqueados nativamente en modo horizontal (`sensorLandscape` / `LandscapeLeft+Right`); listos para compilar `.apk`/`.aab` en Android Studio y `.ipa` en Xcode.
- [ ] Pagos reales de **💎 Diamantes** (Wompi/Stripe en Web, Google Play Billing en Android, Apple IAP en iOS).
- [ ] Desactivar botones QA (`🧪 Todo` y `🔄 Reset`) y dejar saldo inicial real (`50 ⚽` y `0 💎`) antes del lanzamiento público.
