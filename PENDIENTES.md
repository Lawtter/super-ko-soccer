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
- [ ] **✂️ Hornear cortes de cabello restantes (♂ y ♀):**
  - [x] **♂ Afro, Mohicano y Rastas (4/4 hojas c/u)** integrados y calibrados al píxel (`31.5px`).
  - [ ] **♂ Copete (`quiff`), Mullet y Entradas (`receding`) + ♀ Coleta, Largo, Dos Colas, Moño, Trenzas y Afro:** Pendientes por reinicio de cuota de generación de imágenes (~5h).

## 🚀 Fase 3 (Para mañana: Online Global + Empaquetado Android APK e iOS)
- [ ] **🌐 Multijugador Online Global (Internet, no solo Wi-Fi local):** Montar servidor WebSocket público (en el mismo servidor AWS Lightsail de LAW Inmo con Node.js + Nginx WSS `wss://www.lawinmo.com/soccer-ws`) con Matchmaking rápido, Salas por código de 4 dígitos, Rango/Elo y reconexión.
- [ ] **📱 Empaquetado nativo con Capacitor (Android `.apk` / `.aab` + proyecto Xcode para iOS):** Envolver exactamente este mismo juego (`dist/`) en Capacitor para generar el `.apk` de Android aquí en Windows y dejar listo el proyecto iOS (requiere Mac / Xcode o servicio cloud para firmar `.ipa` de iPhone).
- [ ] Guardado en la nube / sincronización de perfil, pagos reales de 💎 Diamantes (Google Play Billing / Apple IAP) y tienda.
- [ ] Desactivar botón QA `🧪 Probar Todo` en la Tienda antes de publicar en App Store / Google Play.
