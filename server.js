// Servidor de Tactics Arena en línea: salas con código, turnos validados.
// Node sin dependencias. La colección de piezas especiales vive en el
// teléfono de cada jugador; el servidor valida equipo (10/6 piezas con
// límites de repetición por clase), el
// despliegue de cada jugador en su zona y que cada acción sea legal.
// La batalla empieza cuando ambos enviaron su despliegue.
'use strict';
const http = require('http');
const crypto = require('crypto');
const G = require('./game.js');

const PORT = process.env.PORT || 3000;
const salas = new Map(); // code -> {code, jugadores:[{nombre,token,equipo}], state, version, status}
const cuentas = new Map(); // usuario -> {nombre, avatar, sal, hash}
const sesiones = new Map(); // hash(token) -> usuario
function hashToken(t) { return crypto.createHash('sha256').update(String(t)).digest('hex'); }
function hashClave(clave, sal) {
  return crypto.scryptSync(String(clave), sal, 32).toString('hex');
}
function vistaCuenta(u) {
  const c = cuentas.get(u);
  return c ? { usuario: u, nombre: c.nombre, avatar: c.avatar } : null;
}
function nuevaSesion(u) {
  const t = token();
  sesiones.set(hashToken(t), u);
  return t;
}

function codigoSala() {
  const letras = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let c = '';
  do {
    c = Array.from({ length: 5 }, () => letras[crypto.randomInt(letras.length)]).join('');
  } while (salas.has(c));
  return c;
}
function token() { return crypto.randomBytes(18).toString('hex'); }

function responder(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS'
  });
  res.end(body);
}
function leerBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (c) => { data += c; if (data.length > 100000) req.destroy(); });
    req.on('end', () => {
      try { resolve(JSON.parse(data || '{}')); } catch { resolve({}); }
    });
  });
}
function vistaSala(sala, tok) {
  const quien = tok ? jugadorPorToken(sala, tok) : null;
  return {
    code: sala.code, status: sala.status, version: sala.version,
    tipoJuego: sala.tipoJuego, temporizador: sala.temporizador,
    tamanoEquipo: sala.tamanoEquipo,
    jugadores: sala.jugadores.map((j) => ({
      nombre: j.nombre, avatar: j.avatar || null, equipo: j.equipo, listo: !!j.despliegue
    })),
    // Solo ves tu propio despliegue antes de la batalla (no el del rival)
    miDespliegue: quien ? (quien.jugador.despliegue || null) : null,
    chat: sala.chat || [],
    state: sala.state
  };
}
function jugadorPorToken(sala, tok) {
  const i = sala.jugadores.findIndex((j) => j.token === tok);
  return i < 0 ? null : { indice: i, jugador: sala.jugadores[i] };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const ruta = url.pathname;
  if (req.method === 'OPTIONS') return responder(res, 204, {});
  if (ruta === '/health') return responder(res, 200, { ok: true, salas: salas.size });
  if (ruta === '/') return responder(res, 200, { ok: true, juego: 'Tactics Arena' });

  // Cuentas opcionales en servidor (la app también funciona con cuenta local)
  if (req.method === 'POST' && (ruta === '/api/auth/register' || ruta === '/api/auth/login')) {
    const body = await leerBody(req);
    const usuario = String(body.usuario || '').trim().toLowerCase();
    const clave = String(body.clave || '');
    if (usuario.length < 3 || !/^[a-z0-9_.\-]+$/.test(usuario)) {
      return responder(res, 400, { error: 'Usuario no válido (mínimo 3, letras/números).' });
    }
    if (ruta.endsWith('register')) {
      if (clave.length < 6) return responder(res, 400, { error: 'La contraseña debe tener al menos 6 caracteres.' });
      if (cuentas.has(usuario)) return responder(res, 409, { error: 'Ese usuario ya existe.' });
      const sal = crypto.randomBytes(12).toString('hex');
      cuentas.set(usuario, {
        nombre: String(body.nombre || body.usuario).slice(0, 30),
        avatar: String(body.avatar || 'caballero').slice(0, 30),
        sal, hash: hashClave(clave, sal)
      });
      return responder(res, 201, Object.assign(vistaCuenta(usuario), { token: nuevaSesion(usuario) }));
    }
    const c = cuentas.get(usuario);
    if (!c || hashClave(clave, c.sal) !== c.hash) {
      return responder(res, 401, { error: 'Usuario o contraseña incorrectos.' });
    }
    if (body.avatar) c.avatar = String(body.avatar).slice(0, 30);
    if (body.nombre) c.nombre = String(body.nombre).slice(0, 30);
    return responder(res, 200, Object.assign(vistaCuenta(usuario), { token: nuevaSesion(usuario) }));
  }
  if (req.method === 'GET' && ruta === '/api/auth/me') {
    const u = sesiones.get(hashToken(url.searchParams.get('token') || ''));
    if (!u) return responder(res, 401, { error: 'Sesión no válida.' });
    return responder(res, 200, vistaCuenta(u));
  }

  // Crear sala
  if (req.method === 'POST' && ruta === '/api/rooms') {
    const body = await leerBody(req);
    const tipoJuego = ['normal', 'rapida', 'porTiempo'].includes(body.tipoJuego)
      ? body.tipoJuego : 'normal';
    const temporizador = [0, 15, 30, 60, 90, 86400].includes(body.temporizador)
      ? body.temporizador : (tipoJuego === 'rapida' ? 30 : 0);
    const tamanoEquipo = tipoJuego === 'rapida' ? 6 : 10;
    const errorCrear = G.errorEquipo(body.equipo, tamanoEquipo);
    if (errorCrear) return responder(res, 400, { error: errorCrear });
    const sala = {
      tipoJuego, temporizador, tamanoEquipo,
      code: codigoSala(), status: 'waiting', version: 1, state: null,
      chat: [{ nombre: 'Arena', texto: 'Sala creada. Esperando rival…' }],
      jugadores: [{ nombre: String(body.nombre || 'Jugador').slice(0, 30),
                    avatar: String(body.avatar || '').slice(0, 30) || null,
                    token: token(), equipo: body.equipo, despliegue: null }]
    };
    salas.set(sala.code, sala);
    return responder(res, 201, Object.assign(vistaSala(sala, sala.jugadores[0].token), { token: sala.jugadores[0].token, team: 0 }));
  }

  const m = ruta.match(/^\/api\/rooms\/([A-Z0-9]{5})(\/(join|state|action|restart|chat|deploy))?$/);
  if (!m) return responder(res, 404, { error: 'Ruta no encontrada.' });
  const sala = salas.get(m[1]);
  if (!sala) return responder(res, 404, { error: 'Sala no encontrada. Revisa el código.' });
  const accion = m[3];

  // Unirse
  if (req.method === 'POST' && accion === 'join') {
    const body = await leerBody(req);
    if (sala.jugadores.length >= 2) return responder(res, 409, { error: 'La sala ya está llena.' });
    const errorUnirse = G.errorEquipo(body.equipo, sala.tamanoEquipo);
    if (errorUnirse) return responder(res, 400, { error: errorUnirse });
    sala.jugadores.push({ nombre: String(body.nombre || 'Jugador').slice(0, 30),
                          avatar: String(body.avatar || '').slice(0, 30) || null,
                          token: token(), equipo: body.equipo, despliegue: null });
    sala.chat.push({ nombre: 'Arena', texto: sala.jugadores[1].nombre +
      ' se unió a la sala. Acomoden sus piezas: la batalla empieza cuando ambos estén listos.' });
    sala.status = 'deploying';
    sala.version++;
    return responder(res, 200, Object.assign(vistaSala(sala, sala.jugadores[1].token),
      { token: sala.jugadores[1].token, team: 1 }));
  }

  // Estado (polling)
  if (req.method === 'GET' && accion === 'state') {
    const tok = url.searchParams.get('token');
    if (!jugadorPorToken(sala, tok)) {
      return responder(res, 403, { error: 'Token no válido para esta sala.' });
    }
    return responder(res, 200, vistaSala(sala, tok));
  }

  // Despliegue de piezas: cada jugador acomoda en su zona; al estar
  // ambos listos empieza la batalla con esos despliegues.
  if (req.method === 'POST' && accion === 'deploy') {
    const body = await leerBody(req);
    const quien = jugadorPorToken(sala, body.token);
    if (!quien) return responder(res, 403, { error: 'Token no válido para esta sala.' });
    if (sala.jugadores.length < 2) {
      return responder(res, 409, { error: 'Espera a que se una tu rival para desplegar.' });
    }
    if (sala.status !== 'deploying') {
      return responder(res, 409, { error: 'La fase de despliegue ya terminó.' });
    }
    if (!G.despliegueValido(quien.jugador.equipo, body.despliegue, quien.indice, sala.tamanoEquipo)) {
      return responder(res, 400, { error: 'Despliegue no válido: las ' + sala.tamanoEquipo + ' piezas de tu equipo, ' +
        'sin repetir casilla y dentro de tu zona (filas ' +
        (quien.indice === 0 ? 'inferiores' : 'superiores') + ').' });
    }
    quien.jugador.despliegue = body.despliegue;
    sala.chat.push({ nombre: 'Arena', texto: quien.jugador.nombre + ' ya acomodó sus piezas. ✅' });
    if (sala.jugadores.every((j) => j.despliegue)) {
      sala.state = G.crearPartida(
        [sala.jugadores[0].equipo, sala.jugadores[1].equipo],
        [sala.jugadores[0].despliegue, sala.jugadores[1].despliegue],
        null, { tamano: sala.tamanoEquipo, primerJugador: 'azar',
                limiteTurnos: sala.tipoJuego === 'rapida' ? 40 : 80 });
      sala.status = 'playing';
      sala.chat.push({ nombre: 'Arena', texto: '¡Ambos listos! Comienza la batalla. ⚔' });
    }
    sala.version++;
    return responder(res, 200, vistaSala(sala, body.token));
  }

  // Acción de juego validada en servidor
  if (req.method === 'POST' && accion === 'action') {
    const body = await leerBody(req);
    const quien = jugadorPorToken(sala, body.token);
    if (!quien) return responder(res, 403, { error: 'Token no válido para esta sala.' });
    if (sala.status !== 'playing' || !sala.state) {
      return responder(res, 409, { error: 'La partida aún no empieza.' });
    }
    const r = G.aplicarAccion(sala.state, quien.indice, body.accion);
    if (!r.ok) return responder(res, 400, { error: r.error });
    sala.version++;
    if (sala.state.winner !== null) sala.status = 'finished';
    return responder(res, 200, vistaSala(sala, body.token));
  }

  // Chat de la sala (lobby)
  if (req.method === 'POST' && accion === 'chat') {
    const body = await leerBody(req);
    const quien = jugadorPorToken(sala, body.token);
    if (!quien) return responder(res, 403, { error: 'Token no válido para esta sala.' });
    const texto = String(body.texto || '').trim().slice(0, 200);
    if (!texto) return responder(res, 400, { error: 'Mensaje vacío.' });
    sala.chat.push({ nombre: quien.jugador.nombre, texto });
    if (sala.chat.length > 60) sala.chat = sala.chat.slice(-60);
    sala.version++;
    return responder(res, 200, vistaSala(sala, body.token));
  }

  // Revancha con los mismos equipos
  if (req.method === 'POST' && accion === 'restart') {
    const body = await leerBody(req);
    if (!jugadorPorToken(sala, body.token)) {
      return responder(res, 403, { error: 'Token no válido para esta sala.' });
    }
    if (sala.jugadores.length < 2) return responder(res, 409, { error: 'Falta el segundo jugador.' });
    sala.chat.push({ nombre: 'Arena', texto: 'Revancha: acomoden sus piezas otra vez.' });
    sala.jugadores.forEach((j) => { j.despliegue = null; });
    sala.state = null;
    sala.status = 'deploying';
    sala.version++;
    return responder(res, 200, vistaSala(sala, body.token));
  }

  return responder(res, 404, { error: 'Ruta no encontrada.' });
});

if (require.main === module) {
  server.listen(PORT, () => console.log('Tactics Arena servidor en puerto ' + PORT));
}
module.exports = server;
