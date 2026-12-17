# Servidor de Tactics Arena en línea

Node sin dependencias. Salas con código corto, estado compartido por
polling y turnos/acciones validados en el servidor con la misma lógica
del juego (`game.js`, copia de `../app/assets/game.js`).

## Probar

    node test.js     # lógica + colección + servidor (18 pruebas)
    node server.js   # escucha en PORT (3000 por defecto)

## Desplegar gratis (Render, igual que SaborEs en Ruta)

1. Crear cuenta gratis en Render con el correo de Luis.
2. Nuevo Web Service desde esta carpeta `server/` (ya trae `render.yaml`).
3. Render da una URL pública tipo `https://tactics-arena.onrender.com`.
4. Pegar esa URL en la app, modo En línea, y crear/unirse a una sala.

Notas honestas: en el plan gratis el servidor se duerme sin uso (la
primera conexión tarda ~1 minuto) y salas y cuentas viven en memoria,
así que si el servidor reinicia, las partidas en curso se pierden y
cada app vuelve a sincronizar su cuenta al abrirse (la lista de
registrados se repuebla conforme cada quien abre la app; un regalo
aplicado justo antes de un reinicio, sin que el otro abra la app,
se puede perder).

## Cuentas sincronizadas y panel super (v8.20)
- Al crear cuenta, entrar o abrir la app con sesión guardada, la
  cuenta se sincroniza: `POST /api/cuenta/sincronizar` (registra la
  cuenta local si aún no estaba, sin pedir la contraseña otra vez) y
  registro/login guardan también la colección (oro, diamantes, piezas).
- `GET /api/admin/usuarios?token=…` (solo super) lista TODOS los
  registrados; `POST /api/admin/ajustar|pieza|piezas|gold` da o quita
  diamantes/oro, activa piezas y Gold a distancia. Le llega a cada
  quien al abrir la app: si el servidor va adelante en revisión, su
  colección manda en saldos y se fusionan desbloqueadas/estadísticas.

## Tipos de sala (v2.0)
- `POST /api/rooms` acepta `tipoJuego`: `normal` (10 vs 10), `rapida`
  (6 vs 6, reloj 30s, límite 40 rondas) y `porTiempo`, más `temporizador`
  en segundos (0, 15 bullet, 60 rápida, 90 o 86400 diaria).
- Flujo: crear sala → el rival se une (`deploying`) → cada jugador envía
  `POST /api/rooms/:code/deploy` con su despliegue en su zona → cuando
  ambos están listos empieza la batalla (`playing`), primer turno al azar.
- La revancha (`restart`) vuelve a la fase de despliegue.

## Super usuario y Google/Facebook (v2.6)
- El correo luisr.carmona@gmail.com queda super usuario en el servidor
  (registro, login por correo/teléfono o Google), con switch a usuario
  normal en la app. Sin botón de admin ni PIN.
- Google/Facebook reales: define en Render GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET, FACEBOOK_APP_ID, FACEBOOK_APP_SECRET y PUBLIC_URL
  (URL pública HTTPS). Rutas: /auth/google, /auth/facebook, callbacks y
  POST /api/auth/oauth/exchange con el código corto. Sin credenciales
  responden 501 no_configurado y la app lo explica sin fingir acceso.
