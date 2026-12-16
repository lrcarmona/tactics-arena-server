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
  function errorRegistro(cuentas, usuario, clave) {
    var u = normalizarUsuario(usuario);
    if (u.length < 3) return 'El usuario debe tener al menos 3 letras.';
    if (!/^[a-z0-9_.\-]+$/.test(u)) return 'Usa solo letras, números, punto, guion o guion bajo.';
    if (String(clave || '').length < 6) return 'La contraseña debe tener al menos 6 caracteres.';
    if (cuentas && cuentas[u]) return 'Ese usuario ya existe en este teléfono. Inicia sesión.';
    return null;
  }
  function crearCuenta(cuentas, usuario, clave, avatar) {
    var error = errorRegistro(cuentas, usuario, clave);
    if (error) return { error: error };
    var u = normalizarUsuario(usuario), sal = salAleatoria();
    cuentas[u] = { nombre: String(usuario).trim(), sal: sal,
      hash: hashTexto(clave, sal), avatar: avatar || 'caballero',
      creada: new Date().toISOString() };
    return { usuario: u, nombre: cuentas[u].nombre, avatar: cuentas[u].avatar };
  }
  function verificarCuenta(cuentas, usuario, clave) {
    var u = normalizarUsuario(usuario), c = cuentas && cuentas[u];
    if (!c) return { error: 'Ese usuario no existe en este teléfono. Regístrate primero.' };
    if (hashTexto(clave, c.sal) !== c.hash) return { error: 'Contraseña incorrecta.' };
    return { usuario: u, nombre: c.nombre, avatar: c.avatar || 'caballero' };
  }

  var COSMETICOS = {
    dorado: { nombre: 'Marco dorado', precio: 200, color: '#ffd23e' },
    rosa: { nombre: 'Marco rosa mágico', precio: 150, color: '#ff7ac8' },
    cian: { nombre: 'Marco cian cristal', precio: 150, color: '#57e6ff' },
    morado: { nombre: 'Marco morado arcano', precio: 250, color: '#b57aff' }
  };
  function asegurarMonedas(col) {
    if (col.monedas === undefined) col.monedas = 100;
    if (col.gemas === undefined) col.gemas = 5;
    if (!col.cosmeticos) col.cosmeticos = [];
    if (col.marco === undefined) col.marco = '';
    return col;
  }
  function comprarCosmetico(col, id) {
    asegurarMonedas(col);
    var c = COSMETICOS[id];
    if (!c) return { error: 'Cosmético no encontrado.' };
    if (col.cosmeticos.indexOf(id) >= 0) { col.marco = id; return { ok: true, yaEraTuyo: true }; }
    if (col.monedas < c.precio) {
      return { error: 'Te faltan ' + (c.precio - col.monedas) + ' monedas. Gana partidas para juntar más.' };
    }
    col.monedas -= c.precio; col.cosmeticos.push(id); col.marco = id;
    return { ok: true };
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
    errorRegistro: errorRegistro, crearCuenta: crearCuenta,
    verificarCuenta: verificarCuenta, COSMETICOS: COSMETICOS,
    asegurarMonedas: asegurarMonedas, comprarCosmetico: comprarCosmetico,
    recompensaDiaria: recompensaDiaria, claveDia: claveDia };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.TacticsCuenta = api;
})(typeof window !== 'undefined' ? window : globalThis);
