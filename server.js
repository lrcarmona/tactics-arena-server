// Servidor de Tlachco del Quinto Sol en línea (v8.49): salas públicas en lista,
// salas privadas por código, matchmaking (Buscar partida) y turnos validados.
// Node sin dependencias. La colección de piezas especiales vive en el
// teléfono de cada jugador; el servidor valida equipo (10/6 piezas con
// límites de repetición por clase), el
// despliegue de cada jugador en su zona y que cada acción sea legal.
// La batalla empieza cuando ambos enviaron su despliegue.
// 8.20 (Luis): las cuentas se sincronizan con el servidor para que
// TODOS los registrados aparezcan en su panel super (su hermano y su
// amigo crearon su cuenta en su propio teléfono y no aparecían), y
// pueda darles diamantes/personajes a distancia. Cuentas y salas
// viven en memoria: si Render reinicia, cada app vuelve a sincronizar
// al abrirse y la lista se repuebla.
'use strict';
const http = require('http');
const crypto = require('crypto');
const G = require('./game.js');
const COL = require('./coleccion.js');

const PORT = process.env.PORT || 3000;
const salas = new Map(); // code -> {code, jugadores:[{nombre,token,equipo}], state, version, status}
const cuentas = new Map(); // usuario -> {nombre, avatar, correo, telefono, rol, sal, hash, oauth, coleccion, coleccionRev}
const sesiones = new Map(); // hash(token) -> usuario
const oauthCodigos = []; // {codigoHash, usuario, expira}
// Super usuario de Luis: su correo (también por Google) queda super con switch.
const CORREO_SUPER = 'luisr.carmona@gmail.com';
const TELEFONO_SUPER = '+527771996112';
function normalizarTelefono(t) {
  const d = String(t || '').replace(/[^0-9]/g, '');
  if (d.length === 10) return '+52' + d;
  if (d.length === 12 && d.startsWith('52')) return '+' + d;
  if (d.length === 13 && d.startsWith('521')) return '+52' + d.slice(3);
  return d ? '+' + d : '';
}
function rolPorIdentidad(correo, telefono, usuario) {
  return (String(correo || '').trim().toLowerCase() === CORREO_SUPER ||
    normalizarTelefono(telefono) === TELEFONO_SUPER ||
    String(usuario || '').trim().toLowerCase() === 'luis' &&
      String(correo || '').trim().toLowerCase() === CORREO_SUPER) ? 'super' : 'usuario';
}
function buscarCuentaServidor(identificador) {
  const id = String(identificador || '').trim().toLowerCase();
  if (cuentas.has(id)) return { usuario: id, cuenta: cuentas.get(id) };
  const tel = normalizarTelefono(identificador);
  for (const [u, c] of cuentas) {
    if (c.correo && c.correo.toLowerCase() === id) return { usuario: u, cuenta: c };
    if (c.telefono && tel && normalizarTelefono(c.telefono) === tel) {
      return { usuario: u, cuenta: c };
    }
  }
  return null;
}
function hashToken(t) { return crypto.createHash('sha256').update(String(t)).digest('hex'); }
function hashClave(clave, sal) {
  return crypto.scryptSync(String(clave), sal, 32).toString('hex');
}
function vistaCuenta(u) {
  const c = cuentas.get(u);
  return c ? { usuario: u, nombre: c.nombre, avatar: c.avatar,
    correo: c.correo || null, telefono: c.telefono || null,
    rol: c.rol || 'usuario' } : null;
}
function nuevaSesion(u) {
  const t = token();
  sesiones.set(hashToken(t), u);
  return t;
}
// 8.20: colección sincronizada de cada cuenta (oro, diamantes, piezas).
function sanitizarColeccion(entrada) {
  const base = COL.crearColeccion();
  if (!entrada || typeof entrada !== 'object') return base;
  const numericos = ['monedas','gemas','puntos','partidas','victorias',
    'derrotas','victoriasIA','victoriasDificil','sinPerder','racha',
    'mejorRacha','torneos','victoriasTemporada','ultimosPuntos'];
  numericos.forEach((k) => {
    if (entrada[k] !== undefined) {
      base[k] = Math.max(0, Math.min(1000000000,
        Math.round(+entrada[k]) || 0));
    }
  });
  base.gold = !!entrada.gold;
  ['desbloqueadas','desactivadas','cosmeticos'].forEach((k) => {
    if (Array.isArray(entrada[k])) {
      base[k] = Array.from(new Set(entrada[k]
        .filter((t) => typeof t === 'string' && t.length <= 40))).slice(0, 60);
    }
  });
  ['temporada','marco','ultimaRecompensa'].forEach((k) => {
    if (typeof entrada[k] === 'string') base[k] = entrada[k].slice(0, 40);
  });
  ['eventos','porModo','historialTemporadas','reinicioTemporada']
    .forEach((k) => {
      if (entrada[k] && typeof entrada[k] === 'object' &&
          JSON.stringify(entrada[k]).length <= 20000) base[k] = entrada[k];
    });
  COL.asegurarPuntos(base);
  return base;
}
function asegurarColeccionCuenta(c) {
  if (!c.coleccion) { c.coleccion = COL.crearColeccion(); c.coleccionRev = 0; }
  if (c.coleccionRev === undefined) c.coleccionRev = 0;
  return c;
}
function vistaCuentaCompleta(u) {
  const c = asegurarColeccionCuenta(cuentas.get(u));
  return Object.assign(vistaCuenta(u), {
    coleccion: c.coleccion, coleccionRev: c.coleccionRev,
    actualizadoEn: c.actualizadoEn || null, tieneClave: !!c.hash });
}
function usuarioPorTokenCuenta(tok) {
  const u = sesiones.get(hashToken(tok || ''));
  return u && cuentas.has(u) ? u : null;
}
function aplicarColeccionCliente(c, coleccionCliente, baseRev) {
  asegurarColeccionCuenta(c);
  if (coleccionCliente && typeof coleccionCliente === 'object') {
    // Si el servidor va adelante (regalos del super), se fusiona y el
    // servidor manda en saldos; si el cliente va al día, se acepta.
    c.coleccion = (+baseRev || 0) < c.coleccionRev
      ? COL.fusionarColecciones(c.coleccion, sanitizarColeccion(coleccionCliente))
      : sanitizarColeccion(coleccionCliente);
    c.coleccionRev++;
  }
  c.actualizadoEn = Date.now();
  return c;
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
    req.on('data', (c) => { data += c; if (data.length > 1200000) req.destroy(); }); // notas de voz
    req.on('end', () => {
      try { resolve(JSON.parse(data || '{}')); } catch { resolve({}); }
    });
  });
}
function vistaSala(sala, tok) {
  const quien = tok ? jugadorPorToken(sala, tok) : null;
  return {
    code: sala.code, status: sala.status, version: sala.version,
    nombreSala: sala.nombreSala || ('Tlachco de ' + sala.jugadores[0].nombre),
    publica: !!sala.publica,
    visibilidad: sala.publica ? 'publica' : 'privada',
    anfitrion: sala.jugadores[0].nombre,
    tipoJuego: sala.tipoJuego, temporizador: sala.temporizador,
    mapa: sala.mapa || 'abierto',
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
// Vista para la lista pública / info previa a unirse: sin token, sin
// equipo ni despliegue de nadie; solo lo que se ve en el lobby.
function vistaSalaPublica(sala, clienteId) {
  return {
    code: sala.code, status: sala.status,
    nombreSala: sala.nombreSala || ('Tlachco de ' + sala.jugadores[0].nombre),
    publica: !!sala.publica,
    visibilidad: sala.publica ? 'publica' : 'privada',
    anfitrion: sala.jugadores[0].nombre,
    avatarAnfitrion: sala.jugadores[0].avatar || null,
    mapa: sala.mapa || 'abierto',
    tipoJuego: sala.tipoJuego, temporizador: sala.temporizador,
    tamanoEquipo: sala.tamanoEquipo,
    jugadores: sala.jugadores.length,
    unible: sala.status === 'waiting' && sala.jugadores.length < 2,
    esMia: !!(clienteId && sala.jugadores[0].clienteId === clienteId),
    creadaEn: sala.creadaEn || null
  };
}
function datosSalaNueva(body) {
  const tipoJuego = ['normal', 'rapida', 'porTiempo'].includes(body.tipoJuego)
    ? body.tipoJuego : 'normal';
  const temporizador = [0, 15, 30, 60, 90, 86400].includes(body.temporizador)
    ? body.temporizador : (tipoJuego === 'rapida' ? 30 : 0);
  return { tipoJuego, temporizador, tamanoEquipo: tipoJuego === 'rapida' ? 6 : 10,
    mapa: G.mapaValido(body.mapa) };
}
function crearSala(body, datos, publica) {
  const nombre = String(body.nombre || 'Jugador').slice(0, 30);
  const sala = {
    tipoJuego: datos.tipoJuego, temporizador: datos.temporizador,
    tamanoEquipo: datos.tamanoEquipo, mapa: datos.mapa,
    nombreSala: String(body.nombreSala || ('Tlachco de ' + nombre)).trim().slice(0, 40) ||
      ('Tlachco de ' + nombre),
    publica: !!publica, creadaEn: Date.now(),
    code: codigoSala(), status: 'waiting', version: 1, state: null,
    chat: [{ nombre: 'Arena', texto: publica
      ? 'Sala pública creada. Esperando rival: cualquiera puede unirse desde la lista.'
      : 'Sala privada creada. Esperando rival con el código…' }],
    jugadores: [{ nombre,
                  avatar: String(body.avatar || '').slice(0, 30) || null,
                  clienteId: String(body.clienteId || '').slice(0, 60) || null,
                  token: token(), equipo: body.equipo, despliegue: null }]
  };
  salas.set(sala.code, sala);
  return sala;
}
function unirASala(sala, body) {
  sala.jugadores.push({ nombre: String(body.nombre || 'Jugador').slice(0, 30),
                        avatar: String(body.avatar || '').slice(0, 30) || null,
                        clienteId: String(body.clienteId || '').slice(0, 60) || null,
                        token: token(), equipo: body.equipo, despliegue: null });
  sala.chat.push({ nombre: 'Arena', texto: sala.jugadores[1].nombre +
    ' se unió a la sala. Acomoden sus piezas: la batalla empieza cuando ambos estén listos.' });
  sala.status = 'deploying';
  sala.version++;
}

/* ---------- OAuth Google/Facebook (preparado, sin credenciales inventadas) ----------
   Se activa solo con GOOGLE_CLIENT_ID/SECRET o FACEBOOK_APP_ID/SECRET y
   PUBLIC_URL (HTTPS). La app abre /auth/google o /auth/facebook en el
   navegador; el proveedor regresa al callback; el servidor verifica el
   código, crea o liga la cuenta y muestra un código corto de un solo uso
   que se pega en la app (POST /api/auth/oauth/exchange). Si el correo es
   el de Luis, la cuenta queda super usuario. */
const OAUTH = {
  google: { id: process.env.GOOGLE_CLIENT_ID || '', secret: process.env.GOOGLE_CLIENT_SECRET || '',
    authUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token', scope: 'openid email profile' },
  facebook: { id: process.env.FACEBOOK_APP_ID || '', secret: process.env.FACEBOOK_APP_SECRET || '',
    authUrl: 'https://www.facebook.com/v19.0/dialog/oauth',
    tokenUrl: 'https://graph.facebook.com/v19.0/oauth/access_token', scope: 'public_profile,email' }
};
const oauthConfigurado = (p) => !!(OAUTH[p] && OAUTH[p].id && OAUTH[p].secret && process.env.PUBLIC_URL);
function paginaHtml(res, code, titulo, cuerpo) {
  res.writeHead(code, { 'Content-Type': 'text/html; charset=utf-8',
    'Access-Control-Allow-Origin': '*' });
  res.end('<!doctype html><meta name=viewport content="width=device-width,initial-scale=1">' +
    '<body style="font-family:sans-serif;background:#1d2440;color:#ffe9a3;padding:24px;text-align:center">' +
    '<h2>🌞 Tlachco del Quinto Sol</h2><h3>' + titulo + '</h3>' + cuerpo + '</body>');
}
async function oauthCallback(req, res, proveedor, url) {
  const cfg = OAUTH[proveedor];
  const code = url.searchParams.get('code');
  if (!code) return paginaHtml(res, 400, 'Acceso cancelado',
    '<p>No se completó el acceso. Vuelve a la app e inténtalo de nuevo.</p>');
  try {
    const redirect = process.env.PUBLIC_URL.replace(/\/$/, '') + '/auth/' + proveedor + '/callback';
    const params = new URLSearchParams({ code, client_id: cfg.id, client_secret: cfg.secret,
      redirect_uri: redirect, grant_type: 'authorization_code' });
    const tokRes = await fetch(cfg.tokenUrl + (proveedor === 'facebook' ? '?' + params : ''),
      proveedor === 'google'
        ? { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: params }
        : {});
    const tok = await tokRes.json();
    if (!tok.access_token) throw new Error('sin token');
    let perfil;
    if (proveedor === 'google') {
      const g = await (await fetch('https://openidconnect.googleapis.com/v1/userinfo',
        { headers: { Authorization: 'Bearer ' + tok.access_token } })).json();
      perfil = { sub: g.sub, nombre: g.name || 'Usuario', email: g.email || '' };
    } else {
      const f = await (await fetch('https://graph.facebook.com/me?fields=id,name,email&access_token=' +
        encodeURIComponent(tok.access_token))).json();
      perfil = { sub: f.id, nombre: f.name || 'Usuario', email: f.email || '' };
    }
    if (!perfil.sub) throw new Error('sin perfil');
    const email = String(perfil.email || '').trim().toLowerCase();
    let hallada = null;
    for (const [u, c] of cuentas) {
      if (c.oauth && c.oauth[proveedor] === String(perfil.sub)) { hallada = { usuario: u, cuenta: c }; break; }
    }
    if (!hallada && email) hallada = buscarCuentaServidor(email);
    if (!hallada) {
      let usuario = email ? email.split('@')[0].replace(/[^a-z0-9_.\-]/g, '') : proveedor + perfil.sub;
      if (usuario.length < 3) usuario = proveedor + usuario;
      let base = usuario, n = 1;
      while (cuentas.has(usuario)) usuario = base + (++n);
      cuentas.set(usuario, { nombre: String(perfil.nombre).slice(0, 30), avatar: 'caballero',
        correo: email || null, telefono: null, rol: rolPorIdentidad(email), oauth: {},
        coleccion: COL.crearColeccion(), coleccionRev: 0, actualizadoEn: Date.now() });
      hallada = { usuario, cuenta: cuentas.get(usuario) };
    }
    hallada.cuenta.oauth = hallada.cuenta.oauth || {};
    hallada.cuenta.oauth[proveedor] = String(perfil.sub);
    if (email && !hallada.cuenta.correo) hallada.cuenta.correo = email;
    if (email === CORREO_SUPER) hallada.cuenta.rol = 'super';
    const codigo = crypto.randomBytes(4).toString('hex').toUpperCase();
    oauthCodigos.push({ codigoHash: hashToken(codigo), usuario: hallada.usuario,
      expira: Date.now() + 10 * 60e3 });
    paginaHtml(res, 200, '¡Ya casi, ' + hallada.cuenta.nombre + '!',
      '<p>Escribe este código en la app para terminar de entrar (vence en 10 minutos):</p>' +
      '<p style="font-size:34px;font-weight:900;letter-spacing:4px">' + codigo + '</p>');
  } catch (e) {
    paginaHtml(res, 502, 'No se pudo verificar',
      '<p>El proveedor no confirmó tu identidad. Vuelve a la app e inténtalo de nuevo.</p>');
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const ruta = url.pathname;
  if (req.method === 'OPTIONS') return responder(res, 204, {});
  if (ruta === '/health') return responder(res, 200, { ok: true, salas: salas.size });
  if (ruta === '/') return responder(res, 200, { ok: true, juego: 'Tlachco del Quinto Sol' });
  if (ruta === '/api/config') return responder(res, 200, {
    version: '8.49', salasPublicas: true, matchmaking: true,
    cuentasSincronizadas: true, usuariosServidor: true,
    oauth: { google: oauthConfigurado('google'), facebook: oauthConfigurado('facebook') } });
  const mOauth = ruta.match(/^\/auth\/(google|facebook)(\/callback)?$/);
  if (mOauth) {
    const proveedor = mOauth[1];
    if (!oauthConfigurado(proveedor)) {
      return responder(res, 501, { error: 'no_configurado',
        mensaje: 'El acceso con ' + proveedor + ' aún no está configurado en el servidor ' +
          '(faltan credenciales y URL pública HTTPS).' });
    }
    if (mOauth[2]) return oauthCallback(req, res, proveedor, url);
    const redirect = process.env.PUBLIC_URL.replace(/\/$/, '') + '/auth/' + proveedor + '/callback';
    const q = new URLSearchParams({ client_id: OAUTH[proveedor].id, redirect_uri: redirect,
      response_type: 'code', scope: OAUTH[proveedor].scope,
      state: crypto.randomBytes(8).toString('hex') });
    res.writeHead(302, { Location: OAUTH[proveedor].authUrl + '?' + q });
    return res.end();
  }
  if (req.method === 'POST' && ruta === '/api/auth/oauth/exchange') {
    const body = await leerBody(req);
    const ch = hashToken(String(body.codigo || '').trim().toUpperCase());
    const i = oauthCodigos.findIndex((c) => c.codigoHash === ch && c.expira > Date.now());
    if (i < 0) return responder(res, 401, { error: 'Código inválido o vencido. Vuelve a intentarlo.' });
    const [c] = oauthCodigos.splice(i, 1);
    if (!cuentas.has(c.usuario)) return responder(res, 401, { error: 'Cuenta no disponible.' });
    return responder(res, 200, Object.assign(vistaCuentaCompleta(c.usuario),
      { token: nuevaSesion(c.usuario) }));
  }

  // Cuentas opcionales en servidor (la app también funciona con cuenta local)
  if (req.method === 'POST' && (ruta === '/api/auth/register' || ruta === '/api/auth/login')) {
    const body = await leerBody(req);
    const clave = String(body.clave || '');
    if (ruta.endsWith('register')) {
      const usuario = String(body.usuario || '').trim().toLowerCase();
      if (usuario.length < 3 || !/^[a-z0-9_.\-]+$/.test(usuario)) {
        return responder(res, 400, { error: 'Usuario no válido (mínimo 3, letras/números).' });
      }
      if (clave.length < 6) return responder(res, 400, { error: 'La contraseña debe tener al menos 6 caracteres.' });
      const correo = String(body.correo || body.email || '').trim().toLowerCase() || null;
      const telefono = body.telefono ? normalizarTelefono(body.telefono) : null;
      // 8.20: una cuenta sincronizada sin contraseña (creada local en
      // su teléfono) se reclama al registrarse con contraseña: queda
      // la misma cuenta, con su colección y lo que Luis le haya dado.
      const previa = cuentas.has(usuario)
        ? { usuario, cuenta: cuentas.get(usuario) }
        : (correo ? buscarCuentaServidor(correo) : null) ||
          (telefono ? buscarCuentaServidor(telefono) : null);
      if (previa && previa.cuenta.hash) {
        return responder(res, 409, { error: previa.usuario === usuario
          ? 'Ese usuario ya existe.' : 'Ese correo ya tiene cuenta. Inicia sesión.' });
      }
      const sal = crypto.randomBytes(12).toString('hex');
      if (previa) {
        const c = asegurarColeccionCuenta(previa.cuenta);
        c.nombre = String(body.nombre || c.nombre || body.usuario).slice(0, 30);
        if (body.avatar) c.avatar = String(body.avatar).slice(0, 30);
        if (correo && !c.correo) c.correo = correo;
        if (telefono && !c.telefono) c.telefono = telefono;
        if (rolPorIdentidad(c.correo, c.telefono, previa.usuario) === 'super') c.rol = 'super';
        c.sal = sal; c.hash = hashClave(clave, sal);
        aplicarColeccionCliente(c, body.coleccion, body.baseRev);
        return responder(res, 200, Object.assign(
          vistaCuentaCompleta(previa.usuario),
          { token: nuevaSesion(previa.usuario), reclamada: true }));
      }
      cuentas.set(usuario, {
        nombre: String(body.nombre || body.usuario).slice(0, 30),
        avatar: String(body.avatar || 'caballero').slice(0, 30),
        correo, telefono, rol: rolPorIdentidad(correo, telefono, usuario),
        sal, hash: hashClave(clave, sal),
        coleccion: sanitizarColeccion(body.coleccion),
        coleccionRev: body.coleccion ? 1 : 0, actualizadoEn: Date.now()
      });
      return responder(res, 201, Object.assign(vistaCuentaCompleta(usuario), { token: nuevaSesion(usuario) }));
    }
    // Login con usuario, correo o teléfono
    const hallada = buscarCuentaServidor(body.usuario || body.correo || body.telefono);
    const c = hallada && hallada.cuenta;
    if (!c || !c.hash || hashClave(clave, c.sal) !== c.hash) {
      return responder(res, 401, { error: 'Usuario o contraseña incorrectos.' });
    }
    if (c.correo === CORREO_SUPER) c.rol = 'super';
    if (body.avatar) c.avatar = String(body.avatar).slice(0, 30);
    if (body.nombre) c.nombre = String(body.nombre).slice(0, 30);
    if (body.coleccion) aplicarColeccionCliente(c, body.coleccion, body.baseRev);
    else c.actualizadoEn = Date.now();
    return responder(res, 200, Object.assign(vistaCuentaCompleta(hallada.usuario),
      { token: nuevaSesion(hallada.usuario) }));
  }
  if (req.method === 'GET' && ruta === '/api/auth/me') {
    const u = sesiones.get(hashToken(url.searchParams.get('token') || ''));
    if (!u) return responder(res, 401, { error: 'Sesión no válida.' });
    return responder(res, 200, vistaCuentaCompleta(u));
  }

  // 8.20 (Luis): sincronizar la cuenta de este teléfono con el
  // servidor. Al abrir la app (sesión guardada, sin pedir contraseña
  // otra vez) la cuenta se registra aquí si aún no estaba —así el
  // hermano y el amigo aparecen en la lista de Luis— y se baja lo que
  // el super le haya dado. Con token válido actualiza su colección.
  if (req.method === 'POST' && ruta === '/api/cuenta/sincronizar') {
    const body = await leerBody(req);
    let u = usuarioPorTokenCuenta(body.token);
    if (!u) {
      const usuario = String(body.usuario || '').trim().toLowerCase();
      const correo = String(body.correo || '').trim().toLowerCase() || null;
      const telefono = body.telefono ? normalizarTelefono(body.telefono) : null;
      const previa = (usuario && cuentas.has(usuario)
        ? { usuario, cuenta: cuentas.get(usuario) } : null) ||
        (correo ? buscarCuentaServidor(correo) : null) ||
        (telefono ? buscarCuentaServidor(telefono) : null);
      if (previa) {
        return responder(res, 409, { codigo: 'ya_registrada',
          error: 'Esa cuenta ya está en el servidor. Cierra sesión y ' +
            'vuelve a entrar con tu contraseña para sincronizarla.' });
      }
      if (usuario.length < 3 || !/^[a-z0-9_.\-]+$/.test(usuario)) {
        return responder(res, 400, { error: 'Usuario no válido para sincronizar.' });
      }
      cuentas.set(usuario, {
        nombre: String(body.nombre || usuario).slice(0, 30),
        avatar: String(body.avatar || 'caballero').slice(0, 30),
        correo, telefono, rol: rolPorIdentidad(correo, telefono, usuario),
        coleccion: sanitizarColeccion(body.coleccion),
        coleccionRev: body.coleccion ? 1 : 0, actualizadoEn: Date.now()
      });
      return responder(res, 201, Object.assign(vistaCuentaCompleta(usuario),
        { token: nuevaSesion(usuario), registrada: true }));
    }
    const c = asegurarColeccionCuenta(cuentas.get(u));
    if (body.nombre) c.nombre = String(body.nombre).slice(0, 30);
    if (body.avatar) c.avatar = String(body.avatar).slice(0, 30);
    const correo = String(body.correo || '').trim().toLowerCase() || null;
    const telefono = body.telefono ? normalizarTelefono(body.telefono) : null;
    if (correo && !c.correo && !buscarCuentaServidor(correo)) c.correo = correo;
    if (telefono && !c.telefono && !buscarCuentaServidor(telefono)) c.telefono = telefono;
    if (rolPorIdentidad(c.correo, c.telefono, u) === 'super') c.rol = 'super';
    aplicarColeccionCliente(c, body.coleccion, body.baseRev);
    return responder(res, 200, Object.assign(vistaCuentaCompleta(u),
      { token: body.token, registrada: true }));
  }
  // Cambiar la contraseña también en el servidor (con sesión válida).
  if (req.method === 'POST' && ruta === '/api/cuenta/clave') {
    const body = await leerBody(req);
    const u = usuarioPorTokenCuenta(body.token);
    if (!u) return responder(res, 401, { error: 'Sesión no válida.' });
    const clave = String(body.claveNueva || '');
    if (clave.length < 6) {
      return responder(res, 400, { error: 'La contraseña debe tener al menos 6 caracteres.' });
    }
    const c = cuentas.get(u);
    c.sal = crypto.randomBytes(12).toString('hex');
    c.hash = hashClave(clave, c.sal);
    return responder(res, 200, { ok: true });
  }

  // 8.20: panel super en servidor — TODOS los registrados, para dar
  // diamantes/oro, Gold y personajes a distancia. Solo rol super.
  if (ruta === '/api/admin/usuarios' && req.method === 'GET' ||
      ruta.startsWith('/api/admin/') && req.method === 'POST') {
    const body = req.method === 'POST' ? await leerBody(req) : {};
    const tok = req.method === 'GET' ? url.searchParams.get('token') : body.token;
    const uSuper = usuarioPorTokenCuenta(tok);
    if (!uSuper) return responder(res, 401, { error: 'Sesión no válida. Vuelve a entrar.' });
    if (cuentas.get(uSuper).rol !== 'super') {
      return responder(res, 403, { error: 'Solo el super usuario puede ver y ajustar cuentas.' });
    }
    if (req.method === 'GET') {
      const usuarios = Array.from(cuentas.keys())
        .map((u) => vistaCuentaCompleta(u))
        .sort((a, b) => (a.rol === 'super') === (b.rol === 'super')
          ? String(a.nombre).localeCompare(String(b.nombre), 'es')
          : a.rol === 'super' ? -1 : 1);
      return responder(res, 200, { usuarios });
    }
    const objetivo = String(body.usuario || '').trim().toLowerCase();
    if (!cuentas.has(objetivo)) {
      return responder(res, 404, { error: 'Ese usuario no está registrado en el servidor.' });
    }
    const c = asegurarColeccionCuenta(cuentas.get(objetivo));
    if (ruta === '/api/admin/ajustar') {
      const r = COL.ajustarSaldoSuper(c.coleccion, body.campo,
        Math.max(-1000000, Math.min(1000000, Math.round(+body.cantidad) || 0)));
      if (r.error) return responder(res, 400, r);
    } else if (ruta === '/api/admin/pieza') {
      if (!G.TODAS.includes(body.tipo)) {
        return responder(res, 400, { error: 'Pieza no válida.' });
      }
      COL.activarPiezaSuper(c.coleccion, body.tipo, !!body.activa);
    } else if (ruta === '/api/admin/piezas') {
      G.TODAS.forEach((t) => COL.activarPiezaSuper(c.coleccion, t, !!body.activa));
    } else if (ruta === '/api/admin/gold') {
      c.coleccion.gold = !!body.gold;
    } else {
      return responder(res, 404, { error: 'Ruta no encontrada.' });
    }
    c.coleccionRev++;
    c.actualizadoEn = Date.now();
    return responder(res, 200, { usuario: vistaCuentaCompleta(objetivo) });
  }

  // Lista de salas públicas (lobby): las creadas por otros y la tuya,
  // con anfitrión, mapa y estado. Las privadas no aparecen.
  if (req.method === 'GET' && ruta === '/api/rooms') {
    const clienteId = url.searchParams.get('cliente') || '';
    const lista = Array.from(salas.values())
      .filter((s) => s.publica && s.status !== 'finished')
      .sort((a, b) => (b.creadaEn || 0) - (a.creadaEn || 0))
      .slice(0, 50)
      .map((s) => vistaSalaPublica(s, clienteId));
    return responder(res, 200, { salas: lista });
  }

  // Crear tu sala: nombre, mapa y pública (visible en la lista) o
  // privada (solo entra quien tenga el código).
  if (req.method === 'POST' && ruta === '/api/rooms') {
    const body = await leerBody(req);
    const datos = datosSalaNueva(body);
    const errorCrear = G.errorEquipo(body.equipo, datos.tamanoEquipo);
    if (errorCrear) return responder(res, 400, { error: errorCrear });
    const publica = body.publica === true || body.visibilidad === 'publica';
    const sala = crearSala(body, datos, publica);
    return responder(res, 201, Object.assign(vistaSala(sala, sala.jugadores[0].token), { token: sala.jugadores[0].token, team: 0 }));
  }

  // Matchmaking «Buscar partida»: te empareja solo con otro jugador en
  // espera en una sala pública del mismo tipo y mapa; si no hay nadie,
  // crea tu sala pública y quedas esperando a que otro busque.
  if (req.method === 'POST' && ruta === '/api/matchmaking') {
    const body = await leerBody(req);
    const datos = datosSalaNueva(body);
    const errorBuscar = G.errorEquipo(body.equipo, datos.tamanoEquipo);
    if (errorBuscar) return responder(res, 400, { error: errorBuscar });
    const clienteId = String(body.clienteId || '');
    const candidata = Array.from(salas.values())
      .filter((s) => s.publica && s.status === 'waiting' &&
        s.jugadores.length === 1 && s.tipoJuego === datos.tipoJuego &&
        (s.mapa || 'abierto') === datos.mapa &&
        !(clienteId && s.jugadores[0].clienteId === clienteId))
      .sort((a, b) => (a.creadaEn || 0) - (b.creadaEn || 0))[0];
    if (candidata) {
      unirASala(candidata, body);
      return responder(res, 200, Object.assign(
        vistaSala(candidata, candidata.jugadores[1].token),
        { token: candidata.jugadores[1].token, team: 1, emparejado: true }));
    }
    const sala = crearSala(Object.assign({}, body, {
      nombreSala: body.nombreSala || ('Partida de ' +
        String(body.nombre || 'Jugador').slice(0, 30))
    }), datos, true);
    return responder(res, 201, Object.assign(
      vistaSala(sala, sala.jugadores[0].token),
      { token: sala.jugadores[0].token, team: 0,
        emparejado: false, esperando: true }));
  }

  const m = ruta.match(/^\/api\/rooms\/([A-Z0-9]{5})(\/(join|state|action|restart|chat|deploy|leave))?$/);
  if (!m) return responder(res, 404, { error: 'Ruta no encontrada.' });
  const sala = salas.get(m[1]);
  if (!sala) return responder(res, 404, { error: 'Sala no encontrada. Revisa el código.' });
  const accion = m[3];

  // Info previa de una sala (para elegir equipo del tamaño correcto
  // antes de unirse desde la lista o con código).
  if (req.method === 'GET' && !accion) {
    return responder(res, 200, vistaSalaPublica(sala,
      url.searchParams.get('cliente') || ''));
  }

  // Salir de la sala de espera: si el anfitrión se va esperando rival,
  // la sala se borra y deja de verse en la lista pública.
  if (req.method === 'POST' && accion === 'leave') {
    const body = await leerBody(req);
    const quien = jugadorPorToken(sala, body.token);
    if (!quien) return responder(res, 403, { error: 'Token no válido para esta sala.' });
    if (sala.status === 'waiting' && quien.indice === 0) {
      salas.delete(sala.code);
      return responder(res, 200, { ok: true, salaBorrada: true });
    }
    return responder(res, 200, { ok: true, salaBorrada: false });
  }

  // Unirse
  if (req.method === 'POST' && accion === 'join') {
    const body = await leerBody(req);
    if (sala.jugadores.length >= 2) return responder(res, 409, { error: 'La sala ya está llena.' });
    const clienteId = String(body.clienteId || '');
    if (clienteId && sala.jugadores[0].clienteId === clienteId) {
      return responder(res, 409, { error: 'Esa es tu propia sala: espera a que se una otro jugador.' });
    }
    const errorUnirse = G.errorEquipo(body.equipo, sala.tamanoEquipo);
    if (errorUnirse) return responder(res, 400, { error: errorUnirse });
    unirASala(sala, body);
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
    if (!G.despliegueValido(quien.jugador.equipo, body.despliegue, quien.indice, sala.tamanoEquipo, sala.mapa)) {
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
        null, { tamano: sala.tamanoEquipo, mapa: sala.mapa, primerJugador: 'azar',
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
    // 8.17 chat de voz: nota de voz en data URL de audio (máx. ~660 KB)
    const voz = (typeof body.voz === 'string' &&
      /^data:audio\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]+$/.test(body.voz) &&
      body.voz.length <= 900000) ? body.voz : null;
    if (!texto && !voz) return responder(res, 400, { error: 'Mensaje vacío.' });
    const mensaje = { nombre: quien.jugador.nombre,
      texto: texto || '🎤 Nota de voz' };
    if (voz) {
      mensaje.voz = voz;
      mensaje.dur = Math.min(30, Math.max(0, Number(body.dur) || 0));
    }
    sala.chat.push(mensaje);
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
  server.listen(PORT, () => console.log('Tlachco del Quinto Sol servidor en puerto ' + PORT));
}
module.exports = server;
