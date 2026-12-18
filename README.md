# Tlachco del Quinto Sol (app Android)

Estrategia por turnos en la arena de obsidiana: dos casas mexicas se enfrentan en el tlachco de 109 casillas para encender el Fuego Nuevo. Arte y código propios
(emojis/formas/CSS), en español. Paquete `com.tacticsarena.app`,
minSdk 24, targetSdk 34, versión 1.0.

- `app/assets/index.html` — interfaz (menú, selección de equipo, colección, tablero).
- `app/assets/game.js` — lógica pura: tablero 8x8, una unidad por turno,
  7 clases básicas + 4 especiales, habilidades con enfriamiento, IA.
- `app/assets/coleccion.js` — piezas especiales bloqueadas que se ganan
  por retos/evento semanal; progreso en localStorage del teléfono.
- `server/` — servidor Node sin dependencias para el modo en línea
  (salas con código, polling, validación en servidor) con pruebas.
- `build.sh` — compila `~/workspace/your_files/TacticsArena.apk`
  reutilizando el SDK de `~/workspace/sabores-en-ruta/android-sdk`.

Compilar: `bash build.sh` · Probar: `cd server && node test.js`

## Versión 1.1
- Sprites propios en SVG estilo clásico (azul/rojo) para las 11 clases, en `app/assets/sprites.js`.
- Animaciones: idle, deslizamiento al mover, embestida cuerpo a cuerpo, proyectiles por clase
  (flecha, magia, fuego, veneno, hielo), daño con sacudida/flash/número flotante, curación,
  muerte con caída y efectos de habilidad (explosión, lluvia de fuego, aliento de dragón,
  congelar, maldición, terremoto).
- Sonidos propios con WebAudio y botón de silencio.
- Lobby clásico con arte propio: arena de piedra, estandartes azul/rojo, paneles de
  madera/piedra con bordes dorados, título fantasía, botones placa, héroes decorativos,
  selección de equipo integrada con tira de sprites, sala de espera con lista de jugadores
  (avatar + equipo), código de sala y chat de sala (endpoint `/chat` en el servidor).

## Versión 2.1
- Límites de repetición por clase según su habilidad (regla clásica): normal (10)
  Caballero 3; Explorador, Mago, Gólem, Asesino y Piromante 2; Clérigo, Encantadora
  y cada especial 1. Rápida (6): Caballero 2 y el resto 1. Conteos `n/máx` visibles
  al elegir y al acomodar, botones +/−, aviso al llegar al límite, quitar/intercambiar
  piezas individuales en despliegue, IA y servidor validan los mismos límites.
- Estilo visual chibi 3D tipo auto-battler mágico (diseños propios): personajes
  cabezones detallados con gradientes/brillos, retratos grandes en selección,
  colección e info, tablero isométrico con cuadrícula brillante y zonas por color,
  destellos al colocar, anillos de poder bajo especiales, partículas/explosiones
  de colores y números grandes de daño/crítico.

## Versión 2.2
Inicio tipo auto-battler mágico: splash con barra de carga y botón Entrar,
inicio de sesión local (registro/ingreso con hash, invitado, sesión persistente,
avatar de personaje; Gmail/Facebook honestos hasta tener servidor) y lobby de
espera con personaje chibi grande sobre plataforma con anillos, perfil/nivel/
ranking, monedas y gemas ganables jugando, recompensa diaria, marcos cosméticos,
noticias del evento semanal y botones grandes de modos. Servidor con cuentas
opcionales (/api/auth/register|login|me, scrypt + token) y avatar en sala.

## Versión 2.3
- Personajes inspirados en la mitología mexica con diseños chibi propios:
  Guerrero Jaguar, Guerrero Águila, Nahual de Tezcatlipoca, Ticitl de
  Xochiquetzal, Guardián de Piedra, Itzpapálotl, Xiuhtecuhtli y Xochipilli;
  especiales Quetzalcóatl, Mictecacíhuatl, Tláloc y Xólotl.
- Sprites/retratos temáticos (piel de jaguar, macuahuitl, chimalli, casco de
  águila, espejo de obsidiana, flores, serpiente emplumada, cara de calavera,
  anteojeras de Tláloc, xoloitzcuintle), habilidades renombradas y textos,
  tutorial y registro actualizados. Los ids internos no cambian: cuenta,
  colección, monedas y estadísticas se conservan.

## Versión 4.9
- Clases clásicas con función y arma visibles en la carta: caballero
  (Guerrero Jaguar, macuahuitl y escudo chimalli), explorador (Guerrero
  Águila, tiro largo), asesino (Itzpapálotl, ataque múltiple que hiere a
  los pegados), clérigo (Ticitl, misa de flores que cura), piromante
  (Xiuhtecuhtli, fuego en área), encantadora (Xochipilli, campo
  paralizante en área) y bruja de magia oscura (Mictecacíhuatl, espinas
  negras en línea recta).
- Torres Ward jugables y fijas: Altar de Barrera (protege aliados
  pegados −3 daño, bloquea avance y visión) y Altar del Relámpago
  (daño eléctrico a distancia, alcance 4).
- Bestias y gólems: Cipactli (dragón tirano), Quetzalcóatl (dragón
  mago), Xólotl (jinete de bestia), Ahuízotl de Carga (furgón),
  Chaneque de Humo (espíritu venenoso) y gólems de piedra, lodo,
  hielo/lluvia (Tláloc) y emboscada. Plantel de 19 unidades, diseños
  mexicas propios; ids anteriores intactos, datos conservados.

## Versión 8.25
- Batallas con movimiento según la función de cada campeón (Itzpapálotl
  gira, Xólotl/Ahuízotl cargan con estela, Quetzalcóatl vuela, gólems
  golpean pesado sacudiendo el tablero) y efecto especial propio para
  la habilidad de los 19 campeones, sobre el patrón real de casillas
  que golpea, con el nombre de la habilidad flotando sobre la arena.
- En su ficha, el personaje tiene movimiento como al seleccionar
  personaje en un juego de peleas: postura viva, entrada con destello
  y pose de ataque en ciclo.
- Cinemática nueva con personajes peleando en movimiento (caminan,
  giran, cargan, vuelan y usan sus habilidades) y arreglo de
  reproducción en Historia: la anterior iba en H.264 High 4:4:4
  (yuv444p), que el teléfono no decodifica; la nueva va en H.264
  Main yuv420p con faststart, botón grande ▶ y media sin gesto previo.

## Versión 8.27
- El personaje se mueve también en el visor grande (antes solo en
  la ficha y en la vista de ataque): postura viva que se balancea
  y cuadros en ciclo en Frente (camina y ataca), Lado (camina) y
  Ataque; en Espaldas se balancea. El marco del visor lleva el
  zoom/pan y la imagen la postura, sin pisarse.
- Efectos especiales realistas en ataques, habilidades y
  movimientos: destello, onda de choque, cortes, esquirlas,
  polvo al caminar y estela en proyectiles y cargas. El golpe
  por la espalda es el crítico: dorado, grande, con banner
  «¡CRÍTICO!» y sacudida; el daño normal se ve rojo y contenido.

## Versión 8.28
- En las fichas los personajes ya no se mueven mucho: solo quedan
  en posición defensiva, listos para pelear, respirando apenas en
  su guardia (la asesina agazapada, el gólem firme, el dragón
  flotando). Sin ciclo de caminar/atacar en ficha, galería ni visor.
- Vista 360° en juego: botón 360° que da la vuelta completa al
  mapa, además de arrastrar el fondo para orbitar e inclinar; al
  girar, cada personaje muestra frente, lado o espaldas.
- Movimientos más realistas según la línea de cada campeón:
  Itzpapálotl camina agazapada como cazando, el gólem pesado
  levantando polvo, Quetzalcóatl volando, Xólotl galopando, los
  de canto flotando y las torres pulsando; cada quien mira hacia
  donde camina en cada tramo y lleva su propio ritmo por casilla.
- Cinemática igual a la primera, solo con la voz del viejo
  nahual contando la historia (Luis confirmó: «hazlos ya»), con
  opción ⛶ Pantalla completa en el video (vista nativa completa
  en el WebView; atrás la cierra).
- Cada personaje tiene su propia voz y respuestas según lo que
  se le mande: seleccionar, mover, atacar, habilidad y defender,
  con tono y ritmo propios por línea.

## Versión 8.29
- Oportunidad solo al huir de un cuadro adyacente al enemigo,
  con tirada de ataque contra tirada de defensa (no siempre
  pega). Fases de movimiento, ataque y defensa confirmadas en
  pantalla y registro. Sin vista 360: el tablero se gira
  presionándolo y arrastrando; botones más chicos.
