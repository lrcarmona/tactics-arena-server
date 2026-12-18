// Cuenta local, monedas, cosméticos y recompensa diaria (lógica pura, app + pruebas).
// La contraseña nunca se guarda en texto plano: solo sal + hash iterado.
(function (global) {
  'use strict';

  function hashTexto(texto, sal) {
    var h1 = 0x811c9dc5, h2 = 0x01000193, s = String(sal) + '|' + String(texto);
    for (var ronda = 0; ronda < 4000; ronda++) {
      for (var i = 0; i < s.length; i++) {
        h1 ^= s.charCodeAt(i); h1 = Math.imul(h1, 0x01000193) >>> 0;
        h2 = (Math.imul(h2 ^ h1, 31) + ronda) >>> 0;
      }
      s = h1.toString(16) + ':' + h2.toString(16) + '|' + sal;
    }
    return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
  }
  function salAleatoria() {
    return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  }
  function normalizarUsuario(u) { return String(u || '').trim().toLowerCase(); }
  // Super usuario de Luis (como en SaborEs en Ruta): entra directo con su
  // cuenta, sin botón de admin ni PIN; las herramientas aparecen por rol.
  var SUPER = { usuario: 'luis', nombre: 'Luis', correo: 'luisr.carmona@gmail.com',
    telefono: '+527771996112', avatar: 'caballero' };
  function normalizarTelefono(t) {
    var d = String(t || '').replace(/[^0-9]/g, '');
    if (d.length === 10) return '+52' + d;
    if (d.length === 12 && d.indexOf('52') === 0) return '+' + d;
    if (d.length === 13 && d.indexOf('521') === 0) return '+52' + d.slice(3);
    return d ? '+' + d : '';
  }
  function esIdentidadSuper(identificador) {
    var id = normalizarUsuario(identificador);
    return id === SUPER.usuario || id === SUPER.correo ||
      normalizarTelefono(identificador) === SUPER.telefono;
  }
  function vistaCuenta(u, c) {
    return { usuario: u, nombre: c.nombre, avatar: c.avatar || 'caballero',
      correo: c.correo || null, telefono: c.telefono || null,
      rol: c.rol || 'usuario' };
  }
  function buscarCuenta(cuentas, identificador) {
    if (!cuentas) return null;
    var id = normalizarUsuario(identificador), tel = normalizarTelefono(identificador);
    if (cuentas[id]) return { usuario: id, cuenta: cuentas[id] };
    for (var u in cuentas) {
      var c = cuentas[u];
      if (c.correo && normalizarUsuario(c.correo) === id) return { usuario: u, cuenta: c };
      if (c.telefono && tel && normalizarTelefono(c.telefono) === tel) {
        return { usuario: u, cuenta: c };
      }
    }
    return null;
  }
  // Precrea la cuenta super si no existe; si ya existe una con ese usuario,
  // correo o teléfono, no la pisa: solo la marca super usuario.
  function asegurarSuperUsuario(cuentas, claveInicial) {
    var hallada = buscarCuenta(cuentas, SUPER.usuario) ||
      buscarCuenta(cuentas, SUPER.correo) || buscarCuenta(cuentas, SUPER.telefono);
    if (hallada) {
      hallada.cuenta.rol = 'super';
      if (!hallada.cuenta.correo && !buscarCuenta(cuentas, SUPER.correo)) {
        hallada.cuenta.correo = SUPER.correo;
      }
      if (!hallada.cuenta.telefono && !buscarCuenta(cuentas, SUPER.telefono)) {
        hallada.cuenta.telefono = SUPER.telefono;
      }
      return vistaCuenta(hallada.usuario, hallada.cuenta);
    }
    var sal = salAleatoria();
    cuentas[SUPER.usuario] = { nombre: SUPER.nombre, sal: sal,
      hash: hashTexto(claveInicial || 'admin123', sal), avatar: SUPER.avatar,
      correo: SUPER.correo, telefono: SUPER.telefono, rol: 'super',
      creada: new Date().toISOString() };
    return vistaCuenta(SUPER.usuario, cuentas[SUPER.usuario]);
  }
  // 8.10 (Luis): la pantalla pide «usuario, correo o teléfono», así que
  // crear cuenta acepta los tres. Antes el correo y el teléfono se
  // rechazaban por el @ o los espacios y parecía que no dejaba registrarse.
  function sinAcentos(t) {
    return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  function identidadRegistro(identificador) {
    var crudo = String(identificador || '').trim();
    var id = normalizarUsuario(crudo);
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id)) {
      return { tipo: 'correo', correo: id, telefono: null,
        usuarioBase: sinAcentos(id.split('@')[0]).replace(/[^a-z0-9_.\-]+/g, '_')
          .replace(/^_+|_+$/g, '') || 'jugador',
        nombre: id.split('@')[0] };
    }
    var digitos = crudo.replace(/[^0-9]/g, '');
    if (digitos.length >= 10 && /^[+0-9][0-9\s\-()]*$/.test(crudo)) {
      var tel = normalizarTelefono(crudo);
      return { tipo: 'telefono', correo: null, telefono: tel,
        usuarioBase: 'jugador' + digitos.slice(-4),
        nombre: 'Jugador ' + digitos.slice(-4) };
    }
    var usuario = sinAcentos(id).replace(/\s+/g, '_')
      .replace(/[^a-z0-9_.\-]+/g, '');
    return { tipo: 'usuario', correo: null, telefono: null,
      usuarioBase: usuario, nombre: crudo };
  }
  function claveLimpia(clave) { return String(clave || '').trim(); }
  function errorRegistro(cuentas, usuario, clave) {
    var ident = identidadRegistro(usuario);
    if (!String(usuario || '').trim()) {
      return 'Escribe un usuario, tu correo o tu teléfono.';
    }
    if (ident.usuarioBase.length < 3) {
      return 'El usuario debe tener al menos 3 letras. También puedes usar tu correo o tu teléfono.';
    }
    if (claveLimpia(clave).length < 6) {
      return 'La contraseña debe tener al menos 6 caracteres.';
    }
    if (cuentas && buscarCuenta(cuentas, usuario)) {
      return 'Esa cuenta ya existe en este teléfono. Inicia sesión con su contraseña.';
    }
    return null;
  }
  function crearCuenta(cuentas, usuario, clave, avatar) {
    var error = errorRegistro(cuentas, usuario, clave);
    if (error) return { error: error };
    var ident = identidadRegistro(usuario), u = ident.usuarioBase, n = 1;
    // Si el nombre derivado ya lo usa otra cuenta (p. ej. juan@… y juan),
    // se numera; la identidad exacta duplicada ya se rechazó arriba.
    while (cuentas[u]) u = ident.usuarioBase + (++n);
    var sal = salAleatoria();
    cuentas[u] = { nombre: ident.nombre, sal: sal,
      hash: hashTexto(claveLimpia(clave), sal), avatar: avatar || 'caballero',
      correo: ident.correo, telefono: ident.telefono, rol: 'usuario',
      creada: new Date().toISOString() };
    return vistaCuenta(u, cuentas[u]);
  }
  // El login acepta usuario, correo o teléfono. La contraseña se compara
  // sin espacios de los extremos (el teclado a veces agrega uno al final);
  // se acepta también tal cual para cuentas de versiones anteriores.
  function verificarCuenta(cuentas, identificador, clave) {
    var hallada = buscarCuenta(cuentas, identificador);
    if (!hallada) {
      // Usuario con espacios o acentos creado en 8.10: buscar su forma base.
      var ident = identidadRegistro(identificador);
      if (cuentas && cuentas[ident.usuarioBase]) {
        hallada = { usuario: ident.usuarioBase, cuenta: cuentas[ident.usuarioBase] };
      }
    }
    if (!hallada) return { error: 'Esa cuenta no existe en este teléfono. Créala primero.' };
    var limpia = claveLimpia(clave);
    if (hashTexto(limpia, hallada.cuenta.sal) !== hallada.cuenta.hash &&
        hashTexto(String(clave || ''), hallada.cuenta.sal) !== hallada.cuenta.hash) {
      return { error: 'Contraseña incorrecta. Toca 👁 para verla y revisarla.' };
    }
    return vistaCuenta(hallada.usuario, hallada.cuenta);
  }
  function cambiarClave(cuentas, identificador, claveActual, claveNueva) {
    var v = verificarCuenta(cuentas, identificador, claveActual);
    if (v.error) return v;
    if (claveLimpia(claveNueva).length < 6) {
      return { error: 'La contraseña nueva debe tener al menos 6 caracteres.' };
    }
    var hallada = buscarCuenta(cuentas, identificador) ||
      { usuario: v.usuario, cuenta: cuentas[v.usuario] };
    hallada.cuenta.sal = salAleatoria();
    hallada.cuenta.hash = hashTexto(claveLimpia(claveNueva), hallada.cuenta.sal);
    return vistaCuenta(hallada.usuario, hallada.cuenta);
  }

  // 8.19 (Luis): lista visible de usuarios para el panel super.
  // Incluye cuentas locales y colecciones guardadas sin cuenta
  // (invitado u otras versiones), para que nadie quede invisible.
  function listarUsuarios(cuentas, colecciones) {
    cuentas = cuentas || {}; colecciones = colecciones || {};
    var vistos = {}, lista = [];
    Object.keys(cuentas).forEach(function (u) {
      var c = cuentas[u] || {}; vistos[u] = true;
      lista.push({ usuario: u, nombre: c.nombre || u,
        avatar: c.avatar || 'caballero', rol: c.rol || 'usuario',
        correo: c.correo || null, telefono: c.telefono || null,
        invitado: false });
    });
    Object.keys(colecciones).forEach(function (u) {
      if (vistos[u]) return;
      lista.push({ usuario: u,
        nombre: u === 'invitado' ? 'Invitado' : u,
        avatar: 'caballero', rol: 'usuario', correo: null,
        telefono: null, invitado: u === 'invitado' });
    });
    if (!lista.length) lista.push({ usuario: 'invitado', nombre: 'Invitado',
      avatar: 'caballero', rol: 'usuario', correo: null, telefono: null,
      invitado: true });
    return lista.sort(function (a, b) {
      if ((a.rol === 'super') !== (b.rol === 'super')) return a.rol === 'super' ? -1 : 1;
      if (a.invitado !== b.invitado) return a.invitado ? 1 : -1;
      return String(a.nombre).localeCompare(String(b.nombre), 'es');
    });
  }

  // 8.20 (Luis): TODOS los registrados. La lista del panel super une
  // los usuarios de este telefono con los registrados en el servidor
  // (hermano y amigo crearon su cuenta en su propio telefono: sin esto
  // no aparecian). Se reconoce a la misma persona por usuario, correo
  // o telefono para no duplicarla.
  function fusionarListasUsuarios(locales, servidor) {
    var lista = [];
    function mismaPersona(a, b) {
      if (a.usuario && b.usuario &&
          normalizarUsuario(a.usuario) === normalizarUsuario(b.usuario)) return true;
      if (a.correo && b.correo &&
          normalizarUsuario(a.correo) === normalizarUsuario(b.correo)) return true;
      if (a.telefono && b.telefono &&
          normalizarTelefono(a.telefono) === normalizarTelefono(b.telefono)) return true;
      return false;
    }
    (locales || []).forEach(function (u) {
      lista.push(Object.assign({}, u, { local: true, servidor: false }));
    });
    (servidor || []).forEach(function (u) {
      var hallado = null;
      for (var i = 0; i < lista.length; i++) {
        if (mismaPersona(lista[i], u)) { hallado = lista[i]; break; }
      }
      if (hallado) {
        var local = hallado.local;
        Object.assign(hallado, u, { local: local, servidor: true,
          invitado: false });
      } else {
        lista.push(Object.assign({}, u,
          { local: false, servidor: true, invitado: false }));
      }
    });
    return lista.sort(function (a, b) {
      if ((a.rol === 'super') !== (b.rol === 'super')) return a.rol === 'super' ? -1 : 1;
      if (!!a.invitado !== !!b.invitado) return a.invitado ? 1 : -1;
      return String(a.nombre || a.usuario)
        .localeCompare(String(b.nombre || b.usuario), 'es');
    });
  }

  var COSMETICOS = {
    dorado: { nombre: 'Marco dorado', precio: 200, gemas: 4, color: '#ffd23e' },
    rosa: { nombre: 'Marco rosa mágico', precio: 150, gemas: 3, color: '#ff7ac8' },
    cian: { nombre: 'Marco cian cristal', precio: 150, gemas: 3, color: '#57e6ff' },
    morado: { nombre: 'Marco morado arcano', precio: 250, gemas: 5, color: '#b57aff' }
  };
  function asegurarMonedas(col) {
    if (col.monedas === undefined) col.monedas = 100;
    if (col.gemas === undefined) col.gemas = 5;
    if (!col.cosmeticos) col.cosmeticos = [];
    if (col.marco === undefined) col.marco = '';
    return col;
  }
  function comprarCosmetico(col, id, esSuper, moneda) {
    asegurarMonedas(col);
    var c = COSMETICOS[id];
    if (!c) return { error: 'Cosmético no encontrado.' };
    if (col.cosmeticos.indexOf(id) >= 0) { col.marco = id; return { ok: true, yaEraTuyo: true }; }
    if (esSuper) { col.cosmeticos.push(id); col.marco = id; return { ok: true, super: true }; }
    moneda = moneda === 'gemas' ? 'gemas' : 'monedas';
    var precio = moneda === 'gemas' ? c.gemas : c.precio;
    if (col[moneda] < precio) {
      return { error: 'Te faltan ' + (precio - col[moneda]) + ' ' +
        (moneda === 'gemas' ? 'diamantes 💎' : 'monedas 🪙') +
        '. Gana partidas para juntar más.' };
    }
    col[moneda] -= precio; col.cosmeticos.push(id); col.marco = id;
    return { ok: true, precio: precio, moneda: moneda, saldo: col[moneda] };
  }
  function claveDia(fecha) {
    var d = fecha || new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }
  function recompensaDiaria(col, fecha) {
    asegurarMonedas(col);
    var hoy = claveDia(fecha);
    if (col.ultimaRecompensa === hoy) return { error: 'Ya cobraste la recompensa de hoy. Vuelve mañana.' };
    col.ultimaRecompensa = hoy;
    col.monedas += 50; col.gemas += 1;
    return { ok: true, monedas: 50, gemas: 1 };
  }

  var api = { hashTexto: hashTexto, normalizarUsuario: normalizarUsuario,
    SUPER: SUPER, normalizarTelefono: normalizarTelefono,
    esIdentidadSuper: esIdentidadSuper, buscarCuenta: buscarCuenta,
    asegurarSuperUsuario: asegurarSuperUsuario, cambiarClave: cambiarClave,
    identidadRegistro: identidadRegistro, listarUsuarios: listarUsuarios,
    fusionarListasUsuarios: fusionarListasUsuarios,
    errorRegistro: errorRegistro, crearCuenta: crearCuenta,
    verificarCuenta: verificarCuenta, COSMETICOS: COSMETICOS,
    asegurarMonedas: asegurarMonedas, comprarCosmetico: comprarCosmetico,
    recompensaDiaria: recompensaDiaria, claveDia: claveDia };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.TacticsCuenta = api;
})(typeof window !== 'undefined' ? window : globalThis);
