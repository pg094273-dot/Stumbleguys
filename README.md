# STUMBLE RUSH — Videojuego 3D Multiplataforma Offline

Videojuego 3D original de carreras, supervivencia y torneos inspirado en el género *party knockout*, diseñado para funcionar **100% sin internet** en **iPhone, iPad, Android móvil, Tablets, Android TV y Android TV Box**.

---

## Características Principales

- **Motor 3D y Físicas Reales**: Construido con **Three.js + TypeScript**, con gravedad, inercia, fricción diferenciada (normal, hielo, agua, cinta transportadora, trampolines), plataformas móviles y giratorias, obstáculos pendulares/barredores/esferas y colisiones entre jugadores.
- **13 Participantes en cada partida**: 1 jugador humano + **12 rivales de Inteligencia Artificial** independientes con navegación por puntos de control, detección de vacíos, evasión de obstáculos, caídas, recuperación y eliminaciones.
- **18 Mapas 3D Únicos y Jugables**:
  - **9 Carreras**: *Caos Giratorio, Montaña Loca, Hielo Resbaladizo, Túneles Mortales, Puentes Traicioneros, Aventura Acuática, Martillos Gigantes, Bolas Gigantes, Carrera Imposible*.
  - **9 Arenas de Supervivencia**: *El Suelo es Lava, Plataformas Desaparecidas, Arena de Bolas, Rodillos Giratorios, Caos sobre Hielo, Lluvia de Meteoritos, Islas Flotantes, Muros Destructores, Arena Extrema*.
- **3 Modalidades**: Carreras, Supervivencia y **Torneos** (3 rondas consecutivas eliminatorias hasta la gran final).
- **Personalización y Tienda Offline**: 30 personajes originales y más de 50 disfraces, sombreros, gafas, mochilas, colores y animaciones de celebración en 5 rarezas (*Común, Poco común, Raro, Épico, Legendario*).
- **Economía Rush Coins y Progresión**: Recompensas acumulables por participar (+10), clasificarse (+15), llegar a la final (+20), ganar (+40), completar torneo (+25) y récords (+10), guardadas localmente en **IndexedDB + localStorage**.
- **Audio Procedimental Offline**: Música de menú, música de partida y efectos de sonido generados mediante Web Audio API sin archivos externos.

---

## Controles por Dispositivo

### iPhone, iPad y Android Táctil
- **Joystick virtual izquierdo**: Moverse en 360°.
- **Mitad derecha de la pantalla**: Arrastrar para girar la cámara.
- **Botón SALTAR**: Saltar (y doble impulso en niveles compatibles).
- **Botón DESLIZAR**: Embestida/deslizamiento rápido.

### Android TV, Android TV Box y Mandos Bluetooth
- **Stick izquierdo / Cruceta (D-Pad)**: Moverse y navegar por todos los menús (con foco resaltado automático).
- **Stick derecho**: Controlar cámara.
- **Botón A (Cruz)**: Saltar / Aceptar en menús.
- **Botón B (Círculo)**: Deslizar / Volver en menús.
- **Botón Start**: Pausa.

### Teclado (PC / TV con teclado)
- `W A S D` o Flechas: Moverse / Navegar menús.
- `Espacio`: Saltar.
- `Shift` o `F`: Deslizar.
- `Q` / `E`: Girar cámara.
- `Esc` / `P`: Pausa.

---

## Instalar como PWA en iPhone y iPad (Sin App Store)

1. Abre la URL del juego desde **Safari** en tu iPhone o iPad (asegúrate de tener conexión solo la primera vez para descargar el caché).
2. Pulsa el icono **Compartir** (cuadrado con flecha hacia arriba).
3. Selecciona **Añadir a pantalla de inicio** (*Add to Home Screen*).
4. Abre **STUMBLE RUSH** desde el icono en tu pantalla de inicio.
5. Una vez cargada la primera vez, el **Service Worker** guarda todos los recursos en caché: podrás jugar en modo avión y sin internet.

---

## Generar e Instalar la APK en Android y Android TV / TV Box

Este proyecto incluye el paquete Android completo (`com.stumblerush.game`) con soporte `LEANBACK_LAUNCHER` para Android TV y un workflow automático en GitHub Actions.

### 1. Generar la APK desde GitHub Actions (sin instalar Android Studio)
1. Sube este repositorio a **GitHub**.
2. Ve a la pestaña **Actions** de tu repositorio.
3. Selecciona el workflow **Compilar APK Android - STUMBLE RUSH** y pulsa **Run workflow** (o haz `push` a `main`).
4. Cuando finalice, descarga el artefacto **`stumble-rush-apk`** que contiene `stumble-rush-debug.apk`.

### 2. Firmar APK Release (Opcional)
Para generar además `stumble-rush-release.apk` firmada, añade estos 4 secretos en *Settings > Secrets and variables > Actions* en GitHub:
- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

### 3. Instalar en Android Móvil, Tablet o Android TV / TV Box
- **En móvil/tablet**: Copia `stumble-rush-debug.apk` al dispositivo, ábrela y permite instalar orígenes desconocidos.
- **En Android TV / TV Box**:
  1. Copia la APK mediante memoria USB o aplicación de envío de archivos (por ejemplo *Send Files to TV*).
  2. Abre un explorador de archivos en el televisor e instala la APK (o instala por ADB con `adb install stumble-rush-debug.apk`).
  3. El juego aparecerá en el launcher de Android TV en modo horizontal y listo para usar con mando Bluetooth o el control remoto del TV.

---

## Cómo Actualizar el Juego desde GitHub

1. Realiza tus cambios en el código y haz `commit` + `push` a la rama `main`.
2. **Para PWA (iPhone/iPad/Web)**: El Service Worker (`autoUpdate`) descargará automáticamente la nueva versión la próxima vez que abras la app con conexión.
3. **Para Android APK**: GitHub Actions compilará automáticamente una nueva APK descargable tras cada `push`.
