# 📋 Pendientes de Desarrollo — Super KO Soccer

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
- [ ] **Videos / demos animadas en cada tarjeta de la Guía de Entrenamiento:** Agregar un mini video o demo interactiva animada dentro de cada punto de la Guía (`Pateo Manual 360° + Recarga`, `Pase Manual y Centro Alto`, `Saltos A/B → C`, `Doble Toque A/B`, `Batidora 360° + Orbes` y `Órdenes Tácticas en Cancha`) mostrando visualmente el gesto del dedo y el movimiento del muñeco.
- [ ] **Rostros, barbas y expresiones variadas en 2D HD:** Diferentes caras y expresiones (concentrado, celebrando, gritando, enamorado 💖, mareado 🍺, KO) para que cada jugador y avatar tenga personalidad única.
- [x] **Acabado / efecto pixelado 16-bit pulido (♂ y ♀):** Integrados `player_pixel_male_sheet.jpg` y `player_pixel_female_sheet.jpg` (Nano Banana SNES/GBA) para el estilo Retro Pixelado!

## 🚀 Fase 3 (Empaquetado y Publicación)
- [ ] Empaquetado nativo con **Capacitor** (`.apk` para Android + proyecto Xcode para iOS).
- [ ] Guardado en la nube / sincronización de perfil y tienda.
- [ ] Desactivar botón QA `🧪 Probar Todo` en la Tienda antes de publicar en App Store / Google Play.
